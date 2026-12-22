import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { asSystem, sql, withUser, type Tx } from "./db";
import { decrypt, encrypt, generateTotpSecret, hashPassword, randomToken, sha256, sha256hex, totpCounter, verifyPassword } from "./crypto";
import { env } from "./env";
import { DomainError } from "./errors";
import { clearRateLimit, rateLimit } from "./rate-limit";
import { passwordOk } from "@/lib/password";
import { queueEmail } from "./email";
import { notify } from "./notify";

export const SESSION_COOKIE = "team_session";
const DEVICE_COOKIE = "team_device";
const SESSION_HOURS = 24 * 7;
const IDLE_HOURS = 24; // professional data: an unused session closes after a day

export type CurrentUser = {
  id: string; email: string; locale: string; mfaEnabled: boolean; mustEnrolMfa: boolean; sessionId: string;
  employeeId: string | null; firstName: string; lastName: string; jobTitle: string | null; jobFamily: string | null; unitId: string | null; timezone: string; isDemo: boolean;
  roles: { key: string; unitId: string }[]; perms: Set<string>;
};
export type RequestMeta = { ipHash: string; userAgent: string };

export async function requestMeta(): Promise<RequestMeta> {
  const h = await headers();
  // left-most X-Forwarded-For is client-controlled: trust the configured platform header, else the right-most hop
  const configured = env.CLIENT_IP_HEADER ? h.get(env.CLIENT_IP_HEADER)?.trim() : "";
  const hops = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = configured || hops.at(-1) || "unknown";
  return { ipHash: sha256hex(env.SESSION_SECRET + ip).slice(0, 32), userAgent: (h.get("user-agent") ?? "").slice(0, 300) };
}
const authEvent = (userId: string | null, kind: string, m: RequestMeta) =>
  sql`insert into auth_events (user_id, kind, ip_hash, user_agent) values (${userId}, ${kind}, ${m.ipHash}, ${m.userAgent})`;

export function deviceLabel(ua: string) {
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "?";
  const b = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "App";
  return `${b} · ${os}`;
}

/** Checks e-mail + password with rate limiting. Never reveals whether the account exists. */
export async function checkCredentials(email: string, password: string, m: RequestMeta): Promise<{ id: string; mfa: boolean }> {
  const mail = email.trim().toLowerCase();
  if (!(await rateLimit(`login:ip:${m.ipHash}`, 100, 900)) || !(await rateLimit(`login:acct:${sha256hex(mail)}`, 10, 900))) throw new DomainError("rate_limited");
  const [u] = await sql<{ id: string; password_hash: string | null; status: string; mfa_enabled: boolean; is_demo: boolean | null; departed: boolean | null }[]>`
    select u.id, u.password_hash, u.status, u.mfa_enabled, e.is_demo, (e.status = 'departed') as departed from users u left join employees e on e.user_id = u.id where lower(u.email) = ${mail}`;
  const ok = await verifyPassword(password, u?.password_hash ?? null);
  if (!u || !ok || u.status !== "active" || u.departed || (u.is_demo && !env.ALLOW_DEMO_ACCOUNTS)) {
    await authEvent(u?.id ?? null, "login_failed", m);
    throw new DomainError("bad_credentials");
  }
  await clearRateLimit(`login:acct:${sha256hex(mail)}`);
  return { id: u.id, mfa: u.mfa_enabled };
}

export async function verifySecondFactor(userId: string, code: string): Promise<boolean> {
  if (!(await rateLimit(`mfa:${userId}`, 8, 600))) throw new DomainError("rate_limited");
  const [u] = await sql<{ mfa_secret: string | null }[]>`select mfa_secret from users where id = ${userId}`;
  if (!u?.mfa_secret) return false;
  const counter = totpCounter(decrypt(u.mfa_secret, env.ENCRYPTION_KEY), code);
  if (counter === null) return false;
  // atomically burn the code: the same 6 digits cannot be replayed
  const r = await sql`update users set mfa_last_counter = ${counter} where id = ${userId} and (mfa_last_counter is null or mfa_last_counter < ${counter})`;
  if (r.count === 1) await clearRateLimit(`mfa:${userId}`);
  return r.count === 1;
}

