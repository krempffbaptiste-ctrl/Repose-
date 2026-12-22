"use server";
import { errKey } from "@/i18n/errors";
import { captureError } from "@/server/observability";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { asSystem, sql, withUser } from "@/server/db";
import { requireUser, signOut } from "@/server/auth";
import { BookingError } from "@/server/booking";
import { cancelBooking, startPayment } from "@/server/payments";
import { reportIncident, submitReview } from "@/server/cabin";
import { decrypt, encrypt, generateTotpSecret, hashPassword, verifyPassword, verifyTotp } from "@/server/crypto";
import { env } from "@/server/env";
import { audit } from "@/server/audit";
import { rateLimit } from "@/server/rate-limit";
import { getI18n } from "@/i18n/server";
import { locales } from "@/i18n/config";
import { CONSENT_PURPOSES } from "@/lib/consents";
import { formatMoney } from "@/lib/utils";
import { passwordOk } from "@/lib/password";

export type FormState = { error?: string; ok?: string } | null;
const POLICY_VERSION = "2026-12";
const errMsg = async (e: unknown) => {
  const { t } = await getI18n();
  if (e instanceof BookingError) return t(errKey(e.code));
  void captureError(e, { kind: "action" });
  return t("common.errors.generic");
};

/* ---------- bookings ---------- */
export async function payBookingAction(form: FormData) {
  const u = await requireUser();
  let url: string;
  try { url = (await startPayment(u.id, "booking", String(form.get("bookingId")))).redirectUrl; }
  catch (e) { redirect(`/account/bookings/${String(form.get("bookingId"))}?error=${e instanceof BookingError ? e.code : "generic"}`); }
  redirect(url);
}

export async function cancelBookingAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const id = String(form.get("bookingId"));
  let r: Awaited<ReturnType<typeof cancelBooking>>;
  try {
    r = await cancelBooking(u.id, id);
  } catch (e) { return { error: await errMsg(e) }; }
  revalidatePath(`/account/bookings/${id}`);
  // the cancel card disappears once the booking is cancelled: confirm at page level instead
  const q = new URLSearchParams({ cancelled: "1" });
  if (r.refundedCents) q.set("refunded", String(r.refundedCents));
  if (r.refundFailed) q.set("refundPending", "1");
  if (!r.refundedCents && !r.refundFailed && !r.refundable) q.set("noRefund", "1");
  redirect(`/account/bookings/${id}?${q}`);
}

export async function reviewAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try {
    await submitReview(u.id, String(form.get("bookingId")), Number(form.get("rating")), String(form.get("comment") ?? ""));
    revalidatePath(`/account/bookings/${String(form.get("bookingId"))}`);
    return { ok: t("booking.detail.reviewThanks") };
  } catch (e) { return { error: await errMsg(e) }; }
}

export async function reportAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  if (!(await rateLimit(`report:${u.id}`, 10, 3600))) return { error: t("common.errors.rateLimited") };
  const id = String(form.get("bookingId"));
  const [b] = await withUser(u.id, (tx) => tx<{ location_id: string; resource_id: string | null; live: boolean }[]>`
    select b.location_id, (select resource_id from booking_items where booking_id = b.id and resource_id is not null limit 1) as resource_id,
      (b.status in ('confirmed','checked_in') and exists (select 1 from booking_items bi where bi.booking_id = b.id and bi.status = 'active'
        and now() between bi.starts_at - interval '10 minutes' and bi.ends_at)) as live
    from bookings b where b.id = ${id} and b.user_id = ${u.id}`);
  if (!b) return { error: t("common.errors.booking_not_found") };
  // SOS flags the space as an emergency: only possible while the customer is actually there
  if (String(form.get("kind")) === "sos" && !b.live) return { error: t("common.errors.forbidden_action") };
  try {
    await reportIncident(u.id, { locationId: b.location_id, resourceId: b.resource_id, kind: String(form.get("kind")), description: String(form.get("description") ?? "") });
    return { ok: t("booking.detail.reported") };
  } catch (e) { return { error: await errMsg(e) }; }
}

