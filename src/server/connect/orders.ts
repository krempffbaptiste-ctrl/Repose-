import "server-only";
import { asSystem, sql, withUser, type Tx } from "../db";
import { audit } from "../audit";
import { hasPerm } from "../auth";
import { directOrderBlockers, estimateShipping, addressComplete, ORDER_TRANSITIONS, priceConfig, requestSchema, totals, type Address, type Delivery, type OrderStatus, type RequestInput } from "@/lib/connect";
import { ConnectError, getSettings, listOptions, listProducts, listShippingRates } from "./catalog";
import { ensureCustomer, holdStock } from "./quotes";
import { nextRef, notifyBuyers, notifyTeam } from "./refs";

export type OrderRow = {
  id: string; reference: string; customer_id: string; customer_name: string; acquisition: "purchase" | "rental"; status: OrderStatus; payment_method: string; payment_status: string; contact_name: string; email: string; phone: string | null; vat_number: string | null;
  billing: Partial<Address>; delivery: Partial<Delivery>; currency: string; vat_rate: number; subtotal_cents: number; shipping_cents: number; tax_cents: number; total_cents: number; carrier: string | null; tracking_number: string | null; planned_delivery: string | null; is_demo: boolean; created_at: Date; quote_reference: string | null;
};
const COLS = `o.id, o.reference, o.customer_id, c.name as customer_name, o.acquisition, o.status, o.payment_method, o.payment_status, o.contact_name, o.email::text as email, o.phone, o.vat_number, o.billing, o.delivery, trim(o.currency) as currency, o.vat_rate::float as vat_rate,
  o.subtotal_cents, o.shipping_cents, o.tax_cents, o.total_cents, o.carrier, o.tracking_number, to_char(o.planned_delivery,'YYYY-MM-DD') as planned_delivery, o.is_demo, o.created_at, q.reference as quote_reference`;

/**
 * Direct order. Only possible when every condition of `directOrderBlockers` is met (available product, confirmed price,
 * real stock, validated terms, configured carrier, live payment provider). The order stays `pending_payment` until the
 * signed Stripe webhook confirms the money was received.
 */
export async function placeDirectOrder(userId: string, raw: RequestInput) {
  const d = requestSchema.parse({ ...raw, kind: "quote" });
  if (!addressComplete(d.billing) || !addressComplete(d.delivery)) throw new ConnectError("address_required");
  const [products, options, rates, settings] = await Promise.all([listProducts(), listOptions(), listShippingRates(), getSettings()]);
  let priced;
  try { priced = priceConfig(d.config, d.acquisition!, products, options); } catch { throw new ConnectError("invalid_configuration"); }
  const ship = d.delivery.installation ? null : estimateShipping(rates, d.delivery.country, d.delivery.postalCode, priced.units);
  const blockers = directOrderBlockers({ config: d.config, acquisition: d.acquisition!, products, priced, settings, country: d.delivery.country === "FR" ? d.billing.country : d.delivery.country, shippingCents: ship?.cents ?? null });
  if (blockers.length || !ship) throw new ConnectError("direct_order_unavailable");
  const t = totals(priced.subtotalCents, ship.cents, settings.vat_rate);
  const id = await asSystem(async (tx) => {
    const customerId = await ensureCustomer(tx, userId, { establishment: d.establishment, segment: d.segment, vatNumber: d.vatNumber || null, phone: d.phone || null, billing: d.billing, delivery: d.delivery });
    await holdStock(tx, priced.lines.map((l) => ({ product_id: l.productId, option_id: l.optionId, quantity: l.quantity })));
    const [o] = await tx<{ id: string }[]>`insert into connect_orders (reference, customer_id, user_id, acquisition, status, payment_method, contact_name, email, phone, vat_number, billing, delivery, currency, vat_rate, subtotal_cents, shipping_cents, tax_cents, total_cents, carrier, stock_held)
      values (${await nextRef(tx, "CMD")}, ${customerId}, ${userId}, 'purchase', 'pending_payment', 'card', ${d.contactName}, ${d.email}, ${d.phone || null}, ${d.vatNumber || null}, ${tx.json(d.billing)}, ${tx.json(d.delivery)}, ${priced.currency}, ${settings.vat_rate}, ${priced.subtotalCents}, ${ship.cents}, ${t.taxCents}, ${t.totalCents}, ${ship.carrier}, true) returning id`;
    for (const [i, l] of priced.lines.entries()) await tx`insert into connect_order_lines (order_id, product_id, option_id, label, quantity, unit_cents, position) values (${o!.id}, ${l.productId}, ${l.optionId}, ${l.label.fr}, ${l.quantity}, ${l.unitCents}, ${i})`;
    await tx`insert into connect_order_events (order_id, status) values (${o!.id}, 'pending_payment')`;
    return o!.id;
  });
  return id;
}

