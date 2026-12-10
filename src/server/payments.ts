import "server-only";
import { asSystem, sql, withUser, type Tx } from "./db";
import { paymentProvider } from "./adapters/payments";
import { BookingError, cancellationPolicy, confirmBookingInTx } from "./booking";
import { audit } from "./audit";
import { notify } from "./notify";
import { includedTax } from "@/lib/pricing";

export type Purpose = "booking" | "order" | "subscription" | "gift_card";

const SELLER = { name: "RIPOSE (entité juridique à confirmer)", address: "À compléter avant production", vat_number: "À compléter" };

/** Create (or reuse) a payment for the user's pending booking/order/subscription and get a checkout URL. */
export async function startPayment(userId: string, purpose: Purpose, refId: string): Promise<{ redirectUrl: string; paymentId: string }> {
  const ctx = await withUser(userId, async (tx) => {
    const [u] = await tx<{ email: string }[]>`select email from users where id = ${userId}`;
    if (purpose === "booking") {
      const [b] = await tx<{ total_cents: number; currency: string; status: string; reference: string }[]>`select total_cents, currency, status, reference from bookings where id = ${refId} and user_id = ${userId}`;
      if (!b || b.status !== "pending_payment") throw new BookingError("not_payable");
      return { email: u!.email, amount: b.total_cents, currency: b.currency, description: `RIPOSE — réservation ${b.reference}`, success: `/account/bookings/${refId}?paid=1`, cancel: `/account/bookings/${refId}` };
    }
    if (purpose === "order") {
      const [o] = await tx<{ total_cents: number; currency: string; status: string; reference: string }[]>`select total_cents, currency, status, reference from orders where id = ${refId} and user_id = ${userId}`;
      if (!o || o.status !== "pending_payment") throw new BookingError("not_payable");
      return { email: u!.email, amount: o.total_cents, currency: o.currency, description: `RIPOSE FOOD — commande ${o.reference}`, success: `/food/orders/${refId}?paid=1`, cancel: `/food/orders/${refId}` };
    }
    if (purpose === "subscription") {
      const [s] = await tx<{ price_cents: number; currency: string; status: string; key: string }[]>`
        select p.price_cents, p.currency, s.status, p.key from subscriptions s join membership_plans p on p.id = s.plan_id where s.id = ${refId} and s.user_id = ${userId}`;
      if (!s || s.status !== "pending_payment") throw new BookingError("not_payable");
      return { email: u!.email, amount: s.price_cents, currency: s.currency, description: `RIPOSE PASS ${s.key.toUpperCase()} — 1 mois`, success: `/account/subscription?paid=1`, cancel: `/pass` };
    }
    const [g] = await tx<{ initial_cents: number; currency: string; status: string }[]>`select initial_cents, currency, status from gift_cards where id = ${refId} and purchaser_id = ${userId}`;
    if (!g || g.status !== "pending_payment") throw new BookingError("not_payable");
    return { email: u!.email, amount: g.initial_cents, currency: g.currency, description: "Carte cadeau RIPOSE", success: `/account/rewards?gift=1`, cancel: `/account/rewards` };
  });
  if (ctx.amount <= 0) throw new BookingError("nothing_to_pay");

  const provider = paymentProvider();
  const col = purpose === "booking" ? "booking_id" : purpose === "order" ? "order_id" : purpose === "subscription" ? "subscription_id" : "gift_card_id";
  const existing = await sql<{ id: string }[]>`select id from payments where ${sql(col)} = ${refId} and status = 'requires_payment' and provider = ${provider.name} order by created_at desc limit 1`;
  let paymentId = existing[0]?.id;
  if (!paymentId) {
    const [p] = await sql<{ id: string }[]>`
      insert into payments (user_id, booking_id, order_id, subscription_id, gift_card_id, purpose, provider, idempotency_key, amount_cents, currency, status)
      values (${userId}, ${purpose === "booking" ? refId : null}, ${purpose === "order" ? refId : null}, ${purpose === "subscription" ? refId : null}, ${purpose === "gift_card" ? refId : null},
        ${purpose}, ${provider.name}, ${`${purpose}:${refId}:${Date.now()}`}, ${ctx.amount}, ${ctx.currency}, 'requires_payment') returning id`;
    paymentId = p!.id;
  }
  const [pay] = await sql<{ idempotency_key: string }[]>`select idempotency_key from payments where id = ${paymentId}`;
  const res = await provider.createCheckout({
    paymentId, idempotencyKey: pay!.idempotency_key, amountCents: ctx.amount, currency: ctx.currency, description: ctx.description,
    customerEmail: ctx.email, successPath: ctx.success, cancelPath: ctx.cancel,
  });
  await sql`update payments set provider_ref = ${res.providerRef}, status = 'requires_payment' where id = ${paymentId}`;
  return { redirectUrl: res.redirectUrl, paymentId };
}

