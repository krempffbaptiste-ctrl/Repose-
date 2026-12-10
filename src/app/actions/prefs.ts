"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { getCurrentUser } from "@/server/auth";
import { sql } from "@/server/db";

export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 86400, sameSite: "lax" });
  const u = await getCurrentUser();
  if (u) await sql`update profiles set locale = ${locale}, updated_at = now() where user_id = ${u.id}`;
  revalidatePath("/", "layout");
}

export async function setThemeAction(theme: string) {
  if (!["light", "dark", "system"].includes(theme)) return;
  (await cookies()).set("ripose_theme", theme, { path: "/", maxAge: 365 * 86400, sameSite: "lax" });
}

export async function setAnalyticsConsentAction(granted: boolean) {
  (await cookies()).set("ripose_consent", granted ? "analytics" : "necessary", { path: "/", maxAge: 180 * 86400, sameSite: "lax" });
  const u = await getCurrentUser();
  if (u) await sql`insert into consent_records (user_id, purpose, granted, policy_version, source) values (${u.id}, 'analytics', ${granted}, '2026-12', 'cookie_banner')`;
}
