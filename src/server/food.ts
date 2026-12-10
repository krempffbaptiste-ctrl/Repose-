import "server-only";
import { asSystem, sql, withUser, type Tx } from "./db";
import { BookingError, issueGrant } from "./booking";
import { includedTax } from "@/lib/pricing";
import { addMinutes } from "@/lib/time";
import { audit } from "./audit";

export type CartLine = { productId: string; quantity: number };

export async function menuAt(locationId: string) {
  return sql<{ id: string; sku: string; category: string; name: Record<string, string>; description: Record<string, string>; price_cents: number; currency: string; allergens: string[]; nutrition: Record<string, number>; quantity: number }[]>`
    select p.id, p.sku, p.category, p.name, p.description, p.price_cents, p.currency, p.allergens, p.nutrition, i.quantity
    from products p join inventory i on i.product_id = p.id and i.location_id = ${locationId} where p.active order by p.category, p.sku`;
}

/** Create an order. Stock is reserved atomically (conditional decrement); fails if insufficient. */
export async function createOrder(userId: string, locationId: string, lines: CartLine[], bookingId: string | null = null) {
  const clean = lines.filter((l) => l.quantity > 0).slice(0, 30);
  if (!clean.length) throw new BookingError("invalid_items");
  return asSystem(async (tx) => {
    const [loc] = await tx<{ currency: string; status: string }[]>`select currency, status from locations where id = ${locationId}`;
    if (!loc || loc.status === "preparing") throw new BookingError("location_not_open");
    let subtotal = 0, tax = 0;
    const priced: { productId: string; qty: number; unit: number; vat: number }[] = [];
    for (const l of clean) {
      const qty = Math.min(20, Math.max(1, Math.floor(l.quantity)));
      const [p] = await tx<{ price_cents: number; vat_rate: string }[]>`select price_cents, vat_rate from products where id = ${l.productId} and active`;
      if (!p) throw new BookingError("invalid_items");
      const dec = await tx`update inventory set quantity = quantity - ${qty}, updated_at = now() where location_id = ${locationId} and product_id = ${l.productId} and quantity >= ${qty} returning quantity`;
      if (!dec.length) throw new BookingError("out_of_stock");
      subtotal += p.price_cents * qty;
      tax += includedTax(p.price_cents * qty, Number(p.vat_rate));
      priced.push({ productId: l.productId, qty, unit: p.price_cents, vat: Number(p.vat_rate) });
    }
    const [o] = await tx<{ id: string }[]>`insert into orders (user_id, location_id, booking_id, status, subtotal_cents, tax_cents, total_cents, currency, pickup_after)
      values (${userId}, ${locationId}, ${bookingId}, 'pending_payment', ${subtotal}, ${tax}, ${subtotal}, ${loc.currency}, now() + interval '15 minutes') returning id`;
    for (const p of priced) await tx`insert into order_items (order_id, product_id, quantity, unit_price_cents, vat_rate) values (${o!.id}, ${p.productId}, ${p.qty}, ${p.unit}, ${p.vat})`;
    return { orderId: o!.id, totalCents: subtotal };
  });
}

/** Returns false when the order can no longer be paid (cancelled, already paid): the caller refunds. */
export async function confirmOrderInTx(tx: Tx, orderId: string): Promise<boolean> {
  const [o] = await tx<{ id: string; user_id: string; location_id: string; status: string }[]>`select id, user_id, location_id, status from orders where id = ${orderId} for update`;
  if (!o || o.status !== "pending_payment") return false;
  await tx`update orders set status = 'paid' where id = ${orderId}`;
  const now = new Date();
  await issueGrant(tx, { userId: o.user_id, locationId: o.location_id, orderId, kind: "pickup", validFrom: now, validUntil: addMinutes(now, 24 * 60), maxUses: 1 });
  return true;
}

/** Unpaid orders older than 20 minutes are cancelled and their stock released. */
export async function releaseStaleOrders() {
  await asSystem(async (tx) => {
    const stale = await tx<{ id: string; location_id: string }[]>`update orders set status = 'cancelled' where status = 'pending_payment' and created_at < now() - interval '20 minutes' returning id, location_id`;
    for (const o of stale) {
      await tx`update payments set status = 'cancelled', failure_reason = 'order_expired' where order_id = ${o.id} and status = 'requires_payment'`;
      await tx`update inventory i set quantity = i.quantity + oi.quantity from order_items oi where oi.order_id = ${o.id} and i.product_id = oi.product_id and i.location_id = ${o.location_id}`;
    }
  });
}

