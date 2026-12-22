import "server-only";
import { asSystem, elevated, sql, withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { hashPassword, sha256, verifyPassword } from "./crypto";
import { approversOf, notify, userOf } from "./notify";
import { rateLimit } from "./rate-limit";
import { addDays, shiftInterval, today, weekStart, zoned } from "@/lib/time";

export type Punch = "in" | "out" | "break_start" | "break_end";
export type ClockState = { state: "off" | "working" | "break"; since: Date | null; startedAt: Date | null };
export async function clockState(u: CurrentUser): Promise<ClockState> {
  return withUser(u.id, async (tx) => {
    const [s] = await tx<{ started_at: Date; b: Date | null }[]>`select s.started_at, (select started_at from work_breaks b where b.session_id = s.id and b.ended_at is null) b
      from work_sessions s where s.employee_id = app.eid() and s.status = 'open' and s.started_at > now() - interval '16 hours'`;
    return s ? { state: s.b ? "break" : "working", since: s.b ?? s.started_at, startedAt: s.started_at } : { state: "off", since: null, startedAt: null };
  });
}
export const punch = (u: CurrentUser, kind: Punch, source: "web" | "mobile") => withUser(u.id, async (tx) => (await tx<{ s: string }[]>`select app.punch(${kind}, ${source}) s`)[0]!.s);

export type Session = { id: string; employee_id: string; work_date: string; started_at: Date; ended_at: Date | null; status: "open" | "closed" | "incomplete"; source: string; minutes: number | null; break_minutes: number; timezone: string };
const sessions = (tx: Tx) => tx`select s.id, s.employee_id, s.work_date, s.started_at, s.ended_at, s.status, s.source, app.session_minutes(s.id) minutes, o.timezone,
  coalesce((select sum(floor(extract(epoch from (coalesce(b.ended_at, s.ended_at, now()) - b.started_at)) / 60))::int from work_breaks b where b.session_id = s.id), 0)::int break_minutes
  from work_sessions s join org_units o on o.id = s.org_unit_id`;

/** One person's week: sessions, planned minutes, corrections, approval. RLS decides whether the reader may see it. */
export async function employeeWeek(u: CurrentUser, employeeId: string, week: string) {
  return withUser(u.id, async (tx) => ({
    sessions: await tx<Session[]>`${sessions(tx)} where s.employee_id = ${employeeId} and s.status <> 'superseded' and s.work_date between ${week} and ${addDays(week, 6)} order by s.started_at`,
    corrections: await tx<{ id: string; session_id: string | null; started_at: Date; ended_at: Date; break_minutes: number; reason: string; status: string }[]>`
      select id, session_id, started_at, ended_at, break_minutes, reason, status from time_corrections where employee_id = ${employeeId} and started_at >= ${week}::date - 1 and started_at < ${week}::date + 8 order by created_at desc`,
    planned: await plannedMinutes(tx, [employeeId], week, u.timezone).then((m) => m.get(employeeId) ?? 0),
    approved: (await tx<{ approved_at: Date; worked_minutes: number }[]>`select approved_at, worked_minutes from timesheets where employee_id = ${employeeId} and week_start = ${week}`)[0] ?? null,
  }));
}
async function plannedMinutes(tx: Tx, ids: string[], week: string, tz: string) {
  const rows = await tx<{ employee_id: string; m: number }[]>`select employee_id, sum(extract(epoch from (ends_at - starts_at)) / 60 - break_minutes)::int m from shifts
    where employee_id = any(${ids}::uuid[]) and status = 'published' and starts_at >= ${zoned(week, "00:00", tz)} and starts_at < ${zoned(addDays(week, 7), "00:00", tz)} group by 1`;
  return new Map(rows.map((r) => [r.employee_id, r.m]));
}

export type Anomaly = "incomplete" | "long_day" | "no_shift" | "missing_punch" | "no_break";
export async function teamWeek(u: CurrentUser, unitId: string, week: string) {
  return withUser(u.id, async (tx) => {
    const [ok] = await tx<{ r: boolean; v: boolean; x: boolean; tz: string; name: string }[]>`select app.has_perm('time.read', id) r, app.has_perm('time.validate', id) v, app.has_perm('time.export', id) x, timezone tz, name from org_units where id = ${unitId}`;
    if (!ok?.r) throw new DomainError("forbidden");
    const people = await tx<{ id: string; name: string; employee_number: string }[]>`select e.id, e.first_name || ' ' || e.last_name "name", e.employee_number from employees e join org_units o on o.id = e.org_unit_id join org_units r on r.id = ${unitId}
      where o.path <@ r.path and e.hire_date <= ${addDays(week, 6)} and (e.status <> 'departed' or e.end_date >= ${week}) order by e.last_name, e.first_name limit 300`;
    const ids = people.map((p) => p.id);
    const rows = await tx<Session[]>`${sessions(tx)} where s.employee_id = any(${ids}::uuid[]) and s.status <> 'superseded' and s.work_date between ${week} and ${addDays(week, 6)} order by s.started_at`;
    const planned = await plannedMinutes(tx, ids, week, ok.tz);
    const shiftDays = await tx<{ employee_id: string; d: string }[]>`select employee_id, (starts_at at time zone ${ok.tz})::date d from shifts where employee_id = any(${ids}::uuid[]) and status = 'published' and starts_at >= ${zoned(week, "00:00", ok.tz)} and starts_at < ${zoned(addDays(week, 7), "00:00", ok.tz)} and ends_at < now()`;
    const allDays = await tx<{ employee_id: string; d: string }[]>`select employee_id, (starts_at at time zone ${ok.tz})::date d from shifts where employee_id = any(${ids}::uuid[]) and status = 'published' and starts_at >= ${zoned(week, "00:00", ok.tz)} and starts_at < ${zoned(addDays(week, 7), "00:00", ok.tz)}`;
    const approved = await tx<{ employee_id: string; worked_minutes: number }[]>`select employee_id, worked_minutes from timesheets where employee_id = any(${ids}::uuid[]) and week_start = ${week}`;
    const corrections = await tx<{ id: string; employee_id: string; name: string; session_id: string | null; started_at: Date; ended_at: Date; break_minutes: number; reason: string; old_start: Date | null; old_end: Date | null }[]>`
      select c.id, c.employee_id, e.first_name || ' ' || e.last_name "name", c.session_id, c.started_at, c.ended_at, c.break_minutes, c.reason, s.started_at old_start, s.ended_at old_end
      from time_corrections c join employees e on e.id = c.employee_id left join work_sessions s on s.id = c.session_id join org_units o on o.id = c.org_unit_id join org_units r on r.id = ${unitId} where c.status = 'pending' and o.path <@ r.path order by c.created_at`;
    const [rule] = await tx<{ max_daily_minutes: number; break_after_minutes: number; min_break_minutes: number }[]>`select max_daily_minutes, break_after_minutes, min_break_minutes from labor_rules where country = (select country from org_units where id = ${unitId})`;
    const planSet = new Set(allDays.map((d) => d.employee_id + d.d));
    return {
      unit: ok.name, timezone: ok.tz, canValidate: ok.v, canExport: ok.x, corrections,
      rows: people.map((p) => {
        const mine = rows.filter((r) => r.employee_id === p.id);
        const anomalies: { kind: Anomaly; date: string }[] = [];
        const byDay = new Map<string, number>();
        for (const s of mine) {
          byDay.set(s.work_date, (byDay.get(s.work_date) ?? 0) + (s.minutes ?? 0));
          if (s.status === "incomplete") anomalies.push({ kind: "incomplete", date: s.work_date });
          if (!planSet.has(p.id + s.work_date)) anomalies.push({ kind: "no_shift", date: s.work_date });
          if (rule && s.minutes !== null && s.minutes + s.break_minutes > rule.break_after_minutes && s.break_minutes < rule.min_break_minutes) anomalies.push({ kind: "no_break", date: s.work_date });
        }
        for (const [d, m] of byDay) if (rule && m > rule.max_daily_minutes) anomalies.push({ kind: "long_day", date: d });
        for (const d of shiftDays) if (d.employee_id === p.id && !byDay.has(d.d)) anomalies.push({ kind: "missing_punch", date: d.d });
        return { ...p, worked: mine.reduce((n, s) => n + (s.minutes ?? 0), 0), planned: planned.get(p.id) ?? 0, open: mine.some((s) => s.status === "open"), anomalies, approved: approved.find((a) => a.employee_id === p.id)?.worked_minutes ?? null, isMe: p.id === u.employeeId };
      }),
    };
  });
}

export async function requestCorrection(u: CurrentUser, i: { sessionId: string | null; date: string; start: string; end: string; breakMinutes: number; reason: string }) {
  const { startsAt, endsAt } = shiftInterval(i.date, i.start, i.end, u.timezone);
  if (endsAt > new Date()) throw new DomainError("in_future");
  await withUser(u.id, async (tx) => {
    const [locked] = await tx`select 1 from timesheets where employee_id = app.eid() and week_start = ${weekStart(i.date)}`;
    if (locked) throw new DomainError("week_approved");
    if (i.sessionId) {
      const [s] = await tx<{ status: string }[]>`select status from work_sessions where id = ${i.sessionId} and employee_id = app.eid()`;
      if (!s || s.status === "superseded") throw new DomainError("not_found");
      if (s.status === "open") throw new DomainError("session_open");
    }
    await tx`insert into time_corrections (employee_id, session_id, started_at, ended_at, break_minutes, reason) values (${u.employeeId}, ${i.sessionId}, ${startsAt}, ${endsAt}, ${i.breakMinutes}, ${i.reason})`;
    await elevated(tx, async (x) => { for (const m of await approversOf(x, u.employeeId!, "time.validate")) await notify(x, m, "correction_requested", { name: `${u.firstName} ${u.lastName}`, date: i.date }, `/manage/time?week=${weekStart(i.date)}`); });
  });
}
/** An approved correction never overwrites: the old session is kept as "superseded" and a new one is created. */
export async function decideCorrection(u: CurrentUser, id: string, approve: boolean) {
  await withUser(u.id, async (tx) => {
    const [c] = await tx<{ employee_id: string; session_id: string | null; started_at: Date; ended_at: Date; break_minutes: number; org_unit_id: string }[]>`
      update time_corrections set status = ${approve ? "approved" : "rejected"}, decided_by = ${u.id}, decided_at = now() where id = ${id} and status = 'pending' returning *`;
    if (!c) throw new DomainError("not_found");
    if (approve) {
      const [d] = await tx<{ d: string }[]>`select (${c.started_at}::timestamptz at time zone timezone)::date d from org_units where id = ${c.org_unit_id}`;
      if ((await tx`select 1 from timesheets where employee_id = ${c.employee_id} and week_start = ${weekStart(d!.d)}`).length) throw new DomainError("week_approved");
      if (c.session_id) await tx`update work_sessions set status = 'superseded' where id = ${c.session_id} and status in ('closed','incomplete')`;
      const [clash] = await tx`select 1 from work_sessions where employee_id = ${c.employee_id} and status in ('open','closed') and started_at < ${c.ended_at} and coalesce(ended_at, now()) > ${c.started_at}`;
      if (clash) throw new DomainError("time_overlap");
      const [s] = await tx<{ id: string }[]>`insert into work_sessions (employee_id, org_unit_id, work_date, started_at, ended_at, status, source) values (${c.employee_id}, ${c.org_unit_id}, ${d!.d}, ${c.started_at}, ${c.ended_at}, 'closed', 'correction') returning id`;
      if (c.break_minutes) await tx`insert into work_breaks (session_id, started_at, ended_at) values (${s!.id}, ${c.started_at}, ${new Date(c.started_at.getTime() + c.break_minutes * 60_000)})`;
    }
    await tx`select app.audit(${approve ? "time.correction_approve" : "time.correction_reject"}, 'employee', ${c.employee_id}, ${c.org_unit_id}, ${tx.json({ correction: id })})`;
    await elevated(tx, async (x) => notify(x, await userOf(x, c.employee_id), approve ? "correction_approved" : "correction_rejected", {}, "/clock"));
  });
}
export async function approveWeek(u: CurrentUser, employeeId: string, week: string) {
  await withUser(u.id, async (tx) => {
    const [e] = await tx<{ timezone: string; org_unit_id: string }[]>`select o.timezone, e.org_unit_id from employees e join org_units o on o.id = e.org_unit_id where e.id = ${employeeId}`;
    if (!e) throw new DomainError("not_found");
    if (weekStart(week) !== week || addDays(week, 6) >= today(e.timezone)) throw new DomainError("week_not_over");
    const [bad] = await tx`select 1 from work_sessions where employee_id = ${employeeId} and work_date between ${week} and ${addDays(week, 6)} and status in ('open','incomplete')
      union all select 1 from time_corrections c join org_units o on o.id = c.org_unit_id where c.employee_id = ${employeeId} and c.status = 'pending' and (c.started_at at time zone o.timezone)::date between ${week} and ${addDays(week, 6)}`;
    if (bad) throw new DomainError("week_incomplete");
    const [w] = await tx<{ m: number }[]>`select coalesce(sum(app.session_minutes(id)), 0)::int m from work_sessions where employee_id = ${employeeId} and status = 'closed' and work_date between ${week} and ${addDays(week, 6)}`;
    const planned = (await plannedMinutes(tx, [employeeId], week, e.timezone)).get(employeeId) ?? 0;
    await tx`insert into timesheets (employee_id, week_start, org_unit_id, worked_minutes, planned_minutes, approved_by) values (${employeeId}, ${week}, ${e.org_unit_id}, ${w!.m}, ${planned}, ${u.id})`;
    await tx`select app.audit('time.approve', 'employee', ${employeeId}, ${e.org_unit_id}, ${tx.json({ week, worked: w!.m })})`;
    await elevated(tx, async (x) => notify(x, await userOf(x, employeeId), "timesheet_approved", { week }, `/clock?week=${week}`));
  });
}
export async function reopenWeek(u: CurrentUser, employeeId: string, week: string) {
  await withUser(u.id, async (tx) => {
    const [r] = await tx<{ org_unit_id: string }[]>`delete from timesheets where employee_id = ${employeeId} and week_start = ${week} returning org_unit_id`;
    if (!r) throw new DomainError("not_found");
    await tx`select app.audit('time.reopen', 'employee', ${employeeId}, ${r.org_unit_id}, ${tx.json({ week })})`;
  });
}
/** Payroll variables: one line per person and week. Unapproved weeks are exported but clearly marked. */
export async function exportTime(u: CurrentUser, unitId: string, from: string, to: string) {
  return withUser(u.id, async (tx) => {
    const [ok] = await tx<{ x: boolean }[]>`select app.has_perm('time.export', ${unitId}) x`;
    if (!ok!.x) throw new DomainError("forbidden");
    const rows = await tx<{ employee_number: string; last_name: string; first_name: string; unit: string; week: string; worked: number; contract: number | null; approved: boolean }[]>`
      select e.employee_number, e.last_name, e.first_name, o.name unit, x.week, x.worked, (select c.weekly_minutes from contracts c where c.employee_id = e.id and c.start_date <= x.week + 6 order by c.start_date desc, c.created_at desc limit 1) contract,
        exists(select 1 from timesheets t where t.employee_id = e.id and t.week_start = x.week) approved
      from (select s.employee_id, date_trunc('week', s.work_date)::date week, sum(app.session_minutes(s.id))::int worked from work_sessions s where s.status = 'closed' and s.work_date between ${from} and ${to} group by 1, 2) x
      join employees e on e.id = x.employee_id join org_units o on o.id = e.org_unit_id join org_units r on r.id = ${unitId} where o.path <@ r.path and e.org_unit_id = any((select app.perm_units('time.export'))::uuid[]) order by e.last_name, e.first_name, x.week`;
    await tx`select app.audit('time.export', 'org_unit', ${unitId}, ${unitId}, ${tx.json({ from, to, rows: rows.length })})`;
    return rows;
  });
}

// ------------------------------------------------------------------ kiosk (shared terminal)
export async function setPin(u: CurrentUser, pin: string) {
  if (!u.employeeId || !/^\d{6}$/.test(pin) || new Set(pin).size < 3 || "01234567890 09876543210".includes(pin)) throw new DomainError("weak_pin");
  await sql`insert into employee_pins (employee_id, pin_hash) values (${u.employeeId}, ${await hashPassword(pin)}) on conflict (employee_id) do update set pin_hash = excluded.pin_hash, updated_at = now()`;
}
export async function authenticateKiosk(key: string | null | undefined) {
  if (!key || key.length > 100) return null;
  const [k] = await sql<{ id: string; name: string; org_unit_id: string }[]>`update kiosks set last_seen_at = now() where key_hash = ${sha256(key)} and revoked_at is null returning id, name, org_unit_id`;
  return k ?? null;
}
export async function kioskPunch(kiosk: { id: string; org_unit_id: string }, employeeNumber: string, pin: string, kind: Punch) {
  const number = employeeNumber.trim().toUpperCase();
  const full = /^\d{1,6}$/.test(number) ? `RT-${number.padStart(6, "0")}` : number;
  if (!(await rateLimit(`kiosk:${kiosk.id}`, 60, 60)) || !(await rateLimit(`pin:${full}`, 8, 900))) throw new DomainError("rate_limited");
  // the terminal only serves people of its own establishment (its unit and below)
  const [e] = await sql<{ id: string; first_name: string; pin_hash: string | null }[]>`select e.id, e.first_name, p.pin_hash from employees e left join employee_pins p on p.employee_id = e.id
    join org_units o on o.id = e.org_unit_id join org_units k on k.id = ${kiosk.org_unit_id} where e.employee_number = ${full} and e.status = 'active' and o.path <@ k.path`;
  if (!(await verifyPassword(pin, e?.pin_hash ?? null)) || !e) throw new DomainError("bad_pin");
  const state = await asSystem(async (tx) => (await tx<{ s: string }[]>`select app.punch_for(${e.id}, ${kind}, 'kiosk', ${kiosk.id}) s`)[0]!.s);
  await sql`delete from rate_limits where key = ${`pin:${full}`}`;
  return { firstName: e.first_name, state };
}
