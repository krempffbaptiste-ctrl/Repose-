import { afterAll, describe, expect, it } from "vitest";
import { sql, withUser } from "@/server/db";
import { BookingError, createBooking } from "@/server/booking";
import { cancelBooking, confirmPayment, startPayment } from "@/server/payments";
import { futureSlot, getIds, makeUser } from "./helpers";

afterAll(async () => { await new Promise((r) => setTimeout(r, 200)); });

describe("booking engine", () => {
  it("prices a cabin from configurable rules (90 min = simulated 23 €)", async () => {
    const ids = await getIds();
    const u = await makeUser("price");
    const r = await createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: futureSlot(20, 8), durationMin: 90 }] });
    expect(r.totalCents).toBe(2300);
  });

  it("prevents double booking under concurrency (exclusion constraint)", async () => {
    const ids = await getIds();
    const [a, b, c] = await Promise.all([makeUser("race-a"), makeUser("race-b"), makeUser("race-c")]);
    const start = futureSlot(21, 9);
    const attempts = await Promise.allSettled([a, b, c].map((u) => createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: start, durationMin: 60 }] })));
    const ok = attempts.filter((x) => x.status === "fulfilled");
    const failed = attempts.filter((x) => x.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(2);
    for (const f of failed) expect((f.reason as BookingError).code).toBe("slot_unavailable");
  });

  it("enforces the cleaning buffer between bookings", async () => {
    const ids = await getIds();
    const u = await makeUser("buffer");
    const start = futureSlot(22, 9);
    await createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: start, durationMin: 60 }] });
    const justAfter = new Date(start.getTime() + 60 * 60_000); // overlaps the 15-min cleaning buffer
    await expect(createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: justAfter, durationMin: 60 }] })).rejects.toMatchObject({ code: "slot_unavailable" });
    const afterBuffer = new Date(start.getTime() + 75 * 60_000);
    await expect(createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: afterBuffer, durationMin: 60 }] })).resolves.toBeTruthy();
  });

  it("rejects unknown durations and past slots", async () => {
    const ids = await getIds();
    const u = await makeUser("invalid");
    await expect(createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: futureSlot(23, 9), durationMin: 45 }] })).rejects.toMatchObject({ code: "invalid_duration" });
    await expect(createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: futureSlot(-1, 9), durationMin: 60 }] })).rejects.toMatchObject({ code: "in_the_past" });
  });

  it("pays (sandbox), confirms server-side idempotently, issues access, then cancels with refund", async () => {
    const ids = await getIds();
    const u = await makeUser("pay");
    const r = await createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: futureSlot(24, 9), durationMin: 60 }] });
    const pay = await startPayment(u, "booking", r.bookingId);
    expect(pay.redirectUrl).toMatch(/^\/checkout\/sandbox\//);
    expect((await confirmPayment(pay.paymentId)).status).toBe("succeeded");
    expect((await confirmPayment(pay.paymentId)).status).toBe("already"); // webhook replay
    const [b] = await sql<{ status: string }[]>`select status from bookings where id = ${r.bookingId}`;
    expect(b!.status).toBe("confirmed");
    const grants = await sql`select * from access_grants where booking_item_id in (select id from booking_items where booking_id = ${r.bookingId})`;
    expect(grants).toHaveLength(1);
    const inv = await sql`select number from invoices where payment_id = ${pay.paymentId}`;
    expect(inv).toHaveLength(1);
    const res = await cancelBooking(u, r.bookingId);
    expect(res.refundedCents).toBe(1500);
    const [g] = await sql<{ status: string }[]>`select status from access_grants where id = ${grants[0]!.id}`;
    expect(g!.status).toBe("revoked");
    const [p] = await sql<{ status: string }[]>`select status from payments where id = ${pay.paymentId}`;
    expect(p!.status).toBe("refunded");
  });

  it("does not refund late cancellations (< 2h before start)", async () => {
    const ids = await getIds();
    const u = await makeUser("late");
    const soon = new Date(Date.now() + 30 * 60_000);
    soon.setUTCSeconds(0, 0);
    const [c2] = await sql<{ id: string }[]>`select id from resources where location_id = ${ids.locationId} and code = 'C-02'`;
    const r = await createBooking({ userId: u, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: c2!.id, startsAt: soon, durationMin: 60 }] });
    const pay = await startPayment(u, "booking", r.bookingId);
    await confirmPayment(pay.paymentId);
    const res = await cancelBooking(u, r.bookingId);
    expect(res.refundable).toBe(false);
    expect(res.refundedCents).toBe(0);
  });

  it("enforces class session capacity under concurrency", async () => {
    // a dedicated capacity-1 session, cloned from a seeded one, so repeated runs never run out of free sessions
    const [s] = await sql<{ id: string; location_id: string; service_id: string }[]>`
      insert into class_sessions (location_id, service_id, resource_id, coach_id, title, starts_at, ends_at, capacity, price_cents, level, status)
      select cs.location_id, cs.service_id, cs.resource_id, cs.coach_id, cs.title, ${futureSlot(60, 10)}, ${futureSlot(60, 11)}, 1, cs.price_cents, cs.level, cs.status
      from class_sessions cs join services sv on sv.id = cs.service_id where sv.key = 'sport.coaching' limit 1
      returning id, location_id, service_id`;
    const users = await Promise.all([1, 2, 3].map((i) => makeUser(`cap${i}`)));
    const res = await Promise.allSettled(users.map((u) => createBooking({ userId: u, locationId: s!.location_id, items: [{ serviceId: s!.service_id, classSessionId: s!.id, startsAt: new Date(), durationMin: 60 }] })));
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("RLS: a user cannot read another user's bookings", async () => {
    const ids = await getIds();
    const [owner, other] = await Promise.all([makeUser("own"), makeUser("other")]);
    const r = await createBooking({ userId: owner, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: futureSlot(25, 9), durationMin: 60 }] });
    const seenByOther = await withUser(other, (tx) => tx`select id from bookings where id = ${r.bookingId}`);
    const seenByOwner = await withUser(owner, (tx) => tx`select id from bookings where id = ${r.bookingId}`);
    expect(seenByOther).toHaveLength(0);
    expect(seenByOwner).toHaveLength(1);
    const anon = await withUser(null, (tx) => tx`select id from bookings`);
    expect(anon).toHaveLength(0);
  });
});
