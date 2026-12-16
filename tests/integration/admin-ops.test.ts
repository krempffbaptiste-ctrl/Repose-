import { describe, expect, it } from "vitest";
import { sql, withUser } from "@/server/db";
import { AdminError, analyticsScope, bookingsCsv, createLocation, createResource, grantRole, kpis, myPerms, refundablePayments, revokeRole, setResourceStatus, updateLocation } from "@/server/admin";
import { completeCleaning, toggleChecklist, cleaningTasks, simulateReader } from "@/server/ops";
import { createCleaningTask } from "@/server/access";
import { makeUser, userByEmail } from "./helpers";

const loc = async (slug: string) => (await sql<{ id: string; name: string; address: string; status: string; opening_hours: Record<string, [string, string][]>; organization_id: string; description: { fr?: string; en?: string }; support_phone: string | null }[]>`select id, name, address, status, opening_hours, organization_id, description, support_phone from locations where slug = ${slug}`)[0]!;
const code = async (p: Promise<unknown>) => { try { await p; return "ok"; } catch (e) { return e instanceof AdminError ? e.code : String(e); } };
const period = { from: new Date(Date.now() - 30 * 86_400_000), to: new Date(Date.now() + 86_400_000) };

describe("command center & operations permissions", () => {
  it("a CDG location manager manages CDG but not another location", async () => {
    const manager = await userByEmail("manager@demo.ripose.ai");
    const cdg = await loc("demo-paris-airport");
    const lyon = await loc("demo-lyon-campus");
    // update with the current values (no change to shared demo data)
    const base = { isDemo: true, confirmOpen: false, supportPhone: cdg.support_phone, descriptionFr: cdg.description.fr ?? "", descriptionEn: cdg.description.en ?? "" };
    expect(await code(updateLocation(manager, cdg.id, { ...base, status: "demo", name: cdg.name, address: cdg.address, openingHours: cdg.opening_hours }))).toBe("ok");
    expect(await code(updateLocation(manager, lyon.id, { ...base, status: "demo", name: "hijack", address: lyon.address, openingHours: lyon.opening_hours }))).toBe("forbidden");
    expect((await loc("demo-lyon-campus")).name).toBe(lyon.name);
    const [svc] = await sql<{ id: string }[]>`select id from services where key = 'sleep.cabin'`;
    expect(await code(createResource(manager, { locationId: lyon.id, serviceId: svc!.id, code: `X-${Date.now() % 100000}`, name: "x", category: "standard", capacity: 1, accessible: false, cleaningBufferMin: null }))).toBe("forbidden");
    const [lyonRes] = await sql<{ id: string; status: string }[]>`select id, status from resources where location_id = ${lyon.id} limit 1`;
    expect(await code(setResourceStatus(manager, lyonRes!.id, "out_of_service"))).toBe("forbidden");
    expect((await sql`select status from resources where id = ${lyonRes!.id}`)[0]!.status).toBe(lyonRes!.status);
    // analytics scope is limited to CDG
    expect(await analyticsScope(manager)).toEqual([cdg.id]);
    const k = await kpis(manager, { ...period, locationId: lyon.id });
    expect(k).toBeNull();
  });

  it("a cleaner cannot read finance or analytics", async () => {
    const cleaner = await userByEmail("cleaner@demo.ripose.ai");
    expect((await myPerms(cleaner, ["finance.read", "finance.refund", "analytics.read", "users.manage"])).size).toBe(0);
    expect(await analyticsScope(cleaner)).toEqual([]);
    expect(await kpis(cleaner, period)).toBeNull();
    expect(await code(refundablePayments(cleaner, ""))).toBe("forbidden");
    expect(await code(bookingsCsv(cleaner, period))).toBe("forbidden");
    const pays = await withUser(cleaner, (tx) => tx`select id from payments where user_id is distinct from ${cleaner}`);
    expect(pays.length).toBe(0);
    const costs = await withUser(cleaner, (tx) => tx`select id from cost_entries`);
    expect(costs.length).toBe(0);
  });

  it("role grants are audited and admin roles require superadmin", async () => {
    const founder = await userByEmail("founder@demo.ripose.ai");
    const admin = await userByEmail("admin@demo.ripose.ai");
    const target = await makeUser("role");
    const cdg = await loc("demo-paris-airport");
    const id = await grantRole(founder, { userId: target, role: "front_desk", locationId: cdg.id, organizationId: null });
    expect(id).toBeTruthy();
    const logs = await sql`select actor_id, metadata from audit_logs where action = 'role.grant' and entity_id = ${target}`;
    expect(logs.length).toBe(1);
    expect(logs[0]!.actor_id).toBe(founder);
    expect(await code(grantRole(admin, { userId: target, role: "superadmin", locationId: null, organizationId: null }))).toBe("superadmin_required");
    const cleaner = await userByEmail("cleaner@demo.ripose.ai");
    expect(await code(grantRole(cleaner, { userId: target, role: "front_desk", locationId: cdg.id, organizationId: null }))).toBe("forbidden");
    await revokeRole(founder, id!);
    expect((await sql`select 1 from audit_logs where action = 'role.revoke' and entity_id = ${target}`).length).toBe(1);
    expect((await sql`select 1 from role_assignments where user_id = ${target}`).length).toBe(0);
  });

  it("a location cannot be marked open without explicit confirmation, nor while flagged as demo", async () => {
    const founder = await userByEmail("founder@demo.ripose.ai");
    const cdg = await loc("demo-paris-airport");
    const base = { slug: `test-${Date.now()}`, name: "Test", kind: "city_center", tier: "signature" as const, organizationId: cdg.organization_id, countryCode: "FR", city: "Paris", address: "1 rue Test", postalCode: null, lat: 48.85, lng: 2.35, timezone: "Europe/Paris", currency: "EUR", vatRate: 0.2, descriptionFr: "", descriptionEn: "", supportPhone: null };
    expect(await code(createLocation(founder, { ...base, status: "open", isDemo: false, confirmOpen: false }))).toBe("confirm_open_required");
    expect(await code(createLocation(founder, { ...base, status: "open", isDemo: true, confirmOpen: true }))).toBe("confirm_open_required");
    const id = await createLocation(founder, { ...base, status: "preparing", isDemo: true, confirmOpen: false });
    expect((await sql`select 1 from audit_logs where action = 'location.create' and entity_id = ${id}`).length).toBe(1);
    await sql`delete from locations where id = ${id}`;
  });

  it("cleaning: checklist must be complete; front desk without ops.cleaning is refused", async () => {
    const cleaner = await userByEmail("cleaner@demo.ripose.ai");
    const frontdesk = await userByEmail("frontdesk@demo.ripose.ai");
    const cdg = await loc("demo-paris-airport");
    const [res] = await sql<{ id: string }[]>`select id from resources where location_id = ${cdg.id} and code = 'D-06'`;
    await sql`update cleaning_tasks set status = 'done', completed_at = now() where resource_id = ${res!.id} and status in ('pending','in_progress')`;
    await sql`update resources set status = 'cleaning' where id = ${res!.id}`;
    await createCleaningTask(cdg.id, res!.id, "manual", 5);
    const task = (await cleaningTasks(cleaner, cdg.id)).find((x) => x.resource_id === res!.id && x.status === "pending")!;
    expect(task).toBeTruthy();
    expect(await code(toggleChecklist(frontdesk, task.id, task.checklist[0]!.key))).toBe("forbidden");
    expect(await code(completeCleaning(cleaner, task.id, ""))).toBe("checklist_incomplete");
    for (const c of task.checklist) await toggleChecklist(cleaner, task.id, c.key);
    await completeCleaning(cleaner, task.id, "ok");
    expect((await sql`select status from resources where id = ${res!.id}`)[0]!.status).toBe("available");
  });

  it("device simulation console is restricted to access.manage", async () => {
    const cleaner = await userByEmail("cleaner@demo.ripose.ai");
    const frontdesk = await userByEmail("frontdesk@demo.ripose.ai");
    const cdg = await loc("demo-paris-airport");
    const [d] = await sql<{ id: string }[]>`select id from access_devices where location_id = ${cdg.id} and adapter = 'simulation' and kind = 'door_lock' limit 1`;
    expect(await code(simulateReader(cleaner, d!.id, { pin: "000000" }))).toBe("forbidden");
    const r = await simulateReader(frontdesk, d!.id, { pin: "000000" });
    expect(r.result).not.toBe("granted");
  });
});
