import "server-only";
import { elevated, withUser, type Tx } from "./db";
import { issueToken, revokeSessions, type CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { queueEmail } from "./email";
import { runWorkflow } from "./workflows";
import { integrations } from "./env";
import { addDays, today } from "@/lib/time";

export const JOB_FAMILIES = ["security", "sales", "mediation", "operations", "management", "support", "other"] as const;
export const CONTRACT_TYPES = ["permanent", "fixed_term", "apprenticeship", "internship", "temporary"] as const;
const FAMILY_ROLE: Record<string, string> = { security: "security_agent", sales: "seller", mediation: "mediator" };

export type EmployeeRow = { id: string; user_id: string | null; employee_number: string; first_name: string; last_name: string; job_title: string; job_family: string; org_unit_id: string; unit_name: string; manager_id: string | null; manager_name: string | null; work_email: string | null; work_phone: string | null; hire_date: string; end_date: string | null; status: string; is_demo: boolean };
const select = (tx: Tx) => tx`select e.id, e.user_id, e.employee_number, e.first_name, e.last_name, e.job_title, e.job_family, e.org_unit_id, o.name unit_name, e.manager_id, m.first_name || ' ' || m.last_name manager_name,
  e.work_email, e.work_phone, e.hire_date, e.end_date, e.status, e.is_demo from employees e join org_units o on o.id = e.org_unit_id left join employees m on m.id = e.manager_id`;

export const PAGE = 50;
export async function listEmployees(u: CurrentUser, f: { q?: string; unit?: string | null; status?: string; page?: number }) {
  return withUser(u.id, async (tx) => {
    const like = f.q?.trim() ? `%${f.q.trim().toLowerCase().replace(/[\\%_]/g, "\\$&")}%` : null;
    // RLS already restricts the rows; one's own file is visible to everyone, so it only counts with the permission.
    const where = tx`where (e.user_id is distinct from (select app.uid()) or app.has_perm('employees.read', e.org_unit_id)) and ${f.status === "all" ? tx`true` : f.status === "departed" ? tx`e.status = 'departed'` : tx`e.status <> 'departed'`}
      ${like ? tx`and lower(e.first_name || ' ' || e.last_name || ' ' || e.employee_number) like ${like}` : tx``}
      ${f.unit ? tx`and e.org_unit_id in (select d.id from org_units d join org_units s on d.path <@ s.path where s.id = ${f.unit})` : tx``}`;
    const rows = await tx<EmployeeRow[]>`${select(tx)} ${where} order by e.last_name, e.first_name, e.id limit ${PAGE} offset ${((f.page ?? 1) - 1) * PAGE}`;
    const [c] = await tx<{ n: number }[]>`select count(*)::int n from employees e ${where}`;
    return { rows, total: c!.n };
  });
}
export const getEmployee = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => (await tx<EmployeeRow[]>`${select(tx)} where e.id = ${id}`)[0] ?? null);
/** People who can be chosen as line manager or delegate within the user's scope. */
export const managerOptions = (u: CurrentUser) => withUser(u.id, (tx) => tx<{ id: string; name: string }[]>`
  select id, last_name || ' ' || first_name || ' — ' || job_title "name" from employees where status = 'active' and job_family = 'management' order by last_name limit 500`);

export type EmployeeFile = Awaited<ReturnType<typeof employeeFile>>;
export async function employeeFile(u: CurrentUser, id: string) {
  return withUser(u.id, async (tx) => ({
    account: (await elevated(tx, (s) => s<{ status: string }[]>`select x.status from users x join employees e on e.user_id = x.id where e.id = ${id} and app.has_perm('employees.manage', e.org_unit_id)`))[0]?.status ?? null,
    private: (await tx<{ birth_date: string | null; personal_email: string | null; personal_phone: string | null; address: string | null; emergency_contact: string | null }[]>`select birth_date, personal_email, personal_phone, address, emergency_contact from employee_private where employee_id = ${id}`)[0] ?? null,
    contracts: await tx<{ id: string; kind: string; type: string; job_title: string; weekly_minutes: number; start_date: string; end_date: string | null; trial_end_date: string | null; note: string | null }[]>`select * from contracts where employee_id = ${id} order by start_date desc, created_at desc`,
    events: await tx<{ id: string; kind: string; effective_on: string; data: Record<string, string | null>; at: Date }[]>`select id, kind, effective_on, data, at from employee_events where employee_id = ${id} order by at desc, id desc limit 50`,
    can: (await tx<{ manage: boolean; private: boolean; contracts: boolean; contractsManage: boolean; documents: boolean; payslips: boolean; time: boolean; leaveHr: boolean }[]>`
      select app.has_perm('employees.manage', o) manage, app.has_perm('employees.private', o) "private", app.has_perm('contracts.read', o) contracts, app.has_perm('contracts.manage', o) and ${id}::uuid is distinct from app.eid() "contractsManage",
        app.has_perm('documents.manage', o) documents, app.has_perm('payslips.manage', o) payslips, app.has_perm('time.read', o) "time", app.has_perm('leave.hr', o) "leaveHr" from (select org_unit_id o from employees where id = ${id}) x`)[0]!,
  }));
}

