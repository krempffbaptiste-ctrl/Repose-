import "server-only";
import { asSystem, sql, withUser, type Tx } from "./db";
import { paymentProvider } from "./adapters/payments";
import { BookingError, cancellationPolicy, confirmBookingInTx } from "./booking";
import { audit } from "./audit";
import { notify } from "./notify";
import { includedTax } from "@/lib/pricing";
import { randomUUID } from "node:crypto";
import { captureError } from "./observability";

export type Purpose = "booking" | "order" | "subscription" | "gift_card" | "connect_order";

const SELLER = { name: "RIPOSE (entité juridique à confirmer)", address: "À compléter avant production", vat_number: "À compléter" };

/** Create (or reuse) a payment for the user's pending booking/order/subscription and get a checkout URL. */
export async function startPayment(userId: string, purpose: Purpose, refId: string): Promise<{ redirectUrl: string; paymentId: string }> {
  const ctx = await withUser(userId, async (tx) => {
    const [u] = await tx<{ email: string }[]>`select email from users where id = ${userId}`;
    if (purpose === "booking") {
      const [b] = await tx<{ total_cents: number; currency: string; status: string; reference: string; hold_expires_at: Date | null }[]>`select total_cents, currency, status, reference, hold_expires_at from bookings where id = ${refId} and user_id = ${userId}`;
      if (!b || b.status !== "pending_payment") throw new BookingError(b?.status === "expired" ? "hold_expired" : "not_payable");
      if (b.hold_expires_at && b.hold_expires_at.getTime() <= Date.now()) throw new BookingError("hold_expired");
      return { email: u!.email, amount: b.total_cents, currency: b.currency, description: `RIPOSE — réservation ${b.reference}`, success: `/account/bookings/${refId}?paid=1`, cancel: `/account/bookings/${refId}`, holdUntil: b.hold_expires_at };
    }
    if (purpose === "order") {
      const [o] = await tx<{ total_cents: number; currency: string; status: string; reference: string }[]>`select total_cents, currency, status, reference from orders where id = ${refId} and user_id = ${userId}`;
      if (!o || o.status !== "pending_payment") throw new BookingError("not_payable");
      return { email: u!.email, amount: o.total_cents, currency: o.currency, description: `RIPOSE FOOD — commande ${o.reference}`, success: `/food/orders/${refId}?paid=1`, cancel: `/food/orders/${refId}`, holdUntil: null };
    }
    if (purpose === "subscription") {
      const [s] = await tx<{ price_cents: number; currency: string; status: string; key: string }[]>`
        select p.price_cents, p.currency, s.status, p.key from subscriptions s join membership_plans p on p.id = s.plan_id where s.id = ${refId} and s.user_id = ${userId}`;
      // past_due = renewal of an existing subscription
      if (!s || !["pending_payment", "past_due"].includes(s.status)) throw new BookingError("not_payable");
      return { email: u!.email, amount: s.price_cents, currency: s.currency, description: `RIPOSE PASS ${s.key.toUpperCase()} — 1 mois`, success: `/account/subscription?paid=1`, cancel: `/pass`, holdUntil: null };
    }
    if (purpose === "connect_order") {
      // RLS: only an owner/manager of the establishment can read (hence pay) the order
      const [o] = await tx<{ total_cents: number; currency: string; status: string; reference: string; payment_method: string }[]>`select total_cents, currency, status, reference, payment_method from connect_orders where id = ${refId}`;
      if (!o || o.status !== "pending_payment" || o.payment_method !== "card") throw new BookingError("not_payable");
      return { email: u!.email, amount: o.total_cents, currency: o.currency, description: `RIPOSE CONNECT — commande ${o.reference}`, success: `/connect/espace/commandes/${refId}?paid=1`, cancel: `/connect/espace/commandes/${refId}`, holdUntil: null };
    }
    const [g] = await tx<{ initial_cents: number; currency: string; status: string }[]>`select initial_cents, currency, status from gift_cards where id = ${refId} and purchaser_id = ${userId}`;
    if (!g || g.status !== "pending_payment") throw new BookingError("not_payable");
    return { email: u!.email, amount: g.initial_cents, currency: g.currency, description: "Carte cadeau RIPOSE", success: `/account/rewards?gift=1`, cancel: `/account/rewards`, holdUntil: null };
  });
  if (ctx.amount <= 0) throw new BookingError("nothing_to_pay");

  const provider = paymentProvider();
  // Equipment orders are never paid through the simulation (also enforced by a database constraint).
  if (purpose === "connect_order" && provider.simulated) throw new BookingError("not_payable");
  const col = purpose === "connect_order" ? "connect_order_id" : purpose === "booking" ? "booking_id" : purpose === "order" ? "order_id" : purpose === "subscription" ? "subscription_id" : "gift_card_id";
  // One open payment per target (unique partial index): reuse it, or replace it if provider/amount changed.
  const paymentId = await asSystem(async (tx) => {
    const [open] = await tx<{ id: string; provider: string; amount_cents: number; currency: string }[]>`
      select id, provider, amount_cents, currency from payments where ${tx(col)} = ${refId} and status = 'requires_payment' for update`;
    if (open && open.provider === provider.name && open.amount_cents === ctx.amount && open.currency.trim() === ctx.currency.trim()) return open.id;
    if (open) await tx`update payments set status = 'cancelled', failure_reason = 'superseded' where id = ${open.id}`;
    const [p] = await tx<{ id: string }[]>`
      insert into payments (user_id, booking_id, order_id, subscription_id, gift_card_id, connect_order_id, purpose, provider, idempotency_key, amount_cents, currency, status)
      values (${userId}, ${purpose === "booking" ? refId : null}, ${purpose === "order" ? refId : null}, ${purpose === "subscription" ? refId : null}, ${purpose === "gift_card" ? refId : null}, ${purpose === "connect_order" ? refId : null},
        ${purpose}, ${provider.name}, ${`${purpose}:${refId}:${randomUUID()}`}, ${ctx.amount}, ${ctx.currency}, 'requires_payment')
      on conflict do nothing returning id`;
    if (p) return p.id;
    // a concurrent request created it first
    const [again] = await tx<{ id: string }[]>`select id from payments where ${tx(col)} = ${refId} and status = 'requires_payment'`;
    if (!again) throw new BookingError("not_payable");
    return again.id;
  });
  const [pay] = await sql<{ idempotency_key: string }[]>`select idempotency_key from payments where id = ${paymentId}`;
  // Stripe sessions must live ≥ 30 min. A payment arriving after a booking hold lapsed is still handled
  // safely by confirmPayment (slot re-acquired, or automatic full refund).
  const minExpiry = Date.now() + 31 * 60_000;
  const expiresAt = new Date(Math.max(minExpiry, ctx.holdUntil?.getTime() ?? 0));
  const res = await provider.createCheckout({
    paymentId, idempotencyKey: pay!.idempotency_key, amountCents: ctx.amount, currency: ctx.currency, description: ctx.description,
    customerEmail: ctx.email, successPath: ctx.success, cancelPath: ctx.cancel, expiresAt,
  });
  await sql`update payments set provider_ref = ${res.providerRef} where id = ${paymentId} and status = 'requires_payment'`;
  return { redirectUrl: res.redirectUrl, paymentId };
}

