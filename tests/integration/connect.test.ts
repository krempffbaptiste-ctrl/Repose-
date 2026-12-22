import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql, withUser } from "@/server/db";
import { sha256 } from "@/server/crypto";
import { localDateStr, shiftDateStr, zonedToUtc } from "@/lib/time";
import { startPayment } from "@/server/payments";
import { claimQuote, declineQuote, acceptQuote, getQuote, submitRequest } from "@/server/connect/quotes";
import { getOrder, listOrders, placeDirectOrder, updateOrder } from "@/server/connect/orders";
import * as S from "@/server/connect/space";
import * as A from "@/server/connect/admin";
import { makeUser, userByEmail } from "./helpers";

const SLUG = `test-available-${Date.now()}`;
let admin = "", availableId = "", saved: Record<string, unknown> = {};
const input = (p: object = {}) => ({ kind: "quote" as const, acquisition: "purchase" as const, config: [{ slug: "ripose-cocoon-essential", quantity: 2, options: ["logo"] }], establishment: "Établissement Test (fictif)", contactName: "Contact Test", email: `c-${Math.random().toString(36).slice(2)}@test.ripose.ai`, consent: true as const, ...p });
const FULL = { line1: "1 rue Test", postalCode: "69001", city: "Lyon", country: "FR" };
const settings = (p: Record<string, unknown>) => sql`update connect_settings set ${sql(p as never)}`;
const q = async (reference: string) => (await sql<{ id: string; subtotal_cents: number; status: string; indicative: boolean; has_unpriced: boolean; customer_id: string | null }[]>`select id, subtotal_cents, status, indicative, has_unpriced, customer_id from connect_quotes where reference = ${reference}`)[0]!;
const stock = async () => (await sql<{ s: number }[]>`select stock_quantity as s from connect_products where id = ${availableId}`)[0]!.s;

/** A quote for a really available product, priced and sent by the team. */
async function sentQuote(user: string, acquisition: "purchase" | "rental" = "purchase", quantity = 2) {
  const r = await submitRequest(input({ acquisition, config: [{ slug: SLUG, quantity, options: [] }], billing: FULL, delivery: FULL }), user);
  const row = await q(r.reference);
  const lines = await sql<{ id: string }[]>`select id from connect_quote_lines where quote_id = ${row.id}`;
  await A.sendQuote(admin, row.id, { unitCents: Object.fromEntries(lines.map((l) => [l.id, 100000])), shippingCents: 5000, validDays: 30, message: null });
  return row.id;
}

beforeAll(async () => {
  admin = await userByEmail("admin@demo.ripose.ai");
  saved = (await sql`select direct_orders_enabled, terms_validated, seller_name, seller_address, seller_registration, seller_vat_number from connect_settings`)[0]!;
  const [p] = await sql<{ id: string }[]>`insert into connect_products (slug, name, tagline, description, status, published, purchase_price_cents, rental_price_cents, price_indicative, orderable, stock_quantity)
    values (${SLUG}, 'Produit de test', '{"fr":"t","en":"t"}', '{"fr":"t","en":"t"}', 'available', true, 100000, 5000, false, true, 20) returning id`;
  availableId = p!.id;
});
afterAll(async () => {
  await settings(saved);
  await sql`update connect_products set published = false, orderable = false, status = 'discontinued' where id = ${availableId}`;
});

