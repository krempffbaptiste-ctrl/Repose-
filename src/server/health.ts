import "server-only";
import { asSystem, sql, withUser } from "./db";
import { BookingError } from "./booking";
import { notify } from "./notify";
import { audit } from "./audit";
import { addMinutes, localParts, zonedToUtc } from "@/lib/time";

/**
 * RIPOSE HEALTH — scheduling only. No medical record, no reason for consultation, no clinical notes.
 * Fees are paid directly to the (independent) practitioner on site: RIPOSE does not collect health fees in the MVP.
 * Appointments are readable only by the patient and the practitioner (RLS, see 0006_rbac_rls.sql).
 */
export const PROFESSIONS = ["physiotherapist", "psychomotor_therapist", "psychologist", "occupational_therapist", "dietitian", "adapted_physical_activity", "physician", "other_verified"] as const;
export const HEALTH_CONSENT_VERSION = "2026-12";
export const MIN_LEAD_MIN = 60;
export const BOOKING_HORIZON_DAYS = 30;
export const SLOT_STEP_MIN = 15;

export type PractitionerRow = {
  id: string; display_name: string; profession: string; bio: Record<string, string>; languages: string[]; fee_cents: number; currency: string;
  consultation_min: number; is_demo: boolean; location_id: string | null; location_name: string | null; location_slug: string | null; city: string | null; country_code: string | null; timezone: string | null; location_status: string | null;
};

/** Public search — only verified practitioners (explicit filter; same rule as the RLS policy). */
export async function searchPractitioners(f: { profession?: string; location?: string; language?: string; q?: string } = {}) {
  const prof = f.profession && (PROFESSIONS as readonly string[]).includes(f.profession) ? f.profession : null;
  const q = f.q?.trim().slice(0, 60) || null;
  return sql<PractitionerRow[]>`
    select p.id, p.display_name, p.profession, p.bio, p.languages, p.fee_cents, p.currency, p.consultation_min, p.is_demo,
      l.id as location_id, l.name as location_name, l.slug as location_slug, l.city, l.country_code, l.timezone, l.status as location_status
    from practitioners p left join locations l on l.id = p.location_id
    where p.verification_status = 'verified'
      and (${prof}::text is null or p.profession = ${prof})
      and (${f.location || null}::text is null or l.slug = ${f.location || null})
      and (${f.language || null}::text is null or ${f.language || null} = any(p.languages))
      and (${q}::text is null or p.display_name ilike ${"%" + (q ?? "") + "%"} or l.city ilike ${"%" + (q ?? "") + "%"})
    order by p.is_demo, p.display_name limit 100`;
}

export async function getPractitioner(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [p] = await sql<PractitionerRow[]>`
    select p.id, p.display_name, p.profession, p.bio, p.languages, p.fee_cents, p.currency, p.consultation_min, p.is_demo,
      l.id as location_id, l.name as location_name, l.slug as location_slug, l.city, l.country_code, l.timezone, l.status as location_status
    from practitioners p left join locations l on l.id = p.location_id where p.id = ${id} and p.verification_status = 'verified'`;
  if (!p) return null;
  const verifs = await sql<{ document_kind: string; status: string; reviewed_at: Date | null }[]>`
    select document_kind, status, reviewed_at from practitioner_verifications where practitioner_id = ${id} and status = 'verified' order by reviewed_at`;
  return { ...p, verifications: verifs };
}

type Avail = { location_id: string; weekday: number; start_time: string; end_time: string; timezone: string };

/** Free appointment slots for a local date, from weekly availability minus existing appointments. */
export async function practitionerSlots(practitionerId: string, dateStr: string, now = new Date()): Promise<{ start: Date; end: Date; locationId: string }[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return [];
  const [p] = await sql<{ consultation_min: number }[]>`select consultation_min from practitioners where id = ${practitionerId} and verification_status = 'verified'`;
  if (!p) return [];
  const avail = await sql<Avail[]>`select a.location_id, a.weekday, to_char(a.start_time, 'HH24:MI') as start_time, to_char(a.end_time, 'HH24:MI') as end_time, l.timezone
    from practitioner_availability a join locations l on l.id = a.location_id where a.practitioner_id = ${practitionerId} and l.status in ('open','demo','partner')`;
  const out: { start: Date; end: Date; locationId: string }[] = [];
  const horizon = addMinutes(now, BOOKING_HORIZON_DAYS * 1440);
  for (const a of avail) {
    const dayStart = zonedToUtc(dateStr, "12:00", a.timezone);
    if (localParts(dayStart, a.timezone).weekday !== a.weekday) continue;
    const winStart = zonedToUtc(dateStr, a.start_time, a.timezone);
    const winEnd = zonedToUtc(dateStr, a.end_time, a.timezone);
    const busy = await sql<{ starts_at: Date; ends_at: Date }[]>`select starts_at, ends_at from app.practitioner_busy(${practitionerId}, ${winStart}, ${winEnd})`;
    for (let s = winStart; addMinutes(s, p.consultation_min) <= winEnd; s = addMinutes(s, p.consultation_min)) {
      const e = addMinutes(s, p.consultation_min);
      if (s < addMinutes(now, MIN_LEAD_MIN) || s > horizon) continue;
      if (busy.some((b) => b.starts_at < e && s < b.ends_at)) continue;
      out.push({ start: s, end: e, locationId: a.location_id });
    }
  }
  return out.sort((x, y) => x.start.getTime() - y.start.getTime());
}

