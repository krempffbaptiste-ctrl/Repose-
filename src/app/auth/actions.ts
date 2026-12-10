"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/server/db";
import { createSession, clientFingerprint, getPendingMfaUserId, getSessionRow } from "@/server/auth";
import { decrypt, hashPassword, randomToken, sha256, verifyPassword, totpCounter } from "@/server/crypto";
import { rateLimit } from "@/server/rate-limit";
import { env } from "@/server/env";
import { sendEmail } from "@/server/adapters/email";
import { getI18n } from "@/i18n/server";
import { audit } from "@/server/audit";
import { passwordOk } from "@/lib/password";
import { safeNext } from "@/lib/safe-redirect";

export type FormState = { error?: string; ok?: string } | null;


export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(form.get("password") ?? "");
  const { ip } = await clientFingerprint();
  if (!(await rateLimit(`login:ip:${ip}`, 20, 600)) || !(await rateLimit(`login:email:${email}`, 8, 600))) return { error: t("common.errors.rateLimited") };
  const [u] = await sql<{ id: string; password_hash: string | null; mfa_enabled: boolean; status: string; is_demo: boolean }[]>`select id, password_hash, mfa_enabled, status, is_demo from users where email = ${email}`;
  const ok = await verifyPassword(password, u?.password_hash ?? null);
  if (!u || !ok || u.status !== "active" || (u.is_demo && env.ALLOW_DEMO_ACCOUNTS !== "true")) return { error: t("auth.login.invalid") };
  await createSession(u.id, !u.mfa_enabled);
  await audit({ actorId: u.id, action: "auth.login", entity: "user", entityId: u.id });
  if (u.mfa_enabled) redirect(`/auth/mfa?next=${encodeURIComponent(safeNext(form.get("next")))}`);
  redirect(safeNext(form.get("next")));
}

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().max(80).optional(),
  referral: z.string().trim().max(40).optional(),
});

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  const { t, locale } = await getI18n();
  const { ip } = await clientFingerprint();
  if (!(await rateLimit(`register:ip:${ip}`, 10, 3600))) return { error: t("common.errors.rateLimited") };
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: t("common.errors.generic") };
  if (form.get("terms") !== "on") return { error: t("auth.register.termsRequired") };
  if (!passwordOk(parsed.data.password)) return { error: t("auth.password.weak") };
  const exists = await sql`select 1 from users where email = ${parsed.data.email}`;
  if (exists.length) return { error: t("auth.register.exists") };
  const hash = await hashPassword(parsed.data.password);
  const marketing = form.get("marketing") === "on";
  const userId = await sql.begin(async (tx) => {
    const [u] = await tx<{ id: string }[]>`insert into users (email, password_hash) values (${parsed.data.email}, ${hash}) returning id`;
    await tx`insert into profiles (user_id, first_name, last_name, display_name, locale, notification_prefs)
      values (${u!.id}, ${parsed.data.firstName}, ${parsed.data.lastName ?? null}, ${parsed.data.firstName}, ${locale}, ${tx.json({ email: true, push: false, sms: false, marketing })})`;
    await tx`insert into consent_records (user_id, purpose, granted, policy_version) values (${u!.id}, 'terms', true, '2026-12'), (${u!.id}, 'privacy', true, '2026-12'), (${u!.id}, 'marketing_email', ${marketing}, '2026-12')`;
    await tx`insert into loyalty_accounts (user_id) values (${u!.id})`;
    await tx`insert into referrals (referrer_id, code) values (${u!.id}, ${"R-" + randomToken(5).toUpperCase().replace(/[^A-Z0-9]/g, "X")})`;
    if (parsed.data.referral) await tx`update referrals set referee_id = ${u!.id}, status = 'signed_up' where code = ${parsed.data.referral} and referee_id is null and referrer_id <> ${u!.id}`;
    return u!.id as string;
  });
  const token = randomToken(32);
  await sql`insert into auth_tokens (user_id, purpose, token_hash, expires_at) values (${userId}, 'verify_email', ${sha256(token)}, now() + interval '2 days')`;
  await sendEmail({ to: parsed.data.email, subject: "RIPOSE — vérifiez votre email / verify your email", template: "verify_email", text: `${env.APP_URL}/auth/verify?token=${token}` });
  await createSession(userId, true);
  redirect(safeNext(form.get("next")));
}

export async function mfaAction(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const userId = await getPendingMfaUserId();
  const s = await getSessionRow();
  if (!userId || !s) redirect("/auth/login");
  if (!(await rateLimit(`mfa:${userId}`, 6, 300))) return { error: t("common.errors.rateLimited") };
  const [u] = await sql<{ mfa_secret_enc: string | null }[]>`select mfa_secret_enc from users where id = ${userId}`;
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  const counter = u?.mfa_secret_enc ? totpCounter(decrypt(u.mfa_secret_enc, env.ENCRYPTION_KEY), code) : null;
  if (counter === null) return { error: t("auth.mfa.invalid") };
  // a code is accepted once: replaying an intercepted code within its 90 s window is refused
  const fresh = await sql`update users set mfa_last_counter = ${counter} where id = ${userId} and (mfa_last_counter is null or mfa_last_counter < ${counter}) returning id`;
  if (!fresh.length) return { error: t("auth.mfa.invalid") };
  await sql`update auth_sessions set mfa_passed = true where id = ${s.id}`;
  redirect(safeNext(form.get("next")));
}

export async function forgotAction(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const { ip } = await clientFingerprint();
  if (!(await rateLimit(`forgot:${ip}`, 5, 900)) || !(await rateLimit(`forgot:email:${email}`, 3, 3600))) return { error: t("common.errors.rateLimited") };
  const [u] = await sql<{ id: string }[]>`select id from users where email = ${email} and status = 'active'`;
  if (u) {
    const token = randomToken(32);
    await sql`insert into auth_tokens (user_id, purpose, token_hash, expires_at) values (${u.id}, 'reset_password', ${sha256(token)}, now() + interval '1 hour')`;
    await sendEmail({ to: email, subject: "RIPOSE — réinitialisation du mot de passe / password reset", template: "reset_password", text: `${env.APP_URL}/auth/reset?token=${token}` });
  }
  return { ok: t("auth.forgot.sent") };
}

export async function resetAction(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (!passwordOk(password)) return { error: t("auth.password.weak") };
  const [tok] = await sql<{ id: string; user_id: string }[]>`update auth_tokens set used_at = now()
    where token_hash = ${sha256(token)} and purpose = 'reset_password' and used_at is null and expires_at > now() returning id, user_id`;
  if (!tok) return { error: t("auth.reset.invalid") };
  await sql`update users set password_hash = ${await hashPassword(password)} where id = ${tok.user_id}`;
  await sql`update auth_sessions set revoked_at = now() where user_id = ${tok.user_id} and revoked_at is null`;
  await audit({ actorId: tok.user_id, action: "auth.password_reset", entity: "user", entityId: tok.user_id });
  return { ok: t("auth.reset.done") };
}
