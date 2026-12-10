import { authenticatePartner, corsHeaders } from "@/server/partner-api";
import { listLocations } from "@/server/catalog";

/** Read-only list of bookable locations for partner widgets. Demo locations are flagged. */
export async function GET(req: Request) {
  const p = await authenticatePartner(req);
  if (p instanceof Response) return p;
  const locs = (await listLocations()).filter((l) => l.status !== "preparing");
  return Response.json({ partner: { name: p.name, status: p.status, demo: p.is_demo }, data: locs.map((l) => ({ slug: l.slug, name: l.name, city: l.city, country: l.country_code, status: l.status, demo: l.is_demo, lat: l.lat, lng: l.lng, url: `/locations/${l.slug}` })) }, { headers: corsHeaders(p, req) });
}
