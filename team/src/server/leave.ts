import "server-only";
import { elevated, withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { approversOf, notify, userOf } from "./notify";
import { leaveDays } from "@/lib/leave";
import { addDays, monthStart, today, zoned } from "@/lib/time";

export type LeaveRow = { id: string; employee_id: string; name: string; leave_type: string; start_date: string; end_date: string; half_day: boolean; days: string; note: string | null; steps: string[]; step: number; status: string; created_at: Date };
const cols = (tx: Tx) => tx`select l.id, l.employee_id, coalesce(e.first_name || ' ' || e.last_name, '') "name", l.leave_type, l.start_date, l.end_date, l.half_day, l.days, l.note, l.steps, l.step, l.status, l.created_at from leave_requests l left join employees e on e.id = l.employee_id`;
const PERM: Record<string, string> = { manager: "leave.approve", hr: "leave.hr" };

/** The policy set on the closest unit above the employee applies (country, subsidiary, site…). */
async function policyFor(tx: Tx, unitId: string, type: string) {
  const [t] = await tx<{ uses_balance: boolean; is_confidential: boolean }[]>`select uses_balance, is_confidential from leave_types where key = ${type}`;
  if (!t) throw new DomainError("invalid");
  const [p] = await tx<{ steps: string[]; day_count: "mon_fri" | "mon_sat" }[]>`select p.steps, p.day_count from leave_policies p join org_units a on a.id = p.org_unit_id join org_units u on u.path <@ a.path where u.id = ${unitId} and p.leave_type = ${type} order by nlevel(a.path) desc limit 1`;
  // a confidential reason never goes through a manager, whatever the configuration says
  return { ...t, steps: t.is_confidential ? ["hr"] : p?.steps ?? ["manager"], dayCount: p?.day_count ?? ("mon_fri" as const) };
}
export type Balance = { leave_type: string; balance: number; pending: number; available: number };
async function balancesTx(tx: Tx, employeeId: string): Promise<Balance[]> {
  const rows = await tx<{ leave_type: string; balance: number; pending: number }[]>`select t.key leave_type, coalesce((select sum(delta) from leave_ledger l where l.employee_id = ${employeeId} and l.leave_type = t.key), 0)::float8 balance,
    coalesce((select sum(days) from leave_requests r where r.employee_id = ${employeeId} and r.leave_type = t.key and r.status = 'pending'), 0)::float8 pending from leave_types t where t.uses_balance order by t.position`;
  return rows.map((r) => ({ ...r, available: r.balance - r.pending }));
}
export const balances = (u: CurrentUser, employeeId: string) => withUser(u.id, (tx) => balancesTx(tx, employeeId));
export const myLeave = (u: CurrentUser) => withUser(u.id, async (tx) => ({
  requests: await tx<LeaveRow[]>`${cols(tx)} where l.employee_id = app.eid() order by l.start_date desc limit 100`,
  decisions: await tx<{ request_id: string; decision: string; comment: string | null }[]>`select d.request_id, d.decision, d.comment from leave_decisions d join leave_requests l on l.id = d.request_id where l.employee_id = app.eid() and d.comment is not null`,
  types: await tx<{ key: string; uses_balance: boolean; is_confidential: boolean }[]>`select key, uses_balance, is_confidential from leave_types order by position`,
}));
export const employeeLeave = (u: CurrentUser, id: string) => withUser(u.id, (tx) => tx<LeaveRow[]>`${cols(tx)} where l.employee_id = ${id} order by l.start_date desc limit 50`);

export async function requestLeave(u: CurrentUser, i: { type: string; start: string; end: string; halfDay: boolean; note: string | null }) {
  if (!u.employeeId || !u.unitId) throw new DomainError("not_active");
  return withUser(u.id, async (tx) => {
    const p = await policyFor(tx, u.unitId!, i.type);
    if (i.end < i.start) throw new DomainError("invalid_date");
    if (!p.is_confidential && i.start < today(u.timezone)) throw new DomainError("in_past"); // sickness can be declared afterwards
    const hol = await tx<{ day: string }[]>`select day from public_holidays where country = (select country from org_units where id = ${u.unitId}) and day between ${i.start} and ${i.end}`;
    const days = leaveDays(i.start, i.end, p.dayCount, new Set(hol.map((h) => h.day)), i.halfDay);
    if (days === 0) throw new DomainError("no_working_day");
    // serialise the balance check per employee: two simultaneous requests cannot spend the same days
    await tx`select pg_advisory_xact_lock(hashtextextended(${"leave:" + u.employeeId}, 0))`;
    if (p.uses_balance && (await balancesTx(tx, u.employeeId!)).find((b) => b.leave_type === i.type)!.available < days) throw new DomainError("insufficient_balance");
    const [r] = await tx<{ id: string }[]>`insert into leave_requests (employee_id, leave_type, start_date, end_date, half_day, days, note, steps) values (${u.employeeId}, ${i.type}, ${i.start}, ${i.end}, ${i.halfDay}, ${days}, ${i.note}, ${p.steps}) returning id`;
    await elevated(tx, (s) => notifyStep(s, u.employeeId!, `${u.firstName} ${u.lastName}`, p.steps[0]!));
    return { id: r!.id, days };
  });
}
async function notifyStep(tx: Tx, employeeId: string, name: string, step: string) {
  for (const a of await approversOf(tx, employeeId, PERM[step]!)) await notify(tx, a, "leave_requested", { name }, "/manage/leave");
}
export async function cancelLeave(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const r = await tx`update leave_requests set status = 'cancelled', decided_at = now() where id = ${id} and employee_id = app.eid() and status = 'pending'`;
    if (r.count !== 1) throw new DomainError("not_cancellable");
  });
}