type PaymentRow = { id: string; user_id: string; purpose: Purpose; status: string; amount_cents: number; currency: string; booking_id: string | null; order_id: string | null; subscription_id: string | null; gift_card_id: string | null; provider: string; provider_ref: string | null };

/**
 * Server-side confirmation. Idempotent: a payment already succeeded is a no-op.
 * Must be called ONLY from a verified source (Stripe signed webhook, or the sandbox server action).
 */
export async function confirmPayment(paymentId: string): Promise<{ status: "succeeded" | "already" | "refunded_slot_lost" }> {
  const result = await asSystem(async (tx) => {
    const [p] = await tx<PaymentRow[]>`select * from payments where id = ${paymentId} for update`;
    if (!p) throw new Error("payment_not_found");
    if (p.status === "succeeded") return { status: "already" as const, p };
    await tx`update payments set status = 'succeeded', succeeded_at = now() where id = ${p.id}`;
    if (p.purpose === "booking" && p.booking_id) {
      const r = await confirmBookingInTx(tx, p.booking_id);
      if (!r.ok) return { status: "refunded_slot_lost" as const, p };
      await createInvoice(tx, p, "booking");
    } else if (p.purpose === "order" && p.order_id) {
      const { confirmOrderInTx } = await import("./food");
      await confirmOrderInTx(tx, p.order_id);
      await createInvoice(tx, p, "order");
    } else if (p.purpose === "subscription" && p.subscription_id) {
      const { activateSubscriptionInTx } = await import("./subscriptions");
      await activateSubscriptionInTx(tx, p.subscription_id);
      await createInvoice(tx, p, "subscription");
    } else if (p.purpose === "gift_card") {
      await tx`update gift_cards set status = 'active' where id = ${p.gift_card_id} and status = 'pending_payment'`;
      await createInvoice(tx, p, "gift_card");
    }
    return { status: "succeeded" as const, p };
  });
  if (result.status === "refunded_slot_lost") {
    await refundPayment(result.p.id, result.p.amount_cents, "slot_lost_after_hold_expiry", null);
    await notify(result.p.user_id, { kind: "booking_slot_lost", title: { fr: "Créneau indisponible — remboursement", en: "Slot unavailable — refunded" }, body: { fr: "Votre paiement est arrivé après l'expiration de la réservation temporaire et le créneau a été pris. Vous êtes intégralement remboursé.", en: "Your payment arrived after the hold expired and the slot was taken. You have been fully refunded." } });
  } else if (result.status === "succeeded") {
    const p = result.p;
    const link = p.purpose === "booking" ? `/account/bookings/${p.booking_id}` : p.purpose === "order" ? `/food/orders/${p.order_id}` : "/account";
    await notify(p.user_id, { kind: "payment_succeeded", title: { fr: "Paiement confirmé", en: "Payment confirmed" }, body: { fr: "Votre paiement a été validé. Vos titres d'accès sont disponibles dans « Mon accès ».", en: "Your payment is confirmed. Your passes are available in “My access”." }, link });
  }
  return { status: result.status };
}

export async function failPayment(paymentId: string, reason: string) {
  await sql`update payments set status = 'failed', failure_reason = ${reason} where id = ${paymentId} and status in ('requires_payment','processing')`;
}