export async function createSession(userId: string, opts: { mfaPassed: boolean; kind: "web" | "api"; deviceId: string | null }, m: RequestMeta): Promise<string> {
  const token = randomToken(32);
  await sql`insert into sessions (user_id, token_hash, mfa_passed, kind, device_id, user_agent, ip_hash, expires_at)
    values (${userId}, ${sha256(token)}, ${opts.mfaPassed}, ${opts.kind}, ${opts.deviceId}, ${m.userAgent}, ${m.ipHash}, now() + make_interval(hours => ${SESSION_HOURS}))`;
  if (opts.mfaPassed) await completeLogin(userId, m);
  return token;
}
async function completeLogin(userId: string, m: RequestMeta) {
  await sql`update users set last_login_at = now() where id = ${userId}`;
  await authEvent(userId, "login", m);
}

/** Remembers the browser and warns the user the first time an unknown one signs in. Refuses a revoked one. */
async function trackDevice(userId: string, m: RequestMeta): Promise<string> {
  const jar = await cookies();
  const known = jar.get(DEVICE_COOKIE)?.value;
  const uuid = known && /^[0-9a-f-]{36}$/.test(known) ? known : null;
  if (uuid) {
    const [d] = await sql<{ revoked_at: Date | null }[]>`select revoked_at from devices where id = ${uuid} and user_id = ${userId}`;
    if (d?.revoked_at) { await authEvent(userId, "device_refused", m); throw new DomainError("device_revoked"); }
    if (d) { await sql`update devices set last_seen_at = now() where id = ${uuid}`; return uuid; }
  }
  const [prior] = await sql<{ n: number }[]>`select count(*)::int n from devices where user_id = ${userId}`;
  const id = randomUUID();
  const label = deviceLabel(m.userAgent);
  await sql`insert into devices (id, user_id, label) values (${id}, ${userId}, ${label})`;
  if (prior!.n > 0) await asSystem((tx) => notify(tx, userId, "new_device", { device: label }, "/profile/security"));
  jar.set(DEVICE_COOKIE, id, { httpOnly: true, secure: env.APP_URL.startsWith("https://"), sameSite: "lax", path: "/", maxAge: 86400 * 365 });
  return id;
}

export async function signIn(email: string, password: string): Promise<"ok" | "mfa"> {
  const m = await requestMeta();
  const u = await checkCredentials(email, password, m);
  const deviceId = await trackDevice(u.id, m);
  const token = await createSession(u.id, { mfaPassed: !u.mfa, kind: "web", deviceId }, m);
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: env.APP_URL.startsWith("https://"), sameSite: "lax", path: "/", maxAge: SESSION_HOURS * 3600 });
  return u.mfa ? "mfa" : "ok";
}

type SessionRow = { id: string; user_id: string; mfa_passed: boolean; last_seen_at: Date };
export async function sessionByToken(token: string | undefined, kind: "web" | "api"): Promise<SessionRow | null> {
  if (!token || token.length > 100) return null;
  const [s] = await sql<SessionRow[]>`
    select s.id, s.user_id, s.mfa_passed, s.last_seen_at from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.kind = ${kind} and s.revoked_at is null and s.expires_at > now()
      and s.last_seen_at > now() - make_interval(hours => ${IDLE_HOURS}) and u.status = 'active'`;
  if (!s) return null;
  if (Date.now() - s.last_seen_at.getTime() > 5 * 60_000) await sql`update sessions set last_seen_at = now() where id = ${s.id}`;
  return s;
}
const currentSession = cache(async () => sessionByToken((await cookies()).get(SESSION_COOKIE)?.value, "web"));

