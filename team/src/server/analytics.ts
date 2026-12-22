import "server-only";
import { elevated, withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";

/** Below this headcount, absence figures would describe identifiable people: they are withheld. */
export const MIN_GROUP = 5;
export async function dashboard(u: CurrentUser, unitId: string, from: string, to: string) {
  return withUser(u.id, async (tx) => {
    const [ok] = await tx<{ ok: boolean }[]>`select app.has_perm('analytics.read', ${unitId}) ok`;
    if (!ok!.ok) throw new DomainError("forbidden");
    return (await aggregates(tx, unitId, from, to));
  });
}
async function aggregates(tx: Tx, unitId: string, from: string, to: string) {
  // The permission was checked just above; aggregates are computed outside RLS because readers of statistics
  // (e.g. accountants) are not allowed to read the individual rows behind them.
  return elevated(tx, async (s) => {
    const [k] = await s<{ headcount: number; hires: number; departures: number; worked: number; planned: number; absence_days: number; pending_leave: number; open_shifts: number; fixed_term: number }[]>`
      with units as (select d.id from org_units d join org_units r on r.id = ${unitId} where d.path <@ r.path)
      select (select count(*)::int from employees where org_unit_id in (select id from units) and status <> 'departed' and hire_date <= ${to}) headcount,
        (select count(*)::int from employees where org_unit_id in (select id from units) and hire_date between ${from} and ${to}) hires,
        (select count(*)::int from employees where org_unit_id in (select id from units) and status = 'departed' and end_date between ${from} and ${to}) departures,
        (select coalesce(sum(greatest(0, floor(extract(epoch from (w.ended_at - w.started_at)) / 60)::int - coalesce(b.minutes, 0))), 0)::int from work_sessions w
          left join (select b.session_id, sum(floor(extract(epoch from (coalesce(b.ended_at, x.ended_at) - b.started_at)) / 60))::int minutes from work_breaks b join work_sessions x on x.id = b.session_id where x.work_date between ${from} and ${to} group by 1) b on b.session_id = w.id
          where w.org_unit_id in (select id from units) and w.status = 'closed' and w.work_date between ${from} and ${to}) worked,
        (select coalesce(sum(extract(epoch from (ends_at - starts_at)) / 60 - break_minutes), 0)::int from shifts where org_unit_id in (select id from units) and status = 'published' and employee_id is not null and starts_at >= ${from}::date and starts_at < ${to}::date + 1) planned,
        (select coalesce(sum(days), 0)::float8 from leave_requests where org_unit_id in (select id from units) and status = 'approved' and leave_type not in ('training') and start_date between ${from} and ${to}) absence_days,
        (select count(*)::int from leave_requests where org_unit_id in (select id from units) and status = 'pending') pending_leave,
        (select count(*)::int from shifts where org_unit_id in (select id from units) and employee_id is null and starts_at > now()) open_shifts,
        (select count(*)::int from employees where org_unit_id in (select id from units) and status = 'active' and end_date is not null) fixed_term`;
    const byUnit = await s<{ name: string; type: string; n: number }[]>`select c.name, c.type, (select count(*)::int from employees e join org_units d on d.id = e.org_unit_id where d.path <@ c.path and e.status <> 'departed') n from org_units c where c.parent_id = ${unitId} and c.is_active order by n desc, c.name`;
    const byJob = await s<{ job_family: string; n: number }[]>`select e.job_family, count(*)::int n from employees e join org_units d on d.id = e.org_unit_id join org_units r on r.id = ${unitId} where d.path <@ r.path and e.status <> 'departed' group by 1 order by 2 desc`;
    return { ...k!, absence_days: k!.headcount < MIN_GROUP ? null : k!.absence_days, byUnit, byJob };
  });
}
