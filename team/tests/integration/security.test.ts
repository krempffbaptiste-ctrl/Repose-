import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { sql, withUser } from "@/server/db";
import { delegateRole, grantRole, revokeRole, setAccountStatus, exportMyData } from "@/server/admin";
import { employeeFile, getEmployee, listEmployees } from "@/server/employees";
import { readDocument, uploadDocument } from "@/server/documents";
import { dashboard } from "@/server/analytics";
import { checkCredentials, verifySecondFactor } from "@/server/auth";
import { encrypt, generateTotpSecret, hashPassword, totp } from "@/server/crypto";
import { env } from "@/server/env";
import { as, code, person, site, unitId } from "./helpers";

const PDF = Buffer.from("%PDF-1.4 test");
describe("row level security", () => {
  it("shows an employee only their own data", async () => {
    const u = await as("agent");
    await withUser(u.id, async (tx) => {
      for (const t of ["employees", "contracts", "work_sessions", "leave_requests", "leave_ledger", "employee_events", "clock_events"]) {
        const rows = await tx<{ mine: boolean }[]>`select ${t === "employees" ? tx`id` : tx`employee_id`} = app.eid() mine from ${tx(t)}`;
        expect(rows.every((r) => r.mine), t).toBe(true);
      }
      expect((await tx`select 1 from audit_logs`).length).toBe(0);
      expect((await tx`select 1 from shifts where status = 'draft'`).length).toBe(0);
    });
    expect((await listEmployees(u, {})).total).toBe(0);
  });
  it("limits a site director to the site and hides private and contract data", async () => {
    const d = await as("directeur.site"); const { rows } = await listEmployees(d, { status: "all" }); const vendor = await as("vendeur"), agent = await as("agent");
    expect(rows.length).toBeGreaterThan(5);
    expect(await getEmployee(d, vendor.employeeId!)).toBeNull();
    await sql`insert into employee_private (employee_id, address) values (${agent.employeeId}, 'secret') on conflict (employee_id) do update set address = 'secret'`;
    const f = await employeeFile(d, agent.employeeId!);
    expect(f.private).toBeNull(); expect(f.contracts).toEqual([]);
    expect((await employeeFile(await as("rh"), agent.employeeId!)).private?.address).toBe("secret");
    expect((await employeeFile(await as("fondateur"), agent.employeeId!)).private).toBeNull();
  });
  it("never exposes password hashes or MFA secrets to the runtime role", async () => {
    const f = await as("fondateur");
    expect(await code(withUser(f.id, (tx) => tx`select password_hash from users`))).toBe("forbidden");
    expect(await code(withUser(f.id, (tx) => tx`select mfa_secret from users`))).toBe("forbidden");
    expect(await code(withUser(f.id, (tx) => tx`select * from sessions`))).toBe("forbidden");
    expect(await code(withUser(f.id, (tx) => tx`select app.punch_for(${f.employeeId}, 'in', 'kiosk')`))).toBe("forbidden");
  });
  it("keeps the audit log append-only, even for the database owner", async () => {
    await expect(sql`update audit_logs set action = 'x'`).rejects.toThrow(/append-only/);
    await expect(sql`delete from audit_logs`).rejects.toThrow(/append-only/);
    await expect(sql`truncate audit_logs`).rejects.toThrow(/append-only/);
  });
  it("every table has RLS enabled", async () => {
    expect((await sql`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity and relname <> 'schema_migrations'`).map((r) => r.relname)).toEqual([]);
  });
});
describe("roles", () => {
  it("prevents self-promotion and direct writes", async () => {
    const f = await as("fondateur"), hr = await as("rh"), g = await unitId("RIPOSE GROUP (démo)");
    expect(await code(grantRole(f, f.id, "hr_manager", g, null))).toBe("self_grant");
    expect(await code(grantRole(hr, (await as("agent")).id, "site_director", g, null))).toBe("forbidden");
    expect(await code(withUser(hr.id, (tx) => tx`insert into role_assignments (user_id, role_key, org_unit_id) values (${hr.id}, 'founder', ${g})`))).toBe("forbidden");
  });
  it("applies a role to the subtree only, and stops at expiry", async () => {
    const f = await as("fondateur"), s1 = await site(), s2 = await site(), p = await person(s1), a = await person(s1), b = await person(s2);
    await grantRole(f, p.id, "department_head", s1, new Date(Date.now() + 3_600_000));
    expect(await getEmployee(p, a.employeeId)).not.toBeNull(); expect(await getEmployee(p, b.employeeId)).toBeNull();
    await sql`update role_assignments set expires_at = now() - interval '1 minute' where user_id = ${p.id} and role_key = 'department_head'`;
    expect(await getEmployee(p, a.employeeId)).toBeNull();
  });
  it("gives no sensitive role to an account that is not activated yet", async () => {
    const f = await as("fondateur"), s = await site(), p = await person(s); await sql`update users set status = 'invited' where id = ${p.id}`;
    expect(await code(grantRole(f, p.id, "hr_manager", s, null))).toBe("account_not_activated"); await grantRole(f, p.id, "seller", s, null);
  });
  it("protects the last main administrator", async () => {
    const f = await as("fondateur"), g = await unitId("RIPOSE GROUP (démo)"), second = await person(g);
    await grantRole(f, second.id, "founder", g, null);
    const fresh = await as(second.email); const [first] = await sql<{ id: string }[]>`select id from role_assignments where user_id = ${f.id} and role_key = 'founder'`; const [mine] = await sql<{ id: string }[]>`select id from role_assignments where user_id = ${second.id} and role_key = 'founder'`;
    await revokeRole(f, mine!.id);
    expect(await code(revokeRole(f, first!.id))).toBe("last_founder"); expect(await code(revokeRole(fresh, first!.id))).toBe("forbidden");
  });
  it("delegates one's own role temporarily, never HR or founder", async () => {
    const s = await site(), boss = await person(s, { role: "site_director" }), other = await person(s); const [r] = await sql<{ id: string }[]>`select id from role_assignments where user_id = ${boss.id}`; const day = 86_400_000;
    expect(await code(delegateRole(boss, r!.id, other.employeeId, new Date(Date.now() + 90 * day)))).toBe("invalid_date");
    await delegateRole(boss, r!.id, other.employeeId, new Date(Date.now() + 5 * day));
    expect((await as(other.email)).perms.has("planning.manage")).toBe(true);
    const hr = await as("rh"); const [h] = await sql<{ id: string }[]>`select id from role_assignments where user_id = ${hr.id}`;
    expect(await code(delegateRole(hr, h!.id, other.employeeId, new Date(Date.now() + day)))).toBe("not_delegable");
  });
  it("suspends an account and closes its sessions", async () => {
    const f = await as("fondateur"), p = await person(await site()); await sql`insert into sessions (user_id, token_hash, expires_at) values (${p.id}, ${Buffer.from(randomUUID())}, now() + interval '1 day')`;
    expect(await code(setAccountStatus(await as("rh"), p.id, false))).toBe("forbidden"); await setAccountStatus(f, p.id, false);
    expect((await sql`select 1 from sessions where user_id = ${p.id} and revoked_at is null`).length).toBe(0);
  });
});
describe("documents", () => {
  const up = (u: Awaited<ReturnType<typeof as>>, employeeId: string, category: string) => uploadDocument(u, { employeeId, unitId: null, category, title: "t", requiresAck: false, expiresOn: null, file: { name: "a.pdf", bytes: PDF } });
  it("keeps absence certificates between the employee and authorised HR", async () => {
    const s = await site(), p = await person(s), boss = await person(s, { role: "site_director" }), hr = await as("rh"); const id = await up(p, p.employeeId, "leave_justification");
    expect((await readDocument(p, id))?.bytes.equals(PDF)).toBe(true); expect((await readDocument(hr, id))?.bytes.equals(PDF)).toBe(true);
    for (const u of [boss, await as("fondateur"), await as("dg"), await as("paie"), await person(s)]) expect(await readDocument(u, id)).toBeNull();
    expect((await sql`select 1 from audit_logs where action = 'document.read' and entity_id = ${id} and actor_id = ${hr.id}`).length).toBe(1);
    const [b] = await sql<{ content: Buffer }[]>`select content from document_blobs where document_id = ${id}`; expect(b!.content.includes(PDF)).toBe(false);
  });
  it("separates payslips from other HR documents and refuses forged uploads", async () => {
    const p = await person(await site()), hr = await as("rh"), pay = await as("paie"); const slip = await up(pay, p.employeeId, "payslip");
    expect(await readDocument(hr, slip)).toBeNull(); expect(await readDocument(p, slip)).not.toBeNull(); expect(await code(up(p, p.employeeId, "payslip"))).toBe("forbidden"); expect(await code(up(p, hr.employeeId!, "other"))).toBe("not_found");
    expect(await code(uploadDocument(p, { employeeId: p.employeeId, unitId: null, category: "other", title: "x", requiresAck: false, expiresOn: null, file: { name: "x.pdf", bytes: Buffer.from("<script>") } }))).toBe("file_type");
  });
});
it("statistics: an accountant reads aggregates but not people", async () => {
  const a = await as("comptable"), fr = await unitId("Filiale France (démo)"); expect((await dashboard(a, fr, "2020-01-01", "2030-01-01")).headcount).toBeGreaterThan(10); expect((await listEmployees(a, {})).total).toBe(0);
  expect(await code(dashboard(a, await unitId("RIPOSE GROUP (démo)"), "2020-01-01", "2030-01-01"))).toBe("forbidden");
  const s = await site(); await person(s); expect((await dashboard(await as("fondateur"), s, "2020-01-01", "2030-01-01")).absence_days).toBeNull();
});
it("statistics count hours exactly like timesheets", async () => {
  const f = await as("fondateur"), g = await unitId("RIPOSE GROUP (démo)"); const [r] = await sql<{ m: number }[]>`select sum(app.session_minutes(id))::int m from work_sessions where status = 'closed'`;
  expect((await dashboard(f, g, "2000-01-01", "2100-01-01")).worked).toBe(r!.m);
});
it("GDPR export contains the person's own data only", async () => {
  const u = await as("agent"); const d = await exportMyData(u); expect(d.employee).toHaveLength(1); expect(d.contracts.length).toBeGreaterThan(0); expect(JSON.stringify(d)).not.toContain("password");
});