export async function hasHealthConsent(userId: string) {
  const [c] = await withUser(userId, (tx) => tx<{ granted: boolean }[]>`select granted from consent_records where user_id = ${userId} and purpose = 'health_booking' order by created_at desc limit 1`);
  return Boolean(c?.granted);
}

export async function recordHealthConsent(userId: string, granted: boolean) {
  await withUser(userId, (tx) => tx`insert into consent_records (user_id, purpose, granted, policy_version) values (${userId}, 'health_booking', ${granted}, ${HEALTH_CONSENT_VERSION})`);
}

/**
 * Book an appointment. The slot must be one of the computed free slots; the exclusion constraint
 * `appointments_no_overlap` is the final guarantee against concurrent double booking.
 */
export async function bookAppointment(userId: string, practitionerId: string, startsAt: Date) {
  if (!(await hasHealthConsent(userId))) throw new BookingError("consent_required");
  const p = await getPractitioner(practitionerId);
  if (!p) throw new BookingError("forbidden_action");
  const [self] = await sql`select 1 from practitioners where id = ${practitionerId} and user_id = ${userId}`;
  if (self) throw new BookingError("forbidden_action");
  const tz = p.timezone ?? "Europe/Paris";
  const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(startsAt);
  const slot = (await practitionerSlots(practitionerId, dateStr)).find((s) => s.start.getTime() === startsAt.getTime());
  if (!slot) throw new BookingError("slot_unavailable");
  try {
    const [a] = await withUser(userId, async (tx) => {
      // concurrent inserts into an exclusion constraint may deadlock: take turns per practitioner
      await tx`select pg_advisory_xact_lock(hashtextextended(${"appointment:" + practitionerId}, 0))`;
      return tx<{ id: string }[]>`
      insert into appointments (practitioner_id, patient_id, location_id, starts_at, ends_at, status, price_cents, currency)
      values (${practitionerId}, ${userId}, ${slot.locationId}, ${slot.start}, ${slot.end}, 'confirmed', ${p.fee_cents}, ${p.currency}) returning id`;
    });
    // Generic wording on purpose: notifications/emails never contain the profession or any health detail.
    await notify(userId, { kind: "appointment_confirmed", title: { fr: "Rendez-vous confirmé", en: "Appointment confirmed" }, body: { fr: "Votre rendez-vous est confirmé. Détails dans votre espace.", en: "Your appointment is confirmed. Details in your account." }, link: "/health/appointments" });
    return a!.id;
  } catch (e) {
    if ((e as { code?: string }).code === "23P01") throw new BookingError("slot_unavailable");
    throw e;
  }
}

export type AppointmentRow = { id: string; starts_at: Date; ends_at: Date; status: string; price_cents: number; currency: string; practitioner_name: string; profession: string; location_name: string; location_slug: string; country_code: string; timezone: string; is_demo: boolean };

export async function myAppointments(userId: string) {
  return withUser(userId, (tx) => tx<AppointmentRow[]>`
    select a.id, a.starts_at, a.ends_at, a.status, a.price_cents, a.currency, p.display_name as practitioner_name, p.profession, l.name as location_name, l.slug as location_slug, l.country_code, l.timezone, p.is_demo
    from appointments a join practitioners p on p.id = a.practitioner_id join locations l on l.id = a.location_id
    where a.patient_id = ${userId} order by a.starts_at desc limit 100`);
}