export async function loadUser(s: SessionRow): Promise<CurrentUser | null> {
  const [u] = await sql<{ email: string; locale: string; mfa_enabled: boolean; eid: string | null; first_name: string | null; last_name: string | null; job_title: string | null; job_family: string | null; org_unit_id: string | null; timezone: string | null; is_demo: boolean | null; estatus: string | null }[]>`
    select u.email, u.locale, u.mfa_enabled, e.id eid, e.first_name, e.last_name, e.job_title, e.job_family, e.org_unit_id, o.timezone, e.is_demo, e.status estatus
    from users u left join employees e on e.user_id = u.id left join org_units o on o.id = e.org_unit_id where u.id = ${s.user_id}`;
  if (!u || (u.mfa_enabled && !s.mfa_passed) || u.estatus === "departed") return null;
  const roles = await sql<{ role_key: string; org_unit_id: string; requires_mfa: boolean; permission: string | null }[]>`
    select ra.role_key, ra.org_unit_id, r.requires_mfa, rp.permission from role_assignments ra join roles r on r.key = ra.role_key left join role_permissions rp on rp.role_key = r.key
    where ra.user_id = ${s.user_id} and ra.starts_at <= now() and (ra.expires_at is null or ra.expires_at > now()) order by r.rank`;
  return {
    id: s.user_id, email: u.email, locale: u.locale, mfaEnabled: u.mfa_enabled, sessionId: s.id,
    mustEnrolMfa: env.ENFORCE_MFA && !u.mfa_enabled && roles.some((r) => r.requires_mfa),
    employeeId: u.eid, firstName: u.first_name ?? u.email.split("@")[0]!, lastName: u.last_name ?? "", jobTitle: u.job_title, jobFamily: u.job_family,
    unitId: u.org_unit_id, timezone: u.timezone ?? "Europe/Paris", isDemo: Boolean(u.is_demo),
    roles: [...new Map(roles.map((r) => [r.role_key + r.org_unit_id, { key: r.role_key, unitId: r.org_unit_id }])).values()],
    perms: new Set(roles.flatMap((r) => (r.permission ? [r.permission] : []))),
  };
}
export const getCurrentUser = cache(async () => { const s = await currentSession(); return s ? loadUser(s) : null; });

export async function getPendingMfa(): Promise<{ sessionId: string; userId: string } | null> {
  const s = await currentSession();
  if (!s || s.mfa_passed) return null;
  const [u] = await sql<{ mfa_enabled: boolean }[]>`select mfa_enabled from users where id = ${s.user_id}`;
  return u?.mfa_enabled ? { sessionId: s.id, userId: s.user_id } : null;
}
export async function passMfa(code: string) {
  const p = await getPendingMfa();
  if (!p) throw new DomainError("session_expired");
  const m = await requestMeta();
  if (!(await verifySecondFactor(p.userId, code))) { await authEvent(p.userId, "mfa_failed", m); throw new DomainError("bad_code"); }
  await sql`update sessions set mfa_passed = true where id = ${p.sessionId}`;
  await completeLogin(p.userId, m);
}

/** Authenticated user or redirect. `allowUnenrolled` is reserved for the page where MFA is enrolled. */
export async function requireUser(opts: { allowUnenrolled?: boolean } = {}): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) {
    if (await getPendingMfa()) redirect("/mfa");
    const path = (await headers()).get("x-pathname");
    redirect(path && path !== "/" ? `/login?next=${encodeURIComponent(path)}` : "/login");
  }
  if (u.mustEnrolMfa && !opts.allowUnenrolled) redirect("/profile/security");
  return u;
}
/** Requires one of the permissions on at least one unit. Row-level scope is then enforced by RLS. */
export async function requirePerm(...perms: string[]): Promise<CurrentUser> {
  const u = await requireUser();
  if (!perms.some((p) => u.perms.has(p))) redirect("/forbidden");
  return u;
}

export async function signOut() {
  const s = await currentSession();
  if (s) await sql`update sessions set revoked_at = now() where id = ${s.id}`;
  (await cookies()).delete(SESSION_COOKIE);
}
export async function revokeSessions(tx: Tx, userId: string, exceptId: string | null = null) {
  await tx`update sessions set revoked_at = now() where user_id = ${userId} and revoked_at is null and id is distinct from ${exceptId}`;
}

