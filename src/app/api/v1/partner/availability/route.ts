import { z } from "zod";
import { authenticatePartner, corsHeaders } from "@/server/partner-api";
import { getLocation, priceGrid, resourcesFor, serviceByKey, slotsFor, todayIn } from "@/server/catalog";

const q = z.object({ location: z.string().max(80), service: z.string().max(60), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), duration: z.coerce.number().int().min(15).max(720).optional() });

/** Real-time availability (read-only). Booking itself happens on RIPOSE with the customer's account. */
export async function GET(req: Request) {
  const p = await authenticatePartner(req);
  if (p instanceof Response) return p;
  const parsed = q.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return Response.json({ error: "bad_request", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  const loc = await getLocation(parsed.data.location);
  const service = await serviceByKey(parsed.data.service);
  if (!loc || !service || loc.status === "preparing") return Response.json({ error: "not_found" }, { status: 404 });
  const resources = (await resourcesFor(loc.id, service.id)).filter((r) => !["maintenance", "out_of_service", "emergency"].includes(r.status));
  if (!resources.length || service.booking_mode !== "slot") return Response.json({ error: "service_not_slot_bookable_here" }, { status: 422 });
  const durations = service.durations_min.length ? service.durations_min : [60];
  const duration = parsed.data.duration && durations.includes(parsed.data.duration) ? parsed.data.duration : durations[0]!;
  const date = parsed.data.date ?? todayIn(loc.timezone);
  const slots = await slotsFor({ locationId: loc.id, serviceId: service.id, resourceIds: resources.map((r) => r.id), dateStr: date, durationMin: duration, timeZone: loc.timezone, hours: loc.opening_hours, buffer: service.cleaning_buffer_min });
  const categories = [...new Set(resources.map((r) => r.category))];
  const grid = await priceGrid(loc.id, { ...service, durations_min: [duration] }, categories, loc.timezone);
  return Response.json({
    location: { slug: loc.slug, name: loc.name, timezone: loc.timezone, demo: loc.is_demo }, service: service.key, date, durationMin: duration, currency: loc.currency,
    prices: grid.map((g) => ({ category: g.category, cents: g.cents })),
    resources: resources.map((r) => ({ code: r.code, category: r.category, accessible: r.accessible, freeStarts: (slots[r.id] ?? []).map((d) => d.toISOString()) })),
    bookUrl: `/book?location=${loc.slug}&service=${service.key}&date=${date}&duration=${duration}`,
  }, { headers: { ...corsHeaders(p, req), "cache-control": "no-store" } });
}