describe("sign-in", () => {
  const m = { ipHash: "test", userAgent: "test" };
  it("locks after repeated failures, never after repeated successes", async () => {
    await sql`delete from rate_limits where key = 'login:ip:test'`;
    const p = await person(await site()); await sql`update users set password_hash = ${await hashPassword("bonne phrase de passe")} where id = ${p.id}`;
    for (let i = 0; i < 12; i++) expect((await checkCredentials(p.email, "bonne phrase de passe", m)).id).toBe(p.id);
    for (let i = 0; i < 10; i++) expect(await code(checkCredentials(p.email, "faux", m))).toBe("bad_credentials");
    expect(await code(checkCredentials(p.email, "bonne phrase de passe", m))).toBe("rate_limited");
  });
  it("refuses departed people and a replayed second factor", async () => {
    await sql`delete from rate_limits where key = 'login:ip:test'`;
    const p = await person(await site()), secret = generateTotpSecret(); await sql`update users set password_hash = ${await hashPassword("bonne phrase de passe")}, mfa_secret = ${encrypt(secret, env.ENCRYPTION_KEY)}, mfa_enabled = true where id = ${p.id}`;
    const c = totp(secret); expect(await verifySecondFactor(p.id, c)).toBe(true); expect(await verifySecondFactor(p.id, c)).toBe(false);
    await sql`update employees set status = 'departed', end_date = current_date where id = ${p.employeeId}`; expect(await code(checkCredentials(p.email, "bonne phrase de passe", m))).toBe("bad_credentials");
  });
});
