import "server-only";
import { randomBytes } from "node:crypto";
import { asSystem, sql, withUser, type Tx } from "./db";
import { env } from "./env";
import { derivePin, pinLookup } from "./access-token";
import { applyPromo, includedTax, resolvePrice, type PriceRule } from "@/lib/pricing";
import { isOpenAt, type OpeningHours } from "@/lib/slots";
import { addMinutes } from "@/lib/time";

class DryRun extends Error {
  constructor(public result: Quote) { super("dry_run"); }
}
export type Quote = { bookingId: string; totalCents: number; currency: string; reference: string; subtotalCents?: number; discountCents?: number; taxCents?: number; lines?: { serviceId: string; resourceId: string | null; sessionId: string | null; startsAt: Date; endsAt: Date; unitCents: number; totalCents: number; qty: number }[] };

export class BookingError extends Error {
  constructor(public code: string, message?: string) {
    super(message ?? code);
  }
}

export const HOLD_MINUTES = 10;
export const FREE_CANCELLATION_HOURS = 2;
const BOOKABLE_RESOURCE_STATUS = ["available", "reserved", "occupied", "cleaning"];

export type ItemInput = {
  serviceId: string;
  resourceId?: string | null;
  classSessionId?: string | null;
  startsAt: Date;
  durationMin: number;
  quantity?: number;
  /** server-side only: set when the access is included in the user's subscription quota */
  priceOverrideCents?: number;
};

export type CreateBookingInput = {
  userId: string;
  locationId: string;
  items: ItemInput[];
  promoCode?: string | null;
  source?: "web" | "ai" | "partner" | "staff" | "pwa";
  corporateAccountId?: string | null;
  partnerId?: string | null;
  groupSize?: number;
  recurrenceGroup?: string | null;
  /** validate & price everything inside a transaction that is rolled back (quote) */
  dryRun?: boolean;
};

type LocationRow = { id: string; status: string; timezone: string; currency: string; vat_rate: string; opening_hours: OpeningHours };
type ServiceRow = { id: string; key: string; universe: string; booking_mode: string; cleaning_buffer_min: number; durations_min: number[] };

export function grantKindFor(serviceKey: string): string {
  if (serviceKey.startsWith("sleep.")) return "cabin";
  if (serviceKey === "access.toilet") return "toilet";
  if (serviceKey === "access.shower") return "shower";
  if (serviceKey === "access.locker_room") return "locker_room";
  if (serviceKey.startsWith("bag.")) return "locker";
  if (serviceKey.startsWith("work.")) return "workspace";
  if (serviceKey.startsWith("sport.")) return "gym";
  if (serviceKey.startsWith("wellness.")) return "wellness";
  return "workspace";
}

export async function releaseExpiredHolds() {
  await sql`select app.release_expired_holds()`;
}

export async function loadPriceRules(q: Tx | typeof sql, locationId: string): Promise<PriceRule[]> {
  const rows = await q<(Omit<PriceRule, "start_time" | "end_time"> & { start_time: string | null; end_time: string | null })[]>`
    select id, service_id, location_id, resource_category, duration_min, unit, amount_cents, currency, days_of_week,
           to_char(start_time,'HH24:MI') as start_time, to_char(end_time,'HH24:MI') as end_time, valid_from, valid_to, priority, active
    from price_rules where active and (location_id is null or location_id = ${locationId})`;
  return rows;
}

/**
 * Creates a booking in `pending_payment` with items `held` for HOLD_MINUTES.
 * Double booking is prevented by the `booking_items_no_overlap` exclusion constraint
 * (resource + time range including cleaning buffer); class capacity by row locking.
 */
