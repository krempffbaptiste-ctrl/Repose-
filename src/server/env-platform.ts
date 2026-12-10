/**
 * Hosting-platform conveniences, applied before env validation:
 * - DATABASE_URL falls back to the URL injected by the Vercel/Neon Postgres integration.
 * - APP_URL falls back to the Vercel production domain.
 * - With a single RIPOSE_SECRET (>= 32 chars), each missing secret is derived from it with HMAC-SHA256
 *   under a distinct label, so one strong secret is enough for a demo deployment. Explicit values win.
 */
export const DERIVED_SECRETS = ["SESSION_SECRET", "ACCESS_TOKEN_SECRET", "ENCRYPTION_KEY", "CRON_SECRET"] as const;

export function applyPlatformDefaults(e: Record<string, string | undefined>, derive: (master: string, name: string) => string) {
  e.DATABASE_URL ||= e.POSTGRES_URL || e.DATABASE_URL_UNPOOLED || e.POSTGRES_URL_NON_POOLING;
  if (!e.APP_URL && e.VERCEL_PROJECT_PRODUCTION_URL) e.APP_URL = `https://${e.VERCEL_PROJECT_PRODUCTION_URL}`;
  const master = e.RIPOSE_SECRET;
  if (master && master.length >= 32) for (const name of DERIVED_SECRETS) e[name] ||= derive(master, name);
  for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
  return e;
}
