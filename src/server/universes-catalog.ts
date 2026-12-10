import "server-only";
import { sql } from "./db";
import { listLocations, priceGrid, servicesAt, type LocationSummary, type ServiceRow } from "./catalog";

export type UniversePriceRow = { locationSlug: string; locationName: string; isDemo: boolean; serviceKey: string; grid: { category: string; durationMin: number; cents: number; currency: string }[] };

/** Everything a universe landing page needs, read from the DB (services, locations, price grids). */
export async function universeOffer(universe: string) {
  const locations = await listLocations({ universe });
  const services = await sql<ServiceRow[]>`select id, key, universe, name, description, precautions, booking_mode, durations_min, cleaning_buffer_min from services where universe = ${universe} and active order by sort_order`;
  const bookable = locations.filter((l) => l.status !== "preparing");
  const prices: UniversePriceRow[] = [];
  for (const loc of bookable) {
    const svcs = (await servicesAt(loc.id)).filter((s) => s.universe === universe);
    for (const s of svcs) {
      const cats = await sql<{ category: string }[]>`select distinct category from resources where location_id = ${loc.id} and service_id = ${s.id} order by category`;
      const grid = await priceGrid(loc.id, s, cats.map((c) => c.category), loc.timezone);
      prices.push({ locationSlug: loc.slug, locationName: loc.name, isDemo: loc.is_demo, serviceKey: s.key, grid });
    }
  }
  return { locations, bookable, services, prices };
}

export type { LocationSummary };

export async function upcomingSessions(universe: string, limit = 9) {
  const { sessionsAt } = await import("./catalog");
  const locs = (await listLocations({ universe })).filter((l) => l.status !== "preparing");
  const all = (await Promise.all(locs.map(async (l) => (await sessionsAt(l.id, universe, 0, 7)).map((s) => ({ ...s, locationSlug: l.slug, locationName: l.name, timezone: l.timezone, currency: l.currency }))))).flat();
  return all.sort((a, b) => a.starts_at.getTime() - b.starts_at.getTime()).slice(0, limit);
}

export async function lockerSizes() {
  return sql<{ size: string; dimensions_cm: string | null; n: number }[]>`
    select lk.size, min(lk.dimensions_cm) as dimensions_cm, count(*)::int as n from lockers lk join resources r on r.id = lk.resource_id join locations l on l.id = r.location_id
    where l.status <> 'preparing' group by lk.size order by array_position(array['S','M','L','XL'], lk.size::text)`;
}