// ------------------------------------------------------------- activation & password reset
export async function issueToken(tx: Tx, userId: string, purpose: "activate" | "reset"): Promise<string> {
  const token = randomToken(32);
  await tx`update one_time_tokens set used_at = now() where user_id = ${userId} and used_at is null`;
  await tx`insert into one_time_tokens (token_hash, user_id, purpose, expires_at) values (${sha256(token)}, ${userId}, ${purpose}, now() + make_interval(hours => ${purpose === "activate" ? 168 : 1}))`;
  return `${env.APP_URL}/set-password?token=${token}`;
}
export async function requestReset(email: string) {
  const m = await requestMeta();
  if (!(await rateLimit(`reset:${m.ipHash}`, 10, 3600)) || !(await rateLimit(`reset:${sha256hex(email.trim().toLowerCase())}`, 3, 3600))) return; // silent, same answer
  await asSystem(async (tx) => {
    const [u] = await tx<{ id: string; email: string; locale: string }[]>`select id, email, locale from users where lower(email) = ${email.trim().toLowerCase()} and status = 'active'`;
    if (u) await queueEmail(tx, u.email, "reset", u.locale, { url: await issueToken(tx, u.id, "reset") });
  });
}
export async function setPasswordWithToken(token: string, password: string) {
  if (!passwordOk(password)) throw new DomainError("weak_password");
  const hash = await hashPassword(password);
  await asSystem(async (tx) => {
    const [t] = await tx<{ user_id: string; purpose: string }[]>`update one_time_tokens set used_at = now() where token_hash = ${sha256(token)} and used_at is null and expires_at > now() returning user_id, purpose`;
    if (!t) throw new DomainError("link_expired");
    const r = await tx`update users set password_hash = ${hash}, status = 'active' where id = ${t.user_id} and (status = 'active' or (status = 'invited' and ${t.purpose} = 'activate'))`;
    if (r.count !== 1) throw new DomainError("link_expired");
    await revokeSessions(tx, t.user_id);
  });
}
export async function changePassword(u: CurrentUser, current: string, next: string) {
  if (!(await rateLimit(`pwd:${u.id}`, 8, 900))) throw new DomainError("rate_limited");
  const [row] = await sql<{ password_hash: string | null }[]>`select password_hash from users where id = ${u.id}`;
  if (!(await verifyPassword(current, row?.password_hash ?? null))) throw new DomainError("bad_credentials");
  if (!passwordOk(next)) throw new DomainError("weak_password");
  const hash = await hashPassword(next);
  await asSystem(async (tx) => { await tx`update users set password_hash = ${hash} where id = ${u.id}`; await revokeSessions(tx, u.id, u.sessionId); });
}

// ------------------------------------------------------------- MFA enrolment
/** The pending secret is kept encrypted on the account until a first valid code proves the app is set up. */
export async function startMfa(userId: string): Promise<string> {
  const [u] = await sql<{ mfa_enabled: boolean; mfa_secret: string | null }[]>`select mfa_enabled, mfa_secret from users where id = ${userId}`;
  if (!u || u.mfa_enabled) throw new DomainError("already_exists");
  if (u.mfa_secret) return decrypt(u.mfa_secret, env.ENCRYPTION_KEY);
  const secret = generateTotpSecret();
  await sql`update users set mfa_secret = ${encrypt(secret, env.ENCRYPTION_KEY)} where id = ${userId}`;
  return secret;
}
export async function confirmMfa(u: CurrentUser, code: string) {
  if (!(await verifySecondFactor(u.id, code))) throw new DomainError("bad_code");
  await asSystem(async (tx) => {
    await tx`update users set mfa_enabled = true where id = ${u.id}`;
    await tx`update sessions set mfa_passed = true where id = ${u.sessionId}`;
    await revokeSessions(tx, u.id, u.sessionId);
  });
  await withUser(u.id, (tx) => tx`select app.audit('mfa.enable', 'user', ${u.id})`);
}
export async function disableMfa(u: CurrentUser, code: string) {
  if (!(await verifySecondFactor(u.id, code))) throw new DomainError("bad_code");
  await sql`update users set mfa_enabled = false, mfa_secret = null where id = ${u.id}`;
  await withUser(u.id, (tx) => tx`select app.audit('mfa.disable', 'user', ${u.id})`);
}
export async function listDevices(userId: string, sessionId: string) {
  return sql<{ id: string; label: string; first_seen_at: Date; last_seen_at: Date; revoked_at: Date | null; active: boolean; current: boolean }[]>`
    select d.id, d.label, d.first_seen_at, d.last_seen_at, d.revoked_at, exists(select 1 from sessions s where s.device_id = d.id and s.revoked_at is null and s.expires_at > now()) active,
      exists(select 1 from sessions s where s.device_id = d.id and s.id = ${sessionId}) "current"
    from devices d where d.user_id = ${userId} order by d.last_seen_at desc limit 20`;
}
export async function revokeDevice(userId: string, deviceId: string) {
  await asSystem(async (tx) => {
    await tx`update devices set revoked_at = now() where id = ${deviceId} and user_id = ${userId}`;
    await tx`update sessions set revoked_at = now() where device_id = ${deviceId} and user_id = ${userId} and revoked_at is null`;
  });
}
