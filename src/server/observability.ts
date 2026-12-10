import "server-only";
import { randomUUID } from "node:crypto";
import { env } from "./env";

/**
 * Error reporting. With SENTRY_DSN set, server errors are sent to Sentry through its HTTP envelope API
 * (no SDK, nothing runs in the browser). Without it, errors go to the server console only.
 * Everything is scrubbed first: no emails, tokens, PINs, card-like numbers, cookies or query strings
 * ever leave the server, and no user identifier is attached.
 */

const PATTERNS: [RegExp, string][] = [
  [/RPS1\.[A-Za-z0-9._-]+/g, "[access-token]"],
  [/\b(?:sk|pk|rk|whsec)_(?:live|test)_[A-Za-z0-9]+/g, "[stripe-key]"],
  [/\bsk-ant-[A-Za-z0-9_-]+/g, "[api-key]"],
  [/\b(?:Bearer|Device|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, "[credential]"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]"],
  [/\b(?:\d[ -]?){13,19}\b/g, "[number]"],
  [/\b\d{6}\b/g, "[pin]"],
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]"],
  [/([?&](?:token|code|pin|key|secret|password)=)[^&\s]+/gi, "$1[redacted]"],
];

export function scrub(text: string): string {
  let out = text;
  for (const [re, rep] of PATTERNS) out = out.replace(re, rep);
  return out.slice(0, 4000);
}

/** Path only, no query string; ids replaced. */
export function scrubPath(path: string): string {
  return scrub(path.split("?")[0] ?? "/");
}

type Dsn = { endpoint: string; auth: string };
function parseDsn(dsn: string | undefined): Dsn | null {
  if (!dsn) return null;
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/^\//, "");
    if (!u.username || !projectId) return null;
    return { endpoint: `${u.protocol}//${u.host}/api/${projectId}/envelope/`, auth: `Sentry sentry_version=7, sentry_key=${u.username}, sentry_client=ripose/0.1` };
  } catch {
    return null;
  }
}
const dsn = parseDsn(env.SENTRY_DSN);

export function buildEvent(error: unknown, context: { path?: string; method?: string; kind?: string } = {}) {
  const e = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Non-Error thrown");
  const frames = (e.stack ?? "").split("\n").slice(1, 30).map((l) => ({ function: scrub(l.trim()).slice(0, 200) })).reverse();
  return {
    event_id: randomUUID().replace(/-/g, ""),
    timestamp: Date.now() / 1000,
    platform: "node",
    level: "error",
    environment: process.env.NODE_ENV ?? "development",
    exception: { values: [{ type: e.name, value: scrub(e.message), stacktrace: { frames } }] },
    tags: { kind: context.kind ?? "server", method: context.method ?? "" },
    request: context.path ? { url: scrubPath(context.path), method: context.method } : undefined,
    // deliberately no user, cookies, headers, body or breadcrumbs
  };
}

export async function captureError(error: unknown, context: { path?: string; method?: string; kind?: string } = {}) {
  const event = buildEvent(error, context);
  if (!dsn) {
    console.error(`[error ${event.event_id.slice(0, 8)}]`, event.exception.values[0]?.type, event.exception.values[0]?.value);
    return event.event_id;
  }
  const body = `${JSON.stringify({ event_id: event.event_id, sent_at: new Date().toISOString() })}\n${JSON.stringify({ type: "event" })}\n${JSON.stringify(event)}`;
  try {
    await fetch(dsn.endpoint, { method: "POST", headers: { "Content-Type": "application/x-sentry-envelope", "X-Sentry-Auth": dsn.auth }, body, signal: AbortSignal.timeout(3000) });
  } catch {
    console.error("error reporting unavailable");
  }
  return event.event_id;
}