/** What the reader can decide now, and a masked calendar of absences. */
export async function leaveBoard(u: CurrentUser, from: string, to: string) {
  return withUser(u.id, async (tx) => ({
    pending: await tx<(LeaveRow & { conflicts: number; unit_name: string })[]>`select x.*, o.name unit_name, (select count(*)::int from shifts s where s.employee_id = x.employee_id and s.starts_at >= x.start_date and s.starts_at < x.end_date + 1) conflicts from (${cols(tx)}) x
      join leave_requests l on l.id = x.id join org_units o on o.id = l.org_unit_id where l.status = 'pending' and l.employee_id is distinct from app.eid()
        and ((l.steps[l.step + 1] = 'manager' and l.org_unit_id = any((select app.perm_units('leave.approve'))::uuid[])) or (l.steps[l.step + 1] = 'hr' and l.org_unit_id = any((select app.perm_units('leave.hr'))::uuid[]))) order by l.start_date limit 200`,
    absences: await tx<{ request_id: string; name: string; unit_name: string; start_date: string; end_date: string; status: string; leave_type: string | null }[]>`
      select a.request_id, e.first_name || ' ' || e.last_name "name", o.name unit_name, a.start_date, a.end_date, a.status, a.leave_type from app.absences(${from}, ${to}) a join employees e on e.id = a.employee_id join org_units o on o.id = a.org_unit_id
      where a.employee_id is distinct from app.eid() order by a.start_date, e.last_name limit 500`,
  }));
}
export async function decideLeave(u: CurrentUser, id: string, approve: boolean, comment: string | null) {
  await withUser(u.id, async (tx) => {
    const [l] = await tx<(LeaveRow & { org_unit_id: string })[]>`select * from leave_requests where id = ${id} and status = 'pending' for update`;
    if (!l) throw new DomainError("not_found");
    if (l.employee_id === u.employeeId) throw new DomainError("own_request");
    if (!approve && !comment) throw new DomainError("reason_required");
    const step = l.steps[l.step]!;
    const final = !approve || l.step + 1 >= l.steps.length;
    await tx`insert into leave_decisions (request_id, step, decision, comment, actor_id) values (${id}, ${step}, ${approve ? "approved" : "rejected"}, ${comment}, ${u.id})`;
    const r = await tx`update leave_requests set step = ${approve ? l.step + 1 : l.step}, status = ${!approve ? "rejected" : final ? "approved" : "pending"}, decided_at = ${final ? new Date() : null} where id = ${id} and status = 'pending'`;
    if (r.count !== 1) throw new DomainError("forbidden"); // RLS: not this person's step
    await tx`select app.audit(${approve ? "leave.approve" : "leave.reject"}, 'employee', ${l.employee_id}, ${l.org_unit_id}, ${tx.json({ request: id, step })})`;
    await elevated(tx, async (s) => {
      if (!final) {
        const [e] = await s<{ name: string }[]>`select first_name || ' ' || last_name "name" from employees where id = ${l.employee_id}`;
        return notifyStep(s, l.employee_id, e!.name, l.steps[l.step + 1]!);
      }
      const [t] = await s<{ uses_balance: boolean; timezone: string }[]>`select t.uses_balance, o.timezone from leave_types t, org_units o where t.key = ${l.leave_type} and o.id = ${l.org_unit_id}`;
      if (approve && t!.uses_balance) await s`insert into leave_ledger (employee_id, leave_type, delta, reason, request_id, actor_id) values (${l.employee_id}, ${l.leave_type}, ${-Number(l.days)}, 'leave', ${id}, ${u.id})`;
      if (approve && !l.half_day) { // planned shifts are released so that the planner sees what must be covered
        const freed = await s`update shifts set employee_id = null where employee_id = ${l.employee_id} and starts_at >= greatest(now(), ${zoned(l.start_date, "00:00", t!.timezone)}) and starts_at < ${zoned(addDays(l.end_date, 1), "00:00", t!.timezone)}`;
        if (freed.count) for (const m of await approversOf(s, l.employee_id, "planning.manage")) await notify(s, m, "shifts_to_cover", { count: freed.count, date: l.start_date }, "/manage/planning");
      }
      await notify(s, await userOf(s, l.employee_id), approve ? "leave_approved" : "leave_rejected", { start: l.start_date, end: l.end_date }, "/leave");
    });
  });
}
/** HR may cancel an approved leave; the days go back to the balance. */
export async function revokeLeave(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [l] = await tx<{ employee_id: string; org_unit_id: string; leave_type: string; days: string; start_date: string; end_date: string; ok: boolean }[]>`select *, app.has_perm('leave.hr', org_unit_id) ok from leave_requests where id = ${id} and status = 'approved'`;
    if (!l) throw new DomainError("not_found");
    if (!l.ok || l.employee_id === u.employeeId) throw new DomainError("forbidden");
    await tx`select app.audit('leave.revoke', 'employee', ${l.employee_id}, ${l.org_unit_id}, ${tx.json({ request: id })})`;
    await elevated(tx, async (s) => {
      const r = await s`update leave_requests set status = 'cancelled', decided_at = now() where id = ${id} and status = 'approved'`;
      if (r.count !== 1) throw new DomainError("not_found");
      await s`insert into leave_ledger (employee_id, leave_type, delta, reason, request_id, actor_id) select employee_id, leave_type, -delta, 'cancelled', request_id, ${u.id} from leave_ledger where request_id = ${id} and reason = 'leave'`;
      await notify(s, await userOf(s, l.employee_id), "leave_revoked", { start: l.start_date, end: l.end_date }, "/leave");
    });
  });
}
export async function adjustBalance(u: CurrentUser, employeeId: string, type: string, delta: number, reason: string) {
  await withUser(u.id, async (tx) => {
    if (employeeId === u.employeeId) throw new DomainError("own_request");
    await tx`insert into leave_ledger (employee_id, org_unit_id, leave_type, delta, reason, actor_id) select id, org_unit_id, ${type}, ${delta}, ${reason}, ${u.id} from employees where id = ${employeeId}`;
    await tx`select app.audit('leave.adjust', 'employee', ${employeeId}, (select org_unit_id from employees where id = ${employeeId}), ${tx.json({ type, delta, reason })})`;
  });
}
export const listPolicies = (u: CurrentUser) => withUser(u.id, (tx) => tx<{ unit_name: string; leave_type: string; steps: string[]; day_count: string }[]>`select o.name unit_name, p.leave_type, p.steps, p.day_count from leave_policies p join org_units o on o.id = p.org_unit_id order by o.path, p.leave_type`);
export async function savePolicy(u: CurrentUser, unitId: string, type: string, steps: string[], dayCount: string) {
  await withUser(u.id, async (tx) => {
    await tx`insert into leave_policies (org_unit_id, leave_type, steps, day_count) values (${unitId}, ${type}, ${steps}, ${dayCount}) on conflict (org_unit_id, leave_type) do update set steps = excluded.steps, day_count = excluded.day_count`;
    await tx`select app.audit('leave_policy.save', 'org_unit', ${unitId}, ${unitId}, ${tx.json({ type, steps, dayCount })})`;
  });
}