/* ---------- profile ---------- */
const profileSchema = z.object({
  firstName: z.string().trim().max(80), lastName: z.string().trim().max(80), displayName: z.string().trim().max(80),
  phone: z.string().trim().max(30).regex(/^[+0-9 ().-]*$/),
  locale: z.enum(locales), currency: z.enum(["EUR", "CHF", "GBP", "USD", "AED", "JPY"]), timezone: z.string().max(64),
});
export async function updateProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  const p = profileSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: t("common.errors.generic") };
  try { new Intl.DateTimeFormat("en", { timeZone: p.data.timezone }); } catch { return { error: t("common.errors.generic") }; }
  const prefs = { quiet: form.get("quiet") === "on", accessible: form.get("accessible") === "on" };
  await withUser(u.id, (tx) => tx`update profiles set first_name = ${p.data.firstName || null}, last_name = ${p.data.lastName || null}, display_name = ${p.data.displayName || null},
    locale = ${p.data.locale}, currency = ${p.data.currency}, timezone = ${p.data.timezone}, preferences = preferences || ${tx.json(prefs)}, updated_at = now() where user_id = ${u.id}`);
  // phone change resets verification (verification needs an SMS provider — not configured)
  await sql`update users set phone = ${p.data.phone || null}, phone_verified_at = case when phone is distinct from ${p.data.phone || null} then null else phone_verified_at end where id = ${u.id}`;
  revalidatePath("/", "layout");
  return { ok: t("account.profile.saved") };
}

/* ---------- security ---------- */
export async function changePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  if (!(await rateLimit(`pwchange:${u.id}`, 5, 900))) return { error: t("common.errors.rateLimited") };
  const [row] = await sql<{ password_hash: string | null }[]>`select password_hash from users where id = ${u.id}`;
  if (!(await verifyPassword(String(form.get("current") ?? ""), row?.password_hash ?? null))) return { error: t("account.security.wrong") };
  const next = String(form.get("new") ?? "");
  if (!passwordOk(next)) return { error: t("auth.password.weak") };
  await sql`update users set password_hash = ${await hashPassword(next)} where id = ${u.id}`;
  await sql`update auth_sessions set revoked_at = now() where user_id = ${u.id} and id <> ${u.sessionId} and revoked_at is null`;
  await audit({ actorId: u.id, action: "auth.password_change", entity: "user", entityId: u.id });
  return { ok: t("account.security.changed") };
}

/** Step 1: generate a secret (stored encrypted, not yet enabled). */
export async function startMfaAction() {
  const u = await requireUser();
  if (u.mfaEnabled) return;
  await sql`update users set mfa_secret_enc = ${encrypt(generateTotpSecret(), env.ENCRYPTION_KEY)} where id = ${u.id} and not mfa_enabled`;
  redirect("/account/security?mfa=setup");
}

export async function confirmMfaAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  if (!(await rateLimit(`mfa-setup:${u.id}`, 10, 600))) return { error: t("common.errors.rateLimited") };
  const [row] = await sql<{ mfa_secret_enc: string | null }[]>`select mfa_secret_enc from users where id = ${u.id}`;
  if (!row?.mfa_secret_enc || !verifyTotp(decrypt(row.mfa_secret_enc, env.ENCRYPTION_KEY), String(form.get("code") ?? "").trim())) return { error: t("account.security.mfaInvalid") };
  await sql`update users set mfa_enabled = true where id = ${u.id}`;
  await sql`update auth_sessions set mfa_passed = true where id = ${u.sessionId}`;
  await audit({ actorId: u.id, action: "auth.mfa_enabled", entity: "user", entityId: u.id });
  redirect("/account/security?mfa=enabled");
}

export async function disableMfaAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  if (!(await rateLimit(`mfa-disable:${u.id}`, 10, 600))) return { error: t("common.errors.rateLimited") };
  const [row] = await sql<{ mfa_secret_enc: string | null }[]>`select mfa_secret_enc from users where id = ${u.id}`;
  if (!row?.mfa_secret_enc || !verifyTotp(decrypt(row.mfa_secret_enc, env.ENCRYPTION_KEY), String(form.get("code") ?? "").trim())) return { error: t("account.security.mfaInvalid") };
  await sql`update users set mfa_enabled = false, mfa_secret_enc = null where id = ${u.id}`;
  await audit({ actorId: u.id, action: "auth.mfa_disabled", entity: "user", entityId: u.id });
  return { ok: t("account.security.mfaDisabled") };
}