/** Patient or practitioner may cancel a future appointment (no fee is collected by RIPOSE, so no refund flow). */
export async function cancelAppointment(userId: string, appointmentId: string) {
  const rows = await withUser(userId, (tx) => tx<{ id: string; patient_id: string | null; practitioner_user: string | null }[]>`
    update appointments a set status = 'cancelled', cancelled_at = now()
    from practitioners p where p.id = a.practitioner_id and a.id = ${appointmentId} and a.status in ('pending_payment','confirmed') and a.starts_at > now()
      and (a.patient_id = ${userId} or p.user_id = ${userId})
    returning a.id, a.patient_id, p.user_id as practitioner_user`);
  const r = rows[0];
  if (!r) throw new BookingError("not_cancellable");
  const other = r.patient_id === userId ? r.practitioner_user : r.patient_id;
  if (other) await notify(other, { kind: "appointment_cancelled", title: { fr: "Rendez-vous annulé", en: "Appointment cancelled" }, body: { fr: "Un rendez-vous a été annulé.", en: "An appointment was cancelled." }, link: r.patient_id === userId ? "/pro" : "/health/appointments" });
}

/* ------------------------------------------------------------------ practitioner workspace */

export async function myPractitioner(userId: string) {
  const [p] = await withUser(userId, (tx) => tx<{ id: string; display_name: string; profession: string; verification_status: string; fee_cents: number; currency: string; consultation_min: number; location_id: string | null; languages: string[]; is_demo: boolean; teleconsultation_enabled: boolean }[]>`
    select id, display_name, profession, verification_status, fee_cents, currency, consultation_min, location_id, languages, is_demo, teleconsultation_enabled from practitioners where user_id = ${userId}`);
  return p ?? null;
}

/**
 * Practitioner agenda. Patient identity is limited to what is needed to receive them
 * (first name + last-name initial), read with system rights after the ownership check.
 */
export async function practitionerAgenda(userId: string, from: Date, to: Date) {
  const appts = await withUser(userId, (tx) => tx<{ id: string; starts_at: Date; ends_at: Date; status: string; patient_id: string | null; location_name: string; timezone: string }[]>`
    select a.id, a.starts_at, a.ends_at, a.status, a.patient_id, l.name as location_name, l.timezone
    from appointments a join practitioners p on p.id = a.practitioner_id join locations l on l.id = a.location_id
    where p.user_id = ${userId} and a.starts_at >= ${from} and a.starts_at < ${to} order by a.starts_at`);
  const ids = [...new Set(appts.map((a) => a.patient_id).filter(Boolean))] as string[];
  const names = ids.length ? await sql<{ user_id: string; first_name: string | null; last_name: string | null }[]>`select user_id, first_name, last_name from profiles where user_id in ${sql(ids)}` : [];
  return appts.map(({ patient_id, ...a }) => {
    const n = names.find((x) => x.user_id === patient_id);
    return { ...a, patient: n ? `${n.first_name ?? ""} ${n.last_name ? n.last_name[0] + "." : ""}`.trim() || "—" : "—" };
  });
}

export async function setAppointmentOutcome(userId: string, appointmentId: string, status: "completed" | "no_show") {
  const r = await withUser(userId, (tx) => tx`update appointments a set status = ${status} from practitioners p
    where p.id = a.practitioner_id and p.user_id = ${userId} and a.id = ${appointmentId} and a.status = 'confirmed' and a.starts_at <= now() returning a.id`);
  if (!r.length) throw new BookingError("forbidden_action");
}

export async function myAvailability(userId: string) {
  return withUser(userId, (tx) => tx<{ id: string; weekday: number; start_time: string; end_time: string; location_id: string; location_name: string }[]>`
    select a.id, a.weekday, to_char(a.start_time,'HH24:MI') as start_time, to_char(a.end_time,'HH24:MI') as end_time, a.location_id, l.name as location_name
    from practitioner_availability a join practitioners p on p.id = a.practitioner_id join locations l on l.id = a.location_id
    where p.user_id = ${userId} order by a.weekday, a.start_time`);
}

export async function addAvailability(userId: string, input: { weekday: number; start: string; end: string }) {
  const p = await myPractitioner(userId);
  if (!p || !p.location_id) throw new BookingError("forbidden_action");
  if (!(input.weekday >= 1 && input.weekday <= 7) || !/^\d{2}:\d{2}$/.test(input.start) || !/^\d{2}:\d{2}$/.test(input.end) || input.end <= input.start) throw new BookingError("invalid_duration");
  await withUser(userId, (tx) => tx`insert into practitioner_availability (practitioner_id, location_id, weekday, start_time, end_time) values (${p.id}, ${p.location_id}, ${input.weekday}, ${input.start}, ${input.end})`);
}

export async function removeAvailability(userId: string, availabilityId: string) {
  await withUser(userId, (tx) => tx`delete from practitioner_availability where id = ${availabilityId}`); // RLS restricts to own rows
}