type PaymentRow = { id: string; user_id: string; purpose: Purpose; status: string; amount_cents: number; refunded_cents: number; currency: string; booking_id: string | null; order_id: string | null; subscription_id: string | null; gift_card_id: string | null; connect_order_id: string | null; provider: string; provider_ref: string | null };

type AutoRefund = "slot_lost" | "not_payable" | "duplicate";
export type ConfirmOutcome = { status: "succeeded" | "already" | "auto_refund"; p: PaymentRow; refundReason?: AutoRefund };

/**
 * Record money actually received for a payment, inside the caller's transaction.
 * Money received is never ignored: if the target can no longer be fulfilled (hold lost, booking cancelled,
 * order cancelled, already paid by another payment), the payment is recorded, invoiced and then refunded
 * automatically by `settleConfirmation`.
 */
export async function confirmPaymentInTx(tx: Tx, paymentId: string): Promise<ConfirmOutcome> {
  const [p] = await tx<PaymentRow[]>`select * from payments where id = ${paymentId} for update`;
  if (!p) throw new Error("payment_not_found");
  if (["succeeded", "partially_refunded", "refunded"].includes(p.status)) return { status: "already", p };
  await tx`update payments set status = 'succeeded', succeeded_at = now(), failure_reason = null where id = ${p.id}`;
  let fulfilled = false;
  let refundReason: AutoRefund = "not_payable";
  if (p.purpose === "booking" && p.booking_id) {
    const r = await confirmBookingInTx(tx, p.booking_id);
    if (r.ok && !r.already) fulfilled = true;
    else refundReason = r.ok ? "duplicate" : r.reason;
  } else if (p.purpose === "order" && p.order_id) {
    const { confirmOrderInTx } = await import("./food");
    fulfilled = await confirmOrderInTx(tx, p.order_id);
  } else if (p.purpose === "subscription" && p.subscription_id) {
    const { activateSubscriptionInTx } = await import("./subscriptions");
    fulfilled = await activateSubscriptionInTx(tx, p.subscription_id);
  } else if (p.purpose === "gift_card" && p.gift_card_id) {
    fulfilled = (await tx`update gift_cards set status = 'active' where id = ${p.gift_card_id} and status = 'pending_payment' returning id`).length > 0;
  } else if (p.purpose === "connect_order" && p.connect_order_id) {
    const { confirmConnectOrderInTx } = await import("./connect/orders");
    fulfilled = await confirmConnectOrderInTx(tx, p.connect_order_id);
  }
  await createInvoice(tx, p, p.purpose);
  const row = { ...p, status: "succeeded" };
  return fulfilled ? { status: "succeeded", p: row } : { status: "auto_refund", p: row, refundReason };
}