/** Called by payments.confirmPaymentInTx only (verified webhook). False = the order can no longer be fulfilled → automatic refund. */
export async function confirmConnectOrderInTx(tx: Tx, orderId: string): Promise<boolean> {
  const ok = await tx`update connect_orders set status = 'confirmed', payment_status = 'paid', updated_at = now() where id = ${orderId} and status = 'pending_payment' returning id`;
  if (ok.length) await tx`insert into connect_order_events (order_id, status) values (${orderId}, 'confirmed')`;
  return ok.length > 0;
}

async function releaseStock(tx: Tx, orderId: string) {
  const held = await tx`update connect_orders set stock_held = false where id = ${orderId} and stock_held returning id`;
  if (held.length) await tx`update connect_products p set stock_quantity = p.stock_quantity + l.quantity, updated_at = now() from connect_order_lines l where l.order_id = ${orderId} and l.product_id = p.id and l.option_id is null and p.stock_quantity is not null`;
}

/** Unpaid card orders older than 24 h are cancelled and their stock is released. A later payment is refunded automatically. */
export async function releaseUnpaidOrders(): Promise<number> {
  const due = await sql<{ id: string }[]>`select id from connect_orders where status = 'pending_payment' and created_at < now() - interval '24 hours' limit 200`;
  let n = 0;
  for (const o of due) n += await asSystem(async (tx) => {
    const ok = await tx`update connect_orders set status = 'cancelled', updated_at = now() where id = ${o.id} and status = 'pending_payment' returning id`;
    if (!ok.length) return 0;
    await tx`update payments set status = 'cancelled', failure_reason = 'order_expired' where connect_order_id = ${o.id} and status = 'requires_payment'`;
    await tx`insert into connect_order_events (order_id, status) values (${o.id}, 'cancelled')`;
    await releaseStock(tx, o.id);
    return 1;
  });
  return n;
}

export async function listOrders(userId: string, opts: { customerId?: string; status?: string; limit?: number } = {}) {
  return withUser(userId, (tx) => tx<(OrderRow & { units: number })[]>`select ${tx.unsafe(COLS)}, (select coalesce(sum(quantity),0)::int from connect_order_lines l where l.order_id = o.id and l.option_id is null) as units
    from connect_orders o join connect_customers c on c.id = o.customer_id left join connect_quotes q on q.id = o.quote_id
    where (${opts.customerId ?? null}::uuid is null or o.customer_id = ${opts.customerId ?? null}) and (${opts.status ?? null}::text is null or o.status = ${opts.status ?? null}) order by o.created_at desc limit ${opts.limit ?? 200}`);
}
export async function getOrder(userId: string, id: string) {
  return withUser(userId, async (tx) => {
    const [order] = await tx<OrderRow[]>`select ${tx.unsafe(COLS)} from connect_orders o join connect_customers c on c.id = o.customer_id left join connect_quotes q on q.id = o.quote_id where o.id = ${id}`;
    if (!order) return null;
    const lines = await tx<{ id: string; label: string; quantity: number; unit_cents: number; product_id: string | null; option_id: string | null }[]>`select id, label, quantity, unit_cents, product_id, option_id from connect_order_lines where order_id = ${id} order by position`;
    const events = await tx<{ status: OrderStatus; note: string | null; created_at: Date }[]>`select status, note, created_at from connect_order_events where order_id = ${id} order by created_at, id`;
    const invoices = await tx<{ id: string; number: string; kind: string; total_cents: number; issued_at: Date }[]>`select id, number, kind, total_cents, issued_at from invoices where connect_order_id = ${id} order by issued_at`;
    return { order, lines, events, invoices };
  });
}

