import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { sql, withUser } from "@/server/db";
import { createBooking } from "@/server/booking";
import { confirmPayment, startPayment } from "@/server/payments";
import { authenticateDevice, getAccessCredentials, revokeGrant, verifyAccess } from "@/server/access";
import { signAccessToken } from "@/server/access-token";
import { env } from "@/server/env";
import { futureSlot, makeUser, userByEmail } from "./helpers";

async function paidShower(userId: string, startsAt: Date, code = "S-1") {
  const [loc] = await sql<{ id: string }[]>`select id from locations where slug = 'demo-paris-airport'`;
  const [svc] = await sql<{ id: string }[]>`select id from services where key = 'access.shower'`;
  const [res] = await sql<{ id: string }[]>`select id from resources where location_id = ${loc!.id} and code = ${code}`;
  // test isolation: free the slot from previous runs
  await sql`update booking_items set status = 'cancelled' where resource_id = ${res!.id} and during && tstzrange(${startsAt}, ${new Date(startsAt.getTime() + 40 * 60_000)})`;
  const b = await createBooking({ userId, locationId: loc!.id, items: [{ serviceId: svc!.id, resourceId: res!.id, startsAt, durationMin: 20 }] });
  const p = await startPayment(userId, "booking", b.bookingId);
  await confirmPayment(p.paymentId);
  const [g] = await sql<{ id: string }[]>`select id from access_grants where booking_item_id in (select id from booking_items where booking_id = ${b.bookingId})`;
  return { grantId: g!.id, bookingId: b.bookingId, locationSlug: "demo-paris-airport", code };
}
const device = (slug: string, code: string) => authenticateDevice(`demo-device-${slug}-${code}`);

describe("physical access", () => {
  it("grants once then rejects reuse of a single-use code (also under concurrency)", async () => {
    const u = await makeUser("acc");
    const start = new Date(Date.now() + 2 * 60_000); start.setUTCSeconds(0, 0);
    const { grantId } = await paidShower(u, start);
    const creds = await getAccessCredentials(u, grantId);
    expect(creds?.token).toBeTruthy();
    expect(creds?.pin).toMatch(/^\d{6}$/);
    const d = (await device("demo-paris-airport", "S-1"))!;
    const results = await Promise.all([verifyAccess(d, { token: creds!.token! }), verifyAccess(d, { token: creds!.token! })]);
    expect(results.map((r) => r.result).sort()).toEqual(["denied_used", "granted"]);
    expect(results.every((r) => r.simulated)).toBe(true);
    expect((await verifyAccess(d, { pin: creds!.pin! })).result).toBe("denied_used");
    const [ev] = await sql<{ n: number }[]>`select count(*)::int as n from access_events where grant_id = ${grantId}`;
    expect(ev!.n).toBeGreaterThanOrEqual(3);
    // a cleaning task was generated after shower use
    const tasks = await sql`select 1 from cleaning_tasks ct join resources r on r.id = ct.resource_id where r.code = 'S-1' and ct.status = 'pending'`;
    expect(tasks.length).toBeGreaterThan(0);
  });

  it("rejects expired QR tokens, wrong devices, revoked and not-yet-valid grants", async () => {
    const u = await makeUser("acc2");
    const later = futureSlot(3, 10);
    const { grantId } = await paidShower(u, later, "S-2");
    const d2 = (await device("demo-paris-airport", "S-2"))!;
    const [g] = await sql<{ nonce: Buffer }[]>`select nonce from access_grants where id = ${grantId}`;
    const expired = signAccessToken(env.ACCESS_TOKEN_SECRET, grantId, g!.nonce, 60, Date.now() - 5 * 60_000);
    expect((await verifyAccess(d2, { token: expired })).result).toBe("denied_expired");
    const fresh = signAccessToken(env.ACCESS_TOKEN_SECRET, grantId, g!.nonce, 60);
    expect((await verifyAccess(d2, { token: fresh })).result).toBe("denied_not_yet_valid");
    const other = (await device("demo-paris-airport", "S-1"))!;
    expect((await verifyAccess(other, { token: fresh })).result).toBe("denied_wrong_device");
    const otherLoc = (await device("demo-paris-station", "S-2"))!;
    expect((await verifyAccess(otherLoc, { token: fresh })).result).toBe("denied_wrong_device");
    const fd = await userByEmail("frontdesk@demo.ripose.ai");
    expect(await revokeGrant(fd, grantId, "test")).toBe(true);
    expect((await verifyAccess(d2, { token: fresh })).result).toBe("denied_revoked");
    expect((await verifyAccess(d2, { token: "RPS1.garbage" })).result).toBe("denied_invalid");
  });

  it("unknown device keys are rejected", async () => {
    expect(await authenticateDevice("nope")).toBeNull();
    expect(createHash("sha256").update("x").digest("hex")).toHaveLength(64);
  });
});

