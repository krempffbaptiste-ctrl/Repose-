"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth";
import { BookingError } from "@/server/booking";
import { bookAppointment, cancelAppointment, recordHealthConsent } from "@/server/health";
import { rateLimit } from "@/server/rate-limit";

const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
const back = (id: string, params: Record<string, string>) => `/health/practitioners/${id}?${new URLSearchParams(params).toString()}`;

export async function healthConsentAction(form: FormData) {
  const u = await requireUser();
  const id = uuid(form.get("practitionerId"));
  await recordHealthConsent(u.id, true);
  redirect(id ? back(id, { date: String(form.get("date") ?? ""), start: String(form.get("start") ?? "") }) : "/health");
}

export async function bookAppointmentAction(form: FormData) {
  const id = uuid(form.get("practitionerId"));
  if (!id) redirect("/health");
  const u = await requireUser(`/health/practitioners/${id}`);
  const start = new Date(String(form.get("start") ?? ""));
  const date = String(form.get("date") ?? "");
  if (!(await rateLimit(`appt:${u.id}`, 10, 3600))) redirect(back(id, { date, error: "rateLimited" }));
  if (Number.isNaN(start.getTime())) redirect(back(id, { date, error: "slot_unavailable" }));
  try { await bookAppointment(u.id, id, start); }
  catch (e) { redirect(back(id, { date, error: e instanceof BookingError ? e.code : "generic" })); }
  redirect("/health/appointments?booked=1");
}

export async function cancelAppointmentAction(form: FormData) {
  const u = await requireUser();
  const id = uuid(form.get("appointmentId"));
  const to = String(form.get("back") ?? "/health/appointments");
  const safe = to === "/pro" ? "/pro" : "/health/appointments";
  if (!id) redirect(safe);
  try { await cancelAppointment(u.id, id); }
  catch (e) { redirect(`${safe}?error=${e instanceof BookingError ? e.code : "generic"}`); }
  revalidatePath(safe);
  redirect(`${safe}?cancelled=1`);
}