export async function createBooking(input: CreateBookingInput): Promise<Quote> {
  if (!input.items.length || input.items.length > 10) throw new BookingError("invalid_items");
  await releaseExpiredHolds();

  // promo lookup (security definer function, no broad read access)
  let promo: { id: string; kind: "percent" | "fixed"; value: number; universes: string[] | null; currency: string | null } | null = null;
  if (input.promoCode) {
    const [p] = await withUser(input.userId, (tx) => tx<{ id: string; kind: "percent" | "fixed"; value: number; universes: string[] | null; currency: string | null }[]>`select * from app.find_promo(${input.promoCode!.trim()})`);
    if (!p) throw new BookingError("invalid_promo");
    promo = p;
  }

  try {
    return await withUser(input.userId, async (tx) => {
      const [loc] = await tx<LocationRow[]>`select id, status, timezone, currency, vat_rate, opening_hours from locations where id = ${input.locationId}`;
      if (!loc) throw new BookingError("location_not_found");
      if (loc.status === "preparing") throw new BookingError("location_not_open");
      // a fixed-amount promo is expressed in one currency: never apply 10 EUR as 10 GBP / 1000 JPY
      if (promo?.kind === "fixed" && promo.currency && promo.currency.trim() !== loc.currency) throw new BookingError("promo_not_applicable");
      const rules = await loadPriceRules(tx, loc.id);
      const [member] = await tx<{ discount_pct: number }[]>`select discount_pct from app.my_membership()`;
      const vat = Number(loc.vat_rate);

      const prepared: { item: ItemInput; service: ServiceRow; startsAt: Date; endsAt: Date; bufferEnds: Date; unit: number; total: number; resourceId: string | null; sessionId: string | null; qty: number; exclusive: boolean }[] = [];
      for (const item of input.items) {
        const [service] = await tx<ServiceRow[]>`
          select s.id, s.key, s.universe, s.booking_mode, s.cleaning_buffer_min, s.durations_min
          from services s join location_services ls on ls.service_id = s.id and ls.location_id = ${loc.id} and ls.active
          where s.id = ${item.serviceId} and s.active`;
        if (!service) throw new BookingError("service_unavailable");
        if (promo?.universes?.length && !promo.universes.includes(service.universe)) throw new BookingError("promo_not_applicable");
        // instant access (shared WC, shower area…) is one person per pass: the grant is single-entry
        const qty = service.booking_mode === "instant_access" ? 1 : Math.max(1, Math.min(item.quantity ?? 1, 50));

        if (service.booking_mode === "session") {
          if (!item.classSessionId) throw new BookingError("session_required");
          await tx`select app.lock_session(${item.classSessionId})`;
          const [s] = await tx<{ id: string; starts_at: Date; ends_at: Date; capacity: number; price_cents: number | null; status: string; location_id: string; service_id: string }[]>`
            select id, starts_at, ends_at, capacity, price_cents, status, location_id, service_id from class_sessions where id = ${item.classSessionId}`;
          if (!s || s.status !== "scheduled" || s.location_id !== loc.id || s.service_id !== service.id) throw new BookingError("session_unavailable");
          if (s.starts_at < new Date()) throw new BookingError("in_the_past");
          const [b] = await tx<{ booked: number }[]>`select booked from app.session_booked(${[s.id]}::uuid[])`;
          if ((b?.booked ?? 0) + qty > s.capacity) throw new BookingError("session_full");
          const durationMin = Math.round((s.ends_at.getTime() - s.starts_at.getTime()) / 60000);
          const price = s.price_cents ?? resolvePrice(rules, { serviceId: service.id, locationId: loc.id, durationMin, quantity: 1, start: s.starts_at, timeZone: loc.timezone })?.unitCents;
          if (price == null) throw new BookingError("no_price");
          prepared.push({ item, service, startsAt: s.starts_at, endsAt: s.ends_at, bufferEnds: s.ends_at, unit: price, total: price * qty, resourceId: null, sessionId: s.id, qty, exclusive: false });
          continue;
        }

        // exclusive slot / instant access
        if (!item.resourceId) throw new BookingError("resource_required");
        const [res] = await tx<{ id: string; category: string; status: string; location_id: string; service_id: string; capacity: number; cleaning_buffer_min: number | null }[]>`
          select id, category, status, location_id, service_id, capacity, cleaning_buffer_min from resources where id = ${item.resourceId}`;
        if (!res || res.location_id !== loc.id || res.service_id !== service.id) throw new BookingError("resource_not_found");
        if (!BOOKABLE_RESOURCE_STATUS.includes(res.status)) throw new BookingError("resource_out_of_service");
        if (service.durations_min.length && !service.durations_min.includes(item.durationMin)) throw new BookingError("invalid_duration");
        if (item.durationMin < 5 || item.durationMin > 24 * 60 * 3) throw new BookingError("invalid_duration");
        const startsAt = new Date(item.startsAt);
        if (startsAt.getTime() < Date.now() - 5 * 60_000) throw new BookingError("in_the_past");
        if (!isOpenAt(loc.opening_hours, startsAt, loc.timezone, Math.min(item.durationMin, 24 * 60))) throw new BookingError("closed");
        if (qty > res.capacity) throw new BookingError("over_capacity");
        const endsAt = addMinutes(startsAt, item.durationMin);
        if (service.booking_mode === "instant_access") {
          // non-exclusive resource: serialize and count concurrent passes against its capacity
          const [load] = await tx<{ n: number }[]>`select app.resource_load(${res.id}, ${startsAt}, ${endsAt}) as n`;
          if ((load?.n ?? 0) + qty > res.capacity) throw new BookingError("slot_unavailable");
        }
        const bufferEnds = addMinutes(endsAt, res.cleaning_buffer_min ?? service.cleaning_buffer_min);
        const price = resolvePrice(rules, { serviceId: service.id, locationId: loc.id, category: res.category, durationMin: item.durationMin, quantity: 1, start: startsAt, timeZone: loc.timezone });
        if (!price) throw new BookingError("no_price");
        const unit = item.priceOverrideCents ?? price.unitCents;
        prepared.push({ item, service, startsAt, endsAt, bufferEnds, unit, total: unit, resourceId: res.id, sessionId: null, qty, exclusive: service.booking_mode !== "instant_access" });
      }

      const subtotal = prepared.reduce((s, p) => s + p.total, 0);
      const { discount, total } = applyPromo(subtotal, promo, member?.discount_pct ?? 0);
      const tax = includedTax(total, vat);
      // reserve the promo now (rolled back with the transaction on dry runs and failures)
      if (promo) {
        const [r] = await tx<{ ok: boolean }[]>`select app.reserve_promo(${promo.id}) as ok`;
        if (!r?.ok) throw new BookingError("invalid_promo");
      }
      const [booking] = await tx<{ id: string; reference: string }[]>`
        insert into bookings (user_id, location_id, status, subtotal_cents, discount_cents, tax_cents, total_cents, currency, promo_code_id, promo_reserved,
          corporate_account_id, source, partner_id, group_size, recurrence_group, hold_expires_at)
        values (${input.userId}, ${loc.id}, 'pending_payment', ${subtotal}, ${discount}, ${tax}, ${total}, ${loc.currency}, ${promo?.id ?? null}, ${!!promo},
          ${input.corporateAccountId ?? null}, ${input.source ?? "web"}, ${input.partnerId ?? null}, ${input.groupSize ?? 1}, ${input.recurrenceGroup ?? null},
          now() + make_interval(mins => ${HOLD_MINUTES}))
        returning id, reference`;
      for (const p of prepared) {
        await tx`insert into booking_items (booking_id, service_id, resource_id, class_session_id, starts_at, ends_at, buffer_ends_at, quantity, unit_price_cents, total_cents, tax_rate, status, hold_expires_at, exclusive)
          values (${booking!.id}, ${p.service.id}, ${p.resourceId}, ${p.sessionId}, ${p.startsAt}, ${p.endsAt}, ${p.bufferEnds}, ${p.qty}, ${p.unit}, ${p.total}, ${vat}, 'held', now() + make_interval(mins => ${HOLD_MINUTES}), ${p.exclusive})`;
      }
      const result: Quote = { bookingId: booking!.id, reference: booking!.reference, totalCents: total, currency: loc.currency, subtotalCents: subtotal, discountCents: discount, taxCents: tax,
        lines: prepared.map((p) => ({ serviceId: p.service.id, resourceId: p.resourceId, sessionId: p.sessionId, startsAt: p.startsAt, endsAt: p.endsAt, unitCents: p.unit, totalCents: p.total, qty: p.qty })) };
      if (input.dryRun) throw new DryRun(result);
      return result;
    });
  } catch (e) {
    if (e instanceof DryRun) return e.result;
    if (e instanceof BookingError) throw e;
    const code = (e as { code?: string }).code;
    // 40P01: concurrent holds on one slot can deadlock on the exclusion constraint; the other customer keeps the slot
    if (code === "23P01" || code === "40P01") throw new BookingError("slot_unavailable");
    throw e;
  }
}

