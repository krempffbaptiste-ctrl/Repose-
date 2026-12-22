import "server-only";
import { asSystem, elevated, sql, withUser } from "./db";
import { revokeSessions, type CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { randomToken, sha256 } from "./crypto";

export const listRoles = (u: CurrentUser) => withUser(u.id, async (tx) => tx<{ key: string; permissions: string[] }[]>`select r.key, coalesce(array_agg(p.permission order by p.permission) filter (where p.permission is not null), '{}') permissions from roles r left join role_permissions p on p.role_key = r.key group by r.key, r.rank order by r.rank`);
export const ACCOUNTS_PAGE = 50;
export const listAccounts = (u: CurrentUser, q: string, page: number) => withUser(u.id, async (tx) => {
  const like = `%${q.trim().toLowerCase().replace(/[\\%_]/g, "\\$&")}%`;
  return tx<{ id: string; email: string; status: string; mfa_enabled: boolean; last_login_at: Date | null; name: string | null; total: number; roles: { id: string; role: string; unit: string; expires: string | null }[] }[]>`
    select u.id, u.email, u.status, u.mfa_enabled, u.last_login_at, e.first_name || ' ' || e.last_name "name", count(*) over ()::int total,
      coalesce((select jsonb_agg(jsonb_build_object('id', ra.id, 'role', ra.role_key, 'unit', o.name, 'expires', ra.expires_at) order by ra.role_key) from role_assignments ra join org_units o on o.id = ra.org_unit_id where ra.user_id = u.id), '[]') roles
    from users u left join employees e on e.user_id = u.id where cardinality((select app.perm_units('users.manage'))) > 0 and (${q.trim() === ""} or lower(u.email) like ${like} or lower(e.first_name || ' ' || e.last_name) like ${like})
    order by e.last_name nulls first, u.email limit ${ACCOUNTS_PAGE} offset ${(page - 1) * ACCOUNTS_PAGE}`;
});
export const grantRole = (u: CurrentUser, userId: string, role: string, unitId: string, expires: Date | null) => withUser(u.id, async (tx) => { await tx`select app.grant_role(${userId}, ${role}, ${unitId}, ${expires})`; });
export const revokeRole = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => { await tx`select app.revoke_role(${id})`; });
export const delegateRole = (u: CurrentUser, assignment: string, employee: string, expires: Date) => withUser(u.id, async (tx) => { await tx`select app.delegate_role(${assignment}, ${employee}, ${expires})`; });
export const myRoles = (u: CurrentUser) => withUser(u.id, async (tx) => ({
  mine: await tx<{ id: string; role_key: string; unit: string; expires_at: Date | null }[]>`select ra.id, ra.role_key, o.name unit, ra.expires_at from role_assignments ra join org_units o on o.id = ra.org_unit_id where ra.user_id = app.uid() order by o.path`,
  delegated: await tx<{ id: string; role_key: string; unit: string; expires_at: Date; name: string | null }[]>`select ra.id, ra.role_key, o.name unit, ra.expires_at, e.first_name || ' ' || e.last_name "name" from role_assignments ra join org_units o on o.id = ra.org_unit_id left join employees e on e.user_id = ra.user_id where ra.granted_by = app.uid() and ra.expires_at > now() and ra.user_id <> app.uid()`,
}));

