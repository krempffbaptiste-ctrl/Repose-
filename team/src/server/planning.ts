import "server-only";
import { elevated, withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { approversOf, notify, userOf } from "./notify";
import { getUnit, type Unit } from "./org";
import { checkWeek, type LaborRules, type PersonContext, type RuleShift, type Violation } from "@/lib/labor";
import { addDays, localDate, localTime, shiftInterval, today, weekStart, zoned } from "@/lib/time";

export type Shift = { id: string; org_unit_id: string; unit_name: string; employee_id: string | null; job_family: string | null; starts_at: Date; ends_at: Date; break_minutes: number; note: string | null; status: "draft" | "published"; timezone: string };
const shiftCols = (tx: Tx) => tx`select s.id, s.org_unit_id, o.name unit_name, s.employee_id, s.job_family, s.starts_at, s.ends_at, s.break_minutes, s.note, s.status, o.timezone from shifts s join org_units o on o.id = s.org_unit_id`;

export const myShifts = (u: CurrentUser, from: string, to: string) => withUser(u.id, (tx) => tx<(Shift & { request: string | null })[]>`
  select x.*, (select r.status from shift_requests r where r.shift_id = x.id and r.employee_id = app.eid() order by created_at desc limit 1) request from (${shiftCols(tx)}
  where s.employee_id = app.eid() and s.status = 'published' and s.ends_at > ${zoned(from, "00:00", u.timezone)} and s.starts_at < ${zoned(addDays(to, 1), "00:00", u.timezone)}) x order by starts_at`);

async function rulesFor(tx: Tx, country: string): Promise<LaborRules & { source: string; legally_validated: boolean }> {
  const [r] = await tx<(LaborRules & { source: string; legally_validated: boolean })[]>`select * from labor_rules where country = ${country}`;
  if (!r) throw new DomainError("no_labor_rules"); // never publish silently without rules for the country
  return r;
}

/** Everything the rules need about a set of people. Reads through RLS limits (elevated) so that a shift worked for ANOTHER unit still counts. */
async function ruleData(tx: Tx, ids: string[], week: string, tz: string) {
  const from = zoned(addDays(week, -7), "00:00", tz), to = zoned(addDays(week, 14), "00:00", tz);
  return elevated(tx, async (s) => {
    const shifts = await s<{ id: string; employee_id: string; starts_at: Date; ends_at: Date; break_minutes: number }[]>`select id, employee_id, starts_at, ends_at, break_minutes from shifts where employee_id = any(${ids}::uuid[]) and starts_at < ${to} and ends_at > ${from}`;
    const people = await s<{ id: string; hire_date: string; end_date: string | null; weekly_minutes: number | null }[]>`select e.id, e.hire_date, e.end_date,
      (select c.weekly_minutes from contracts c where c.employee_id = e.id and c.start_date <= ${addDays(week, 6)} order by c.start_date desc, c.created_at desc limit 1) weekly_minutes from employees e where e.id = any(${ids}::uuid[])`;
    const abs = await s<{ employee_id: string; s: string; e: string; kind: "leave" | "unavailable" }[]>`
      select employee_id, start_date s, end_date e, 'leave' kind from leave_requests where employee_id = any(${ids}::uuid[]) and status = 'approved' and start_date <= ${addDays(week, 6)} and end_date >= ${week}
      union all select employee_id, start_date, end_date, 'unavailable' from unavailabilities where employee_id = any(${ids}::uuid[]) and start_date <= ${addDays(week, 6)} and end_date >= ${week}`;
    const m = new Map<string, { shifts: RuleShift[]; ctx: PersonContext }>();
    for (const p of people) m.set(p.id, {
      shifts: shifts.filter((x) => x.employee_id === p.id).map((x) => ({ id: x.id, startsAt: x.starts_at, endsAt: x.ends_at, breakMinutes: x.break_minutes })),
      ctx: { contractWeeklyMinutes: p.weekly_minutes, hireDate: p.hire_date, endDate: p.end_date, absences: abs.filter((a) => a.employee_id === p.id).map((a) => ({ start: a.s, end: a.e, kind: a.kind })) },
    });
    return m;
  });
}

export async function weekPlan(u: CurrentUser, unitId: string, week: string) {
  return withUser(u.id, async (tx) => {
    const unit = await getUnit(tx, unitId);
    const [ok] = await tx<{ read: boolean; manage: boolean; override: boolean }[]>`select app.has_perm('planning.read', ${unitId}) "read", app.has_perm('planning.manage', ${unitId}) manage, app.has_perm('planning.override', ${unitId}) override`;
    if (!ok!.read) throw new DomainError("forbidden");
    const from = zoned(week, "00:00", unit.timezone), to = zoned(addDays(week, 7), "00:00", unit.timezone);
    const shifts = await tx<Shift[]>`${shiftCols(tx)} join org_units root on root.id = ${unitId} where o.path <@ root.path and s.starts_at >= ${from} and s.starts_at < ${to} order by s.starts_at`;
    const [count] = await tx<{ n: number }[]>`select count(*)::int n from employees e join org_units o on o.id = e.org_unit_id join org_units root on root.id = ${unitId} where o.path <@ root.path and e.status = 'active'`;
    // people of the unit, plus anyone from elsewhere already planned here
    const people = await tx<{ id: string; name: string; job_title: string; job_family: string; status: string }[]>`
      select e.id, e.first_name || ' ' || e.last_name "name", e.job_title, e.job_family, e.status from employees e join org_units o on o.id = e.org_unit_id join org_units root on root.id = ${unitId}
      where (o.path <@ root.path and e.status = 'active') or e.id = any(${shifts.flatMap((s) => (s.employee_id ? [s.employee_id] : []))}::uuid[]) order by e.last_name, e.first_name limit 150`;
    const rules = await rulesFor(tx, unit.country);
    const data = await ruleData(tx, people.map((p) => p.id), week, unit.timezone);
    const violations = new Map<string, Violation[]>();
    for (const p of people) { const d = data.get(p.id); if (d) violations.set(p.id, checkWeek(d.shifts, week, unit.timezone, rules, d.ctx)); }
    const absences = await tx<{ employee_id: string; start_date: string; end_date: string; status: string; leave_type: string | null }[]>`select employee_id, start_date, end_date, status, leave_type from app.absences(${week}, ${addDays(week, 6)})`;
    const holidays = await tx<{ day: string; name: string }[]>`select day, name from public_holidays where country = ${unit.country} and day between ${week} and ${addDays(week, 6)}`;
    const requests = await tx<{ id: string; reason: string; name: string; shift_id: string; starts_at: Date; ends_at: Date }[]>`
      select r.id, r.reason, e.first_name || ' ' || e.last_name "name", r.shift_id, s.starts_at, s.ends_at from shift_requests r join shifts s on s.id = r.shift_id join employees e on e.id = r.employee_id
      join org_units o on o.id = s.org_unit_id join org_units root on root.id = ${unitId} where r.status = 'pending' and o.path <@ root.path order by s.starts_at`;
    return { unit, shifts, people, violations, absences, holidays, requests, rules, can: ok!, truncated: count!.n > 150 };
  });
}

export type ShiftInput = { id: string | null; unitId: string; employeeId: string | null; jobFamily: string | null; date: string; start: string; end: string; breakMinutes: number; note: string | null };
export async function saveShift(u: CurrentUser, i: ShiftInput) {
  return withUser(u.id, async (tx) => {
    const unit = await getUnit(tx, i.unitId);
    const { startsAt, endsAt } = shiftInterval(i.date, i.start, i.end, unit.timezone);
    if (i.employeeId) {
      const [e] = await tx`select 1 from employees where id = ${i.employeeId} and status = 'active'`; // RLS: only people the planner may see
      if (!e) throw new DomainError("not_active");
    }
    let before: { employee_id: string | null; status: string } | undefined;
    let id = i.id;
    if (id) {
      [before] = await tx<{ employee_id: string | null; status: string }[]>`select employee_id, status from shifts where id = ${id} for update`;
      if (!before) throw new DomainError("not_found");
      await tx`update shifts set org_unit_id = ${i.unitId}, employee_id = ${i.employeeId}, job_family = ${i.jobFamily}, starts_at = ${startsAt}, ends_at = ${endsAt}, break_minutes = ${i.breakMinutes}, note = ${i.note} where id = ${id}`;
    } else {
      [{ id }] = await tx<{ id: string }[]>`insert into shifts (org_unit_id, employee_id, job_family, starts_at, ends_at, break_minutes, note, created_by) values (${i.unitId}, ${i.employeeId}, ${i.jobFamily}, ${startsAt}, ${endsAt}, ${i.breakMinutes}, ${i.note}, ${u.id}) returning id` as unknown as [{ id: string }];
    }
    if (before?.status === "published") {
      if (i.employeeId) await assertPublishable(tx, unit, i.employeeId, weekStart(i.date), id!);
      await elevated(tx, async (s) => {
        const p = { date: i.date, start: i.start, end: i.end };
        if (before!.employee_id && before!.employee_id !== i.employeeId) await notify(s, await userOf(s, before!.employee_id), "shift_removed", p, "/planning");
        if (i.employeeId) await notify(s, await userOf(s, i.employeeId), before!.employee_id === i.employeeId ? "shift_changed" : "shift_assigned", p, `/planning?date=${i.date}`);
      });
    }
    return id!;
  });
}
/** A published shift is already binding: it can never be moved into a blocking rule breach. */
async function assertPublishable(tx: Tx, unit: Unit, employeeId: string, week: string, shiftId: string) {
  const d = (await ruleData(tx, [employeeId], week, unit.timezone)).get(employeeId)!;
  const v = checkWeek(d.shifts, week, unit.timezone, await rulesFor(tx, unit.country), d.ctx);
  if (v.some((x) => x.severity === "blocking" && x.shiftIds.includes(shiftId))) throw new DomainError("rules_blocking_published");
}
export async function deleteShift(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [s] = await tx<{ employee_id: string | null; status: string; starts_at: Date; ends_at: Date; timezone: string }[]>`select s.employee_id, s.status, s.starts_at, s.ends_at, o.timezone from shifts s join org_units o on o.id = s.org_unit_id where s.id = ${id}`;
    const r = await tx`delete from shifts where id = ${id}`;
    if (!s || r.count !== 1) throw new DomainError("not_found");
    if (s.status === "published" && s.employee_id) await elevated(tx, async (x) => notify(x, await userOf(x, s.employee_id!), "shift_removed", { date: localDate(s.starts_at, s.timezone), start: localTime(s.starts_at, s.timezone), end: localTime(s.ends_at, s.timezone) }, "/planning"));
  });
}
/** Copies a week to the next one as drafts, in local time (safe across clock changes). Conflicting shifts are skipped. */
export async function copyWeek(u: CurrentUser, unitId: string, week: string) {
  return withUser(u.id, async (tx) => {
    const unit = await getUnit(tx, unitId);
    const src = await tx<Shift[]>`${shiftCols(tx)} join org_units root on root.id = ${unitId} where o.path <@ root.path and s.starts_at >= ${zoned(week, "00:00", unit.timezone)} and s.starts_at < ${zoned(addDays(week, 7), "00:00", unit.timezone)}`;
    let copied = 0;
    for (const s of src) {
      const { startsAt, endsAt } = shiftInterval(addDays(localDate(s.starts_at, s.timezone), 7), localTime(s.starts_at, s.timezone), localTime(s.ends_at, s.timezone), s.timezone);
      const r = await tx`insert into shifts (org_unit_id, employee_id, job_family, starts_at, ends_at, break_minutes, note, created_by)
        select ${s.org_unit_id}, ${s.employee_id}::uuid, ${s.job_family}, ${startsAt}, ${endsAt}, ${s.break_minutes}, ${s.note}, ${u.id}
        where not exists (select 1 from shifts x where x.org_unit_id = ${s.org_unit_id} and x.employee_id is not distinct from ${s.employee_id}::uuid and x.starts_at = ${startsAt} and x.ends_at = ${endsAt} and x.employee_id is not null)
          and (${s.employee_id}::uuid is null or exists (select 1 from employees e where e.id = ${s.employee_id}::uuid and e.status = 'active')) on conflict do nothing`;
      copied += r.count;
    }
    return { copied, skipped: src.length - copied };
  });
}