/** Team action: move an order forward or cancel it, with an optional note and delivery details. */
export async function updateOrder(actorId: string, id: string, p: { status?: OrderStatus; note?: string | null; carrier?: string | null; tracking?: string | null; planned?: string | null }) {
  if (!(await hasPerm(actorId, "connect.manage"))) throw new ConnectError("forbidden");
  const r = await asSystem(async (tx) => {
    const [o] = await tx<{ status: OrderStatus; customer_id: string; reference: string; payment_method: string; payment_status: string }[]>`select status, customer_id, reference, payment_method, payment_status from connect_orders where id = ${id} for update`;
    if (!o) throw new ConnectError("not_found");
    const next = p.status && p.status !== o.status ? p.status : null;
    if (next && !ORDER_TRANSITIONS[o.status].includes(next)) throw new ConnectError("invalid_transition");
    // money received must be returned first: see cancelPaidOrder
    if (next === "cancelled" && o.payment_status === "paid") throw new ConnectError("refund_first");
    await tx`update connect_orders set status = ${next ?? o.status}, carrier = ${p.carrier ?? null}, tracking_number = ${p.tracking ?? null}, planned_delivery = ${p.planned ?? null}, updated_at = now() where id = ${id}`;
    if (next || p.note) await tx`insert into connect_order_events (order_id, status, note) values (${id}, ${next ?? o.status}, ${p.note ?? null})`;
    if (next === "cancelled") {
      await tx`update payments set status = 'cancelled', failure_reason = 'order_cancelled' where connect_order_id = ${id} and status = 'requires_payment'`;
      await tx`update connect_contracts set status = 'terminated' where order_id = ${id} and status = 'draft'`;
      await releaseStock(tx, id);
    }
    await audit({ actorId, action: "connect.order_update", entity: "connect_order", entityId: id, metadata: { from: o.status, to: next ?? o.status, planned: p.planned ?? null } }, tx);
    return { next, ...o };
  });
  if (r.next) await notifyBuyers(r.customer_id, { kind: "connect_order_status", title: { fr: "Votre commande a évolué", en: "Your order has been updated" }, body: { fr: `Commande ${r.reference} : consultez son suivi dans votre espace.`, en: `Order ${r.reference}: see its progress in your space.` }, link: `/connect/espace/commandes/${id}` });
}

/** Mark a refunded order cancelled and give stock back. Called by refundPayment after a full refund. */
export async function onConnectRefundInTx(tx: Tx, orderId: string) {
  // refund of a duplicate payment: the order itself is still paid by the other one
  if ((await tx`select 1 from payments where connect_order_id = ${orderId} and status in ('succeeded','partially_refunded') limit 1`).length) return;
  const [o] = await tx<{ status: OrderStatus }[]>`update connect_orders set payment_status = 'refunded', updated_at = now() where id = ${orderId} returning status`;
  if (o && ["confirmed", "in_preparation"].includes(o.status)) {
    await tx`update connect_orders set status = 'cancelled' where id = ${orderId}`;
    await tx`insert into connect_order_events (order_id, status) values (${orderId}, 'cancelled')`;
    await releaseStock(tx, orderId);
  }
}

export async function notifyOrderPaid(orderId: string) {
  const [o] = await sql<{ reference: string }[]>`select reference from connect_orders where id = ${orderId}`;
  if (o) await notifyTeam({ kind: "connect_order", title: { fr: "Commande payée", en: "Order paid" }, body: { fr: `Commande ${o.reference} : paiement confirmé.`, en: `Order ${o.reference}: payment confirmed.` }, link: `/admin/connect/orders/${orderId}` });
}
