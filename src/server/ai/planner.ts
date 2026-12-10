import "server-only";
import { getLocation, listLocations, priceGrid, resourcesFor, servicesAt, sessionsAt, slotsFor, type ServiceRow } from "../catalog";
import { localDateStr, addMinutes } from "@/lib/time";
import type { Intent, Need } from "./intent";
import { matchPlace } from "./place";

export type PlanStep = {
  kind: Need["kind"]; serviceId: string | null; serviceKey: string | null; serviceName: Record<string, string> | null;
  start: string; end: string; durationMin: number;
  resourceId: string | null; resourceName: string | null; classSessionId: string | null;
  priceCents: number | null; bookable: boolean; issue: null | "unavailable_here" | "no_slot" | "on_site" | "order_menu" | "after_deadline";
};
export type Plan = {
  location: { id: string; slug: string; name: string; timezone: string; currency: string; demo: boolean };
  /** how the location was chosen: picked by the user, recognised in the message, inferred from a hint ("flight"), or automatic */
  placeMatch: "selected" | "recognised" | "inferred" | "auto";
  steps: PlanStep[]; totalCents: number; endsAt: string | null; deadlineAt: string | null; fitsDeadline: boolean | null; medical: boolean;
};

const SERVICE_FOR: Record<Need["kind"], string | null> = {
  sleep: "sleep.cabin", shower: "access.shower", toilet: "access.toilet", food: "food.order", work: "work.desk", meeting: "work.meeting_room",
  phone: "work.phone_booth", massage: "wellness.massage", wellness: "wellness", sport: "sport", locker: "bag.locker",
};
const DEFAULT_MIN: Partial<Record<Need["kind"], number>> = { sleep: 90, shower: 20, work: 60, meeting: 60, phone: 30, massage: 30, food: 20, toilet: 10 };
const TRANSITION_MIN = 5;
const DEPARTURE_MARGIN_MIN = 30; // time kept free before the stated deadline (walking to the gate / platform)
const BLOCKED = ["maintenance", "out_of_service", "emergency"];

function pickDuration(service: ServiceRow, wanted: number | null, kind: Need["kind"]) {
  const list = service.durations_min.length ? [...service.durations_min].sort((a, b) => a - b) : [wanted ?? DEFAULT_MIN[kind] ?? 60];
  const w = wanted ?? DEFAULT_MIN[kind] ?? list[0]!;
  return list.find((d) => d >= w) ?? list[list.length - 1]!;
}

/** Explicit choice first, then the place named in the message, then the location offering most of the requested services. */
export async function chooseLocation(slug: string | null, place: string | null, needs: Need["kind"][] = []) {
  if (slug) { const l = await getLocation(slug); if (l && l.status !== "preparing") return l; }
  const score = (services: string[], universes: string[]) => needs.reduce((n, k) => {
    const key = SERVICE_FOR[k];
    return n + (key && (services.includes(key) || universes.includes(key)) ? 1 : 0);
  }, 0);
  const pick = (list: Awaited<ReturnType<typeof listLocations>>) => list.filter((l) => l.status !== "preparing").sort((a, b) => score(b.services, b.universes) - score(a.services, a.universes))[0];
  if (place) { const m = pick(await listLocations({ q: place })); if (m) return getLocation(m.slug); }
  const best = pick(await listLocations());
  return best ? getLocation(best.slug) : null;
}

/** Locations worth trying when the user named none: those covering the most requested services (up to 4). */
async function candidateLocations(needs: Need["kind"][]) {
  const score = (services: string[], universes: string[]) => needs.filter((k) => { const key = SERVICE_FOR[k]; return key && (services.includes(key) || universes.includes(key)); }).length;
  const list = (await listLocations()).filter((l) => l.status !== "preparing").map((l) => ({ slug: l.slug, s: score(l.services, l.universes) })).sort((a, b) => b.s - a.s);
  const top = list[0]?.s ?? 0;
  return list.filter((l) => l.s >= top - 1).slice(0, 4).map((l) => l.slug);
}

/** How well a plan serves the request: steps that are bookable in time first, then fewer problems. */
const planScore = (p: Plan) => p.steps.filter((s) => !s.issue || s.issue === "order_menu" || s.issue === "on_site").length * 10 - p.steps.filter((s) => s.issue === "after_deadline" || s.issue === "no_slot" || s.issue === "unavailable_here").length;

/**
 * Builds a sequential plan from REAL availability (same slot engine and price rules as the booking flow).
 * Nothing is booked here: the user confirms, items go to the cart, and checkout re-validates everything.
 */