async function createInvoice(tx: Tx, p: PaymentRow, kind: string, creditNoteOf?: { amount: number; reason: string }) {
  const [u] = await tx<{ email: string; first_name: string | null; last_name: string | null }[]>`select u.email, pr.first_name, pr.last_name from users u left join profiles pr on pr.user_id = u.id where u.id = ${p.user_id}`;
  let lines: { label: string; quantity: number; unit_cents: number; total_cents: number; vat_rate: number }[] = [];
  if (p.booking_id) {
    lines = await tx`select coalesce(s.name->>'fr', s.key) || coalesce(' — ' || r.name, '') as label, bi.quantity, bi.unit_price_cents as unit_cents, bi.total_cents, bi.tax_rate::float as vat_rate
      from booking_items bi join services s on s.id = bi.service_id left join resources r on r.id = bi.resource_id where bi.booking_id = ${p.booking_id}`;
  } else if (p.order_id) {
    lines = await tx`select pr.name->>'fr' as label, oi.quantity, oi.unit_price_cents as unit_cents, oi.unit_price_cents * oi.quantity as total_cents, oi.vat_rate::float as vat_rate
      from order_items oi join products pr on pr.id = oi.product_id where oi.order_id = ${p.order_id}`;
  } else {
    lines = [{ label: kind === "subscription" ? "Abonnement RIPOSE PASS" : "Carte cadeau RIPOSE", quantity: 1, unit_cents: p.amount_cents, total_cents: p.amount_cents, vat_rate: kind === "gift_card" ? 0 : 0.2 }];
  }
  const total = creditNoteOf ? -creditNoteOf.amount : p.amount_cents;
  const tax = creditNoteOf ? -includedTax(creditNoteOf.amount, 0.2) : lines.reduce((s, l) => s + includedTax(l.total_cents, l.vat_rate), 0);
  const [seq] = await tx<{ n: string }[]>`select nextval('invoice_seq')::text as n`;
  const n = seq!.n;
  const number = `${creditNoteOf ? "AV" : "FA"}-${new Date().getFullYear()}-${n.padStart(6, "0")}`;
  await tx`insert into invoices (number, user_id, payment_id, kind, seller, buyer, lines, subtotal_cents, tax_cents, total_cents, currency)
    values (${number}, ${p.user_id}, ${p.id}, ${creditNoteOf ? "credit_note" : "invoice"}, ${tx.json(SELLER)},
      ${tx.json({ email: u?.email ?? "", name: [u?.first_name, u?.last_name].filter(Boolean).join(" ") })},
      ${tx.json(creditNoteOf ? [{ label: `Remboursement — ${creditNoteOf.reason}`, quantity: 1, unit_cents: -creditNoteOf.amount, total_cents: -creditNoteOf.amount, vat_rate: 0.2 }] : lines)},
      ${total - tax}, ${tax}, ${total}, ${p.currency})`;
}

export async function refundPayment(paymentId: string, amountCents: number, reason: string, actorId: string | null) {
  const [p] = await sql<PaymentRow[]>`select * from payments where id = ${paymentId}`;
  if (!p || !["succeeded", "partially_refunded"].includes(p.status)) throw new BookingError("not_refundable");
  const refunded = (p as PaymentRow & { refunded_cents: number }).refunded_cents;
  const amount = Math.min(amountCents, p.amount_cents - refunded);
  if (amount <= 0) throw new BookingError("already_refunded");
  const key = `refund:${paymentId}:${refunded}:${amount}`;
  const existing = await sql`select 1 from refunds where idempotency_key = ${key}`;
  if (existing.length) return { amount, duplicate: true };
  let providerRef = "";
  let ok = true;
  if (p.provider === "sandbox" || p.provider === "stripe") {
    const r = await paymentProvider().refund(p.provider_ref ?? "", amount, key);
    providerRef = r.providerRef; ok = r.ok;
  }
  await asSystem(async (tx) => {
    await tx`insert into refunds (payment_id, amount_cents, reason, status, provider_ref, idempotency_key, requested_by)
      values (${paymentId}, ${amount}, ${reason}, ${ok ? "succeeded" : "failed"}, ${providerRef}, ${key}, ${actorId})`;
    if (!ok) return;
    const newRefunded = refunded + amount;
    await tx`update payments set refunded_cents = ${newRefunded}, status = ${newRefunded >= p.amount_cents ? "refunded" : "partially_refunded"} where id = ${paymentId}`;
    await createInvoice(tx, p, "credit_note", { amount, reason });
    // company-paid booking: the refund goes back to the corporate credit balance
    if (p.provider === "corporate_credit" && p.booking_id) await tx`update corporate_accounts set credit_balance_cents = credit_balance_cents + ${amount} where id = (select corporate_account_id from bookings where id = ${p.booking_id})`;
    if (p.booking_id) {
      const pts = Math.floor(amount / 100);
      const rev = await tx`insert into loyalty_transactions (user_id, points, reason, ref_id) values (${p.user_id}, ${-pts}, 'refund_reversal', ${p.booking_id}) on conflict do nothing returning id`;
      if (rev.length && pts > 0) await tx`update loyalty_accounts set points_balance = greatest(0, points_balance - ${pts}) where user_id = ${p.user_id}`;
    }
    await audit({ actorId, action: "payment.refund", entity: "payment", entityId: paymentId, metadata: { amount, reason } }, tx);
  });
  if (ok) await notify(p.user_id, { kind: "refund", title: { fr: "Remboursement effectué", en: "Refund issued" }, body: { fr: `Un remboursement de ${(amount / 100).toFixed(2)} ${p.currency} a été initié.`, en: `A refund of ${(amount / 100).toFixed(2)} ${p.currency} has been issued.` } });
  return { amount, ok };
}

