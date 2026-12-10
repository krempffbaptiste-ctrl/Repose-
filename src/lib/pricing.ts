import { localParts, minutesOfDay } from "./time";

export type PriceRule = {
  id: string;
  service_id: string;
  location_id: string | null;
  resource_category: string | null;
  duration_min: number | null;
  unit: "per_booking" | "per_hour" | "per_unit";
  amount_cents: number;
  currency: string;
  days_of_week: number[] | null;
  start_time: string | null;
  end_time: string | null;
  valid_from: Date | null;
  valid_to: Date | null;
  priority: number;
  active: boolean;
};

export type PriceQuery = {
  serviceId: string;
  locationId: string;
  category?: string | null;
  durationMin?: number | null;
  quantity?: number;
  start: Date;
  timeZone: string;
};

export type PriceResult = { unitCents: number; totalCents: number; currency: string; ruleId: string };

/**
 * Resolve the applicable price. Rules are filtered by service, location (or network default),
 * category, duration, validity period, weekday and local time window. The winner is the rule
 * with the highest priority, then the most specific. Returns null when no rule applies
 * (the service is then not bookable — prices are never hard-coded).
 */
export function resolvePrice(rules: PriceRule[], q: PriceQuery): PriceResult | null {
  const lp = localParts(q.start, q.timeZone);
  const localMin = lp.hour * 60 + lp.minute;
  const candidates = rules.filter((r) => {
    if (!r.active || r.service_id !== q.serviceId) return false;
    if (r.location_id && r.location_id !== q.locationId) return false;
    if (r.resource_category && r.resource_category !== (q.category ?? null)) return false;
    if (r.unit === "per_booking" && r.duration_min != null && r.duration_min !== (q.durationMin ?? null)) return false;
    if (r.valid_from && q.start < r.valid_from) return false;
    if (r.valid_to && q.start >= r.valid_to) return false;
    if (r.days_of_week && r.days_of_week.length && !r.days_of_week.includes(lp.weekday)) return false;
    if (r.start_time && r.end_time) {
      const s = minutesOfDay(r.start_time), e = minutesOfDay(r.end_time);
      const inside = s <= e ? localMin >= s && localMin < e : localMin >= s || localMin < e; // overnight windows
      if (!inside) return false;
    }
    return true;
  });
  if (!candidates.length) return null;
  const spec = (r: PriceRule) => (r.location_id ? 4 : 0) + (r.resource_category ? 2 : 0) + (r.duration_min != null ? 1 : 0) + (r.days_of_week || r.start_time ? 1 : 0);
  candidates.sort((a, b) => b.priority - a.priority || spec(b) - spec(a));
  const r = candidates[0]!;
  const qty = q.quantity ?? 1;
  let unit = r.amount_cents;
  if (r.unit === "per_hour") unit = Math.round((r.amount_cents * (q.durationMin ?? 60)) / 60);
  return { unitCents: unit, totalCents: unit * qty, currency: r.currency, ruleId: r.id };
}

/** VAT included in a gross (TTC) amount. */
export const includedTax = (grossCents: number, rate: number) => Math.round(grossCents - grossCents / (1 + rate));

export type Promo = { kind: "percent" | "fixed"; value: number };
export function applyPromo(subtotal: number, promo: Promo | null, memberDiscountPct = 0) {
  let discount = Math.round((subtotal * memberDiscountPct) / 100);
  const after = subtotal - discount;
  if (promo) discount += promo.kind === "percent" ? Math.round((after * promo.value) / 100) : Math.min(after, promo.value);
  return { discount: Math.min(discount, subtotal), total: Math.max(0, subtotal - discount) };
}