/**
 * Publication is the human validation step. Blocking alerts stop it, unless a holder of `planning.override`
 * gives a written justification, which is kept with the exact list of alerts.
 */
export async function publishWeek(u: CurrentUser, unitId: string, week: string, justification: string | null) {
  return withUser(u.id, async (tx) => {
    const unit = await getUnit(tx, unitId);
    const [ok] = await tx<{ m: boolean; o: boolean }[]>`select app.has_perm('planning.manage', ${unitId}) m, app.has_perm('planning.override', ${unitId}) o`;
    if (!ok!.m) throw new DomainError("forbidden");
    const from = zoned(week, "00:00", unit.timezone), to = zoned(addDays(week, 7), "00:00", unit.timezone);
    const drafts = await tx<{ id: string; employee_id: string | null }[]>`select s.id, s.employee_id from shifts s join org_units o on o.id = s.org_unit_id join org_units root on root.id = ${unitId}
      where o.path <@ root.path and s.status = 'draft' and s.starts_at >= ${from} and s.starts_at < ${to} for update of s`;
    if (!drafts.length) throw new DomainError("nothing_to_publish");
    const people = [...new Set(drafts.flatMap((d) => (d.employee_id ? [d.employee_id] : [])))];
    const rules = await rulesFor(tx, unit.country);
    const data = await ruleData(tx, people, week, unit.timezone);
    const blocking = people.flatMap((p) => checkWeek(data.get(p)!.shifts, week, unit.timezone, rules, data.get(p)!.ctx).filter((v) => v.severity === "blocking").map((v) => ({ employeeId: p, code: v.code, date: v.date, value: v.value ?? null, limit: v.limit ?? null })));
    if (blocking.length) {
      if (!justification || justification.trim().length < 10) throw new DomainError("rules_blocking");
      if (!ok!.o) throw new DomainError("override_forbidden");
      if (blocking.some((b) => b.code === "on_leave" || b.code === "not_employed")) throw new DomainError("override_impossible");
      await tx`insert into planning_overrides (org_unit_id, week_start, justification, violations, actor_id) values (${unitId}, ${week}, ${justification.trim()}, ${tx.json(blocking)}, ${u.id})`;
    }
    await tx`update shifts set status = 'published', published_at = now() where id = any(${drafts.map((d) => d.id)}::uuid[])`;
    await tx`select app.audit('planning.publish', 'org_unit', ${unitId}, ${unitId}, ${tx.json({ week, shifts: drafts.length, overridden: blocking.length })})`;
    await elevated(tx, async (s) => { for (const p of people) await notify(s, await userOf(s, p), "planning_published", { week }, `/planning?date=${week}`); });
    return { published: drafts.length, overridden: blocking.length };
  });
}

