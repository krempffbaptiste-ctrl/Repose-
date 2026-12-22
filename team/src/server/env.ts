import "server-only";
import { z } from "zod";

// `next build` evaluates server modules without the runtime secrets: they are required when the server starts.
const isProd = process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";
const secret = (name: string) =>
  isProd ? z.string().min(32, `${name} must be set (>=32 chars) in production`) : z.string().min(32).default(`dev-only-insecure-${name}-0123456789abcdef`);
const flag = (d: boolean) => z.enum(["true", "false"]).default(d ? "true" : "false").transform((v) => v === "true");
const optional = z.string().optional().transform((v) => v || undefined);

const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
export const env = z.object({
  DATABASE_URL: isProd ? z.string() : z.string().default("postgres://postgres@localhost:5432/ripose_team"),
  APP_URL: z.string().url().default("http://localhost:3100"),
  SESSION_SECRET: secret("SESSION_SECRET"),
  /** Encrypts MFA secrets and stored documents. Losing it makes them unreadable: back it up outside the database. */
  ENCRYPTION_KEY: secret("ENCRYPTION_KEY"),
  CRON_SECRET: isProd ? z.string().min(32, "CRON_SECRET must be set in production") : z.string().optional(),
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("RIPOSE TEAM <no-reply@example.invalid>"),
  CLIENT_IP_HEADER: z.string().default(""),
  /** Accounts holding a privileged role must enrol a second factor before anything else. */
  ENFORCE_MFA: flag(isProd),
  ALLOW_DEMO_ACCOUNTS: flag(!isProd),
}).parse(raw);

export const integrations = {
  email: Boolean(env.RESEND_API_KEY),
} as const;
