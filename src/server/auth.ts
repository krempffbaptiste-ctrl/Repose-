import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { sql, withUser } from "./db";
import { randomToken, sha256, sha256hex } from "./crypto";
import { env } from "./env";

export const SESSION_COOKIE = "ripose_session";
const SESSION_DAYS = 30;

export type RoleAssignment = { role: string; locationId: string | null; organizationId: string | null };
export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  firstName: string | null;
  locale: string;
  currency: string;
  mfaEnabled: boolean;
  emailVerified: boolean;
  isDemo: boolean;
  roles: RoleAssignment[];
  sessionId: string;
};

export async function clientFingerprint() {
  const h = await headers();
  // The left-most X-Forwarded-For entry is client-controlled (spoofable): use the platform header if
  // configured, else the right-most hop, which is appended by the proxy in front of the app.
  const configured = env.CLIENT_IP_HEADER ? h.get(env.CLIENT_IP_HEADER)?.trim() : "";
  const hops = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = configured || hops[hops.length - 1] || h.get("x-real-ip") || "unknown";
  return { ipHash: sha256hex(env.SESSION_SECRET + ip).slice(0, 32), userAgent: (h.get("user-agent") ?? "").slice(0, 300), ip };
}

export async function createSession(userId: string, mfaPassed: boolean) {
  const token = randomToken(32);
  const { ipHash, userAgent } = await clientFingerprint();
  await sql`insert into auth_sessions (user_id, token_hash, mfa_passed, user_agent, ip_hash, expires_at)
    values (${userId}, ${sha256(token)}, ${mfaPassed}, ${userAgent}, ${ipHash}, now() + make_interval(days => ${SESSION_DAYS}))`;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.APP_URL.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

type SessionRow = { id: string; user_id: string; mfa_passed: boolean; last_seen_at: Date };

export const getSessionRow = cache(async (): Promise<SessionRow | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const [row] = await sql<SessionRow[]>`
    select s.id, s.user_id, s.mfa_passed, s.last_seen_at from auth_sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.revoked_at is null and s.expires_at > now() and u.status = 'active'`;
  if (!row) return null;
  if (Date.now() - row.last_seen_at.getTime() > 5 * 60_000) {
    await sql`update auth_sessions set last_seen_at = now() where id = ${row.id}`;
  }
  return row;
});

/** Returns the authenticated user (MFA completed), or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const s = await getSessionRow();
  if (!s) return null;
  const [u] = await sql<{ id: string; email: string; mfa_enabled: boolean; email_verified_at: Date | null; is_demo: boolean; display_name: string | null; first_name: string | null; locale: string; currency: string }[]>`
    select u.id, u.email, u.mfa_enabled, u.email_verified_at, u.is_demo, p.display_name, p.first_name, p.locale, p.currency
    from users u left join profiles p on p.user_id = u.id where u.id = ${s.user_id}`;
  if (!u) return null;
  if (u.mfa_enabled && !s.mfa_passed) return null;
  const roles = await sql<{ role_key: string; location_id: string | null; organization_id: string | null }[]>`
    select role_key, location_id, organization_id from role_assignments where user_id = ${u.id}`;
  return {
    id: u.id,
    email: u.email,
    displayName: u.display_name ?? u.first_name ?? u.email.split("@")[0]!,
    firstName: u.first_name,
    locale: u.locale ?? "fr",
    currency: u.currency ?? "EUR",
    mfaEnabled: u.mfa_enabled,
    emailVerified: Boolean(u.email_verified_at),
    isDemo: u.is_demo,
    roles: roles.map((r) => ({ role: r.role_key, locationId: r.location_id, organizationId: r.organization_id })),
    sessionId: s.id,
  };
});

/** Session exists but second factor still required. */
export async function getPendingMfaUserId(): Promise<string | null> {
  const s = await getSessionRow();
  if (!s || s.mfa_passed) return null;
  const [u] = await sql<{ mfa_enabled: boolean }[]>`select mfa_enabled from users where id = ${s.user_id}`;
  return u?.mfa_enabled ? s.user_id : null;
}

export async function requireUser(next?: string): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) {
    if (await getPendingMfaUserId()) redirect("/auth/mfa");
    redirect(`/auth/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  }
  return u;
}

/** Server-side permission check, evaluated by the same SQL function used by RLS. */
export async function hasPerm(userId: string, perm: string, locationId: string | null = null): Promise<boolean> {
  return withUser(userId, async (tx) => {
    const [r] = await tx<{ ok: boolean }[]>`select app.has_perm(${perm}, ${locationId}::uuid) as ok`;
    return Boolean(r?.ok);
  });
}

/** Locations where the user holds `perm` (all locations when globally scoped). */
export async function permittedLocationIds(userId: string, perm: string): Promise<string[]> {
  return withUser(userId, async (tx) => {
    const rows = await tx<{ id: string }[]>`select id from locations where app.has_perm(${perm}, id) order by name`;
    return rows.map((r) => r.id);
  });
}

export async function requirePerm(perm: string, locationId: string | null = null): Promise<CurrentUser> {
  const u = await requireUser();
  const ok = locationId ? await hasPerm(u.id, perm, locationId) : (await permittedLocationIds(u.id, perm)).length > 0 || (await hasPerm(u.id, perm));
  if (!ok) redirect("/forbidden");
  return u;
}

export function isStaff(u: CurrentUser) {
  return u.roles.some((r) => !["customer"].includes(r.role));
}

export async function signOut() {
  const s = await getSessionRow();
  if (s) await sql`update auth_sessions set revoked_at = now() where id = ${s.id}`;
  (await cookies()).delete(SESSION_COOKIE);
}
