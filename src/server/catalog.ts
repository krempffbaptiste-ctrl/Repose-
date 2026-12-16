import "server-only";
import { cache } from "react";
import { sql, withUser } from "./db";
import { loadPriceRules } from "./booking";
import { freeSlots, type OpeningHours } from "@/lib/slots";
import { resolvePrice } from "@/lib/pricing";
import { addMinutes, localDateStr, zonedToUtc } from "@/lib/time";

export type LocationSummary = {
  id: string; slug: string; name: string; kind: string; tier: LocationTier; status: string; is_demo: boolean; country_code: string; city: string;
  address: string; lat: number; lng: number; timezone: string; currency: string; description: Record<string, string>;
  services: string[]; universes: string[]; accessibility: Record<string, unknown>; opening_hours: OpeningHours; min_sleep_price: number | null;
};

export const LOCATION_TIERS = ["signature", "essentiel"] as const;
export type LocationTier = (typeof LOCATION_TIERS)[number];
export const isLocationTier = (v: unknown): v is LocationTier => LOCATION_TIERS.includes(v as LocationTier);

export type LocationFilters = { q?: string; country?: string; kind?: string; tier?: LocationTier; universe?: string; accessible?: boolean; status?: string; openNow?: boolean };

export async function listLocations(f: LocationFilters = {}): Promise<LocationSummary[]> {
  const q = f.q?.trim() ? `%${f.q.trim()}%` : null;
  const rows = await sql<LocationSummary[]>`
    select l.id, l.slug, l.name, l.kind, l.tier, l.status, l.is_demo, l.country_code, l.city, l.address, l.lat, l.lng, l.timezone, l.currency,
      l.description, l.accessibility, l.opening_hours,
      coalesce(array_agg(distinct s.key) filter (where s.key is not null), '{}') as services,
      coalesce(array_agg(distinct s.universe) filter (where s.universe is not null), '{}') as universes,
      (select min(pr.amount_cents) from price_rules pr join services ss on ss.id = pr.service_id where ss.key = 'sleep.cabin' and pr.location_id = l.id and pr.active) as min_sleep_price
    from locations l
    left join location_services ls on ls.location_id = l.id and ls.active
    left join services s on s.id = ls.service_id and s.active
    where (${q}::text is null or l.name ilike ${q} or l.city ilike ${q} or l.address ilike ${q} or l.kind ilike ${q} or l.country_code ilike ${q})
      and (${f.country ?? null}::text is null or l.country_code = ${f.country ?? null})
      and (${f.kind ?? null}::text is null or l.kind = ${f.kind ?? null})
      and (${f.tier ?? null}::text is null or l.tier = ${f.tier ?? null})
      and (${f.status ?? null}::text is null or l.status = ${f.status ?? null})
      and (${f.accessible ? true : null}::boolean is null or (l.accessibility->>'step_free')::boolean)
    group by l.id
    order by l.status = 'preparing', l.name`;
  return rows.filter((r) => !f.universe || r.universes.includes(f.universe));
}

export const getLocation = cache(async (slug: string) => {
  const [loc] = await sql<(LocationSummary & { access_instructions: Record<string, string>; support_phone: string | null; vat_rate: string; organization_id: string; floor_plan_url: string | null })[]>`
    select l.*, coalesce(array_agg(distinct s.key) filter (where s.key is not null), '{}') as services,
      coalesce(array_agg(distinct s.universe) filter (where s.universe is not null), '{}') as universes, null::int as min_sleep_price
    from locations l left join location_services ls on ls.location_id = l.id and ls.active left join services s on s.id = ls.service_id
    where l.slug = ${slug} group by l.id`;
  return loc ?? null;
});

/**
 * "From" prices of a tier, per service key, read from price_rules (hypotheses) and from the food
 * products stocked in that tier's sites. Only bookable (non-'preparing') sites in `currency` count.
 */
