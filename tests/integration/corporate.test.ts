import { describe, expect, it } from "vitest";
import { sql } from "@/server/db";
import { createBooking } from "@/server/booking";
import { refundPayment } from "@/server/payments";
import { K_ANONYMITY, businessInsights, corporateDashboard, payBookingWithCorporate } from "@/server/corporate";
import { futureSlot, getIds, makeUser } from "./helpers";

async function makeCorp(balance: number, budget: number | null) {
  const [org] = await sql<{ id: string }[]>`insert into organizations (name, kind, country_code, is_demo) values ('Test Corp (fictive)', 'corporate', 'FR', true) returning id`;
  const [c] = await sql<{ id: string }[]>`insert into corporate_accounts (organization_id, name, billing_email, credit_balance_cents, monthly_budget_cents, is_demo)
    values (${org!.id}, 'Test Corp (fictive)', 'billing@test.ripose.ai', ${balance}, ${budget}, true) returning id`;
  return c!.id;
}
async function member(corpId: string, tag: string, allowance: number | null, role: "admin" | "member" = "member") {
  const u = await makeUser(tag);
  await sql`insert into corporate_members (corporate_account_id, user_id, role, monthly_allowance_cents) values (${corpId}, ${u}, ${role}, ${allowance})`;
  return u;
}
let day = 40;
async function pendingBooking(userId: string) {
  const ids = await getIds();
  // a distinct day per booking so the shared demo cabin never collides
  const r = await createBooking({ userId, locationId: ids.locationId, items: [{ serviceId: ids.sleepId, resourceId: ids.cabinId, startsAt: futureSlot(day++, 3), durationMin: 90 }] });
  return r;
}
const balanceOf = async (corpId: string) => (await sql<{ b: number }[]>`select credit_balance_cents as b from corporate_accounts where id = ${corpId}`)[0]!.b;

describe("RIPOSE BUSINESS company accounts", () => {
  it("pays a booking from company credit, then credits it back on refund", async () => {
    const corp = await makeCorp(10_000, null);
    const u = await member(corp, "corp-pay", null);
    const b = await pendingBooking(u);
    await payBookingWithCorporate(u, b.bookingId, corp);
    const [bk] = await sql<{ status: string; corporate_account_id: string }[]>`select status, corporate_account_id from bookings where id = ${b.bookingId}`;
    expect(bk!.status).toBe("confirmed");
    expect(bk!.corporate_account_id).toBe(corp);
    expect(await balanceOf(corp)).toBe(10_000 - b.totalCents);
    const [p] = await sql<{ id: string }[]>`select id from payments where booking_id = ${b.bookingId} and provider = 'corporate_credit'`;
    await refundPayment(p!.id, b.totalCents, "test", null);
    expect(await balanceOf(corp)).toBe(10_000);
  });

  it("refuses beyond the member allowance, the balance, or for non-members — and debits nothing", async () => {
    const corp = await makeCorp(10_000, null);
    const small = await member(corp, "corp-allow", 100);
    const b1 = await pendingBooking(small);
    await expect(payBookingWithCorporate(small, b1.bookingId, corp)).rejects.toMatchObject({ code: "corporate_allowance" });

    const poor = await makeCorp(50, null);
    const u2 = await member(poor, "corp-poor", null);
    const b2 = await pendingBooking(u2);
    await expect(payBookingWithCorporate(u2, b2.bookingId, poor)).rejects.toMatchObject({ code: "corporate_balance" });

    const outsider = await makeUser("corp-outsider");
    const b3 = await pendingBooking(outsider);
    await expect(payBookingWithCorporate(outsider, b3.bookingId, corp)).rejects.toMatchObject({ code: "forbidden_action" });
    expect(await balanceOf(corp)).toBe(10_000);
    expect(await balanceOf(poor)).toBe(50);
  });

  it("enforces the company monthly budget", async () => {
    const corp = await makeCorp(100_000, 100);
    const u = await member(corp, "corp-budget", null);
    const b = await pendingBooking(u);
    await expect(payBookingWithCorporate(u, b.bookingId, corp)).rejects.toMatchObject({ code: "corporate_budget" });
  });

  it("BUSINESS AI hides groups under the k-anonymity threshold; only admins read the dashboard", async () => {
    const corp = await makeCorp(100_000, null);
    const admin = await member(corp, "corp-admin", null, "admin");
    const users = await Promise.all(Array.from({ length: K_ANONYMITY - 1 }, (_, i) => member(corp, `corp-k${i}`, null)));
    for (const u of users) { const b = await pendingBooking(u); await payBookingWithCorporate(u, b.bookingId, corp); }
    let ins = await businessInsights(corp);
    expect(ins.byUniverse).toHaveLength(0);
    expect(ins.suppressedUniverses).toBe(1);
    const last = await member(corp, "corp-k-last", null);
    const b = await pendingBooking(last); await payBookingWithCorporate(last, b.bookingId, corp);
    ins = await businessInsights(corp);
    expect(ins.byUniverse.find((r) => r.universe === "sleep")?.people).toBe(K_ANONYMITY);
    expect(ins.byUniverse.some((r) => r.universe === "health")).toBe(false);

    await expect(corporateDashboard(users[0]!, corp)).rejects.toMatchObject({ code: "forbidden_action" });
    await expect(corporateDashboard(admin, corp)).resolves.toBeTruthy();
  });
});
