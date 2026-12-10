"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth";
import { endCabinSession, extendBooking, getCabinSession, isLive, reportIncident, setCabinState } from "@/server/cabin";
import { startPayment } from "@/server/payments";
import { BookingError } from "@/server/booking";
import type { CabinState } from "@/server/adapters/iot";
import { rateLimit } from "@/server/rate-limit";

export async function cabinStateAction(itemId: string, patch: Partial<CabinState>) {
  const u = await requireUser();
  if (!(await rateLimit(`cabin:${u.id}`, 60, 60))) return { ok: false, error: "rateLimited" };
  try { const r = await setCabinState(u.id, itemId, patch); return { ok: r.ok, simulated: r.simulated, state: r.state }; }
  catch (e) { return { ok: false, error: e instanceof BookingError ? e.code : "generic" }; }
}

export async function cabinAssistanceAction(itemId: string, kind: "assistance" | "sos") {
  const u = await requireUser();
  if (kind !== "assistance" && kind !== "sos") return { ok: false };
  if (!(await rateLimit(`cabin-help:${u.id}`, 5, 600))) return { ok: false, error: "rateLimited" };
  const s = await getCabinSession(u.id, itemId);
  // only during the stay (the physical emergency button and staff remain the primary safety mechanism)
  if (!s || !isLive(s)) return { ok: false };
  await reportIncident(u.id, { locationId: s.location_id, resourceId: s.resource_id, kind, description: kind === "sos" ? "SOS déclenché depuis l'application" : "Demande d'assistance depuis l'application" });
  return { ok: true };
}

export async function endSessionAction(form: FormData) {
  const u = await requireUser();
  const itemId = String(form.get("itemId"));
  const s = await getCabinSession(u.id, itemId);
  if (!s) redirect("/account/bookings");
  try { await endCabinSession(u.id, itemId); }
  catch { redirect(`/account/bookings/${s.booking_id}`); }
  redirect(`/account/bookings/${s.booking_id}?ended=1`);
}

export async function extendAction(form: FormData) {
  const u = await requireUser();
  const itemId = String(form.get("itemId"));
  const minutes = Number(form.get("minutes"));
  let bookingId: string;
  try { bookingId = (await extendBooking(u.id, itemId, minutes)).bookingId; }
  catch (e) { redirect(`/cabin/${itemId}?error=${e instanceof BookingError ? e.code : "generic"}`); }
  const { redirectUrl } = await startPayment(u.id, "booking", bookingId);
  redirect(redirectUrl);
}
