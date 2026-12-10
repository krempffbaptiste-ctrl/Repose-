import { describe, expect, it, vi } from "vitest";
import { sql } from "@/server/db";
import { createBooking, BookingError } from "@/server/booking";
import { cancelBooking, confirmPayment, refundPayment, startPayment } from "@/server/payments";
import { paymentProvider } from "@/server/adapters/payments";
import { createSubscription } from "@/server/subscriptions";
import { futureSlot, getIds, makeUser } from "./helpers";

let day = 300;
async function pending(userId: string, daysAhead = day++) {
  const ids = await getIds();
  return createBooking({ userId, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: futureSlot(daysAhead, 3), durationMin: 90 }] });
}
async function paid(tag: string) {
  const u = await makeUser(tag);
  const b = await pending(u);
  const { paymentId } = await startPayment(u, "booking", b.bookingId);
  expect((await confirmPayment(paymentId)).status).toBe("succeeded");
  return { u, b, paymentId };
}
const pay = async (id: string) => (await sql<{ status: string; refunded_cents: number; amount_cents: number }[]>`select status, refunded_cents, amount_cents from payments where id = ${id}`)[0]!;
const bookingStatus = async (id: string) => (await sql<{ status: string }[]>`select status from bookings where id = ${id}`)[0]!.status;