export type HireInput = { firstName: string; lastName: string; workEmail: string | null; jobTitle: string; jobFamily: string; unitId: string; managerId: string | null; hireDate: string; contractType: string; contractEnd: string | null; trialEnd: string | null; weeklyMinutes: number; number?: string | null };
/** Hiring = file + contract + number + account + first role + onboarding, in ONE transaction. The hiring decision itself is human. */
export async function hire(u: CurrentUser, i: HireInput): Promise<{ id: string; inviteUrl: string | null }> {
  return withUser(u.id, async (tx) => { const r = await hireTx(tx, u, i); return { id: r.id, inviteUrl: integrations.email ? null : r.inviteUrl }; });
}
/** `account`: create the login and send the invitation. `onboarding`: start the arrival workflow (not for staff already in post). */
export async function hireTx(tx: Tx, u: CurrentUser, i: HireInput, o = { account: true, onboarding: true }): Promise<{ id: string; inviteUrl: string | null }> {
    const [e] = await tx<{ id: string; employee_number: string }[]>`insert into employees (employee_number, first_name, last_name, job_title, job_family, org_unit_id, manager_id, work_email, hire_date, end_date, is_demo)
      values (coalesce(${i.number ?? null}, 'RT-' || lpad(nextval('employee_number_seq')::text, 6, '0')), ${i.firstName}, ${i.lastName}, ${i.jobTitle}, ${i.jobFamily}, ${i.unitId}, ${i.managerId}, ${i.workEmail?.toLowerCase() ?? null}, ${i.hireDate}, ${i.contractType === "permanent" ? null : i.contractEnd}, ${u.isDemo}) returning id, employee_number`;
    await tx`insert into contracts (employee_id, type, job_title, weekly_minutes, start_date, end_date, trial_end_date, created_by) values (${e!.id}, ${i.contractType}, ${i.jobTitle}, ${i.weeklyMinutes}, ${i.hireDate}, ${i.contractType === "permanent" ? null : i.contractEnd}, ${i.trialEnd}, ${u.id})`;
    await event(tx, u, e!.id, "hired", i.hireDate, { job: i.jobTitle });
    await tx`select app.audit('employee.hire', 'employee', ${e!.id}, ${i.unitId}, ${tx.json({ number: e!.employee_number })})`;
    const inviteUrl = await elevated(tx, async (s) => {
      const url = i.workEmail && o.account ? await createAccount(s, e!.id, i.workEmail, u.locale, u.id) : null;
      if (o.onboarding) await runWorkflow(s, "hired", e!.id, { dedupeKey: `hired:${e!.id}`, baseDate: i.hireDate, actorId: u.id });
      return url;
    });
    return { id: e!.id, inviteUrl };
}
export const event = (tx: Tx, u: CurrentUser, employeeId: string, kind: string, on: string, data: Record<string, string | null>) =>
  tx`insert into employee_events (employee_id, kind, effective_on, data, actor_id) values (${employeeId}, ${kind}, ${on}, ${tx.json(data)}, ${u.id})`;

/** Creates the account and its basic role. `tx` must be privileged. Returns the single-use activation link. */
export async function createAccount(tx: Tx, employeeId: string, email: string, locale: string, grantedBy: string | null) {
  const [usr] = await tx<{ id: string }[]>`insert into users (email, locale) values (${email.toLowerCase()}, ${locale}) returning id`;
  const [e] = await tx<{ job_family: string; org_unit_id: string }[]>`update employees set user_id = ${usr!.id}, work_email = ${email.toLowerCase()} where id = ${employeeId} and user_id is null returning job_family, org_unit_id`;
  if (!e) throw new DomainError("already_exists");
  await tx`insert into role_assignments (user_id, role_key, org_unit_id, granted_by) values (${usr!.id}, ${FAMILY_ROLE[e.job_family] ?? "employee"}, ${e.org_unit_id}, ${grantedBy})`;
  const url = await issueToken(tx, usr!.id, "activate");
  await queueEmail(tx, email, "invite", locale, { url });
  return url;
}
/** (Re)sends the activation link, creating the account if the person had none. */
export async function invite(u: CurrentUser, employeeId: string, email: string) {
  return withUser(u.id, async (tx) => {
    const [e] = await tx<{ user_id: string | null; org_unit_id: string; ok: boolean; status: string }[]>`select user_id, org_unit_id, status, app.has_perm('employees.manage', org_unit_id) ok from employees where id = ${employeeId}`;
    if (!e?.ok) throw new DomainError("forbidden");
    if (e.status === "departed") throw new DomainError("not_active");
    await tx`select app.audit('account.invite', 'employee', ${employeeId}, ${e.org_unit_id})`;
    const url = await elevated(tx, async (s) => {
      if (!e.user_id) return createAccount(s, employeeId, email, u.locale, u.id);
      const [usr] = await s<{ status: string; email: string }[]>`select status, email from users where id = ${e.user_id}`;
      if (usr!.status !== "invited") throw new DomainError("already_active");
      const link = await issueToken(s, e.user_id, "activate");
      await queueEmail(s, usr!.email, "invite", u.locale, { url: link });
      return link;
    });
    return integrations.email ? null : url;
  });
}