export async function tierStartingPrices(tier: LocationTier, currency = "EUR") {
  const rows = await sql<{ key: string; cents: number; unit: string }[]>`
    select distinct on (s.key) s.key, pr.amount_cents as cents, pr.unit
    from price_rules pr join services s on s.id = pr.service_id join locations l on l.id = pr.location_id
    where l.tier = ${tier} and l.status <> 'preparing' and pr.active and pr.currency = ${currency}
      and (pr.valid_to is null or pr.valid_to > now()) and (pr.valid_from is null or pr.valid_from <= now())
    order by s.key, pr.amount_cents`;
  const [food] = await sql<{ cents: number | null }[]>`
    select min(p.price_cents)::int as cents from products p join inventory i on i.product_id = p.id join locations l on l.id = i.location_id
    where l.tier = ${tier} and l.status <> 'preparing' and p.active and p.currency = ${currency}`;
  const out: Record<string, { cents: number; unit: string }> = {};
  for (const r of rows) out[r.key] = { cents: r.cents, unit: r.unit };
  if (food?.cents != null) out["food.order"] = { cents: food.cents, unit: "per_unit" };
  return out;
}

export type ServiceRow = { id: string; key: string; universe: string; name: Record<string, string>; description: Record<string, string>; precautions: Record<string, string>; booking_mode: string; durations_min: number[]; cleaning_buffer_min: number };
export async function servicesAt(locationId: string): Promise<ServiceRow[]> {
  // a site may override the network-wide description (e.g. Essentiel sites: no premium bedding, no towels)
  return sql<ServiceRow[]>`select s.id, s.key, s.universe, s.name, coalesce(ls.settings->'description', s.description) as description, s.precautions, s.booking_mode, s.durations_min, s.cleaning_buffer_min
    from services s join location_services ls on ls.service_id = s.id and ls.location_id = ${locationId} and ls.active where s.active order by s.sort_order`;
}
export async function serviceByKey(key: string) {
  const [s] = await sql<ServiceRow[]>`select id, key, universe, name, description, precautions, booking_mode, durations_min, cleaning_buffer_min from services where key = ${key}`;
  return s ?? null;
}

export type ResourceRow = { id: string; code: string; name: string; category: string; capacity: number; status: string; accessible: boolean; amenities: string[]; service_id: string; cleaning_buffer_min: number | null; size: string | null; dimensions_cm: string | null };
export async function resourcesFor(locationId: string, serviceId: string): Promise<ResourceRow[]> {
  return sql<ResourceRow[]>`select r.id, r.code, r.name, r.category, r.capacity, r.status, r.accessible, r.amenities, r.service_id, r.cleaning_buffer_min, lk.size, lk.dimensions_cm
    from resources r left join lockers lk on lk.resource_id = r.id where r.location_id = ${locationId} and r.service_id = ${serviceId} order by r.code`;
}

/** Price grid for display, computed with the same resolver as bookings. */
/** Prices per category/duration; `at` = slot start (time-of-day and weekday rules), defaults to now. */
export async function priceGrid(locationId: string, service: ServiceRow, categories: string[], timeZone: string, at: Date = new Date()) {
  const rules = await loadPriceRules(sql, locationId);
  const out: { category: string; durationMin: number; cents: number; currency: string }[] = [];
  const durations = service.durations_min.length ? service.durations_min : [60];
  for (const category of categories.length ? categories : ["standard"]) for (const d of durations) {
    const p = resolvePrice(rules, { serviceId: service.id, locationId, category, durationMin: d, start: at, timeZone });
    if (p) out.push({ category, durationMin: d, cents: p.totalCents, currency: p.currency });
  }
  return out;
}

