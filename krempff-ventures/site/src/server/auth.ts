import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

export type User = { id: string; email: string; name: string; role: "admin" | "entrepreneur" };
const COOKIE = "kv_session";
const SESSION_DAYS = 14;
const PARAMS: ScryptOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const derive = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, ko) => scrypt(pw.normalize("NFKC"), salt, 64, PARAMS, (e, k) => (e ? ko(e) : ok(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(pw, salt)).toString("base64")}`;
}
export async function verifyPassword(pw: string, stored: string | null) {
  // Même coût de calcul quand le compte n'existe pas, pour ne pas révéler les adresses connues.
  const [, salt, hash] = (stored ?? `scrypt$${"A".repeat(24)}$${Buffer.alloc(64).toString("base64")}`).split("$");
  const ok = timingSafeEqual(await derive(pw, Buffer.from(salt!, "base64")), Buffer.from(hash!, "base64"));
  return ok && stored !== null;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db()`insert into sessions (token_hash, user_id, expires_at) values (${sha256(token)}, ${userId}, now() + make_interval(days => ${SESSION_DAYS}))`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: (process.env.APP_URL ?? "").startsWith("https://"), path: "/", maxAge: SESSION_DAYS * 86400,
  });
}
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db()`delete from sessions where token_hash = ${sha256(token)}`;
  jar.delete(COOKIE);
}
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await db()<User[]>`select u.id, u.email, u.name, u.role from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.expires_at > now() and u.disabled_at is null`;
  return u ?? null;
});
export async function requireUser() {
  return (await currentUser()) ?? redirect("/espace/connexion");
}
/** À appeler dans chaque page ET chaque action d'administration : une mise en page ne protège pas une action. */
export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/espace");
  return u;
}

/** Lien d'activation ou de réinitialisation, à usage unique. Le jeton n'est jamais stocké en clair. */
export async function createInvitation(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db().begin(async (tx) => {
    await tx`delete from invitations where user_id = ${userId} and used_at is null`;
    await tx`insert into invitations (token_hash, user_id, expires_at) values (${sha256(token)}, ${userId}, now() + interval '7 days')`;
  });
  return token;
}
export async function redeemInvitation(token: string, password: string): Promise<string | null> {
  const hash = await hashPassword(password);
  return db().begin(async (tx) => {
    const [inv] = await tx<{ user_id: string }[]>`update invitations set used_at = now()
      where token_hash = ${sha256(token)} and used_at is null and expires_at > now() returning user_id`;
    if (!inv) return null;
    await tx`update users set password_hash = ${hash} where id = ${inv.user_id}`;
    await tx`delete from sessions where user_id = ${inv.user_id}`;
    return inv.user_id;
  }) as Promise<string | null>;
}
