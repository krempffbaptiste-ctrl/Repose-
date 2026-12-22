import { randomUUID } from "node:crypto";
import { sql } from "@/server/db";
import type { CurrentUser } from "@/server/auth";
import { errorCode } from "@/server/errors";

/** Acts as an existing seeded account, with the permissions really stored in the database. */
export async function as(login: string): Promise<CurrentUser> {
  const [u] = await sql<{ id: string }[]>`select id from users where email = ${login.includes("@") ? login : `${login}@demo.example`}`;
  if (!u) throw new Error(`seed account ${login} missing: run npm run db:reset`);
  const { loadUser } = await import("@/server/auth");
  return (await loadUser({ id: randomUUID(), user_id: u.id, mfa_passed: true, last_seen_at: new Date() }))!;
}
export async function unitId(name: string) { return (await sql<{ id: string }[]>`select id from org_units where name = ${name}`)[0]!.id; }
/** Creates a throwaway employee with an account, so that tests never depend on each other or on seeded people. */
export async function person(unit: string, o: { family?: string; role?: string; roleUnit?: string; manager?: string | null; weekly?: number; paid?: number; end?: string } = {}): Promise<CurrentUser & { employeeId: string }> {
  const email = `t-${randomUUID()}@test.example`;
  const [u] = await sql<{ id: string }[]>`insert into users (email, password_hash, status) values (${email}, 'x', 'active') returning id`;
  const [e] = await sql<{ id: string }[]>`insert into employees (user_id, first_name, last_name, job_title, job_family, org_unit_id, manager_id, hire_date, end_date) values (${u!.id}, 'Test', ${email.slice(2, 10)}, 'Test', ${o.family ?? "other"}, ${unit}, ${o.manager ?? null}, '2020-01-01', ${o.end ?? null}) returning id`;
  await sql`insert into contracts (employee_id, type, job_title, weekly_minutes, start_date) values (${e!.id}, 'permanent', 'Test', ${o.weekly ?? 2100}, '2020-01-01')`;
  await sql`insert into role_assignments (user_id, role_key, org_unit_id) values (${u!.id}, ${o.role ?? "employee"}, ${o.roleUnit ?? unit})`;
  if (o.paid) await sql`insert into leave_ledger (employee_id, leave_type, delta, reason) values (${e!.id}, 'paid', ${o.paid}, 'test')`;
  return (await as(email)) as CurrentUser & { employeeId: string };
}
/** A fresh establishment (France) under the security region, isolated from the seed. */
export async function site(name = `Test ${randomUUID().slice(0, 8)}`) {
  const [r] = await sql<{ id: string }[]>`insert into org_units (parent_id, type, name, country, timezone, currency, path) select id, 'establishment', ${name}, 'FR', 'Europe/Paris', 'EUR', ''::ltree from org_units where name = 'Région Île-de-France' returning id`;
  return r!.id;
}
export async function code(p: Promise<unknown>): Promise<string> { try { await p; return "ok"; } catch (e) { const c = errorCode(e); if (!c) throw e; return c; } }
export const kinds = async (userId: string) => (await sql<{ kind: string }[]>`select kind from notifications where user_id = ${userId} order by created_at`).map((n) => n.kind);
