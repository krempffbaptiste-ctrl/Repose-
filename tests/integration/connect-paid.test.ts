import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Fake keys: the webhook signature is really verified, no request ever reaches Stripe.
vi.hoisted(() => { process.env.STRIPE_SECRET_KEY = "sk_test_fake"; process.env.STRIPE_WEBHOOK_SECRET = "whsec_fake_for_tests"; });
import Stripe from "stripe";
import { sql } from "@/server/db";
import { paymentProvider } from "@/server/adapters/payments";
import { startPayment } from "@/server/payments";
import { getOrder, placeDirectOrder, releaseUnpaidOrders } from "@/server/connect/orders";
import { refundOrder } from "@/server/connect/admin";
import { POST } from "@/app/api/webhooks/stripe/route";
import { makeUser, userByEmail } from "./helpers";

const SLUG = `test-paid-${Date.now()}`, ADDR = { line1: "1 rue Test", postalCode: "69001", city: "Lyon", country: "FR" };
let productId = "", rateId = "", saved: Record<string, unknown> = {}, refund: ReturnType<typeof vi.spyOn>;
const stock = async () => (await sql<{ s: number }[]>`select stock_quantity as s from connect_products where id = ${productId}`)[0]!.s;
const order = (u: string) => placeDirectOrder(u, { kind: "quote", acquisition: "purchase", config: [{ slug: SLUG, quantity: 2, options: [] }], establishment: "Test (fictif)", contactName: "Test", email: "paid@test.ripose.ai", billing: ADDR, delivery: ADDR, consent: true });
async function webhook(paymentId: string, ref: string, amount: number, secret = "whsec_fake_for_tests") {
  const body = JSON.stringify({ id: `evt_${Math.random().toString(36).slice(2)}`, object: "event", type: "checkout.session.completed", data: { object: { id: ref, object: "checkout.session", payment_status: "paid", amount_total: amount, currency: "eur", metadata: { payment_id: paymentId } } } });
  const sig = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });
  return (await POST(new Request("http://localhost/api/webhooks/stripe", { method: "POST", body, headers: { "stripe-signature": sig } }))).status;
}
beforeAll(async () => {
  saved = (await sql`select direct_orders_enabled, terms_validated, seller_name, seller_address, seller_registration, seller_vat_number from connect_settings`)[0]!;
  productId = (await sql<{ id: string }[]>`insert into connect_products (slug, name, tagline, description, status, published, purchase_price_cents, price_indicative, orderable, stock_quantity) values (${SLUG}, 'Produit de test', '{"fr":"t","en":"t"}', '{"fr":"t","en":"t"}', 'available', true, 100000, false, true, 10) returning id`)[0]!.id;
  rateId = (await sql<{ id: string }[]>`insert into connect_shipping_rates (carrier, country_code, postal_prefix, base_cents, per_unit_cents) values ('Transporteur Test', 'FR', '69', 5000, 1000) returning id`)[0]!.id;
  await sql`update connect_settings set direct_orders_enabled = true, terms_validated = true, seller_name = 'Société Test (fictive)', seller_address = 'x', seller_registration = 'x', seller_vat_number = 'x'`;
  let n = 0;
  vi.spyOn(paymentProvider(), "createCheckout").mockImplementation(async () => { const providerRef = `cs_test_${Date.now()}_${n++}`; return { provider: "stripe", providerRef, redirectUrl: "https://checkout.stripe.com/test" }; });
  refund = vi.spyOn(paymentProvider(), "refund").mockResolvedValue({ providerRef: "re_test", ok: true });
});
afterAll(async () => {
  await sql`update connect_settings set ${sql(saved as never)}`;
  await sql`delete from connect_shipping_rates where id = ${rateId}`;
  await sql`update connect_products set published = false, orderable = false, status = 'discontinued' where id = ${productId}`;
});

describe("card payment of a direct order (Stripe API stubbed, signature verified)", () => {
  it("stays unpaid until the signed webhook, then is confirmed and invoiced once", async () => {
    const u = await makeUser("paid"), before = await stock(), id = await order(u);
    expect(await stock()).toBe(before - 2);
    expect((await getOrder(u, id))!.order).toMatchObject({ status: "pending_payment", payment_status: "awaiting", shipping_cents: 7000, total_cents: Math.round(207000 * 1.2) });
    const { paymentId } = await startPayment(u, "connect_order", id);
    const [p] = await sql<{ provider_ref: string; amount_cents: number }[]>`select provider_ref, amount_cents from payments where id = ${paymentId}`;
    expect(await webhook(paymentId, p!.provider_ref, p!.amount_cents, "whsec_forged")).toBe(400);
    expect(await webhook(paymentId, p!.provider_ref, 1)).toBe(200); // wrong amount: ignored
    expect((await getOrder(u, id))!.order.status).toBe("pending_payment");
    expect(await webhook(paymentId, p!.provider_ref, p!.amount_cents)).toBe(200);
    expect(await webhook(paymentId, p!.provider_ref, p!.amount_cents)).toBe(200);
    const o = (await getOrder(u, id))!;
    expect(o.order).toMatchObject({ status: "confirmed", payment_status: "paid" });
    expect(o.invoices).toHaveLength(1);
    expect(o.invoices[0]!.total_cents).toBe(o.order.total_cents);

    const admin = await userByEmail("founder@demo.ripose.ai");
    await refundOrder(admin, id, "test");
    const after = (await getOrder(u, id))!;
    expect(after.order).toMatchObject({ status: "cancelled", payment_status: "refunded" });
    expect(after.invoices.map((i) => i.kind).sort()).toEqual(["credit_note", "invoice"]);
    expect(await stock()).toBe(before);
  });
  it("an unpaid order is released after 24 h, and a late payment is refunded", async () => {
    const u = await makeUser("late"), before = await stock(), id = await order(u), { paymentId } = await startPayment(u, "connect_order", id);
    await sql`update connect_orders set created_at = now() - interval '25 hours' where id = ${id}`;
    await releaseUnpaidOrders();
    expect((await getOrder(u, id))!.order.status).toBe("cancelled");
    expect(await stock()).toBe(before);
    const [p] = await sql<{ provider_ref: string; amount_cents: number }[]>`select provider_ref, amount_cents from payments where id = ${paymentId}`;
    refund.mockClear();
    await webhook(paymentId, p!.provider_ref, p!.amount_cents);
    expect(refund).toHaveBeenCalledTimes(1);
    expect((await getOrder(u, id))!.order.status).toBe("cancelled");
    expect(await stock()).toBe(before);
  });
  it("only an authorised buyer can start the payment", async () => {
    const id = await order(await makeUser("owner"));
    await expect(startPayment(await makeUser("stranger"), "connect_order", id)).rejects.toMatchObject({ code: "not_payable" });
  });
});