export async function updateEmployee(u: CurrentUser, id: string, i: { jobTitle: string; jobFamily: string; unitId: string; managerId: string | null; workPhone: string | null; effectiveOn: string }) {
  await withUser(u.id, async (tx) => {
    const [cur] = await tx<EmployeeRow[]>`${select(tx)} where e.id = ${id}`;
    if (!cur) throw new DomainError("not_found");
    if (cur.status === "departed") throw new DomainError("not_active");
    if (i.managerId) { // no loops in the reporting line
      const [loop] = await tx`with recursive up as (select id, manager_id, 1 d from employees where id = ${i.managerId} union all select e.id, e.manager_id, d + 1 from employees e join up on e.id = up.manager_id where d < 50) select 1 from up where id = ${id}`;
      if (loop) throw new DomainError("manager_loop");
    }
    const r = await tx`update employees set job_title = ${i.jobTitle}, job_family = ${i.jobFamily}, org_unit_id = ${i.unitId}, manager_id = ${i.managerId}, work_phone = ${i.workPhone} where id = ${id}`;
    if (r.count !== 1) throw new DomainError("forbidden");
    if (cur.org_unit_id !== i.unitId) {
      const [n] = await tx<{ name: string }[]>`select name from org_units where id = ${i.unitId}`;
      await event(tx, u, id, "transferred", i.effectiveOn, { from: cur.unit_name, to: n!.name });
      // the basic role follows the person; management roles stay where they are until explicitly changed
      if (cur.user_id) await elevated(tx, (s) => s`update role_assignments ra set org_unit_id = ${i.unitId} from roles r where r.key = ra.role_key and not r.requires_mfa and ra.user_id = ${cur.user_id} and ra.org_unit_id = ${cur.org_unit_id}
        and not exists (select 1 from role_assignments x where x.user_id = ra.user_id and x.role_key = ra.role_key and x.org_unit_id = ${i.unitId})`);
    }
    if (cur.job_title !== i.jobTitle) await event(tx, u, id, "job_changed", i.effectiveOn, { from: cur.job_title, to: i.jobTitle });
    if (cur.manager_id !== i.managerId) await event(tx, u, id, "manager_changed", i.effectiveOn, { from: cur.manager_name, to: null });
    await tx`select app.audit('employee.update', 'employee', ${id}, ${i.unitId}, ${tx.json({ before: { job: cur.job_title, unit: cur.org_unit_id, manager: cur.manager_id }, after: { job: i.jobTitle, unit: i.unitId, manager: i.managerId } })})`;
  });
}
export async function savePrivate(u: CurrentUser, id: string, i: { birthDate: string | null; personalEmail: string | null; personalPhone: string | null; address: string | null; emergencyContact: string | null }) {
  await withUser(u.id, async (tx) => {
    await tx`insert into employee_private (employee_id, org_unit_id, birth_date, personal_email, personal_phone, address, emergency_contact)
      select id, org_unit_id, ${i.birthDate}, ${i.personalEmail}, ${i.personalPhone}, ${i.address}, ${i.emergencyContact} from employees where id = ${id}
      on conflict (employee_id) do update set birth_date = excluded.birth_date, personal_email = excluded.personal_email, personal_phone = excluded.personal_phone, address = excluded.address, emergency_contact = excluded.emergency_contact, updated_at = now()`;
    await tx`select app.audit('employee.private_update', 'employee', ${id}, (select org_unit_id from employees where id = ${id}))`; // the values themselves are not logged
  });
}
export async function addContract(u: CurrentUser, id: string, i: { kind: string; type: string; jobTitle: string; weeklyMinutes: number; startDate: string; endDate: string | null; note: string | null }) {
  await withUser(u.id, async (tx) => {
    const end = i.type === "permanent" ? null : i.endDate;
    const [c] = await tx<{ id: string; org_unit_id: string }[]>`insert into contracts (employee_id, kind, type, job_title, weekly_minutes, start_date, end_date, note, created_by) values (${id}, ${i.kind}, ${i.type}, ${i.jobTitle}, ${i.weeklyMinutes}, ${i.startDate}, ${end}, ${i.note}, ${u.id}) returning id, org_unit_id`;
    const r = await tx`update employees set end_date = ${end} where id = ${id} and status = 'active'`;
    if (r.count !== 1) throw new DomainError("not_active");
    await event(tx, u, id, i.kind === "amendment" ? "amendment" : "contract", i.startDate, { type: i.type });
    await tx`select app.audit('contract.create', 'employee', ${id}, ${c!.org_unit_id}, ${tx.json({ contract: c!.id, kind: i.kind, type: i.type })})`;
  });
}
/** Records a departure decided by humans. Access is cut by the daily job the day AFTER the last working day. */
export async function recordDeparture(u: CurrentUser, id: string, lastDay: string, reason: string) {
  await withUser(u.id, async (tx) => {
    if (id === u.employeeId) throw new DomainError("own_request");
    const [e] = await tx<{ org_unit_id: string }[]>`update employees set end_date = ${lastDay} where id = ${id} and status = 'active' returning org_unit_id`;
    if (!e) throw new DomainError("not_found");
    await event(tx, u, id, "departure_planned", lastDay, { reason });
    await tx`select app.audit('employee.departure', 'employee', ${id}, ${e.org_unit_id}, ${tx.json({ lastDay, reason })})`;
    await elevated(tx, (s) => runWorkflow(s, "departure", id, { dedupeKey: `departure:${id}:${lastDay}`, baseDate: lastDay, actorId: u.id }));
  });
}
export const expiringContracts = (u: CurrentUser, days = 90) => withUser(u.id, (tx) => tx<{ id: string; name: string; unit_name: string; type: string; end_date: string }[]>`
  select e.id, e.first_name || ' ' || e.last_name "name", o.name unit_name, c.type, e.end_date from employees e join org_units o on o.id = e.org_unit_id
  join lateral (select type from contracts c where c.employee_id = e.id order by start_date desc, created_at desc limit 1) c on true
  where e.status = 'active' and e.end_date between current_date and current_date + ${days}::int and e.org_unit_id = any((select app.perm_units('contracts.read'))::uuid[]) order by e.end_date limit 200`);