export async function buildPlan(intent: Intent, locationSlug: string | null, now = new Date(), text = ""): Promise<Plan | null> {
  const kinds = intent.needs.map((n) => n.kind);
  const at = async (loc: NonNullable<Awaited<ReturnType<typeof getLocation>>>, how: Plan["placeMatch"]) => ({ ...(await planAt(loc, intent, now)), placeMatch: how });
  if (locationSlug) {
    const loc = await chooseLocation(locationSlug, null, kinds);
    if (loc && loc.slug === locationSlug) return at(loc, "selected");
  }
  // A place named anywhere in the message ("from Paris airport", "depuis Genève"), or a strong hint ("my flight").
  const open = (await listLocations()).filter((l) => l.status !== "preparing");
  const match = matchPlace(`${text} ${intent.place ?? ""}`, open);
  let candidates: string[] = match?.slugs ?? [];
  let how: Plan["placeMatch"] = match ? (match.by === "city" ? "recognised" : "inferred") : "auto";
  if (!candidates.length && intent.place) {
    const loc = await chooseLocation(null, intent.place, kinds);
    const q = (await listLocations({ q: intent.place })).some((l) => l.slug === loc?.slug);
    if (loc && q) return at(loc, "recognised");
  }
  // Otherwise compare a few well-equipped locations on REAL availability (e.g. a campus closed at night
  // loses to a 24/7 airport hub) and keep the plan where the most steps fit before the deadline.
  if (!candidates.length) { candidates = await candidateLocations(kinds); how = "auto"; }
  let best: Plan | null = null;
  for (const slug of candidates) {
    const loc = await getLocation(slug);
    if (!loc) continue;
    const plan = await at(loc, how);
    if (!best || planScore(plan) > planScore(best)) best = plan;
  }
  return best;
}