/** Post-commit side effects of a confirmation: automatic refund or success notification. */
export async function settleConfirmation(o: ConfirmOutcome): Promise<{ status: "succeeded" | "already" | "refunded_slot_lost" | "refunded" }> {
  const p = o.p;
  if (o.status === "auto_refund") {
    const reason = o.refundReason === "slot_lost" ? "slot_lost_after_hold_expiry" : o.refundReason === "duplicate" ? "duplicate_payment" : "target_no_longer_payable";
    const r = await refundPayment(p.id, p.amount_cents, reason, null, { key: `auto:${p.id}` });
    if (!r.ok) await captureError(new Error("auto_refund_failed"), { kind: "payment.auto_refund" });
    await notify(p.user_id, o.refundReason === "slot_lost"
      ? { kind: "booking_slot_lost", title: { fr: "Créneau indisponible — remboursement", en: "Slot unavailable — refunded" }, body: { fr: "Votre paiement est arrivé après l'expiration de la réservation temporaire et le créneau a été pris. Vous êtes intégralement remboursé.", en: "Your payment arrived after the hold expired and the slot was taken. You have been fully refunded." } }
      : { kind: "refund", title: { fr: "Paiement remboursé", en: "Payment refunded" }, body: { fr: "Ce paiement ne correspondait plus à un élément payable (déjà payé, annulé ou expiré). Il est intégralement remboursé.", en: "This payment no longer matched a payable item (already paid, cancelled or expired). It has been fully refunded." } });
    return { status: o.refundReason === "slot_lost" ? "refunded_slot_lost" : "refunded" };
  }
  if (o.status === "succeeded" && p.connect_order_id) {
    const { notifyOrderPaid } = await import("./connect/orders");
    await notifyOrderPaid(p.connect_order_id);
    await notify(p.user_id, { kind: "payment_succeeded", title: { fr: "Paiement confirmé", en: "Payment confirmed" }, body: { fr: "Votre commande est confirmée. Notre équipe vous communiquera la date de livraison.", en: "Your order is confirmed. Our team will let you know the delivery date." }, link: `/connect/espace/commandes/${p.connect_order_id}` });
  } else if (o.status === "succeeded") {
    const link = p.purpose === "booking" ? `/account/bookings/${p.booking_id}` : p.purpose === "order" ? `/food/orders/${p.order_id}` : "/account";
    await notify(p.user_id, { kind: "payment_succeeded", title: { fr: "Paiement confirmé", en: "Payment confirmed" }, body: { fr: "Votre paiement a été validé. Vos titres d'accès sont disponibles dans « Mon accès ».", en: "Your payment is confirmed. Your passes are available in “My access”." }, link });
  }
  return { status: o.status === "already" ? "already" : "succeeded" };
}