/** Free start times per resource for a local date. Uses busy intervals without exposing who booked. */
export async function slotsFor(opts: { locationId: string; serviceId: string; resourceIds: string[]; dateStr: string; durationMin: number; timeZone: string; hours: OpeningHours; buffer: number; stepMin?: number }) {
  const from = zonedToUtc(opts.dateStr, "00:00", opts.timeZone);
  const to = addMinutes(from, 48 * 60);
  const busy = await withUser(null, (tx) => tx<{ resource_id: string; starts_at: Date; ends_at: Date }[]>`select * from app.busy_intervals(${opts.resourceIds}::uuid[], ${from}, ${to})`);
  const out: Record<string, Date[]> = {};
  for (const rid of opts.resourceIds) {
    out[rid] = freeSlots({ hours: opts.hours, dateStr: opts.dateStr, timeZone: opts.timeZone, durationMin: opts.durationMin, bufferMin: opts.buffer, stepMin: opts.stepMin ?? (opts.durationMin <= 30 ? 15 : 30), busy: busy.filter((b) => b.resource_id === rid).map((b) => ({ start: b.starts_at, end: b.ends_at })), minLeadMin: 0, now: new Date(Date.now() - 60_000) });
  }
  return out;
}

export type SessionRow = { id: string; title: Record<string, string>; starts_at: Date; ends_at: Date; capacity: number; booked: number; price_cents: number | null; service_key: string; service_id: string; coach_name: string | null; level: string | null };
export async function sessionsAt(locationId: string, universe: string, fromDays = 0, days = 7): Promise<SessionRow[]> {
  const rows = await sql<Omit<SessionRow, "booked">[]>`
    select cs.id, cs.title, cs.starts_at, cs.ends_at, cs.capacity, cs.price_cents, s.key as service_key, s.id as service_id, c.display_name as coach_name, cs.level
    from class_sessions cs join services s on s.id = cs.service_id left join coaches c on c.id = cs.coach_id
    where cs.location_id = ${locationId} and s.universe = ${universe} and cs.status = 'scheduled'
      and cs.starts_at > now() + make_interval(days => ${fromDays}) and cs.starts_at < now() + make_interval(days => ${fromDays + days})
    order by cs.starts_at limit 200`;
  if (!rows.length) return [];
  const booked = await withUser(null, (tx) => tx<{ class_session_id: string; booked: number }[]>`select * from app.session_booked(${rows.map((r) => r.id)}::uuid[])`);
  const m = new Map(booked.map((b) => [b.class_session_id, b.booked]));
  return rows.map((r) => ({ ...r, booked: m.get(r.id) ?? 0 }));
}

export async function networkStats() {
  const [r] = await sql<{ cabins_free: number; locations: number; sessions_today: number }[]>`
    select
      (select count(*)::int from resources r join services s on s.id = r.service_id join locations l on l.id = r.location_id
        where s.key = 'sleep.cabin' and l.status <> 'preparing' and r.status in ('available','cleaning')
          and not exists (select 1 from booking_items bi where bi.resource_id = r.id and bi.status = 'active' and bi.during @> now())) as cabins_free,
      (select count(*)::int from locations where status <> 'preparing') as locations,
      (select count(*)::int from class_sessions where status = 'scheduled' and starts_at::date = now()::date) as sessions_today`;
  return r!;
}

export async function membershipPlans() {
  return sql<{ id: string; key: string; name: Record<string, string>; audience: string; price_cents: number; currency: string; monthly_credit_cents: number; discount_pct: number; included_access: Record<string, { per_month: number }>; priority_booking: boolean; benefits: Record<string, string[]>; is_hypothesis: boolean }[]>`
    select id, key, name, audience, price_cents, currency, monthly_credit_cents, discount_pct, included_access, priority_booking, benefits, is_hypothesis
    from membership_plans where active order by sort_order`;
}

export async function reviewsFor(locationId: string) {
  return sql<{ rating: number; comment: string | null; created_at: Date; first_name: string | null }[]>`
    select r.rating, r.comment, r.created_at, p.first_name from reviews r left join profiles p on p.user_id = r.user_id
    where r.location_id = ${locationId} and r.status = 'published' and r.booking_id is not null order by r.created_at desc limit 20`;
}

export function todayIn(timeZone: string) {
  return localDateStr(new Date(), timeZone);
}
