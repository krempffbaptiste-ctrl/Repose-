import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** Limite de fréquence atomique en base. Renvoie false quand la limite est dépassée. */
export async function rateLimit(key: string, limit: number, windowSec: number) {
  const [r] = await db()<{ count: number }[]>`
    insert into rate_limits (key, count, reset_at) values (${key}, 1, now() + make_interval(secs => ${windowSec}))
    on conflict (key) do update set
      count = case when rate_limits.reset_at < now() then 1 else rate_limits.count + 1 end,
      reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
    returning count`;
  return r!.count <= limit;
}
export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
export async function audit(actorId: string, action: string, target: string) {
  await db()`insert into audit_logs (actor_id, action, target) values (${actorId}, ${action}, ${target})`;
}