/** Suspends or restores an account; suspending closes every open session immediately. */
export async function setAccountStatus(u: CurrentUser, userId: string, active: boolean) {
  if (userId === u.id) throw new DomainError("own_request");
  await withUser(u.id, async (tx) => {
    const [t] = await tx<{ ok: boolean; unit: string | null; status: string; departed: boolean }[]>`select (cardinality(app.perm_units('roles.any')) > 0 or app.has_perm('users.manage', e.org_unit_id)) ok, e.org_unit_id unit, u.status, coalesce(e.status = 'departed', false) departed from users u left join employees e on e.user_id = u.id where u.id = ${userId}`;
    if (!t?.ok) throw new DomainError("forbidden");
    if (t.departed && active) throw new DomainError("not_active");
    await tx`select app.audit(${active ? "account.enable" : "account.disable"}, 'user', ${userId}, ${t.unit})`;
    await elevated(tx, async (s) => {
      await s`update users set status = case when ${active} then (case when password_hash is null then 'invited' else 'active' end) else 'disabled' end where id = ${userId}`;
      if (!active) await revokeSessions(s, userId);
    });
  });
}
/** Lost phone: removes the second factor so the person can enrol again. Audited; sessions are closed. */
export async function resetMfa(u: CurrentUser, userId: string) {
  if (userId === u.id) throw new DomainError("own_request");
  await withUser(u.id, async (tx) => {
    const [t] = await tx<{ ok: boolean; unit: string | null }[]>`select (cardinality(app.perm_units('roles.any')) > 0) ok, (select org_unit_id from employees where user_id = ${userId}) unit from users where id = ${userId}`;
    if (!t?.ok) throw new DomainError("forbidden");
    await tx`select app.audit('mfa.reset', 'user', ${userId}, ${t.unit})`;
    await elevated(tx, async (s) => { await s`update users set mfa_enabled = false, mfa_secret = null where id = ${userId}`; await revokeSessions(s, userId); });
  });
}

export const auditLog = (u: CurrentUser, f: { action: string; before: number | null }) => withUser(u.id, (tx) => tx<{ id: string; at: Date; action: string; entity: string; entity_id: string | null; actor: string | null; subject: string | null; data: Record<string, unknown> }[]>`
  select l.id, l.at, l.action, l.entity, l.entity_id, coalesce(e.first_name || ' ' || e.last_name, l.actor_id::text) actor, s.first_name || ' ' || s.last_name subject, l.data from audit_logs l
  left join employees e on e.user_id = l.actor_id left join employees s on l.entity = 'employee' and s.id::text = l.entity_id
  where (${f.action} = '' or l.action like ${f.action.replace(/[\\%_]/g, "\\$&") + "%"}) and (${f.before}::bigint is null or l.id < ${f.before}::bigint) order by l.id desc limit 100`);

export const laborRules = (u: CurrentUser) => withUser(u.id, (tx) => tx<{ country: string; min_daily_rest_minutes: number; min_weekly_rest_minutes: number; max_daily_minutes: number; max_weekly_minutes: number; break_after_minutes: number; min_break_minutes: number; max_days_per_week: number; source: string; legally_validated: boolean }[]>`select * from labor_rules order by country`);
export type LaborInput = { country: string; dailyRest: number; weeklyRest: number; maxDaily: number; maxWeekly: number; breakAfter: number; minBreak: number; maxDays: number; source: string; validated: boolean };
export async function saveLaborRules(u: CurrentUser, i: LaborInput) {
  await withUser(u.id, async (tx) => {
    await tx`insert into labor_rules values (${i.country}, ${i.dailyRest}, ${i.weeklyRest}, ${i.maxDaily}, ${i.maxWeekly}, ${i.breakAfter}, ${i.minBreak}, ${i.maxDays}, ${i.source}, ${i.validated}, now())
      on conflict (country) do update set min_daily_rest_minutes = excluded.min_daily_rest_minutes, min_weekly_rest_minutes = excluded.min_weekly_rest_minutes, max_daily_minutes = excluded.max_daily_minutes, max_weekly_minutes = excluded.max_weekly_minutes,
      break_after_minutes = excluded.break_after_minutes, min_break_minutes = excluded.min_break_minutes, max_days_per_week = excluded.max_days_per_week, source = excluded.source, legally_validated = excluded.legally_validated, updated_at = now()`;
    await tx`select app.audit('labor_rules.save', 'labor_rules', ${i.country}, null, ${tx.json(i)})`;
  });
}

