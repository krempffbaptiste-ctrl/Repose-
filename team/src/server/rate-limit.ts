import "server-only";
import { sql } from "./db";

/** Fixed-window rate limiter stored in Postgres (works across instances). Returns true if allowed. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const [row] = await sql<{ count: number }[]>`
    insert into rate_limits (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then now() else rate_limits.window_start end
    returning count`;
  return (row?.count ?? 0) <= limit;
}
/** Called after a success, so that only failures add up against a legitimate person. */
export async function clearRateLimit(key: string): Promise<void> { await sql`delete from rate_limits where key = ${key}`; }