const ORDER_TRANSITIONS: Record<string, string[]> = {
  paid: ["preparing", "ready", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["collected", "cancelled"],
};

/** Staff order workflow. Only forward transitions are allowed; cancelling a paid order refunds it and revokes the pickup code. */
export async function setOrderStatus(actorId: string, orderId: string, status: "preparing" | "ready" | "collected" | "cancelled") {
  const rows = await withUser(actorId, async (tx) => {
    const [o] = await tx<{ id: string; status: string; location_id: string }[]>`select id, status, location_id from orders where id = ${orderId} and app.has_perm('food.manage', location_id) for update`;
    if (!o || !(ORDER_TRANSITIONS[o.status] ?? []).includes(status)) return [];
    await tx`update orders set status = ${status} where id = ${orderId}`;
    if (status === "cancelled") {
      await tx`update inventory i set quantity = i.quantity + oi.quantity from order_items oi where oi.order_id = ${orderId} and i.product_id = oi.product_id and i.location_id = ${o.location_id}`;
    }
    return [{ id: o.id, location_id: o.location_id }];
  });
  if (rows[0]) await audit({ actorId, action: `food.order_${status}`, entity: "order", entityId: orderId, locationId: rows[0].location_id });
  if (rows.length && status === "cancelled") {
    await sql`update access_grants set status = 'revoked', revoked_at = now(), revoked_by = ${actorId}, revoke_reason = 'order_cancelled' where order_id = ${orderId} and status = 'active'`;
    const { refundPayment } = await import("./payments");
    const pays = await sql<{ id: string; amount_cents: number; refunded_cents: number }[]>`select id, amount_cents, refunded_cents from payments where order_id = ${orderId} and status in ('succeeded','partially_refunded')`;
    for (const p of pays) await refundPayment(p.id, p.amount_cents - p.refunded_cents, "order_cancelled_by_staff", actorId, { key: `order-cancel:${orderId}:${p.id}` });
  }
  return rows;
}

/** Customer cancels an unpaid order: stock is released atomically. Paid orders go through support/refund. */
export async function cancelPendingOrder(userId: string, orderId: string) {
  return asSystem(async (tx) => {
    const [o] = await tx<{ id: string; location_id: string }[]>`update orders set status = 'cancelled' where id = ${orderId} and user_id = ${userId} and status = 'pending_payment' returning id, location_id`;
    if (!o) throw new BookingError("not_cancellable");
    await tx`update inventory i set quantity = i.quantity + oi.quantity from order_items oi where oi.order_id = ${o.id} and i.product_id = oi.product_id and i.location_id = ${o.location_id}`;
    await tx`update payments set status = 'cancelled' where order_id = ${o.id} and status = 'requires_payment'`;
    return true;
  });
}

export async function myOrders(userId: string, limit = 10) {
  return withUser(userId, (tx) => tx<{ id: string; reference: string; status: string; total_cents: number; currency: string; created_at: Date; location_name: string }[]>`
    select o.id, o.reference, o.status, o.total_cents, o.currency, o.created_at, l.name as location_name
    from orders o join locations l on l.id = o.location_id where o.user_id = ${userId} order by o.created_at desc limit ${limit}`);
}

export async function orderDetail(userId: string, orderId: string) {
  return withUser(userId, async (tx) => {
    const [o] = await tx<{ id: string; reference: string; status: string; subtotal_cents: number; tax_cents: number; total_cents: number; currency: string; pickup_after: Date | null; created_at: Date; location_name: string; location_slug: string; timezone: string }[]>`
      select o.id, o.reference, o.status, o.subtotal_cents, o.tax_cents, o.total_cents, o.currency, o.pickup_after, o.created_at, l.name as location_name, l.slug as location_slug, l.timezone
      from orders o join locations l on l.id = o.location_id where o.id = ${orderId} and o.user_id = ${userId}`;
    if (!o) return null;
    const items = await tx<{ name: Record<string, string>; quantity: number; unit_price_cents: number }[]>`
      select p.name, oi.quantity, oi.unit_price_cents from order_items oi join products p on p.id = oi.product_id where oi.order_id = ${orderId}`;
    const [grant] = await tx<{ id: string }[]>`select id from access_grants where order_id = ${orderId} and status = 'active' and valid_until > now() limit 1`;
    const [invoice] = await tx<{ id: string }[]>`select i.id from invoices i join payments p on p.id = i.payment_id where p.order_id = ${orderId} and i.kind = 'invoice' limit 1`;
    return { order: o, items, grantId: grant?.id ?? null, invoiceId: invoice?.id ?? null };
  });
}
