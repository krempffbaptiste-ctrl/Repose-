import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { loadUser, sessionByToken, type CurrentUser } from "./auth";
import { DomainError, errorCode } from "./errors";

const STATUS: Record<string, number> = { unauthorized: 401, bad_credentials: 401, mfa_required: 401, bad_code: 401, bad_pin: 401, bad_kiosk_key: 401, session_expired: 401, forbidden: 403, mfa_enrolment_required: 403, not_found: 404, rate_limited: 429, file_too_large: 413 };
export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const bearer = (req: Request, scheme = "Bearer") => { const [s, v] = (req.headers.get("authorization") ?? "").split(" "); return s === scheme ? v : undefined; };
/** JSON handler: business errors become {error:{code}} with a meaningful HTTP status; the rest is a logged 500 without details. */
export async function handle(fn: () => Promise<unknown>) {
  try { return json(await fn()); } catch (e) {
    const code = e instanceof z.ZodError || e instanceof SyntaxError ? "invalid" : errorCode(e);
    if (code) return json({ error: { code } }, STATUS[code] ?? 422);
    console.error("[api]", e);
    return json({ error: { code: "internal" } }, 500);
  }
}
/** API v1 accepts bearer tokens only — never the browser cookie — so it cannot be abused through CSRF. */
export async function apiUser(req: Request): Promise<CurrentUser> {
  const s = await sessionByToken(bearer(req), "api");
  const u = s ? await loadUser(s) : null;
  if (!u) throw new DomainError("unauthorized");
  if (u.mustEnrolMfa) throw new DomainError("mfa_enrolment_required");
  return u;
}