export async function revokeSessionAction(form: FormData) {
  const u = await requireUser();
  const id = String(form.get("sessionId") ?? "");
  if (id === "others") await withUser(u.id, (tx) => tx`update auth_sessions set revoked_at = now() where user_id = ${u.id} and id <> ${u.sessionId} and revoked_at is null`);
  else if (id && id !== u.sessionId) await withUser(u.id, (tx) => tx`update auth_sessions set revoked_at = now() where id = ${id} and user_id = ${u.id}`);
  revalidatePath("/account/security");
}

/* ---------- privacy ---------- */
export async function consentsAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  await withUser(u.id, async (tx) => {
    const current = await tx<{ purpose: string; granted: boolean }[]>`select distinct on (purpose) purpose, granted from consent_records where user_id = ${u.id} order by purpose, created_at desc`;
    for (const p of CONSENT_PURPOSES) {
      const granted = form.get(p) === "on";
      if (current.find((c) => c.purpose === p)?.granted === granted) continue;
      await tx`insert into consent_records (user_id, purpose, granted, policy_version) values (${u.id}, ${p}, ${granted}, ${POLICY_VERSION})`;
    }
    const marketing = form.get("marketing_email") === "on";
    await tx`update profiles set notification_prefs = notification_prefs || ${tx.json({ marketing })} where user_id = ${u.id}`;
  });
  revalidatePath("/account/privacy");
  return { ok: t("account.privacy.saved") };
}

export async function deleteAccountAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t, locale } = await getI18n();
  const word = locale === "fr" ? "SUPPRIMER" : "DELETE";
  const typed = String(form.get("confirm") ?? "").trim().toUpperCase();
  if (typed !== word && typed !== "DELETE" && typed !== "SUPPRIMER") return { error: t("account.privacy.deleteWrong") };
  const [{ n } = { n: 0 }] = await sql<{ n: number }[]>`select count(*)::int as n from bookings b where b.user_id = ${u.id} and b.status in ('confirmed','checked_in','pending_payment')
    and exists (select 1 from booking_items bi where bi.booking_id = b.id and bi.ends_at > now())`;
  if (n > 0) return { error: t("account.privacy.activeBookings") };
  await asSystem(async (tx) => {
    // Personal data erased; accounting records (bookings, payments, invoices) kept but detached / pseudonymised.
    const anon = `deleted-${u.id}@deleted.invalid`;
    await tx`update users set email = ${anon}, password_hash = null, phone = null, phone_verified_at = null, mfa_secret_enc = null, mfa_enabled = false, status = 'deleted', deleted_at = now() where id = ${u.id}`;
    await tx`update profiles set first_name = null, last_name = null, display_name = null, avatar_url = null, preferences = '{}'::jsonb where user_id = ${u.id}`;
    await tx`update invoices set buyer = jsonb_build_object('name', 'Client supprimé / deleted customer') where user_id = ${u.id} and connect_order_id is null`; // equipment invoices are addressed to the establishment
    await tx`delete from connect_reservations where user_id = ${u.id}`;
    await tx`delete from connect_members where user_id = ${u.id}`;
    await tx`delete from favorites where user_id = ${u.id}`;
    await tx`delete from push_subscriptions where user_id = ${u.id}`;
    await tx`delete from notifications where user_id = ${u.id}`;
    await tx`delete from fitness_goals where user_id = ${u.id}`;
    await tx`delete from workouts where user_id = ${u.id}`;
    await tx`update access_grants set status = 'revoked', revoked_at = now(), revoke_reason = 'account_deleted' where user_id = ${u.id} and status = 'active'`;
    await tx`update subscriptions set status = 'cancelled', cancelled_at = now() where user_id = ${u.id} and status in ('active','past_due','pending_payment')`;
    await tx`update auth_sessions set revoked_at = now() where user_id = ${u.id}`;
    await tx`delete from role_assignments where user_id = ${u.id}`;
  });
  await audit({ actorId: u.id, action: "account.deleted", entity: "user", entityId: u.id });
  await signOut();
  redirect("/?deleted=1");
}

