import { describe, expect, it } from "vitest";
import { asSystem, sql } from "@/server/db";
import { createBooking, issueGrant } from "@/server/booking";
import { authenticateDevice, staffIssueGrant, verifyAccess } from "@/server/access";
import { runTick } from "@/server/cron";
import { makeUser, userByEmail } from "./helpers";

const SLUG = "demo-paris-airport";
async function ids(code: string) {
  const [loc] = await sql<{ id: string }[]>`select id from locations where slug = ${SLUG}`;
  const [svc] = await sql<{ id: string }[]>`select id from services where key = 'access.shower'`;
  const [res] = await sql<{ id: string }[]>`select id from resources where location_id = ${loc!.id} and code = ${code}`;
  return { locationId: loc!.id, serviceId: svc!.id, resourceId: res!.id };
}
/** A confirmed shower booking with its access grant (payment is not under test here). */
async function confirmedShower(userId: string, code: string, startsAt: Date) {
  const i = await ids(code);
  await sql`update booking_items set status = 'cancelled' where resource_id = ${i.resourceId} and during && tstzrange(${startsAt}, ${new Date(startsAt.getTime() + 60 * 60_000)})`;
  const b = await createBooking({ userId, locationId: i.locationId, items: [{ serviceId: i.serviceId, resourceId: i.resourceId, startsAt, durationMin: 20 }] });
  const [item] = await sql<{ id: string; starts_at: Date; ends_at: Date }[]>`select id, starts_at, ends_at from booking_items where booking_id = ${b.bookingId}`;
  await sql`update bookings set status = 'confirmed', hold_expires_at = null where id = ${b.bookingId}`;
  await sql`update booking_items set status = 'active', hold_expires_at = null where id = ${item!.id}`;
  const g = await asSystem((tx) => issueGrant(tx, { userId, locationId: i.locationId, resourceId: i.resourceId, serviceId: i.serviceId, bookingItemId: item!.id, kind: "shower", validFrom: new Date(item!.starts_at.getTime() - 10 * 60_000), validUntil: item!.ends_at, maxUses: 1 }));
  return { bookingId: b.bookingId, itemId: item!.id, grantId: g.id, pin: g.pin, ...i };
}
/** Move a booking far into the past (unique offset per run, so no overlap with other rows). */
async function moveToPast(itemId: string) {
  const days = 400 + Math.floor(Math.random() * 3000);
  await sql`update booking_items set starts_at = starts_at - make_interval(days => ${days}), ends_at = ends_at - make_interval(days => ${days}), buffer_ends_at = buffer_ends_at - make_interval(days => ${days}) where id = ${itemId}`;
}
const statusOf = async (id: string) => (await sql<{ status: string }[]>`select status from bookings where id = ${id}`)[0]!.status;
const soon = () => { const d = new Date(Date.now() + 2 * 60_000); d.setUTCSeconds(0, 0); return d; };

describe("check-in and no-show (#11)", () => {
  it("a granted shower access checks the booking in, and the cron completes it instead of no_show", async () => {
    const u = await makeUser("shower-used");
    const s = await confirmedShower(u, "S-3", soon());
    const dev = (await authenticateDevice(`demo-device-${SLUG}-S-3`))!;
    expect((await verifyAccess(dev, { pin: s.pin })).result).toBe("granted");
    expect(await statusOf(s.bookingId)).toBe("checked_in");
    await moveToPast(s.itemId);
    await runTick();
    expect(await statusOf(s.bookingId)).toBe("completed");
  });

  it("a used booking left 'confirmed' (legacy) is completed, an unused one becomes no_show", async () => {
    const used = await confirmedShower(await makeUser("legacy-used"), "S-3", new Date(soon().getTime() + 90 * 60_000));
    await sql`update access_grants set use_count = 1, status = 'used' where id = ${used.grantId}`;
    const unused = await confirmedShower(await makeUser("unused"), "S-3", new Date(soon().getTime() + 180 * 60_000));
    await moveToPast(used.itemId); await moveToPast(unused.itemId);
    await runTick();
    expect(await statusOf(used.bookingId)).toBe("completed");
    expect(await statusOf(unused.bookingId)).toBe("no_show");
  });
});

describe("access hardening", () => {
  it("a suspended customer's pass no longer opens the door", async () => {
    const u = await makeUser("suspended");
    const s = await confirmedShower(u, "S-3", new Date(soon().getTime() + 270 * 60_000));
    await sql`update access_grants set valid_from = now() - interval '1 minute' where id = ${s.grantId}`;
    await sql`update users set status = 'suspended' where id = ${u}`;
    const dev = (await authenticateDevice(`demo-device-${SLUG}-S-3`))!;
    expect((await verifyAccess(dev, { pin: s.pin })).result).toBe("denied_revoked");
    const [g] = await sql<{ use_count: number }[]>`select use_count from access_grants where id = ${s.grantId}`;
    expect(g!.use_count).toBe(0);
  });

  it("the main entrance refuses a food pickup code", async () => {
    const [loc] = await sql<{ id: string }[]>`select id from locations where slug = ${SLUG}`;
    const g = await asSystem((tx) => issueGrant(tx, { userId: null, locationId: loc!.id, kind: "pickup", validFrom: new Date(Date.now() - 60_000), validUntil: new Date(Date.now() + 3600_000), maxUses: 1 }));
    const entry = (await authenticateDevice(`demo-device-${SLUG}-ENTRY`))!;
    expect((await verifyAccess(entry, { pin: g.pin })).result).toBe("denied_wrong_device");
  });

  it("limits PIN guesses per location across devices", async () => {
    const [loc] = await sql<{ id: string }[]>`select id from locations where slug = ${SLUG}`;
    await sql`delete from rate_limits where key = ${`pin:loc:${loc!.id}`} or key like 'dev:%:pin'`;
    const codes = ["D-01", "D-02", "D-03", "D-04", "D-05", "D-06"];
    const devices = await Promise.all(codes.map((c) => authenticateDevice(`demo-device-${SLUG}-${c}`)));
    const results: string[] = [];
    for (let i = 0; i < 36; i++) results.push((await verifyAccess(devices[i % devices.length]!, { pin: String(100000 + i) })).result);
    expect(results.slice(0, 30).every((r) => r !== "denied_rate_limited")).toBe(true);
    expect(results.slice(30).every((r) => r === "denied_rate_limited")).toBe(true);
    await sql`delete from rate_limits where key = ${`pin:loc:${loc!.id}`} or key like 'dev:%:pin'`;
  });

  it("staff cannot issue a pass for a service or space of another location", async () => {
    const frontdesk = await userByEmail("frontdesk@demo.ripose.ai");
    const [cdg] = await sql<{ id: string }[]>`select id from locations where slug = ${SLUG}`;
    const [other] = await sql<{ id: string }[]>`select r.id from resources r join locations l on l.id = r.location_id where l.slug <> ${SLUG} limit 1`;
    const { serviceId } = await ids("S-3");
    await expect(staffIssueGrant(frontdesk, { locationId: cdg!.id, serviceId, resourceId: other!.id, kind: "shower", minutes: 10, reason: "staff" })).rejects.toMatchObject({ code: "forbidden_action" });
    const [notOffered] = await sql<{ id: string }[]>`select s.id from services s where not exists (select 1 from location_services ls where ls.service_id = s.id and ls.location_id = ${cdg!.id} and ls.active) limit 1`;
    if (notOffered) await expect(staffIssueGrant(frontdesk, { locationId: cdg!.id, serviceId: notOffered.id, kind: "shower", minutes: 10, reason: "staff" })).rejects.toMatchObject({ code: "forbidden_action" });
  });
});