/**
 * Cancel a booking. Customers: full refund if cancelled ≥ FREE_CANCELLATION_HOURS before start,
 * otherwise no refund (stated before booking). Staff with bookings.manage may force a refund.
 */
export async function cancelBooking(actorId: string, bookingId: string, opts: { asStaff?: boolean; forceRefund?: boolean; reason?: string } = {}) {
  const booking = await withUser(actorId, async (tx) => {
    const [b] = await tx<{ id: string; user_id: string; location_id: string; status: string; first_start: Date | null }[]>`
      select b.id, b.user_id, b.location_id, b.status, (select min(starts_at) from booking_items where booking_id = b.id) as first_start
      from bookings b where b.id = ${bookingId}`;
    return b;
  });
  if (!booking) throw new BookingError("booking_not_found");
  const isOwner = booking.user_id === actorId;
  if (!isOwner && !opts.asStaff) throw new BookingError("forbidden");
  if (!["pending_payment", "confirmed"].includes(booking.status)) throw new BookingError("not_cancellable");
  const policy = booking.first_start ? cancellationPolicy(booking.first_start) : { refundable: true, hoursBefore: 0 };

  await asSystem(async (tx) => {
    await tx`update bookings set status = 'cancelled', cancelled_at = now(), cancel_reason = ${opts.reason ?? (isOwner ? "customer" : "staff")} where id = ${bookingId}`;
    await tx`update booking_items set status = 'cancelled' where booking_id = ${bookingId}`;
    await tx`update access_grants set status = 'revoked', revoked_at = now(), revoked_by = ${actorId}, revoke_reason = 'booking_cancelled'
      where booking_item_id in (select id from booking_items where booking_id = ${bookingId}) and status = 'active'`;
    if (!isOwner) await audit({ actorId, action: "booking.cancel_by_staff", entity: "booking", entityId: bookingId, locationId: booking.location_id, metadata: { forceRefund: !!opts.forceRefund } }, tx);
  });
  let refunded = 0;
  if (booking.status === "confirmed" && (policy.refundable || opts.forceRefund)) {
    const pays = await sql<{ id: string; amount_cents: number; refunded_cents: number }[]>`select id, amount_cents, refunded_cents from payments where booking_id = ${bookingId} and status in ('succeeded','partially_refunded')`;
    for (const p of pays) {
      const r = await refundPayment(p.id, p.amount_cents - p.refunded_cents, opts.reason ?? "cancellation", actorId);
      refunded += r.amount;
    }
  }
  await notifyWaitlist(bookingId);
  await notify(booking.user_id, { kind: "booking_cancelled", title: { fr: "Réservation annulée", en: "Booking cancelled" }, body: { fr: refunded ? "Votre réservation est annulée et le remboursement est en cours." : "Votre réservation est annulée.", en: refunded ? "Your booking is cancelled and the refund is on its way." : "Your booking is cancelled." }, link: `/account/bookings/${bookingId}` });
  return { refundedCents: refunded, refundable: policy.refundable };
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
