import "server-only";
import { asSystem, sql, withUser } from "./db";
import { iotAdapter, defaultCabinState, type CabinState } from "./adapters/iot";
import { createCleaningTask } from "./access";
import { BookingError, HOLD_MINUTES, loadPriceRules, releaseExpiredHolds } from "./booking";
import { resolvePrice, includedTax } from "@/lib/pricing";
import { addMinutes } from "@/lib/time";

export type CabinSession = {
  item_id: string; booking_id: string; status: string; starts_at: Date; ends_at: Date; resource_id: string; resource_name: string; category: string;
  location_id: string; location_name: string; timezone: string; device_id: string | null; device_state: Partial<CabinState>; sound_profiles: string[]; booking_status: string; service_id: string;
};

export async function getCabinSession(userId: string, itemId: string): Promise<CabinSession | null> {
  const [row] = await withUser(userId, (tx) => tx<Omit<CabinSession, "device_id" | "device_state" | "sound_profiles">[]>`
    select bi.id as item_id, bi.booking_id, bi.status, bi.starts_at, bi.ends_at, r.id as resource_id, r.name as resource_name, r.category,
      l.id as location_id, l.name as location_name, l.timezone, b.status as booking_status, bi.service_id
    from booking_items bi join bookings b on b.id = bi.booking_id join resources r on r.id = bi.resource_id join locations l on l.id = b.location_id
    where bi.id = ${itemId} and b.user_id = ${userId}`);
  if (!row) return null;
  // device state is read with system privileges after the ownership check above
  const [d] = await sql<{ id: string; state: Partial<CabinState> }[]>`select id, state from access_devices where resource_id = ${row.resource_id} and kind = 'cabin_controller' limit 1`;
  const [c] = await sql<{ sound_profiles: string[] }[]>`select sound_profiles from cabins where resource_id = ${row.resource_id}`;
  return { ...row, device_id: d?.id ?? null, device_state: { ...defaultCabinState, ...(d?.state ?? {}) }, sound_profiles: c?.sound_profiles ?? ["silence"] };
}