// ------------------------------------------------------------------ automatic accrual
export type AccrualRule = { id: string; unit_name: string; leave_type: string; monthly_days: number; starts_on: string };
export const accrualRules = (u: CurrentUser) => withUser(u.id, (tx) => tx<AccrualRule[]>`select r.id, o.name unit_name, r.leave_type, r.monthly_days::float8 monthly_days, r.starts_on from leave_accrual_rules r join org_units o on o.id = r.org_unit_id order by o.path, r.leave_type`);
export async function saveAccrualRule(u: CurrentUser, i: { unitId: string; type: string; monthlyDays: number; startsOn: string }) {
  await withUser(u.id, async (tx) => {
    const [t] = await tx<{ uses_balance: boolean }[]>`select uses_balance from leave_types where key = ${i.type}`;
    if (!t?.uses_balance) throw new DomainError("invalid");
    await tx`insert into leave_accrual_rules (org_unit_id, leave_type, monthly_days, starts_on, created_by) values (${i.unitId}, ${i.type}, ${i.monthlyDays}, ${monthStart(i.startsOn)}, ${u.id})
      on conflict (org_unit_id, leave_type) do update set monthly_days = excluded.monthly_days, starts_on = excluded.starts_on, updated_at = now()`;
    await tx`select app.audit('leave_accrual.save', 'org_unit', ${i.unitId}, ${i.unitId}, ${tx.json(i)})`;
  });
}
export async function deleteAccrualRule(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [r] = await tx<{ org_unit_id: string; leave_type: string }[]>`delete from leave_accrual_rules where id = ${id} returning org_unit_id, leave_type`;
    if (!r) throw new DomainError("forbidden");
    await tx`select app.audit('leave_accrual.delete', 'org_unit', ${r.org_unit_id}, ${r.org_unit_id}, ${tx.json({ type: r.leave_type })})`;
  });
}
/**
 * Credits every completed month exactly once (unique index), whenever the job runs; missed months are caught up.
 * Arrival or departure during the month: pro rata of calendar days. A later change of rule never rewrites past credits.
 * `tx` privileged. Absences that would reduce the entitlement are NOT deducted: HR adjusts.
 */