// ---------------------------------------------------------------- access grants
export async function issueGrant(
  tx: Tx,
  g: { userId: string | null; locationId: string; resourceId?: string | null; serviceId?: string | null; bookingItemId?: string | null; orderId?: string | null; kind: string; validFrom: Date; validUntil: Date; maxUses: number; issuedVia?: string },
) {
  const nonce = randomBytes(16);
  const pin = derivePin(env.ACCESS_TOKEN_SECRET, nonce);
  const [row] = await tx<{ id: string }[]>`
    insert into access_grants (user_id, location_id, resource_id, service_id, booking_item_id, order_id, kind, nonce, pin_lookup, valid_from, valid_until, max_uses, issued_via)
    values (${g.userId}, ${g.locationId}, ${g.resourceId ?? null}, ${g.serviceId ?? null}, ${g.bookingItemId ?? null}, ${g.orderId ?? null}, ${g.kind}, ${nonce},
      ${pinLookup(env.ACCESS_TOKEN_SECRET, g.locationId, pin)}, ${g.validFrom}, ${g.validUntil}, ${g.maxUses}, ${g.issuedVia ?? "payment"})
    returning id`;
  return { id: row!.id, pin };
}

/** Called (system context) once payment is verified server-side, or immediately for free bookings. */
export type ConfirmResult = { ok: true; already?: boolean } | { ok: false; reason: "slot_lost" | "not_payable" };

/**
 * Confirms a booking whose payment is verified. Only a booking awaiting payment (or whose hold just lapsed)
 * can be confirmed: a booking cancelled by the customer or staff is never brought back to life by a late payment.
 */