export async function updatePractitionerProfile(userId: string, input: { bio_fr: string; bio_en: string; languages: string[]; consultation_min: number }) {
  if (![30, 45, 60, 90].includes(input.consultation_min)) throw new BookingError("invalid_duration");
  const langs = input.languages.filter((l) => /^[a-z]{2}$/.test(l)).slice(0, 8);
  await withUser(userId, (tx) => tx`update practitioners set bio = ${tx.json({ fr: input.bio_fr.slice(0, 1500), en: input.bio_en.slice(0, 1500) })}, languages = ${langs}, consultation_min = ${input.consultation_min} where user_id = ${userId}`);
}

export async function myVerifications(userId: string) {
  return withUser(userId, (tx) => tx<{ id: string; document_kind: string; registry_ref: string | null; status: string; reviewed_at: Date | null; notes: string | null; created_at: Date }[]>`
    select v.id, v.document_kind, v.registry_ref, v.status, v.reviewed_at, v.notes, v.created_at from practitioner_verifications v join practitioners p on p.id = v.practitioner_id where p.user_id = ${userId} order by v.created_at`);
}

/* ------------------------------------------------------------------ coach workspace */

export async function myCoach(userId: string) {
  const [c] = await withUser(userId, (tx) => tx<{ id: string; display_name: string; field: string; verification_status: string; specialties: string[]; is_demo: boolean }[]>`
    select id, display_name, field, verification_status, specialties, is_demo from coaches where user_id = ${userId}`);
  return c ?? null;
}

/** Coach's own sessions with attendee COUNTS only (no attendee identity). */
export async function coachSessions(userId: string, from: Date, to: Date) {
  return withUser(userId, (tx) => tx<{ id: string; title: Record<string, string>; starts_at: Date; ends_at: Date; capacity: number; booked: number; status: string; location_name: string; timezone: string }[]>`
    select s.id, s.title, s.starts_at, s.ends_at, s.capacity, coalesce((select booked from app.session_booked(array[s.id])), 0)::int as booked, s.status, l.name as location_name, l.timezone
    from class_sessions s join coaches c on c.id = s.coach_id join locations l on l.id = s.location_id
    where c.user_id = ${userId} and s.starts_at >= ${from} and s.starts_at < ${to} order by s.starts_at`);
}

/** Locations where the coach is explicitly assigned (role scoped to a location) — only there can they create sessions. */
export async function coachLocations(userId: string) {
  return sql<{ id: string; name: string; timezone: string }[]>`select distinct l.id, l.name, l.timezone from role_assignments ra join locations l on l.id = ra.location_id
    where ra.user_id = ${userId} and ra.role_key = 'coach' and ra.location_id is not null order by l.name`;
}

export async function coachServices(field: string) {
  return sql<{ id: string; key: string; name: Record<string, string> }[]>`select id, key, name from services where active and booking_mode = 'session' and universe = ${field === "wellness" ? "wellness" : "sport"} order by sort_order`;
}

export async function createCoachSession(userId: string, input: { locationId: string; serviceId: string; title: string; date: string; time: string; durationMin: number; capacity: number }) {
  const c = await myCoach(userId);
  if (!c || c.verification_status !== "verified") throw new BookingError("forbidden_action");
  const loc = (await coachLocations(userId)).find((l) => l.id === input.locationId);
  if (!loc) throw new BookingError("forbidden_action");
  const svc = (await coachServices(c.field)).find((s) => s.id === input.serviceId);
  if (!svc) throw new BookingError("service_unavailable");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time) || ![30, 45, 60, 90].includes(input.durationMin) || !(input.capacity >= 1 && input.capacity <= 40)) throw new BookingError("invalid_duration");
  const start = zonedToUtc(input.date, input.time, loc.timezone);
  if (start.getTime() < Date.now() + 3600_000) throw new BookingError("in_the_past");
  const title = input.title.trim().slice(0, 80) || svc.key;
  // class_sessions writes need catalog.manage under RLS; the coach's scoped assignment was verified above.
  const [s] = await asSystem((tx) => tx<{ id: string }[]>`insert into class_sessions (location_id, service_id, coach_id, title, starts_at, ends_at, capacity)
    values (${loc.id}, ${svc.id}, ${c.id}, ${tx.json({ fr: title, en: title })}, ${start}, ${addMinutes(start, input.durationMin)}, ${input.capacity}) returning id`);
  await audit({ actorId: userId, action: "coach.session_create", entity: "class_session", entityId: s!.id, locationId: loc.id });
  return s!.id;
}
