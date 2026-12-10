import "server-only";
import { asSystem, sql, withUser, type Tx } from "./db";
import { BookingError, issueGrant } from "./booking";
import { includedTax } from "@/lib/pricing";
import { addMinutes } from "@/lib/time";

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

export async function confirmOrderInTx(tx: Tx, orderId: string) {
  const [o] = await tx<{ id: string; user_id: string; location_id: string; status: string }[]>`select id, user_id, location_id, status from orders where id = ${orderId} for update`;
  if (!o || o.status !== "pending_payment") return;
  await tx`update orders set status = 'paid' where id = ${orderId}`;
  const now = new Date();
  await issueGrant(tx, { userId: o.user_id, locationId: o.location_id, orderId, kind: "pickup", validFrom: now, validUntil: addMinutes(now, 24 * 60), maxUses: 1 });
}

/** Unpaid orders older than 20 minutes are cancelled and their stock released. */
export async function releaseStaleOrders() {
  await asSystem(async (tx) => {
    const stale = await tx<{ id: string; location_id: string }[]>`update orders set status = 'cancelled' where status = 'pending_payment' and created_at < now() - interval '20 minutes' returning id, location_id`;
    for (const o of stale) {
      await tx`update inventory i set quantity = i.quantity + oi.quantity from order_items oi where oi.order_id = ${o.id} and i.product_id = oi.product_id and i.location_id = ${o.location_id}`;
    }
  });
}

export async function setOrderStatus(actorId: string, orderId: string, status: "preparing" | "ready" | "collected" | "cancelled") {
  return withUser(actorId, (tx) => tx`update orders set status = ${status} where id = ${orderId} and app.has_perm('food.manage', location_id) returning id`);
}