export type Candidate = { id: string; name: string; job_title: string; weekMinutes: number; warnings: Violation[] };
/** Ranks who could take a shift: right job, employed, not away, all rest rules respected; least-loaded first. Explainable, no scoring of people. */
async function rank(tx: Tx, shift: Shift, unitId: string): Promise<Candidate[]> {
  const unit = await getUnit(tx, shift.org_unit_id);
  const day = localDate(shift.starts_at, unit.timezone), week = weekStart(day);
  const people = await tx<{ id: string; name: string; job_title: string }[]>`select e.id, e.first_name || ' ' || e.last_name "name", e.job_title from employees e join org_units o on o.id = e.org_unit_id join org_units root on root.id = ${unitId}
    where o.path <@ root.path and e.status = 'active' and ${shift.job_family ? tx`e.job_family = ${shift.job_family}` : tx`e.job_family <> 'management'`} order by e.last_name limit 300`;
  const rules = await rulesFor(tx, unit.country);
  const data = await ruleData(tx, people.map((p) => p.id), week, unit.timezone);
  const probe: RuleShift = { id: shift.id, startsAt: shift.starts_at, endsAt: shift.ends_at, breakMinutes: shift.break_minutes };
  return people.flatMap((p) => {
    const d = data.get(p.id)!;
    const others = d.shifts.filter((s) => s.id !== shift.id);
    if (others.some((s) => s.startsAt < probe.endsAt && s.endsAt > probe.startsAt)) return [];
    const v = checkWeek([...others, probe], week, unit.timezone, rules, d.ctx).filter((x) => x.severity === "blocking" || x.code === "overtime" || x.shiftIds.includes(shift.id));
    if (v.some((x) => x.severity === "blocking" || x.code === "unavailable")) return [];
    const weekMinutes = others.filter((s) => weekStart(localDate(s.startsAt, unit.timezone)) === week).reduce((n, s) => n + (s.endsAt.getTime() - s.startsAt.getTime()) / 60_000 - s.breakMinutes, 0);
    return [{ ...p, weekMinutes, warnings: v }];
  }).sort((a, b) => a.warnings.length - b.warnings.length || a.weekMinutes - b.weekMinutes || a.name.localeCompare(b.name));
}
export const shiftDetail = (u: CurrentUser, id: string, unitId: string) => withUser(u.id, async (tx) => {
  const [shift] = await tx<Shift[]>`${shiftCols(tx)} where s.id = ${id}`;
  if (!shift) return null;
  const log = await tx<{ op: string; at: Date }[]>`select l.op, l.at from shift_log l where l.shift_id = ${id} order by l.at desc limit 10`;
  return { shift, log, candidates: shift.employee_id ? [] : (await rank(tx, shift, unitId)).slice(0, 8) };
});
export async function assignShift(u: CurrentUser, id: string, employeeId: string) {
  const s = await withUser(u.id, async (tx) => (await tx<Shift[]>`${shiftCols(tx)} where s.id = ${id}`)[0]);
  if (!s) throw new DomainError("not_found");
  await saveShift(u, { id, unitId: s.org_unit_id, employeeId, jobFamily: s.job_family, date: localDate(s.starts_at, s.timezone), start: localTime(s.starts_at, s.timezone), end: localTime(s.ends_at, s.timezone), breakMinutes: s.break_minutes, note: s.note });
}
/** Proposes one person for every open DRAFT shift of the week. Only fills drafts: a manager still reviews and publishes. */
export async function proposeWeek(u: CurrentUser, unitId: string, week: string) {
  return withUser(u.id, async (tx) => {
    const unit = await getUnit(tx, unitId);
    const [ok] = await tx<{ m: boolean }[]>`select app.has_perm('planning.manage', ${unitId}) m`;
    if (!ok!.m) throw new DomainError("forbidden");
    const open = await tx<Shift[]>`${shiftCols(tx)} join org_units root on root.id = ${unitId} where o.path <@ root.path and s.employee_id is null and s.status = 'draft'
      and s.starts_at >= ${zoned(week, "00:00", unit.timezone)} and s.starts_at < ${zoned(addDays(week, 7), "00:00", unit.timezone)} order by s.starts_at limit 100`;
    let filled = 0;
    for (const s of open) {
      const best = (await rank(tx, s, unitId)).find((c) => c.warnings.length === 0); // never proposes overtime by itself
      if (best) { await tx`update shifts set employee_id = ${best.id} where id = ${s.id}`; filled++; }
    }
    return { filled, open: open.length - filled };
  });
}

