import "server-only";
import { z } from "zod";

const isProd = process.env.NODE_ENV === "production";
const devSecret = (name: string) =>
  isProd ? z.string().min(32, `${name} must be set (>=32 chars) in production`) : z.string().min(32).default(`dev-only-insecure-${name}-0123456789abcdef`);

const schema = z.object({
  DATABASE_URL: z.string().default("postgres://postgres@localhost:5432/ripose"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  SESSION_SECRET: devSecret("SESSION_SECRET"),
  ACCESS_TOKEN_SECRET: devSecret("ACCESS_TOKEN_SECRET"),
  ENCRYPTION_KEY: devSecret("ENCRYPTION_KEY"),
  PIN_PEPPER: devSecret("PIN_PEPPER"),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("RIPOSE <no-reply@ripose.ai>"),
  AI_PROVIDER: z.enum(["local", "anthropic", "openai"]).default("local"),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-opus-5-5"),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-5"),
  SENTRY_DSN: z.string().optional(),
  CRON_SECRET: isProd ? z.string().min(32, "CRON_SECRET must be set in production") : z.string().optional(),
  ALLOW_DEMO_ACCOUNTS: z.enum(["true", "false"]).default(isProd ? "false" : "true"),
});

export const env = schema.parse(process.env);

/** Which external integrations are really connected. Anything false runs in sandbox/simulation. */
export const integrations = {
  stripe: Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET),
  email: Boolean(env.RESEND_API_KEY),
  ai: env.AI_PROVIDER === "anthropic" && Boolean(env.ANTHROPIC_API_KEY), // "openai" adapter not implemented yet → local
  iot: false, // no certified hardware adapter yet — always simulation
  sentry: Boolean(env.SENTRY_DSN),
  oauthGoogle: false,
  oauthApple: false,
  sms: false,
  wallet: false,
} as const;