describe("requests and quotes", () => {
  it("prices are recomputed on the server; options without a price stay to be quoted", async () => {
    const r = await submitRequest({ ...input(), subtotal_cents: 1 } as never, null);
    expect(await q(r.reference)).toMatchObject({ subtotal_cents: 318000, has_unpriced: true, indicative: true, status: "new", customer_id: null });
    await expect(submitRequest(input({ config: [{ slug: "ripose-cocoon-pro", quantity: 1, options: ["usb_c"] }] }), null)).rejects.toMatchObject({ code: "invalid_configuration" });
  });
  it("a visitor's request opens only with its secret link, and joins a space only with it", async () => {
    const r = await submitRequest(input(), null), other = await makeUser("cq-other"), u = await makeUser("cq-claim");
    expect((await getQuote(r.reference, { token: r.token }))?.quote.reference).toBe(r.reference);
    expect(await getQuote(r.reference, { token: "wrong" })).toBeNull();
    expect(await getQuote(r.reference, { userId: other })).toBeNull();
    await expect(claimQuote(other, r.reference, "wrong")).rejects.toMatchObject({ code: "not_found" });
    await claimQuote(u, r.reference, r.token);
    expect((await getQuote(r.reference, { userId: u }))?.quote.reference).toBe(r.reference);
    expect(await getQuote(r.reference, { userId: other })).toBeNull();
    await expect(claimQuote(other, r.reference, r.token)).rejects.toMatchObject({ code: "already_claimed" });
  });
  it("a product still at design stage can be quoted for information but never accepted", async () => {
    await settings({ terms_validated: true });
    const u = await makeUser("cq-concept"), r = await submitRequest(input({ billing: FULL, delivery: FULL }), u), row = await q(r.reference);
    const lines = await sql<{ id: string }[]>`select id from connect_quote_lines where quote_id = ${row.id}`;
    await expect(A.sendQuote(admin, row.id, { unitCents: {}, shippingCents: 0, validDays: 30, message: null })).rejects.toMatchObject({ code: "price_missing" });
    await A.sendQuote(admin, row.id, { unitCents: Object.fromEntries(lines.map((l) => [l.id, 1000])), shippingCents: 0, validDays: 30, message: null });
    expect(await q(r.reference)).toMatchObject({ status: "sent", indicative: true });
    await expect(acceptQuote(u, row.id)).rejects.toMatchObject({ code: "quote_not_acceptable" });
  });
  it("accepting a final quote creates one order and takes the stock once, even with a double click", async () => {
    await settings({ terms_validated: true });
    const u = await makeUser("cq-accept"), id = await sentQuote(u), before = await stock();
    const res = await Promise.allSettled([acceptQuote(u, id), acceptQuote(u, id)]);
    expect(res.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(await stock()).toBe(before - 2);
    const orderId = (res.find((x) => x.status === "fulfilled") as PromiseFulfilledResult<string>).value, o = await getOrder(u, orderId);
    expect(o!.order).toMatchObject({ status: "confirmed", payment_method: "bank_transfer", payment_status: "awaiting", subtotal_cents: 200000, shipping_cents: 5000, tax_cents: 41000, total_cents: 246000, planned_delivery: null });
    await updateOrder(admin, orderId, { status: "cancelled" });
    expect(await stock()).toBe(before);
    await expect(updateOrder(admin, orderId, { status: "confirmed" })).rejects.toMatchObject({ code: "invalid_transition" });
  });
  it("is refused without validated terms, after expiry, by an outsider and beyond the stock", async () => {
    const u = await makeUser("cq-refuse"), id = await sentQuote(u);
    await settings({ terms_validated: false });
    await expect(acceptQuote(u, id)).rejects.toMatchObject({ code: "quote_not_acceptable" });
    await settings({ terms_validated: true });
    await expect(acceptQuote(await makeUser("cq-out"), id)).rejects.toMatchObject({ code: "forbidden" });
    await sql`update connect_quotes set valid_until = current_date - 1 where id = ${id}`;
    await expect(acceptQuote(u, id)).rejects.toMatchObject({ code: "quote_expired" });
    const big = await sentQuote(u, "purchase", 400);
    await expect(acceptQuote(u, big)).rejects.toMatchObject({ code: "out_of_stock" });
    await declineQuote(u, big);
    await expect(declineQuote(u, big)).rejects.toMatchObject({ code: "quote_not_open" });
  });
  it("a rental quote drafts a contract; a transfer is recorded by the team only once the seller is complete", async () => {
    await settings({ terms_validated: true, seller_name: null });
    const u = await makeUser("cq-rent"), orderId = await acceptQuote(u, await sentQuote(u, "rental", 1)), [m] = await S.memberships(u);
    expect((await S.listContracts(u, m!.customer_id))[0]).toMatchObject({ status: "draft", monthly_cents: 100000 });
    await expect(A.markTransferPaid(u, orderId, "REF")).rejects.toMatchObject({ code: "forbidden" });
    await expect(A.markTransferPaid(admin, orderId, "REF")).rejects.toMatchObject({ code: "seller_incomplete" });
    await settings({ seller_name: "Société Test (fictive)", seller_address: "1 rue Test", seller_registration: "000000000", seller_vat_number: "FR00000000000" });
    await A.markTransferPaid(admin, orderId, "REF");
    await expect(A.markTransferPaid(admin, orderId, "REF")).rejects.toMatchObject({ code: "not_payable" });
    const inv = await S.listInvoices(u, m!.customer_id);
    expect(inv).toHaveLength(1);
    expect(inv[0]!.total_cents).toBe((await getOrder(u, orderId))!.order.total_cents);
    await expect(updateOrder(admin, orderId, { status: "cancelled" })).rejects.toMatchObject({ code: "refund_first" });
  });
});

describe("direct orders and payments", () => {
  it("are refused while Stripe is not connected, whatever the settings say", async () => {
    await settings({ terms_validated: true });
    const u = await makeUser("co-direct");
    await expect(placeDirectOrder(u, input({ config: [{ slug: SLUG, quantity: 1, options: [] }], billing: FULL, delivery: FULL }))).rejects.toMatchObject({ code: "direct_order_unavailable" });
    await expect(placeDirectOrder(u, input({ config: [{ slug: SLUG, quantity: 1, options: [] }] }))).rejects.toMatchObject({ code: "address_required" });
    await expect(A.saveSettings(admin, { directOrders: true, terms: true, threshold: 5, validityDays: 30, vatRate: 0.2, sellerName: "x", sellerAddress: "x", sellerRegistration: "x", sellerVat: "x" })).rejects.toMatchObject({ code: "direct_orders_requirements" });
  });
  it("an equipment order can never be paid with the simulated provider", async () => {
    await settings({ terms_validated: true });
    const u = await makeUser("co-sandbox"), id = await acceptQuote(u, await sentQuote(u, "purchase", 1));
    await sql`update connect_orders set status = 'pending_payment', payment_method = 'card' where id = ${id}`;
    await expect(startPayment(u, "connect_order", id)).rejects.toMatchObject({ code: "not_payable" });
    await expect(sql`insert into payments (user_id, connect_order_id, purpose, provider, idempotency_key, amount_cents, currency, status) values (${u}, ${id}, 'connect_order', 'sandbox', ${`t-${id}`}, 1, 'EUR', 'succeeded')`).rejects.toMatchObject({ code: "23514" });
  });
  it("the database refuses to open orders on a product that is not available with a confirmed price and real stock", async () => {
    await expect(sql`update connect_products set orderable = true where slug = 'ripose-cocoon-pro'`).rejects.toMatchObject({ code: "23514" });
    await expect(A.saveProduct(await makeUser("cp"), {} as never)).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("customer space isolation and privacy", () => {
  async function establishment(size: number) {
    const users = await Promise.all(Array.from({ length: size }, (_, i) => makeUser(`cs-${i}`)));
    const [c] = await sql<{ id: string }[]>`insert into connect_customers (name) values ('Établissement Test (fictif)') returning id`;
    for (const [i, u] of users.entries()) await sql`insert into connect_members (customer_id, user_id, role) values (${c!.id}, ${u}, ${i === 0 ? "owner" : "member"})`;
    const [unit] = await sql<{ id: string }[]>`insert into connect_units (customer_id, product_id, label) values (${c!.id}, ${availableId}, 'Test 1') returning id`;
    return { id: c!.id, users, unit: unit!.id };
  }
  const slot = (day: number, time: string) => zonedToUtc(shiftDateStr(localDateStr(new Date(), "Europe/Paris"), day), time, "Europe/Paris");

  it("another establishment sees nothing; a plain member sees no commercial data", async () => {
    const a = await establishment(2), b = await establishment(1);
    await sql`insert into connect_quotes (reference, establishment, contact_name, email, customer_id, token_hash) values (${`DEV-2000-${Math.floor(Math.random() * 1e9)}`}, 'x', 'x', 'x@test.ripose.ai', ${a.id}, ${sha256(String(Math.random()))})`;
    expect(await S.listQuotes(a.users[0]!, a.id)).toHaveLength(1);
    expect(await S.listQuotes(a.users[1]!, a.id)).toHaveLength(0);
    expect(await S.listQuotes(b.users[0]!, a.id)).toHaveLength(0);
    expect(await S.listUnits(b.users[0]!, a.id)).toHaveLength(0);
    expect(await S.getCustomer(b.users[0]!, a.id)).toBeNull();
    expect(await S.team(a.users[1]!, a.id)).toHaveLength(0);
    expect(await listOrders(b.users[0]!, { customerId: a.id })).toHaveLength(0);
    await expect(S.reserve(b.users[0]!, a.unit, slot(1, "10:00"))).rejects.toMatchObject({ code: "not_found" });
    await expect(S.createService(b.users[0]!, { customerId: a.id, unitId: null, category: "question", description: "test" })).rejects.toMatchObject({ code: "forbidden" });
    await expect(S.invite(a.users[1]!, a.id, "x@test.ripose.ai", "member")).rejects.toMatchObject({ code: "forbidden" });
    expect(await S.createService(a.users[1]!, { customerId: a.id, unitId: a.unit, category: "wear", description: "test" })).toMatch(/^SAV-/);
  });
  it("one slot goes to one person, and nobody (owner and admin included) can read who booked", async () => {
    const e = await establishment(3), at = slot(2, "10:00");
    const res = await Promise.allSettled([S.reserve(e.users[1]!, e.unit, at), S.reserve(e.users[2]!, e.unit, at)]);
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((res.find((r) => r.status === "rejected") as PromiseRejectedResult).reason).toMatchObject({ code: "slot_taken" });
    for (const who of [e.users[0]!, admin]) expect(await withUser(who, (tx) => tx`select user_id from connect_reservations where unit_id = ${e.unit}`)).toHaveLength(0);
    const units = await S.listUnits(e.users[0]!, e.id), day = await S.dayAvailability(e.users[0]!, e.id, units, localDateStr(at, "Europe/Paris"));
    expect(day.get(e.unit)!.find((s) => s.startsAt.getTime() === at.getTime())).toEqual({ startsAt: at, state: "busy", reservationId: undefined });
    await expect(S.reserve(e.users[0]!, e.unit, slot(2, "10:10"))).rejects.toMatchObject({ code: "invalid_slot" });
    await expect(S.reserve(e.users[0]!, e.unit, slot(2, "21:00"))).rejects.toMatchObject({ code: "invalid_slot" });
    await expect(S.reserve(e.users[0]!, e.unit, slot(30, "10:00"))).rejects.toMatchObject({ code: "invalid_slot" });
    await S.setUnitCleaning(e.users[0]!, e.unit);
    await expect(S.reserve(e.users[0]!, e.unit, slot(2, "11:00"))).rejects.toMatchObject({ code: "unit_unavailable" });
  });
  it("usage statistics stay hidden under five different people", async () => {
    const e = await establishment(6);
    const past = (i: number) => slot(-3, `${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
    const add = (i: number) => sql`insert into connect_reservations (unit_id, user_id, starts_at, ends_at) values (${e.unit}, ${e.users[i]!}, ${past(i)}, ${new Date(past(i).getTime() + 1_800_000)})`;
    for (let i = 0; i < 4; i++) await add(i);
    expect(await S.usage(e.users[0]!, e.id)).toEqual([]);
    await add(4);
    expect(await S.usage(e.users[0]!, e.id)).toEqual([{ bucket: "morning", reservations: 5 }]);
    expect(await S.usage(e.users[1]!, e.id).catch(() => [])).toEqual([]);
  });
  it("an invitation is personal and the owner cannot be removed", async () => {
    const e = await establishment(1), [me] = await sql<{ id: string; email: string }[]>`select id, email::text as email from users where id = ${await makeUser("cs-inv")}`;
    const token = `tok-${Math.random()}`;
    await sql`insert into connect_invitations (customer_id, email, role, token_hash, expires_at) values (${e.id}, ${me!.email}, 'member', ${sha256(token)}, now() + interval '1 day')`;
    await expect(S.acceptInvite({ id: await makeUser("cs-thief"), email: "thief@test.ripose.ai" }, token)).rejects.toMatchObject({ code: "invalid_invitation" });
    await S.acceptInvite(me!, token);
    await expect(S.acceptInvite(me!, token)).rejects.toMatchObject({ code: "invalid_invitation" });
    await expect(S.removeMember(me!.id, e.id, e.users[0]!)).rejects.toMatchObject({ code: "forbidden" });
    await expect(S.removeMember(e.users[0]!, e.id, e.users[0]!)).rejects.toMatchObject({ code: "forbidden" });
    await S.removeMember(e.users[0]!, e.id, me!.id);
    expect(await S.memberships(me!.id)).toHaveLength(0);
  });
});

describe("administration", () => {
  it("activity of a demo establishment is flagged as demo and never counted as real", async () => {
    await settings({ terms_validated: true });
    const u = await userByEmail("corporate@demo.ripose.ai"), before = await A.overview(admin);
    const orderId = await acceptQuote(u, await sentQuote(u, "purchase", 1));
    expect((await getOrder(u, orderId))!.order.is_demo).toBe(true);
    expect((await A.overview(admin)).counts).toEqual(before.counts);
    await updateOrder(admin, orderId, { status: "cancelled" });
  });
  it("is refused to customers and location managers", async () => {
    for (const email of ["client@demo.ripose.ai", "corporate@demo.ripose.ai", "manager@demo.ripose.ai"]) {
      const u = await userByEmail(email);
      await expect(A.overview(u)).rejects.toMatchObject({ code: "forbidden" });
      await expect(A.ordersCsv(u)).rejects.toMatchObject({ code: "forbidden" });
      expect(await A.adminProducts(u)).toHaveLength(0);
      expect(await A.adminCustomers(u)).toHaveLength(0);
    }
  });
  it("reports what still blocks sales and exports orders", async () => {
    expect((await A.overview(admin)).readiness).toMatchObject({ stripe: false, enabled: false });
    expect(await A.ordersCsv(admin)).toMatch(/^reference,date,establishment/);
  });
});
