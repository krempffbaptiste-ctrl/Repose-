import "server-only";
import { sql } from "./db";
import { sha256hex } from "./crypto";
import { rateLimit } from "./rate-limit";

export type PartnerAuth = { id: string; name: string; status: string; is_demo: boolean; allowed_origins: string[] };

/** Partner API key auth (`Authorization: Bearer <key>`). Inactive partners are refused. */
export async function authenticatePartner(req: Request): Promise<PartnerAuth | Response> {
  const h = req.headers.get("authorization") ?? "";
  const key = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!key || key.length > 200) return Response.json({ error: "unauthorized" }, { status: 401 });
  const [p] = await sql<PartnerAuth[]>`select id, name, status, is_demo, allowed_origins from partners where api_key_hash = ${sha256hex(key)}`;
  if (!p || p.status === "inactive") return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit(`partner:${p.id}`, 120, 60))) return Response.json({ error: "rate_limited" }, { status: 429 });
  return p;
}

export function corsHeaders(p: PartnerAuth, req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  return origin && p.allowed_origins.includes(origin) ? { "access-control-allow-origin": origin, vary: "Origin" } : {};
}