describe("isolation & least privilege (RLS)", () => {
  it("a Paris front-desk agent cannot see bookings or revoke grants of another location", async () => {
    const fd = await userByEmail("frontdesk@demo.ripose.ai");
    const u = await makeUser("iso");
    const [loc] = await sql<{ id: string }[]>`select id from locations where slug = 'demo-paris-station'`;
    const [svc] = await sql<{ id: string }[]>`select id from services where key = 'sleep.cabin'`;
    const [res] = await sql<{ id: string }[]>`select id from resources where location_id = ${loc!.id} and code = 'C-01'`;
    const b = await createBooking({ userId: u, locationId: loc!.id, items: [{ serviceId: svc!.id, resourceId: res!.id, startsAt: futureSlot(4, 9), durationMin: 60 }] });
    const p = await startPayment(u, "booking", b.bookingId); await confirmPayment(p.paymentId);
    const seen = await withUser(fd, (tx) => tx`select id from bookings where id = ${b.bookingId}`);
    expect(seen).toHaveLength(0);
    const [g] = await sql<{ id: string }[]>`select id from access_grants where booking_item_id in (select id from booking_items where booking_id = ${b.bookingId})`;
    expect(await revokeGrant(fd, g!.id, "attempt")).toBe(false);
  });

  it("a cleaner sees cleaning tasks of their location only, and no bookings or payments", async () => {
    const cl = await userByEmail("cleaner@demo.ripose.ai");
    const rows = await withUser(cl, (tx) => tx<{ slug: string }[]>`select distinct l.slug from cleaning_tasks ct join locations l on l.id = ct.location_id`);
    expect(rows.every((r) => r.slug === "demo-paris-airport")).toBe(true);
    expect(await withUser(cl, (tx) => tx`select id from bookings limit 1`)).toHaveLength(0);
    expect(await withUser(cl, (tx) => tx`select id from payments limit 1`)).toHaveLength(0);
    expect(await withUser(cl, (tx) => tx`select id from users where email = 'client@demo.ripose.ai'`)).toHaveLength(0);
  });

  it("a technician cannot read customer data", async () => {
    const t = await userByEmail("tech@demo.ripose.ai");
    expect(await withUser(t, (tx) => tx`select id from bookings limit 1`)).toHaveLength(0);
    expect(await withUser(t, (tx) => tx`select user_id from profiles where user_id <> ${t} limit 1`)).toHaveLength(0);
    expect((await withUser(t, (tx) => tx`select id from access_devices`)).length).toBeGreaterThan(0);
  });

  it("superadmin/admin cannot read individual health appointments, only aggregates", async () => {
    const patient = await makeUser("patient");
    const [pr] = await sql<{ id: string; location_id: string }[]>`select id, location_id from practitioners where profession = 'physiotherapist'`;
    const st = futureSlot(9, 9);
    await sql`insert into appointments (practitioner_id, patient_id, location_id, starts_at, ends_at, status, price_cents) values (${pr!.id}, ${patient}, ${pr!.location_id}, ${st}, ${new Date(st.getTime() + 45 * 60_000)}, 'confirmed', 5000)`;
    for (const email of ["founder@demo.ripose.ai", "admin@demo.ripose.ai", "corporate@demo.ripose.ai"]) {
      const id = await userByEmail(email);
      expect(await withUser(id, (tx) => tx`select id from appointments`)).toHaveLength(0);
    }
    const admin = await userByEmail("admin@demo.ripose.ai");
    const agg = await withUser(admin, (tx) => tx<{ appointments: number }[]>`select * from app.health_activity_summary(${st}::timestamptz - interval '1 day', ${st}::timestamptz + interval '1 day')`);
    expect(agg.reduce((s, r) => s + r.appointments, 0)).toBeGreaterThan(0);
    const pracUser = await userByEmail("practitioner@demo.ripose.ai");
    expect((await withUser(pracUser, (tx) => tx`select id from appointments`)).length).toBeGreaterThan(0);
    expect(await withUser(patient, (tx) => tx`select id from appointments`)).toHaveLength(1);
  });

  it("audit logs are append-only", async () => {
    await sql`insert into audit_logs (action, entity) values ('test', 'test')`;
    await expect(sql`delete from audit_logs where action = 'test'`).rejects.toThrow(/append-only/);
  });
});
