import { timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";
import { runTick } from "@/server/cron";

/** Scheduler entry point (Vercel Cron / GitHub Actions / systemd timer). Auth: `Authorization: Bearer $CRON_SECRET`. */
async function handle(req: Request) {
  const secret = env.CRON_SECRET;
  if (secret) {
    const got = Buffer.from(req.headers.get("authorization") ?? "");
    const want = Buffer.from(`Bearer ${secret}`);
    if (got.length !== want.length || !timingSafeEqual(got, want)) return Response.json({ error: "unauthorized" }, { status: 401 });
  } else if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "cron_not_configured" }, { status: 503 });
  }
  const result = await runTick();
  return Response.json({ ok: true, at: new Date().toISOString(), ...result }, { headers: { "cache-control": "no-store" } });
}
export const GET = handle;
export const POST = handle;