/**
 * Server-side confirmation that money was received. Idempotent.
 * Must be called ONLY from a verified source (Stripe signed webhook, or the sandbox server action).
 */
export async function confirmPayment(paymentId: string) {
  const outcome = await asSystem((tx) => confirmPaymentInTx(tx, paymentId));
  return settleConfirmation(outcome);
}

export async function failPayment(paymentId: string, reason: string) {
  await sql`update payments set status = 'failed', failure_reason = ${reason} where id = ${paymentId} and status in ('requires_payment','processing')`;
}

/** Equipment orders are invoiced by the company configured in the RIPOSE CONNECT settings, to the establishment. */
async function connectParties(tx: Tx, orderId: string) {
  const [s] = await tx<{ seller_name: string | null; seller_address: string | null; seller_registration: string | null; seller_vat_number: string | null }[]>`select seller_name, seller_address, seller_registration, seller_vat_number from connect_settings`;
  const [o] = await tx<{ name: string; contact_name: string; email: string; vat_number: string | null; billing: Record<string, string>; reference: string; subtotal_cents: number; shipping_cents: number; tax_cents: number; total_cents: number; currency: string; vat_rate: number; acquisition: string }[]>`
    select c.name, o.contact_name, o.email::text as email, o.vat_number, o.billing, o.reference, o.subtotal_cents, o.shipping_cents, o.tax_cents, o.total_cents, o.currency, o.vat_rate::float as vat_rate, o.acquisition from connect_orders o join connect_customers c on c.id = o.customer_id where o.id = ${orderId}`;
  const lines = await tx<Line[]>`select label, quantity, unit_cents, unit_cents * quantity as total_cents, ${o!.vat_rate}::float as vat_rate from connect_order_lines where order_id = ${orderId} order by position`;
  if (o!.shipping_cents > 0) lines.push({ label: "Livraison", quantity: 1, unit_cents: o!.shipping_cents, total_cents: o!.shipping_cents, vat_rate: o!.vat_rate });
  const b = o!.billing;
  return {
    order: o!, lines: [...lines] as Line[],
    seller: s?.seller_name ? { name: s.seller_name, address: s.seller_address ?? "", registration: s.seller_registration ?? "", vat_number: s.seller_vat_number ?? "" } : SELLER,
    buyer: Object.fromEntries(Object.entries({ name: o!.name, contact: o!.contact_name, address: [b.line1, b.line2, `${b.postalCode ?? ""} ${b.city ?? ""}`.trim(), b.country].filter(Boolean).join(", "), vat_number: o!.vat_number ?? "", email: o!.email, order: o!.reference }).filter(([, v]) => v)),
  };
}

async function nextInvoiceNumber(tx: Tx, prefix: "FA" | "AV") {
  const [seq] = await tx<{ n: string }[]>`select nextval('invoice_seq')::text as n`;
  return `${prefix}-${new Date().getFullYear()}-${seq!.n.padStart(6, "0")}`;
}

