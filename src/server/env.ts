import "server-only";
import { z } from "zod";
import { createHmac } from "node:crypto";
import { applyPlatformDefaults } from "./env-platform";

const isProd = process.env.NODE_ENV === "production";
const devSecret = (name: string) =>
  isProd ? z.string().min(32, `${name} must be set (>=32 chars) in production`) : z.string().min(32).default(`dev-only-insecure-${name}-0123456789abcdef`);

const schema = z.object({
  DATABASE_URL: z.string().default("postgres://postgres@localhost:5432/ripose"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  SESSION_SECRET: devSecret("SESSION_SECRET"),
  ACCESS_TOKEN_SECRET: devSecret("ACCESS_TOKEN_SECRET"),
  ENCRYPTION_KEY: devSecret("ENCRYPTION_KEY"),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("RIPOSE <no-reply@ripose.ai>"),
  AI_PROVIDER: z.enum(["local", "anthropic"]).default("local"),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-opus-5-5"),
  SENTRY_DSN: z.string().optional(),
  CRON_SECRET: isProd ? z.string().min(32, "CRON_SECRET must be set in production") : z.string().optional(),
  /** Explicit opt-in to run the simulated payment provider on a production build (demo/preview only). */
  ALLOW_SANDBOX_PAYMENTS: z.enum(["true", "false"]).default(isProd ? "false" : "true"),
  /** Header set by YOUR hosting platform with the real client IP (e.g. "x-real-ip" on Vercel). Empty = right-most X-Forwarded-For hop. */
  CLIENT_IP_HEADER: z.string().default(""),
  ALLOW_DEMO_ACCOUNTS: z.enum(["true", "false"]).default(isProd ? "false" : "true"),
});

export const env = schema.parse(applyPlatformDefaults({ ...process.env }, (master, name) => createHmac("sha256", master).update(`ripose:${name}`).digest("base64url")));

/** Which external integrations are really connected. Anything false runs in sandbox/simulation. */
export const integrations = {
  stripe: Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET),
  email: Boolean(env.RESEND_API_KEY),
  ai: env.AI_PROVIDER === "anthropic" && Boolean(env.ANTHROPIC_API_KEY), // other providers: add an adapter in src/server/ai/provider.ts
  iot: false, // no certified hardware adapter yet — always simulation
  sentry: Boolean(env.SENTRY_DSN),
  oauthGoogle: false,
  oauthApple: false,
  sms: false,
  wallet: false,
} as const;