/** Daily: closes the accounts of people whose last day has passed. `tx` privileged. */
export async function processDepartures(tx: Tx): Promise<number> {
  const rows = await tx<{ id: string; user_id: string | null; org_unit_id: string }[]>`update employees e set status = 'departed' from org_units o where o.id = e.org_unit_id and e.status <> 'departed' and e.end_date < (now() at time zone o.timezone)::date returning e.id, e.user_id, e.org_unit_id`;
  for (const e of rows) {
    if (e.user_id) {
      await tx`update users set status = 'disabled' where id = ${e.user_id}`;
      await tx`delete from role_assignments where user_id = ${e.user_id}`;
      await revokeSessions(tx, e.user_id);
    }
    await tx`delete from employee_pins where employee_id = ${e.id}`;
    await tx`update shifts set employee_id = null where employee_id = ${e.id} and starts_at > now()`;
    await tx`insert into employee_events (employee_id, kind, data) values (${e.id}, 'departed', '{}')`;
    await tx`select app.audit('employee.departed', 'employee', ${e.id}, ${e.org_unit_id}, '{"source":"cron"}')`;
  }
  return rows.length;
}
/** Daily: alert once per contract at 60 days from its end. `tx` privileged. */
export async function processExpiringContracts(tx: Tx): Promise<number> {
  const day = today("Europe/Paris");
  const rows = await tx<{ id: string; end_date: string }[]>`select id, end_date from employees where status = 'active' and end_date between ${day} and ${addDays(day, 60)}
    and not exists (select 1 from workflow_runs r where r.dedupe_key in ('expiry:' || employees.id || ':' || end_date, 'departure:' || employees.id || ':' || end_date))`;
  let n = 0;
  for (const r of rows) if (await runWorkflow(tx, "contract_expiry", r.id, { dedupeKey: `expiry:${r.id}:${r.end_date}`, baseDate: day, actorId: null })) n++;
  return n;
}
export async function exportEmployees(u: CurrentUser) {
  return withUser(u.id, async (tx) => {
    const rows = await tx<EmployeeRow[]>`${select(tx)} where e.org_unit_id = any((select app.perm_units('employees.manage'))::uuid[]) order by e.last_name, e.first_name`;
    if (!rows.length) throw new DomainError("forbidden");
    await tx`select app.audit('employee.export', 'employee', null, ${u.unitId}, ${tx.json({ rows: rows.length })})`;
    return rows;
  });
}
