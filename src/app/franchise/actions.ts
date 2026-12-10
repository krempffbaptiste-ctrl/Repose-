"use server";
import { z } from "zod";
import { withUser } from "@/server/db";
import { clientFingerprint, getCurrentUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { getI18n } from "@/i18n/server";

export type FormState = { error?: string; ok?: string } | null;

const schema = z.object({
  kind: z.enum(["franchise", "investor", "landlord", "institutional_partner", "travel_partner", "corporate"]),
  fullName: z.string().trim().min(2).max(120), email: z.string().trim().toLowerCase().email().max(254),
  company: z.string().trim().max(160).optional(), country: z.string().trim().max(80).optional(), city: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10).max(4000), consent: z.literal("on"), website: z.string().max(0).optional(), // honeypot
});

/** Public application form (franchise / investor / partner). Stored for the network team; nothing is sent to third parties. */
export async function submitApplicationAction(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const { ipHash } = await clientFingerprint();
  if (!(await rateLimit(`apply:${ipHash}`, 5, 3600))) return { error: t("common.errors.rateLimited") };
  const p = schema.safeParse(Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""])));
  if (!p.success) return { error: t("network.form.error") };
  const u = await getCurrentUser();
  await withUser(u?.id ?? null, (tx) => tx`insert into applications (kind, full_name, email, company, country, city, message, consent_at)
    values (${p.data.kind}, ${p.data.fullName}, ${p.data.email}, ${p.data.company || null}, ${p.data.country || null}, ${p.data.city || null}, ${p.data.message}, now())`);
  return { ok: t("network.form.sent") };
}