export async function confirmBookingInTx(tx: Tx, bookingId: string, issuedVia = "payment"): Promise<ConfirmResult> {
  const [b] = await tx<{ id: string; user_id: string; location_id: string; status: string; promo_code_id: string | null; promo_reserved: boolean; total_cents: number; partner_id: string | null }[]>`
    select id, user_id, location_id, status, promo_code_id, promo_reserved, total_cents, partner_id from bookings where id = ${bookingId} for update`;
  if (!b) throw new BookingError("booking_not_found");
  if (["confirmed", "checked_in", "completed"].includes(b.status)) return { ok: true, already: true };
  if (!["pending_payment", "expired"].includes(b.status)) return { ok: false, reason: "not_payable" };
  try {
    await tx.savepoint(async (sp) => {
      // 'cancelled' items here can only come from an expired hold (the booking itself is pending_payment/expired)
      await sp`update booking_items set status = 'active', hold_expires_at = null where booking_id = ${bookingId} and status in ('held','cancelled')`;
      // capacity re-check for class sessions (a lapsed hold may have been taken meanwhile)
      const over = await sp`select 1 from booking_items bi join class_sessions cs on cs.id = bi.class_session_id
        where bi.booking_id = ${bookingId} and (select booked from app.session_booked(array[cs.id])) > cs.capacity`;
      if (over.length) throw Object.assign(new Error("session_full"), { code: "23P01" });
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23P01") {
      await tx`update bookings set status = 'cancelled', cancelled_at = now(), cancel_reason = 'slot_lost_after_hold_expiry' where id = ${bookingId}`;
      await tx`update booking_items set status = 'cancelled' where booking_id = ${bookingId}`;
      return { ok: false, reason: "slot_lost" };
    }
    throw e;
  }
  await tx`update bookings set status = 'confirmed', hold_expires_at = null where id = ${bookingId}`;
  // the promo was reserved at creation; if the hold lapsed and released it, count it again (the customer paid the discounted price)
  if (b.promo_code_id && !b.promo_reserved) {
    await tx`update promo_codes set redeemed_count = redeemed_count + 1 where id = ${b.promo_code_id}`;
    await tx`update bookings set promo_reserved = true where id = ${bookingId}`;
  }

  const items = await tx<{ id: string; resource_id: string | null; service_id: string; key: string; starts_at: Date; ends_at: Date; universe: string }[]>`
    select bi.id, bi.resource_id, bi.service_id, s.key, bi.starts_at, bi.ends_at, s.universe
    from booking_items bi join services s on s.id = bi.service_id where bi.booking_id = ${bookingId} and bi.status = 'active'`;
  for (const it of items) {
    const kind = grantKindFor(it.key);
    const singleEntry = kind === "toilet" || kind === "shower";
    await issueGrant(tx, {
      userId: b.user_id, locationId: b.location_id, resourceId: it.resource_id, serviceId: it.service_id, bookingItemId: it.id, kind,
      validFrom: addMinutes(it.starts_at, -10), validUntil: it.ends_at, maxUses: singleEntry ? 1 : 30, issuedVia,
    });
  }
  // loyalty: 1 point per whole euro paid
  const points = Math.floor(b.total_cents / 100);
  if (points > 0) {
    await tx`insert into loyalty_accounts (user_id) values (${b.user_id}) on conflict do nothing`;
    const inserted = await tx`insert into loyalty_transactions (user_id, points, reason, ref_id) values (${b.user_id}, ${points}, 'booking', ${bookingId}) on conflict do nothing returning id`;
    if (inserted.length) await tx`update loyalty_accounts set points_balance = points_balance + ${points}, lifetime_points = lifetime_points + ${points}, updated_at = now() where user_id = ${b.user_id}`;
  }
  if (b.partner_id) {
    await tx`insert into partner_commissions (partner_id, booking_id, amount_cents)
      select id, ${bookingId}, round(${b.total_cents} * commission_pct / 100) from partners where id = ${b.partner_id} and status = 'signed'`;
  }
  return { ok: true };
}

/** Free bookings (0 €, included in subscription, voucher) are confirmed without payment. */
export async function confirmFreeBooking(userId: string, bookingId: string, issuedVia: "free_rule" | "subscription" | "voucher" = "free_rule") {
  return asSystem(async (tx) => {
    const [b] = await tx<{ total_cents: number; user_id: string }[]>`select total_cents, user_id from bookings where id = ${bookingId}`;
    if (!b || b.user_id !== userId) throw new BookingError("booking_not_found");
    if (b.total_cents !== 0) throw new BookingError("payment_required");
    return confirmBookingInTx(tx, bookingId, issuedVia);
  });
}

export function cancellationPolicy(startsAt: Date, now = new Date()) {
  const hoursBefore = (startsAt.getTime() - now.getTime()) / 3_600_000;
  return { refundable: hoursBefore >= FREE_CANCELLATION_HOURS, hoursBefore };
}