export const listKiosks = (u: CurrentUser) => withUser(u.id, (tx) => tx<{ id: string; name: string; unit: string; last_seen_at: Date | null; revoked_at: Date | null }[]>`select k.id, k.name, o.name unit, k.last_seen_at, k.revoked_at from kiosks k join org_units o on o.id = k.org_unit_id order by k.created_at desc`);
/** Returns the terminal key once; only its hash is stored. */
export async function createKiosk(u: CurrentUser, name: string, unitId: string) {
  const key = `kiosk_${randomToken(32)}`;
  await withUser(u.id, async (tx) => {
    const [ok] = await tx<{ ok: boolean }[]>`select app.has_perm('settings.manage', ${unitId}) ok`;
    if (!ok!.ok) throw new DomainError("forbidden");
    await tx`select app.audit('kiosk.create', 'kiosk', ${name}, ${unitId})`;
    await elevated(tx, (s) => s`insert into kiosks (name, org_unit_id, key_hash) values (${name}, ${unitId}, ${sha256(key)})`);
  });
  return key;
}
export async function revokeKiosk(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [k] = await tx<{ org_unit_id: string }[]>`select org_unit_id from kiosks where id = ${id}`; // RLS: settings.manage on its unit
    if (!k) throw new DomainError("not_found");
    await tx`select app.audit('kiosk.revoke', 'kiosk', ${id}, ${k.org_unit_id})`;
    await elevated(tx, (s) => s`update kiosks set revoked_at = now() where id = ${id}`);
  });
}

/** Right of access (GDPR art. 15 & 20): everything held about the signed-in person, as JSON. */
export async function exportMyData(u: CurrentUser) {
  const data = await withUser(u.id, async (tx) => ({
    exportedAt: new Date().toISOString(), account: { email: u.email, locale: u.locale, mfa: u.mfaEnabled },
    employee: await tx`select employee_number, first_name, last_name, job_title, work_email, work_phone, hire_date, end_date, status from employees where user_id = app.uid()`,
    private: await tx`select birth_date, personal_email, personal_phone, address, emergency_contact from employee_private where employee_id = app.eid()`,
    contracts: await tx`select kind, type, job_title, weekly_minutes, start_date, end_date, trial_end_date, note from contracts where employee_id = app.eid()`,
    history: await tx`select kind, effective_on, data, at from employee_events where employee_id = app.eid()`,
    shifts: await tx`select starts_at, ends_at, break_minutes, note from shifts where employee_id = app.eid()`,
    clockEvents: await tx`select kind, source, at from clock_events where employee_id = app.eid()`,
    workSessions: await tx`select work_date, started_at, ended_at, status, source from work_sessions where employee_id = app.eid()`,
    corrections: await tx`select started_at, ended_at, break_minutes, reason, status from time_corrections where employee_id = app.eid()`,
    leave: await tx`select leave_type, start_date, end_date, days, note, status from leave_requests where employee_id = app.eid()`,
    leaveLedger: await tx`select leave_type, delta, reason, at from leave_ledger where employee_id = app.eid()`,
    documents: await tx`select category, title, filename, size, sha256, created_at from documents where employee_id = app.eid()`,
    expenses: await tx`select category, spent_on, amount_cents, currency, description, status, comment from expenses where employee_id = app.eid()`,
    training: await tx`select c.title, p.completed_on, p.expires_on, p.score, p.source from course_completions p left join courses c on c.id = p.course_id where p.employee_id = app.eid()`,
    certifications: await tx`select title, number, issued_on, expires_on, revoked_at from certifications where employee_id = app.eid()`,
    chatMessages: await tx`select conversation_id, body, at from chat_messages where author_id = app.uid() and deleted_at is null`,
    notifications: await tx`select kind, params, created_at, read_at from notifications where user_id = app.uid()`,
  }));
  const access = await sql`select kind, user_agent, at from auth_events where user_id = ${u.id} order by at desc limit 1000`;
  await asSystem((tx) => tx`insert into audit_logs (actor_id, action, entity, entity_id, org_unit_id) values (${u.id}, 'gdpr.export', 'user', ${u.id}, ${u.unitId})`);
  return { ...data, accessLog: access };
}