// ------------------------------------------------------------------ employee side
export async function requestReplacement(u: CurrentUser, shiftId: string, reason: string) {
  await withUser(u.id, async (tx) => {
    const [s] = await tx<{ org_unit_id: string; starts_at: Date }[]>`select org_unit_id, starts_at from shifts where id = ${shiftId} and employee_id = app.eid()`;
    if (!s) throw new DomainError("not_found");
    if (s.starts_at < new Date()) throw new DomainError("already_started");
    await tx`insert into shift_requests (shift_id, employee_id, org_unit_id, reason) values (${shiftId}, ${u.employeeId}, ${s.org_unit_id}, ${reason})`;
    await elevated(tx, async (x) => { for (const m of await approversOf(x, u.employeeId!, "planning.manage")) await notify(x, m, "replacement_requested", { name: `${u.firstName} ${u.lastName}`, date: localDate(s.starts_at, u.timezone) }, `/manage/planning?unit=${s.org_unit_id}&week=${weekStart(localDate(s.starts_at, u.timezone))}`); });
  });
}
export async function decideReplacement(u: CurrentUser, id: string, approve: boolean) {
  await withUser(u.id, async (tx) => {
    const [r] = await tx<{ shift_id: string; employee_id: string }[]>`update shift_requests set status = ${approve ? "approved" : "rejected"}, decided_by = ${u.id}, decided_at = now() where id = ${id} and status = 'pending' returning shift_id, employee_id`;
    if (!r) throw new DomainError("not_found");
    if (approve) await tx`update shifts set employee_id = null where id = ${r.shift_id} and employee_id = ${r.employee_id}`; // becomes an open shift to reassign
    await elevated(tx, async (x) => notify(x, await userOf(x, r.employee_id), approve ? "replacement_approved" : "replacement_rejected", {}, "/planning"));
  });
}
export const myUnavailabilities = (u: CurrentUser) => withUser(u.id, (tx) => tx<{ id: string; start_date: string; end_date: string; note: string | null }[]>`select id, start_date, end_date, note from unavailabilities where employee_id = app.eid() and end_date >= ${today(u.timezone)} order by start_date`);
export const addUnavailability = (u: CurrentUser, start: string, end: string, note: string | null) => withUser(u.id, async (tx) => { await tx`insert into unavailabilities (employee_id, start_date, end_date, note) values (${u.employeeId}, ${start}, ${end}, ${note})`; });
export const removeUnavailability = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => { await tx`delete from unavailabilities where id = ${id} and employee_id = app.eid()`; });
