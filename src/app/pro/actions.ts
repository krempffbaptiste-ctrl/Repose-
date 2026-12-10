"use server";
import { errKey } from "@/i18n/errors";
import { captureError } from "@/server/observability";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePerm } from "@/server/auth";
import { BookingError } from "@/server/booking";
import { addAvailability, createCoachSession, removeAvailability, setAppointmentOutcome, updatePractitionerProfile } from "@/server/health";
import { getI18n } from "@/i18n/server";

export type FormState = { error?: string; ok?: string } | null;
const errText = async (e: unknown) => {
  const { t } = await getI18n();
  if (e instanceof BookingError) return t(errKey(e.code));
  void captureError(e, { kind: "action" });
  return t("common.errors.generic");
};

export async function outcomeAction(form: FormData) {
  const u = await requirePerm("practitioner.portal");
  const status = form.get("status") === "no_show" ? "no_show" : "completed";
  try { await setAppointmentOutcome(u.id, String(form.get("appointmentId")), status); }
  catch (e) { redirect(`/pro?error=${e instanceof BookingError ? e.code : "generic"}`); }
  revalidatePath("/pro");
}

export async function addAvailabilityAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requirePerm("practitioner.portal");
  const { t } = await getI18n();
  try {
    await addAvailability(u.id, { weekday: Number(form.get("weekday")), start: String(form.get("start")), end: String(form.get("end")) });
    revalidatePath("/pro");
    return { ok: t("pro.availability.added") };
  } catch (e) { return { error: await errText(e) }; }
}

export async function removeAvailabilityAction(form: FormData) {
  const u = await requirePerm("practitioner.portal");
  await removeAvailability(u.id, String(form.get("availabilityId")));
  revalidatePath("/pro");
}

export async function practitionerProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requirePerm("practitioner.portal");
  const { t } = await getI18n();
  try {
    await updatePractitionerProfile(u.id, {
      bio_fr: String(form.get("bio_fr") ?? ""), bio_en: String(form.get("bio_en") ?? ""),
      languages: String(form.get("languages") ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
      consultation_min: Number(form.get("consultation_min")),
    });
    revalidatePath("/pro");
    return { ok: t("pro.profile.saved") };
  } catch (e) { return { error: await errText(e) }; }
}

const sessionSchema = z.object({ locationId: z.string().uuid(), serviceId: z.string().uuid(), title: z.string().max(80), date: z.string(), time: z.string(), durationMin: z.coerce.number().int(), capacity: z.coerce.number().int() });
export async function createSessionAction(_: FormState, form: FormData): Promise<FormState> {
  const u = await requirePerm("coach.portal");
  const { t } = await getI18n();
  const p = sessionSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: t("common.errors.generic") };
  try {
    await createCoachSession(u.id, p.data);
    revalidatePath("/pro/coach");
    return { ok: t("pro.coach.created") };
  } catch (e) { return { error: await errText(e) }; }
}