export async function accrueLeave(tx: Tx, unitId: string | null = null): Promise<number> {
  const r = await tx`insert into leave_ledger (employee_id, leave_type, delta, reason, accrual_month)
    select x.id, x.leave_type, x.delta, 'accrual', x.m from (
      select e.id, r.leave_type, m::date m, round(r.monthly_days * (least(coalesce(e.end_date, 'infinity'::date), (m + interval '1 month - 1 day')::date) - greatest(e.hire_date, m::date) + 1) / extract(day from m + interval '1 month - 1 day'), 2) delta
      from employees e join org_units u on u.id = e.org_unit_id
      cross join lateral (select distinct on (r.leave_type) r.leave_type, r.monthly_days, r.starts_on from leave_accrual_rules r join org_units a on a.id = r.org_unit_id where u.path <@ a.path order by r.leave_type, nlevel(a.path) desc) r
      cross join lateral generate_series(greatest(r.starts_on, date_trunc('month', e.hire_date)::date)::timestamp, date_trunc('month', now() at time zone u.timezone) - interval '1 month', interval '1 month') m
      where (e.end_date is null or e.end_date >= m::date) and (${unitId}::uuid is null or e.org_unit_id = ${unitId})) x
    where x.delta > 0 and not exists (select 1 from leave_ledger l where l.employee_id = x.id and l.leave_type = x.leave_type and l.accrual_month = x.m)
    on conflict do nothing`;
  return r.count;
}
export const myLedger = (u: CurrentUser) => withUser(u.id, (tx) => tx<{ id: string; leave_type: string; delta: number; reason: string; accrual_month: string | null; at: Date }[]>`select id, leave_type, delta::float8 delta, reason, accrual_month, at from leave_ledger where employee_id = app.eid() order by at desc, id desc limit 12`);
