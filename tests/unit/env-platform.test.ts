import { describe, expect, it } from "vitest";
import { applyPlatformDefaults } from "@/server/env-platform";

const derive = (m: string, n: string) => `${m}:${n}`.padEnd(40, "x");

describe("platform env defaults", () => {
  it("derives each missing secret from RIPOSE_SECRET under a distinct label", () => {
    const e = applyPlatformDefaults({ RIPOSE_SECRET: "m".repeat(40) }, derive);
    expect(new Set([e.SESSION_SECRET, e.ACCESS_TOKEN_SECRET, e.ENCRYPTION_KEY, e.CRON_SECRET]).size).toBe(4);
  });
  it("never overrides explicit values and ignores a short master secret", () => {
    expect(applyPlatformDefaults({ RIPOSE_SECRET: "m".repeat(40), SESSION_SECRET: "explicit" }, derive).SESSION_SECRET).toBe("explicit");
    expect(applyPlatformDefaults({ RIPOSE_SECRET: "short" }, derive).SESSION_SECRET).toBeUndefined();
  });
  it("uses the Vercel Postgres URL and production domain", () => {
    const e = applyPlatformDefaults({ POSTGRES_URL: "postgres://x", VERCEL_PROJECT_PRODUCTION_URL: "ripose.vercel.app" }, derive);
    expect(e.DATABASE_URL).toBe("postgres://x");
    expect(e.APP_URL).toBe("https://ripose.vercel.app");
    expect(applyPlatformDefaults({ DATABASE_URL: "postgres://own", POSTGRES_URL: "postgres://x" }, derive).DATABASE_URL).toBe("postgres://own");
  });
});
