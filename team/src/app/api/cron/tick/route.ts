import { env } from "@/server/env";
import { tick } from "@/server/cron";
import { bearer, handle, json } from "@/server/api";
import { safeEqual, sha256 } from "@/server/crypto";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  if (!env.CRON_SECRET || !safeEqual(sha256(bearer(req) ?? ""), sha256(env.CRON_SECRET))) return json({ error: { code: "unauthorized" } }, 401);
  return handle(tick);
}
