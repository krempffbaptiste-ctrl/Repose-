import type { KpiFilters } from "@/server/admin";

export type FilterSP = { period?: string; loc?: string; universe?: string };
const DAYS: Record<string, number> = { d7: 7, d30: 30, d90: 90 };
const UUID = /^[0-9a-f-]{36}$/i;

export function parseFilters(sp: FilterSP): KpiFilters & { period: string } {
  const period = sp.period && DAYS[sp.period] ? sp.period : "d30";
  const to = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  to.setUTCDate(to.getUTCDate() + 1);
  const from = new Date(to.getTime() - DAYS[period]! * 86_400_000);
  return { period, from, to, locationId: sp.loc && UUID.test(sp.loc) ? sp.loc : null, universe: sp.universe && /^[a-z]+$/.test(sp.universe) ? sp.universe : null };
}