/** Invoice for an equipment order settled by bank transfer (team action, at most one per order). */
export async function issueConnectInvoiceInTx(tx: Tx, orderId: string): Promise<string | null> {
  const c = await connectParties(tx, orderId);
  const existing = await tx`select 1 from invoices where connect_order_id = ${orderId} and kind = 'invoice'`;
  if (existing.length) return null;
  const number = await nextInvoiceNumber(tx, "FA");
  await tx`insert into invoices (number, connect_order_id, kind, seller, buyer, lines, subtotal_cents, tax_cents, total_cents, currency)
    values (${number}, ${orderId}, 'invoice', ${tx.json(c.seller)}, ${tx.json(c.buyer)}, ${tx.json(c.lines)}, ${c.order.total_cents - c.order.tax_cents}, ${c.order.tax_cents}, ${c.order.total_cents}, ${c.order.currency})`;
  return number;
}

type Line = { label: string; quantity: number; unit_cents: number; total_cents: number; vat_rate: number };

async function createInvoice(tx: Tx, p: PaymentRow, kind: string, creditNote?: { amount: number; reason: string }) {
  const [u] = await tx<{ email: string; first_name: string | null; last_name: string | null }[]>`select u.email, pr.first_name, pr.last_name from users u left join profiles pr on pr.user_id = u.id where u.id = ${p.user_id}`;
  let lines: Line[];
  let total: number;
  let tax: number;
  const connect = p.connect_order_id ? await connectParties(tx, p.connect_order_id) : null;
  if (creditNote) {
    // VAT of a credit note is prorated from the original invoice (mixed rates, discounts)
    const [inv] = await tx<{ tax_cents: number; total_cents: number }[]>`select tax_cents, total_cents from invoices where payment_id = ${p.id} and kind = 'invoice' order by issued_at limit 1`;
    total = -creditNote.amount;
    tax = inv && inv.total_cents > 0 ? -Math.round((inv.tax_cents * creditNote.amount) / inv.total_cents) : -includedTax(creditNote.amount, 0.2);
    const rate = total - tax !== 0 ? Math.round((tax / (total - tax)) * 10000) / 10000 : 0;
    lines = [{ label: `Remboursement — ${creditNote.reason}`, quantity: 1, unit_cents: total, total_cents: total, vat_rate: rate }];
  } else if (p.booking_id) {
    const [b] = await tx<{ discount_cents: number; tax_cents: number; total_cents: number }[]>`select discount_cents, tax_cents, total_cents from bookings where id = ${p.booking_id}`;
    lines = await tx<Line[]>`select coalesce(s.name->>'fr', s.key) || coalesce(' — ' || r.name, '') as label, bi.quantity, bi.unit_price_cents as unit_cents, bi.total_cents, bi.tax_rate::float as vat_rate
      from booking_items bi join services s on s.id = bi.service_id left join resources r on r.id = bi.resource_id where bi.booking_id = ${p.booking_id}`;
    if (b && b.discount_cents > 0) lines.push({ label: "Remise", quantity: 1, unit_cents: -b.discount_cents, total_cents: -b.discount_cents, vat_rate: lines[0]?.vat_rate ?? 0 });
    total = p.amount_cents;
    // booking tax is computed on the discounted total; scale if the payment covers a different amount
    tax = b && b.total_cents > 0 ? Math.round((b.tax_cents * p.amount_cents) / b.total_cents) : 0;
  } else if (p.order_id) {
    const [o] = await tx<{ tax_cents: number; total_cents: number }[]>`select tax_cents, total_cents from orders where id = ${p.order_id}`;
    lines = await tx<Line[]>`select pr.name->>'fr' as label, oi.quantity, oi.unit_price_cents as unit_cents, oi.unit_price_cents * oi.quantity as total_cents, oi.vat_rate::float as vat_rate
      from order_items oi join products pr on pr.id = oi.product_id where oi.order_id = ${p.order_id}`;
    total = p.amount_cents;
    tax = o && o.total_cents > 0 ? Math.round((o.tax_cents * p.amount_cents) / o.total_cents) : 0;
  } else if (connect) {
    lines = connect.lines;
    total = p.amount_cents;
    tax = connect.order.tax_cents;
  } else {
    const rate = kind === "gift_card" ? 0 : 0.2; // gift cards: VAT due at redemption; PASS VAT rate is an assumption to validate with an accountant
    lines = [{ label: kind === "subscription" ? "Abonnement RIPOSE PASS" : "Carte cadeau RIPOSE", quantity: 1, unit_cents: p.amount_cents, total_cents: p.amount_cents, vat_rate: rate }];
    total = p.amount_cents;
    tax = includedTax(total, rate);
  }
  const number = await nextInvoiceNumber(tx, creditNote ? "AV" : "FA");
  await tx`insert into invoices (number, user_id, payment_id, connect_order_id, kind, seller, buyer, lines, subtotal_cents, tax_cents, total_cents, currency)
    values (${number}, ${p.user_id}, ${p.id}, ${p.connect_order_id}, ${creditNote ? "credit_note" : "invoice"}, ${tx.json(connect?.seller ?? SELLER)},
      ${tx.json(connect?.buyer ?? { email: u?.email ?? "", name: [u?.first_name, u?.last_name].filter(Boolean).join(" ") })},
      ${tx.json(lines)}, ${total - tax}, ${tax}, ${total}, ${p.currency})`;
}

