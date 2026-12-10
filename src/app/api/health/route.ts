import { sql } from "@/server/db";
import { integrations } from "@/server/env";

/** Liveness/readiness probe for uptime monitoring. Exposes no secrets, only which adapters are live. */
export async function GET() {
  let db = false;
  try { await sql`select 1`; db = true; } catch { db = false; }
  return Response.json({ ok: db, db, integrations, at: new Date().toISOString() }, { status: db ? 200 : 503, headers: { "cache-control": "no-store" } });
}
