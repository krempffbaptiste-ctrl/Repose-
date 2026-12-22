import "server-only";
import { withUser } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { addDays, addMonths } from "@/lib/time";

export type PayRow = { id: string; employee_number: string; last_name: string; first_name: string; unit: string; contract: number | null; worked: number; night: number; sunday: number; holiday: number; unapproved: number; incomplete: number; expenses: number; currency: string; absences: { type: string | null; start: string; end: string; half: boolean }[] };
/**
 * Variable elements of a month, for the payroll software. Facts only: no pay, premium or contribution is calculated.
 * Night (21:00–06:00), Sunday and public-holiday minutes are counted from clock-in to clock-out, breaks included.
 */
export async function payrollMonth(u: CurrentUser, unitId: string, month: string, audit = false): Promise<PayRow[]> {
  const from = month + "-01", next = addMonths(from, 1), to = addDays(next, -1);
  return withUser(u.id, async (tx) => {
    if (!(await tx<{ x: boolean }[]>`select app.has_perm('time.export', ${unitId}) x`)[0]!.x) throw new DomainError("forbidden");
    const rows = await tx<PayRow[]>`
      with people as (select e.*, o.name unit, o.timezone tz, o.country, o.currency from employees e join org_units o on o.id = e.org_unit_id join org_units r on r.id = ${unitId}
          where o.path <@ r.path and e.org_unit_id = any((select app.perm_units('time.export'))::uuid[]) and e.hire_date <= ${to} and (e.end_date is null or e.end_date >= ${from})),
        s as (select w.*, p.tz, p.country from work_sessions w join people p on p.id = w.employee_id where w.work_date between ${from} and ${to} and w.status in ('closed','incomplete')),
        d as (select s.employee_id, s.started_at a, s.ended_at b, s.tz, s.country, g::date d from s cross join lateral generate_series(s.work_date - 1, s.work_date + 1, interval '1 day') g where s.status = 'closed'),
        x as (select employee_id,
            sum(greatest(0, extract(epoch from least(b, (d + 1 + time '06:00') at time zone tz) - greatest(a, (d + time '21:00') at time zone tz)) / 60))::int night,
            sum(case when extract(isodow from d) = 7 then greatest(0, extract(epoch from least(b, (d + 1 + time '00:00') at time zone tz) - greatest(a, (d + time '00:00') at time zone tz)) / 60) else 0 end)::int sunday,
            sum(case when exists (select 1 from public_holidays h where h.country = d.country and h.day = d.d) then greatest(0, extract(epoch from least(b, (d + 1 + time '00:00') at time zone tz) - greatest(a, (d + time '00:00') at time zone tz)) / 60) else 0 end)::int holiday
          from d group by 1),
        t as (select employee_id, coalesce(sum(app.session_minutes(id)) filter (where status = 'closed'), 0)::int worked, count(*) filter (where status = 'incomplete')::int incomplete,
            count(distinct date_trunc('week', work_date)) filter (where not exists (select 1 from timesheets z where z.employee_id = s.employee_id and z.week_start = date_trunc('week', s.work_date)::date))::int unapproved from s group by 1)
      select p.id, p.employee_number, p.last_name, p.first_name, p.unit, p.currency, coalesce(t.worked, 0) worked, coalesce(t.incomplete, 0) incomplete, coalesce(t.unapproved, 0) unapproved, coalesce(x.night, 0) night, coalesce(x.sunday, 0) sunday, coalesce(x.holiday, 0) holiday,
        (select c.weekly_minutes from contracts c where c.employee_id = p.id and c.start_date <= ${to} order by c.start_date desc, c.created_at desc limit 1) contract,
        coalesce((select sum(amount_cents) from expenses e where e.employee_id = p.id and e.status = 'approved' and e.currency = p.currency), 0)::int expenses, '[]'::json absences
      from people p left join t on t.employee_id = p.id left join x on x.employee_id = p.id order by p.last_name, p.first_name`;
    const by = new Map(rows.map((r) => [r.id, r]));
    // the reason of a confidential absence stays hidden unless the reader holds leave.confidential
    for (const a of await tx<{ employee_id: string; leave_type: string | null; start_date: string; end_date: string; half_day: boolean }[]>`select employee_id, leave_type, start_date, end_date, half_day from app.absences(${from}, ${to}) where status = 'approved' order by start_date`)
      by.get(a.employee_id)?.absences.push({ type: a.leave_type, start: a.start_date < from ? from : a.start_date, end: a.end_date > to ? to : a.end_date, half: a.half_day });
    if (audit) await tx`select app.audit('payroll.export', 'org_unit', ${unitId}, ${unitId}, ${tx.json({ month, rows: rows.length })})`;
    return rows;
  });
}