/**
 * Refund (part of) a payment. Concurrency-safe: the amount is reserved under a row lock before the
 * provider is called, so parallel refunds can never exceed what was paid. Only a refund the provider
 * accepted is reported as `ok`; on failure the reservation is released and the refund can be retried.
 */
export async function refundPayment(paymentId: string, amountCents: number, reason: string, actorId: string | null, opts: { key?: string } = {}): Promise<{ amount: number; ok: boolean; duplicate?: boolean }> {
  const reserved = await asSystem(async (tx) => {
    let prevFailed = false;
    if (opts.key) {
      const [prev] = await tx<{ amount_cents: number; status: string }[]>`select amount_cents, status from refunds where idempotency_key = ${opts.key}`;
      if (prev && prev.status !== "failed") return { duplicate: true as const, amount: prev.amount_cents, ok: prev.status === "succeeded" };
      prevFailed = !!prev;
    }
    const [p] = await tx<PaymentRow[]>`select * from payments where id = ${paymentId} for update`;
    if (!p || !["succeeded", "partially_refunded"].includes(p.status)) throw new BookingError(p?.status === "refunded" ? "already_refunded" : "not_refundable");
    const amount = Math.min(Math.floor(amountCents), p.amount_cents - p.refunded_cents);
    if (amount <= 0) throw new BookingError("already_refunded");
    // a retry after a failed attempt needs a fresh provider idempotency key
    const key = opts.key && !prevFailed ? opts.key : `refund:${paymentId}:${randomUUID()}`;
    const [r] = await tx<{ id: string }[]>`insert into refunds (payment_id, amount_cents, reason, status, idempotency_key, requested_by)
      values (${paymentId}, ${amount}, ${reason}, 'pending', ${key}, ${actorId}) returning id`;
    await tx`update payments set refunded_cents = refunded_cents + ${amount} where id = ${paymentId}`;
    return { duplicate: false as const, p, amount, refundId: r!.id, key };
  });
  if (reserved.duplicate) return { amount: reserved.amount, ok: reserved.ok, duplicate: true };
  const { p, amount, refundId, key } = reserved;

  let providerRef = "";
  let ok = false;
  if (p.provider === "corporate_credit") ok = true; // internal balance, credited below
  else {
    try {
      const r = await paymentProvider().refund(p.provider_ref ?? "", amount, key);
      providerRef = r.providerRef; ok = r.ok;
    } catch (e) {
      void captureError(e, { kind: "payment.refund" });
    }
  }

  await asSystem(async (tx) => {
    if (!ok) {
      await tx`update refunds set status = 'failed' where id = ${refundId}`;
      await tx`update payments set refunded_cents = refunded_cents - ${amount} where id = ${paymentId}`;
      await audit({ actorId, action: "payment.refund_failed", entity: "payment", entityId: paymentId, metadata: { amount, reason } }, tx);
      return;
    }
    await tx`update refunds set status = 'succeeded', provider_ref = ${providerRef} where id = ${refundId}`;
    await tx`update payments set status = case when refunded_cents >= amount_cents then 'refunded' else 'partially_refunded' end where id = ${paymentId}`;
    await createInvoice(tx, p, "credit_note", { amount, reason });
    if (p.connect_order_id && p.refunded_cents + amount >= p.amount_cents) {
      const { onConnectRefundInTx } = await import("./connect/orders");
      await onConnectRefundInTx(tx, p.connect_order_id);
    }
    if (p.booking_id) {
      // company-paid booking: the refund goes back to the corporate credit balance
      if (p.provider === "corporate_credit") await tx`update corporate_accounts set credit_balance_cents = credit_balance_cents + ${amount} where id = (select corporate_account_id from bookings where id = ${p.booking_id})`;
      // loyalty points earned on this booking are reversed pro rata (one reversal per refund)
      const [earned] = await tx<{ points: number }[]>`select points from loyalty_transactions where user_id = ${p.user_id} and reason = 'booking' and ref_id = ${p.booking_id}`;
      const pts = earned && p.amount_cents > 0 ? Math.floor((earned.points * amount) / p.amount_cents) : 0;
      if (pts > 0) {
        await tx`insert into loyalty_transactions (user_id, points, reason, ref_id) values (${p.user_id}, ${-pts}, 'refund_reversal', ${refundId})`;
        await tx`update loyalty_accounts set points_balance = greatest(0, points_balance - ${pts}), updated_at = now() where user_id = ${p.user_id}`;
      }
      // partner commission is reversed pro rata with a negative accrual
      await tx`insert into partner_commissions (partner_id, booking_id, amount_cents, currency)
        select partner_id, booking_id, -round(sum(amount_cents)::numeric * ${amount} / ${p.amount_cents})::int, min(currency)
        from partner_commissions where booking_id = ${p.booking_id} and amount_cents > 0 and status <> 'cancelled' group by partner_id, booking_id`;
    }
    await audit({ actorId, action: "payment.refund", entity: "payment", entityId: paymentId, metadata: { amount, reason } }, tx);
  });
  if (ok) await notify(p.user_id, { kind: "refund", title: { fr: "Remboursement effectué", en: "Refund issued" }, body: { fr: `Un remboursement de ${(amount / 100).toFixed(2)} ${p.currency} a été initié.`, en: `A refund of ${(amount / 100).toFixed(2)} ${p.currency} has been issued.` } });
  return { amount: ok ? amount : 0, ok };
}