describe("payment integrity", () => {
  it("parallel refunds can never exceed the amount paid", async () => {
    const { paymentId, b } = await paid("pay-race");
    const results = await Promise.allSettled([1, 2, 3].map(() => refundPayment(paymentId, b.totalCents, "race", null)));
    const ok = results.filter((r) => r.status === "fulfilled" && r.value.ok);
    expect(ok).toHaveLength(1);
    for (const r of results) if (r.status === "rejected") expect((r.reason as BookingError).code).toBe("already_refunded");
    const p = await pay(paymentId);
    expect(p.refunded_cents).toBe(b.totalCents);
    expect(p.status).toBe("refunded");
    const n = (await sql<{ n: number }[]>`select count(*)::int as n from refunds where payment_id = ${paymentId} and status = 'succeeded'`)[0]!.n;
    expect(n).toBe(1);
  });

  it("two partial refunds both reverse loyalty points and prorate the credit-note VAT", async () => {
    const { u, paymentId, b } = await paid("pay-partial");
    const half = Math.floor(b.totalCents / 2);
    expect((await refundPayment(paymentId, half, "first", null)).ok).toBe(true);
    expect((await refundPayment(paymentId, half, "second", null)).ok).toBe(true);
    const rev = await sql<{ points: number }[]>`select points from loyalty_transactions where user_id = ${u} and reason = 'refund_reversal'`;
    expect(rev).toHaveLength(2);
    const [inv] = await sql<{ tax_cents: number; total_cents: number }[]>`select tax_cents, total_cents from invoices where payment_id = ${paymentId} and kind = 'invoice'`;
    const [bk] = await sql<{ tax_cents: number }[]>`select tax_cents from bookings where id = ${b.bookingId}`;
    expect(inv!.tax_cents).toBe(bk!.tax_cents);
    const notes = await sql<{ tax_cents: number; total_cents: number }[]>`select tax_cents, total_cents from invoices where payment_id = ${paymentId} and kind = 'credit_note'`;
    expect(notes).toHaveLength(2);
    for (const c of notes) expect(c.tax_cents).toBe(-Math.round((inv!.tax_cents * half) / inv!.total_cents));
  });

  it("a refund refused by the provider releases the reservation and can be retried", async () => {
    const { paymentId, b } = await paid("pay-fail");
    const spy = vi.spyOn(paymentProvider(), "refund").mockResolvedValueOnce({ providerRef: "", ok: false });
    const r1 = await refundPayment(paymentId, b.totalCents, "provider_down", null);
    expect(r1).toMatchObject({ ok: false, amount: 0 });
    expect((await pay(paymentId)).refunded_cents).toBe(0);
    spy.mockRestore();
    expect((await refundPayment(paymentId, b.totalCents, "retry", null)).ok).toBe(true);
    expect((await pay(paymentId)).status).toBe("refunded");
  });

  it("a payment arriving after the customer cancelled is refunded, never reviving the booking", async () => {
    const u = await makeUser("pay-late");
    const b = await pending(u);
    const { paymentId } = await startPayment(u, "booking", b.bookingId);
    await cancelBooking(u, b.bookingId);
    expect((await pay(paymentId)).status).toBe("cancelled");
    // the provider still reports the money as received (e.g. webhook delivered late)
    expect((await confirmPayment(paymentId)).status).toBe("refunded");
    expect(await bookingStatus(b.bookingId)).toBe("cancelled");
    expect((await pay(paymentId)).status).toBe("refunded");
  });

  it("a second payment for an already-paid booking is refunded automatically", async () => {
    const { u, b, paymentId } = await paid("pay-dup");
    const [dup] = await sql<{ id: string }[]>`insert into payments (user_id, booking_id, purpose, provider, idempotency_key, amount_cents, currency, status)
      values (${u}, ${b.bookingId}, 'booking', 'sandbox', ${`dup:${b.bookingId}`}, ${b.totalCents}, 'EUR', 'requires_payment') returning id`;
    expect((await confirmPayment(dup!.id)).status).toBe("refunded");
    expect((await pay(dup!.id)).status).toBe("refunded");
    expect((await pay(paymentId)).status).toBe("succeeded");
    expect(await bookingStatus(b.bookingId)).toBe("confirmed");
  });

  it("confirmation is idempotent and concurrent checkouts share one open payment", async () => {
    const u = await makeUser("pay-idem");
    const b = await pending(u);
    const [a, c] = await Promise.all([startPayment(u, "booking", b.bookingId), startPayment(u, "booking", b.bookingId)]);
    expect(a.paymentId).toBe(c.paymentId);
    expect((await confirmPayment(a.paymentId)).status).toBe("succeeded");
    expect((await confirmPayment(a.paymentId)).status).toBe("already");
    const n = (await sql<{ n: number }[]>`select count(*)::int as n from invoices where payment_id = ${a.paymentId}`)[0]!.n;
    expect(n).toBe(1);
  });

  it("an expired hold cannot be sent to checkout", async () => {
    const u = await makeUser("pay-expired");
    const b = await pending(u);
    await sql`update bookings set hold_expires_at = now() - interval '1 minute' where id = ${b.bookingId}`;
    await expect(startPayment(u, "booking", b.bookingId)).rejects.toMatchObject({ code: "hold_expired" });
  });

  it("cancelling a confirmed booking under the lock refunds exactly once", async () => {
    const { u, b, paymentId } = await paid("pay-cancel");
    const results = await Promise.allSettled([cancelBooking(u, b.bookingId), cancelBooking(u, b.bookingId)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await pay(paymentId)).refunded_cents).toBe(b.totalCents);
  });

  it("an unpaid renewal (past_due) does not lock the customer out of a new plan", async () => {
    const u = await makeUser("pay-pastdue");
    const [plan] = await sql<{ id: string; key: string }[]>`select id, key from membership_plans where active and price_cents > 0 order by sort_order limit 1`;
    await sql`insert into subscriptions (user_id, plan_id, status, current_period_start, current_period_end) values (${u}, ${plan!.id}, 'past_due', now() - interval '35 days', now() - interval '5 days')`;
    const s = await createSubscription(u, plan!.key);
    expect(s.subscriptionId).toBeTruthy();
    const { paymentId } = await startPayment(u, "subscription", s.subscriptionId);
    expect((await confirmPayment(paymentId)).status).toBe("succeeded");
    const [row] = await sql<{ status: string }[]>`select status from subscriptions where id = ${s.subscriptionId}`;
    expect(row!.status).toBe("active");
  });
});