export function isLive(s: CabinSession) {
  const now = Date.now();
  return s.status === "active" && ["confirmed", "checked_in"].includes(s.booking_status) && now >= s.starts_at.getTime() - 10 * 60_000 && now < s.ends_at.getTime();
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export async function setCabinState(userId: string, itemId: string, patch: Partial<CabinState>) {
  const s = await getCabinSession(userId, itemId);
  if (!s || !isLive(s) || !s.device_id) throw new BookingError("forbidden_action");
  const clean: Partial<CabinState> = {};
  if (patch.light != null) clean.light = clamp(Math.round(patch.light), 0, 100);
  if (patch.colorTemp && ["warm", "neutral", "cool"].includes(patch.colorTemp)) clean.colorTemp = patch.colorTemp;
  if (patch.temperatureC != null) clean.temperatureC = clamp(Math.round(patch.temperatureC * 2) / 2, 18, 24);
  if (patch.ventilation != null) clean.ventilation = clamp(Math.round(patch.ventilation), 0, 3) as CabinState["ventilation"];
  if (patch.sound && s.sound_profiles.includes(patch.sound)) clean.sound = patch.sound;
  if (patch.volume != null) clean.volume = clamp(Math.round(patch.volume), 0, 100);
  if (patch.doNotDisturb != null) clean.doNotDisturb = Boolean(patch.doNotDisturb);
  if (patch.alarmAt !== undefined) {
    const at = patch.alarmAt ? new Date(patch.alarmAt) : null;
    clean.alarmAt = at && at > new Date() && at <= s.ends_at ? at.toISOString() : null;
  }
  return iotAdapter("simulation").setState(s.device_id, clean);
}

/** Ends the session early: resource goes to cleaning, access revoked, cleaning task created. No refund for early end. */
export async function endCabinSession(userId: string, itemId: string) {
  const s = await getCabinSession(userId, itemId);
  if (!s || !isLive(s)) throw new BookingError("forbidden_action");
  await asSystem(async (tx) => {
    const now = new Date();
    if (now < s.ends_at && now > s.starts_at) {
      await tx`update booking_items set ends_at = ${now}, buffer_ends_at = ${now} + (buffer_ends_at - ends_at) where id = ${itemId}`;
    }
    await tx`update bookings set status = 'completed' where id = ${s.booking_id} and status in ('confirmed','checked_in')`;
    await tx`update access_grants set status = 'expired' where booking_item_id = ${itemId} and status = 'active'`;
    await tx`update resources set status = 'cleaning' where id = ${s.resource_id}`;
  });
  await createCleaningTask(s.location_id, s.resource_id, "after_use", 10);
  if (s.device_id) await iotAdapter("simulation").setState(s.device_id, { ...defaultCabinState, light: 100, sound: "silence", alarmAt: null });
}

export async function reportIncident(userId: string, input: { locationId: string; resourceId?: string | null; kind: string; description?: string; severity?: string }) {
  const allowed = ["dirty", "broken", "access_problem", "safety", "sos", "assistance", "lost_item", "noise", "other"];
  if (!allowed.includes(input.kind)) throw new BookingError("invalid_items");
  const severity = input.kind === "sos" ? "critical" : input.kind === "safety" ? "high" : input.kind === "broken" ? "normal" : input.severity ?? "normal";
  const [inc] = await withUser(userId, (tx) => tx<{ id: string }[]>`insert into incidents (location_id, resource_id, reported_by, kind, severity, description)
    values (${input.locationId}, ${input.resourceId ?? null}, ${userId}, ${input.kind}, ${severity}, ${input.description?.slice(0, 2000) ?? null}) returning id`);
  if (input.kind === "dirty" && input.resourceId) await createCleaningTask(input.locationId, input.resourceId, "report", 10);
  if (input.kind === "broken" && input.resourceId) {
    await sql`insert into maintenance_tasks (location_id, resource_id, kind, priority, title, description, created_by) values (${input.locationId}, ${input.resourceId}, 'corrective', 'high', 'Signalement client', ${input.description?.slice(0, 2000) ?? null}, ${userId})`;
  }
  if (input.kind === "sos" && input.resourceId) await sql`update resources set status = 'emergency' where id = ${input.resourceId}`;
  return inc!.id;
}

/**
 * Extend a cabin/desk booking if the following slot is free. The current item's cleaning buffer is
 * shortened and a new held item is created adjacent to it, in a new booking that must be paid.
 */
export async function extendBooking(userId: string, itemId: string, extraMin: number) {
  if (![30, 60].includes(extraMin)) throw new BookingError("invalid_duration");
  await releaseExpiredHolds();
  try {
    return await withUser(userId, async (tx) => {
      const [it] = await tx<{ id: string; booking_id: string; resource_id: string; service_id: string; ends_at: Date; location_id: string; category: string; timezone: string; currency: string; vat_rate: string; buffer: number }[]>`
        select bi.id, bi.booking_id, bi.resource_id, bi.service_id, bi.ends_at, b.location_id, r.category, l.timezone, l.currency, l.vat_rate,
          coalesce(r.cleaning_buffer_min, s.cleaning_buffer_min) as buffer
        from booking_items bi join bookings b on b.id = bi.booking_id join resources r on r.id = bi.resource_id join services s on s.id = bi.service_id join locations l on l.id = b.location_id
        where bi.id = ${itemId} and b.user_id = ${userId} and bi.status = 'active' and b.status in ('confirmed','checked_in') and bi.ends_at > now()`;
      if (!it) throw new BookingError("not_cancellable");
      const rules = await loadPriceRules(tx, it.location_id);
      const hourly = resolvePrice(rules, { serviceId: it.service_id, locationId: it.location_id, category: it.category, durationMin: 60, start: it.ends_at, timeZone: it.timezone });
      if (!hourly) throw new BookingError("no_price");
      const price = Math.round((hourly.unitCents * extraMin) / 60);
      await tx`update booking_items set buffer_ends_at = ends_at where id = ${it.id}`;
      const [b] = await tx<{ id: string }[]>`insert into bookings (user_id, location_id, status, subtotal_cents, tax_cents, total_cents, currency, hold_expires_at)
        values (${userId}, ${it.location_id}, 'pending_payment', ${price}, ${includedTax(price, Number(it.vat_rate))}, ${price}, ${it.currency}, now() + make_interval(mins => ${HOLD_MINUTES})) returning id`;
      const newEnd = addMinutes(it.ends_at, extraMin);
      await tx`insert into booking_items (booking_id, service_id, resource_id, starts_at, ends_at, buffer_ends_at, unit_price_cents, total_cents, tax_rate, status, hold_expires_at, extended_from)
        values (${b!.id}, ${it.service_id}, ${it.resource_id}, ${it.ends_at}, ${newEnd}, ${addMinutes(newEnd, it.buffer)}, ${price}, ${price}, ${it.vat_rate}, 'held', now() + make_interval(mins => ${HOLD_MINUTES}), ${it.id})`;
      return { bookingId: b!.id, totalCents: price };
    });
  } catch (e) {
    if (["23P01", "40P01"].includes((e as { code?: string }).code ?? "")) throw new BookingError("slot_unavailable");
    throw e;
  }
}

export async function submitReview(userId: string, bookingId: string, rating: number, comment: string) {
  const r = Math.min(5, Math.max(1, Math.round(rating)));
  await withUser(userId, async (tx) => {
    const [b] = await tx<{ location_id: string; status: string }[]>`select location_id, status from bookings where id = ${bookingId} and user_id = ${userId}`;
    if (!b || !["completed", "checked_in"].includes(b.status)) throw new BookingError("forbidden_action");
    await tx`insert into reviews (user_id, location_id, booking_id, rating, comment, status) values (${userId}, ${b.location_id}, ${bookingId}, ${r}, ${comment.slice(0, 2000) || null}, 'published') on conflict (booking_id) do nothing`;
  });
}