/**
 * Cancel a booking. Customers: full refund if cancelled ≥ FREE_CANCELLATION_HOURS before start,
 * otherwise no refund (stated before booking). Staff with bookings.manage may force a refund.
 * The booking row is locked, so a payment confirming at the same moment is either seen (and refunded)
 * or finds the booking cancelled (and is refunded automatically by confirmPayment).
 */
export async function cancelBooking(actorId: string, bookingId: string, opts: { asStaff?: boolean; forceRefund?: boolean; reason?: string } = {}) {
  // visibility check under RLS (owner, or staff of that location)
  const visible = await withUser(actorId, (tx) => tx<{ id: string }[]>`select id from bookings where id = ${bookingId}`);
  if (!visible.length) throw new BookingError("booking_not_found");

  const booking = await asSystem(async (tx) => {
    const [b] = await tx<{ id: string; user_id: string; location_id: string; status: string; promo_code_id: string | null; promo_reserved: boolean; first_start: Date | null }[]>`
      select b.id, b.user_id, b.location_id, b.status, b.promo_code_id, b.promo_reserved, (select min(starts_at) from booking_items where booking_id = b.id) as first_start
      from bookings b where b.id = ${bookingId} for update`;
    if (!b) throw new BookingError("booking_not_found");
    const isOwner = b.user_id === actorId;
    if (!isOwner && !opts.asStaff) throw new BookingError("forbidden");
    if (!["pending_payment", "confirmed"].includes(b.status)) throw new BookingError("not_cancellable");
    await tx`update bookings set status = 'cancelled', cancelled_at = now(), cancel_reason = ${opts.reason ?? (isOwner ? "customer" : "staff")}, promo_reserved = false where id = ${bookingId}`;
    await tx`update booking_items set status = 'cancelled' where booking_id = ${bookingId}`;
    await tx`update access_grants set status = 'revoked', revoked_at = now(), revoked_by = ${actorId}, revoke_reason = 'booking_cancelled'
      where booking_item_id in (select id from booking_items where booking_id = ${bookingId}) and status = 'active'`;
    if (b.status === "pending_payment") {
      // nothing was paid: close open checkouts, give back the plan quota and the promo use
      await tx`update payments set status = 'cancelled', failure_reason = 'booking_cancelled' where booking_id = ${bookingId} and status = 'requires_payment'`;
      await tx`delete from subscription_usage where booking_id = ${bookingId}`;
      if (b.promo_code_id && b.promo_reserved) await tx`update promo_codes set redeemed_count = greatest(0, redeemed_count - 1) where id = ${b.promo_code_id}`;
    }
    if (!isOwner) await audit({ actorId, action: "booking.cancel_by_staff", entity: "booking", entityId: bookingId, locationId: b.location_id, metadata: { forceRefund: !!opts.forceRefund } }, tx);
    return { ...b, isOwner };
  });
  const policy = booking.first_start ? cancellationPolicy(booking.first_start) : { refundable: true, hoursBefore: 0 };

  let refunded = 0;
  let refundFailed = false;
  if (booking.status === "confirmed" && (policy.refundable || opts.forceRefund)) {
    const pays = await sql<{ id: string; amount_cents: number; refunded_cents: number }[]>`select id, amount_cents, refunded_cents from payments where booking_id = ${bookingId} and status in ('succeeded','partially_refunded')`;
    for (const p of pays) {
      const r = await refundPayment(p.id, p.amount_cents - p.refunded_cents, opts.reason ?? "cancellation", actorId, { key: `cancel:${bookingId}:${p.id}` });
      if (r.ok) refunded += r.amount; else refundFailed = true;
    }
    if (!pays.length) await sql`delete from subscription_usage where booking_id = ${bookingId}`; // included in the plan: quota returned
  }
  await notifyWaitlist(bookingId);
  await notify(booking.user_id, { kind: "booking_cancelled", title: { fr: "Réservation annulée", en: "Booking cancelled" }, body: { fr: refunded ? "Votre réservation est annulée et le remboursement est en cours." : refundFailed ? "Votre réservation est annulée. Le remboursement n'a pas encore pu être traité : notre équipe le relance." : "Votre réservation est annulée.", en: refunded ? "Your booking is cancelled and the refund is on its way." : refundFailed ? "Your booking is cancelled. The refund could not be processed yet: our team will retry it." : "Your booking is cancelled." }, link: `/account/bookings/${bookingId}` });
  return { refundedCents: refunded, refundable: policy.refundable, refundFailed };
}

async function notifyWaitlist(bookingId: string) {
  const rows = await sql<{ id: string; user_id: string }[]>`
    select w.id, w.user_id from waitlist_entries w
    join booking_items bi on bi.booking_id = ${bookingId}
    where w.status = 'waiting' and w.service_id = bi.service_id
      and (w.class_session_id is null or w.class_session_id = bi.class_session_id)
      and (w.desired_start is null or tstzrange(w.desired_start, w.desired_end) && tstzrange(bi.starts_at, bi.ends_at))
    order by w.created_at limit 3`;
  for (const w of rows) {
    await sql`update waitlist_entries set status = 'notified', notified_at = now() where id = ${w.id}`;
    await notify(w.user_id, { kind: "waitlist_available", title: { fr: "Un créneau s'est libéré", en: "A slot just opened" }, body: { fr: "Un créneau correspondant à votre liste d'attente est disponible. Premier arrivé, premier servi.", en: "A slot matching your waitlist is available. First come, first served." }, link: "/book" });
  }
}