/* ---------- notifications ---------- */
export async function notificationPrefsAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  const prefs = { email: form.get("email") === "on", push: form.get("push") === "on", sms: false, marketing: form.get("marketing") === "on" };
  await withUser(u.id, async (tx) => {
    await tx`update profiles set notification_prefs = ${tx.json(prefs)} where user_id = ${u.id}`;
    await tx`insert into consent_records (user_id, purpose, granted, policy_version) values (${u.id}, 'marketing_email', ${prefs.marketing}, ${POLICY_VERSION})`;
  });
  revalidatePath("/account/notifications");
  return { ok: t("account.notifications.saved") };
}

export async function markAllReadAction() {
  const u = await requireUser();
  await withUser(u.id, (tx) => tx`update notifications set read_at = now() where user_id = ${u.id} and read_at is null`);
  revalidatePath("/", "layout");
}

/* ---------- subscription ---------- */
export async function cancelSubscriptionAction() {
  const u = await requireUser();
  const { cancelSubscription } = await import("@/server/subscriptions");
  await cancelSubscription(u.id);
  await audit({ actorId: u.id, action: "subscription.cancel", entity: "user", entityId: u.id });
  revalidatePath("/account/subscription");
}
export async function resumeSubscriptionAction() {
  const u = await requireUser();
  const { resumeSubscription } = await import("@/server/subscriptions");
  await resumeSubscription(u.id);
  revalidatePath("/account/subscription");
}
export async function paySubscriptionAction(form: FormData) {
  const u = await requireUser();
  const { redirectUrl } = await startPayment(u.id, "subscription", String(form.get("subscriptionId")));
  redirect(redirectUrl);
}

/* ---------- sport (personal, optional; never shared with employers) ---------- */
const goalSchema = z.object({ title: z.string().trim().min(1).max(120), target: z.coerce.number().positive().max(1e6), unit: z.string().trim().min(1).max(20), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")) });
export async function addGoalAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  const p = goalSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: t("common.errors.generic") };
  await withUser(u.id, (tx) => tx`insert into fitness_goals (user_id, title, target_value, unit, due_date) values (${u.id}, ${p.data.title}, ${p.data.target}, ${p.data.unit}, ${p.data.due || null})`);
  revalidatePath("/account/sport");
  return { ok: t("account.sport.saved") };
}
export async function updateGoalAction(form: FormData) {
  const u = await requireUser();
  const v = Number(form.get("current"));
  if (!Number.isFinite(v) || v < 0 || v > 1e6) return;
  await withUser(u.id, (tx) => tx`update fitness_goals set current_value = ${v} where id = ${String(form.get("goalId"))} and user_id = ${u.id}`);
  revalidatePath("/account/sport");
}
export async function deleteGoalAction(form: FormData) {
  const u = await requireUser();
  await withUser(u.id, (tx) => tx`delete from fitness_goals where id = ${String(form.get("goalId"))} and user_id = ${u.id}`);
  revalidatePath("/account/sport");
}
const workoutSchema = z.object({ kind: z.string().trim().min(1).max(60), duration: z.coerce.number().int().min(1).max(1440), intensity: z.enum(["low", "moderate", "high"]), notes: z.string().max(1000).optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
export async function addWorkoutAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  const p = workoutSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: t("common.errors.generic") };
  const at = new Date(`${p.data.date}T12:00:00Z`);
  if (at.getTime() > Date.now() + 86_400_000) return { error: t("common.errors.generic") };
  await withUser(u.id, (tx) => tx`insert into workouts (user_id, kind, performed_at, duration_min, intensity, notes) values (${u.id}, ${p.data.kind}, ${at}, ${p.data.duration}, ${p.data.intensity}, ${p.data.notes || null})`);
  revalidatePath("/account/sport");
  return { ok: t("account.sport.saved") };
}