async function planAt(loc: NonNullable<Awaited<ReturnType<typeof getLocation>>>, intent: Intent, now: Date): Promise<Omit<Plan, "placeMatch">> {
  const services = await servicesAt(loc.id);
  const steps: PlanStep[] = [];
  const latestEnd = intent.deadlineMin ? new Date(now.getTime() + (intent.deadlineMin - DEPARTURE_MARGIN_MIN) * 60_000) : null;
  let cursor = new Date(Math.ceil((now.getTime() + 10 * 60_000) / (15 * 60_000)) * 15 * 60_000);
  const needs = [...intent.needs].sort((a, b) => Number(b.kind === "locker") - Number(a.kind === "locker")); // luggage first
  const planned = intent.needs.filter((n) => n.kind !== "locker").reduce((s, n) => s + (n.durationMin ?? DEFAULT_MIN[n.kind] ?? 30) + TRANSITION_MIN, 0);

  for (const need of needs) {
    const key = SERVICE_FOR[need.kind];
    const base = { kind: need.kind, resourceId: null, resourceName: null, classSessionId: null, priceCents: null } as const;
    // sessions (wellness/sport): next class with free seats
    if (key === "wellness" || key === "sport") {
      const sess = (await sessionsAt(loc.id, key, 0, 2)).find((s) => s.starts_at >= cursor && s.booked < s.capacity);
      const svc = sess ? services.find((s) => s.id === sess.service_id) ?? null : null;
      if (!sess || !svc) { steps.push({ ...base, serviceId: null, serviceKey: key, serviceName: null, start: cursor.toISOString(), end: cursor.toISOString(), durationMin: 0, bookable: false, issue: "no_slot" }); continue; }
      const dur = Math.round((sess.ends_at.getTime() - sess.starts_at.getTime()) / 60_000);
      const sessStep = { ...base, serviceId: svc.id, serviceKey: svc.key, serviceName: sess.title, start: sess.starts_at.toISOString(), end: sess.ends_at.toISOString(), durationMin: dur, classSessionId: sess.id };
      if (latestEnd && sess.ends_at > latestEnd) { steps.push({ ...sessStep, bookable: false, issue: "after_deadline" }); continue; }
      // a session without its own price uses the service price rules at its start time; no price → not bookable here
      const price = sess.price_cents ?? (await priceGrid(loc.id, { ...svc, durations_min: [dur] }, ["standard"], loc.timezone, sess.starts_at))[0]?.cents ?? null;
      steps.push({ ...sessStep, priceCents: price, bookable: price != null, issue: price != null ? null : "on_site" });
      cursor = addMinutes(sess.ends_at, TRANSITION_MIN);
      continue;
    }
    const svc = key ? services.find((s) => s.key === key) ?? null : null;
    if (!svc) { steps.push({ ...base, serviceId: null, serviceKey: key, serviceName: null, start: cursor.toISOString(), end: cursor.toISOString(), durationMin: 0, bookable: false, issue: "unavailable_here" }); continue; }
    if (svc.booking_mode === "order" || svc.booking_mode === "instant_access") {
      const d = need.durationMin ?? DEFAULT_MIN[need.kind] ?? 15;
      steps.push({ ...base, serviceId: svc.id, serviceKey: svc.key, serviceName: svc.name, start: cursor.toISOString(), end: addMinutes(cursor, d).toISOString(), durationMin: d, bookable: false, issue: svc.booking_mode === "order" ? "order_menu" : "on_site" });
      cursor = addMinutes(cursor, d + TRANSITION_MIN);
      continue;
    }
    const wanted = need.kind === "locker" ? Math.max(need.durationMin ?? 0, planned) : need.durationMin;
    const duration = pickDuration(svc, wanted, need.kind);
    const resources = (await resourcesFor(loc.id, svc.id)).filter((r) => !BLOCKED.includes(r.status));
    let best: { start: Date; rid: string } | null = null;
    for (const day of [...new Set([localDateStr(cursor, loc.timezone), localDateStr(addMinutes(cursor, 24 * 60), loc.timezone)])]) {
      const free = await slotsFor({ locationId: loc.id, serviceId: svc.id, resourceIds: resources.map((r) => r.id), dateStr: day, durationMin: duration, timeZone: loc.timezone, hours: loc.opening_hours, buffer: svc.cleaning_buffer_min, stepMin: 15 });
      for (const [rid, starts] of Object.entries(free)) {
        const s = starts.find((d) => d >= cursor);
        if (s && (!best || s < best.start || (s.getTime() === best.start.getTime() && resources.find((r) => r.id === rid)?.category === "standard"))) best = { start: s, rid };
      }
      if (best) break;
    }
    if (!best) { steps.push({ ...base, serviceId: svc.id, serviceKey: svc.key, serviceName: svc.name, start: cursor.toISOString(), end: cursor.toISOString(), durationMin: duration, bookable: false, issue: "no_slot" }); continue; }
    const r = resources.find((x) => x.id === best!.rid)!;
    if (latestEnd && need.kind !== "locker" && addMinutes(best.start, duration) > latestEnd) {
      steps.push({ ...base, serviceId: svc.id, serviceKey: svc.key, serviceName: svc.name, start: best.start.toISOString(), end: addMinutes(best.start, duration).toISOString(), durationMin: duration, bookable: false, issue: "after_deadline" });
      continue;
    }
    const grid = await priceGrid(loc.id, { ...svc, durations_min: [duration] }, [r.category], loc.timezone, best.start);
    const end = addMinutes(best.start, duration);
    steps.push({ ...base, serviceId: svc.id, serviceKey: svc.key, serviceName: svc.name, start: best.start.toISOString(), end: end.toISOString(), durationMin: duration, resourceId: r.id, resourceName: r.name, priceCents: grid[0]?.cents ?? null, bookable: grid[0]?.cents != null, issue: null });
    // the luggage locker runs in parallel with the rest of the plan
    if (need.kind !== "locker") cursor = addMinutes(end, TRANSITION_MIN);
  }
  steps.sort((a, b) => a.start.localeCompare(b.start));
  const sequential = steps.filter((s) => s.kind !== "locker" && s.durationMin > 0 && s.issue !== "after_deadline" && s.issue !== "no_slot");
  const endsAt = sequential.length ? sequential.map((s) => s.end).sort().at(-1)! : null;
  const deadlineAt = intent.deadlineMin ? new Date(now.getTime() + intent.deadlineMin * 60_000).toISOString() : null;
  return {
    location: { id: loc.id, slug: loc.slug, name: loc.name, timezone: loc.timezone, currency: loc.currency, demo: loc.is_demo },
    steps, totalCents: steps.filter((s) => s.bookable).reduce((t, s) => t + (s.priceCents ?? 0), 0), endsAt, deadlineAt,
    fitsDeadline: deadlineAt && endsAt ? new Date(endsAt).getTime() <= new Date(deadlineAt).getTime() - DEPARTURE_MARGIN_MIN * 60_000 : null,
    medical: intent.medical,
  };
}
