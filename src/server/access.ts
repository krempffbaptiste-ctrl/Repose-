import "server-only";
import { asSystem, sql, withUser } from "./db";
import { env } from "./env";
import { derivePin, pinLookup, signAccessToken, verifyAccessToken } from "./access-token";
import { sha256hex } from "./crypto";
import { iotAdapter } from "./adapters/iot";
import { rateLimit } from "./rate-limit";
import { audit } from "./audit";
import { BookingError } from "./booking";

export type AccessResult =
  | "granted" | "denied_invalid" | "denied_expired" | "denied_not_yet_valid" | "denied_used"
  | "denied_revoked" | "denied_wrong_device" | "denied_device_disabled" | "denied_rate_limited";

type Device = { id: string; location_id: string; resource_id: string | null; kind: string; adapter: string; status: string };
type Grant = { id: string; user_id: string | null; location_id: string; resource_id: string | null; service_id: string | null; kind: string; nonce: Buffer; status: string; valid_from: Date; valid_until: Date; max_uses: number; use_count: number };

export const QR_TTL_SEC = 60;

/** Authenticate a physical device by its API key (sent as `Authorization: Device <key>`). */
export async function authenticateDevice(apiKey: string | null): Promise<Device | null> {
  if (!apiKey || apiKey.length > 200) return null;
  const [d] = await sql<Device[]>`select id, location_id, resource_id, kind, adapter, status from access_devices where api_key_hash = ${sha256hex(apiKey)}`;
  return d ?? null;
}

/** Device ↔ grant compatibility: same location; resource-bound devices only accept their resource or service-level grants of the same kind. */
function deviceAccepts(d: Device, g: Grant, deviceServiceId: string | null) {
  if (d.location_id !== g.location_id) return false;
  if (d.resource_id) {
    if (g.resource_id) return g.resource_id === d.resource_id;
    return deviceServiceId != null && g.service_id === deviceServiceId;
  }
  // location-level door (e.g. sanitary area entrance): never opens for a food pickup code
  if (g.kind === "pickup" && (d.kind === "door_lock" || d.kind === "turnstile")) return false;
  return true;
}

async function logEvent(e: { grantId: string | null; device: Device; method: "qr" | "pin" | "staff_override"; result: AccessResult }) {
  await sql`insert into access_events (grant_id, device_id, location_id, resource_id, method, result)
    values (${e.grantId}, ${e.device.id}, ${e.device.location_id}, ${e.device.resource_id}, ${e.method}, ${e.result})`;
}

/**
 * Verify a QR token or PIN presented at a device. Single use / max uses are enforced atomically
 * by a conditional UPDATE: two concurrent scans of the same code can never both succeed.
 * Exiting a space never goes through this function (mechanical free egress — see docs/RISKS.md).
 */
export async function verifyAccess(device: Device, input: { token?: string; pin?: string }): Promise<{ result: AccessResult; simulated: boolean; grantId?: string }> {
  if (device.status === "disabled" || device.status === "fault") {
    await logEvent({ grantId: null, device, method: input.pin ? "pin" : "qr", result: "denied_device_disabled" });
    return { result: "denied_device_disabled", simulated: true };
  }
  const method = input.pin ? "pin" : "qr";
  // per device AND per location for PINs (10^6 space: spreading guesses over many readers must not help)
  if (!(await rateLimit(`dev:${device.id}:${method}`, method === "pin" ? 8 : 60, 60))
    || (method === "pin" && !(await rateLimit(`pin:loc:${device.location_id}`, 30, 60)))) {
    await logEvent({ grantId: null, device, method, result: "denied_rate_limited" });
    return { result: "denied_rate_limited", simulated: true };
  }

  let candidates: Grant[] = [];
  let tokenExpired = false;
  if (input.token) {
    const parsed = verifyAccessToken(env.ACCESS_TOKEN_SECRET, input.token);
    if ("error" in parsed) {
      tokenExpired = parsed.error === "expired";
    } else {
      const rows = await sql<Grant[]>`select * from access_grants where id = ${parsed.grantId} and nonce = ${parsed.nonce}`;
      candidates = rows;
    }
  } else if (input.pin && /^\d{6}$/.test(input.pin)) {
    candidates = await sql<Grant[]>`select * from access_grants where pin_lookup = ${pinLookup(env.ACCESS_TOKEN_SECRET, device.location_id, input.pin)}
      order by (status = 'active') desc, valid_until desc limit 5`;
    candidates = candidates.filter((g) => derivePin(env.ACCESS_TOKEN_SECRET, g.nonce) === input.pin);
  }
  if (!candidates.length) {
    const result: AccessResult = tokenExpired ? "denied_expired" : "denied_invalid";
    await logEvent({ grantId: null, device, method, result });
    return { result, simulated: true };
  }

  const [deviceService] = device.resource_id ? await sql<{ service_id: string }[]>`select service_id from resources where id = ${device.resource_id}` : [];
  const now = new Date();
  let lastDenial: AccessResult = "denied_invalid";
  let lastGrant: Grant | null = null;
  for (const g of candidates) {
    lastGrant = g;
    // a denial from a grant meant for this door is more informative than "wrong device" from another grant sharing the PIN
    if (!deviceAccepts(device, g, deviceService?.service_id ?? null)) { if (lastDenial === "denied_invalid") lastDenial = "denied_wrong_device"; continue; }
    if (g.status === "revoked") { lastDenial = "denied_revoked"; continue; }
    if (g.status === "used" || g.use_count >= g.max_uses) { lastDenial = "denied_used"; continue; }
    if (now < g.valid_from) { lastDenial = "denied_not_yet_valid"; continue; }
    if (now >= g.valid_until || g.status === "expired") { lastDenial = "denied_expired"; continue; }
    if (g.user_id) {
      const [owner] = await sql<{ status: string }[]>`select status from users where id = ${g.user_id}`;
      if (owner?.status !== "active") { lastDenial = "denied_revoked"; continue; }
    }

    const [claimed] = await sql<{ id: string }[]>`
      update access_grants set use_count = use_count + 1,
        status = case when use_count + 1 >= max_uses then 'used' else status end
      where id = ${g.id} and status = 'active' and use_count < max_uses and now() >= valid_from and now() < valid_until
        and (user_id is null or exists (select 1 from users u where u.id = access_grants.user_id and u.status = 'active'))
      returning id`;
    if (!claimed) { lastDenial = "denied_used"; continue; }

    await logEvent({ grantId: g.id, device, method, result: "granted" });
    const iot = iotAdapter(device.adapter);
    await iot.unlock(device.id, { grantId: g.id, durationSec: 8 });
    await onAccessGranted(g, device);
    return { result: "granted", simulated: iot.simulated, grantId: g.id };
  }
  await logEvent({ grantId: lastGrant?.id ?? null, device, method, result: lastDenial });
  return { result: lastDenial, simulated: true };
}

/** Post-access rules: cabin check-in, cleaning thresholds for sanitary resources. */
async function onAccessGranted(g: Grant, device: Device) {
  // first granted access of any booking-linked pass = the customer showed up (cabin, shower, locker, gym…)
  await sql`update bookings set status = 'checked_in' where status = 'confirmed' and id = (select booking_id from booking_items where id = (select booking_item_id from access_grants where id = ${g.id}))`;
  if ((g.kind === "cabin" || g.kind === "workspace") && g.resource_id) {
    await sql`update resources set status = 'occupied' where id = ${g.resource_id} and status in ('available','reserved')`;
  }
  const resourceId = g.resource_id ?? device.resource_id;
  if (resourceId && (g.kind === "toilet" || g.kind === "shower" || g.kind === "locker_room")) {
    const [r] = await sql<{ uses_since_clean: number; clean_every_uses: number | null; location_id: string }[]>`
      update resources set uses_since_clean = uses_since_clean + 1 where id = ${resourceId} returning uses_since_clean, clean_every_uses, location_id`;
    const threshold = g.kind === "shower" ? 1 : r?.clean_every_uses;
    if (r && threshold && r.uses_since_clean >= threshold) {
      await sql`update resources set uses_since_clean = 0 where id = ${resourceId}`;
      await createCleaningTask(r.location_id, resourceId, g.kind === "shower" ? "after_use" : "access_threshold", 20);
    }
  }
}

export async function createCleaningTask(locationId: string, resourceId: string | null, trigger: string, dueInMin = 15) {
  const checklist = [
    { key: "surfaces", label: { fr: "Surfaces désinfectées", en: "Surfaces disinfected" }, done: false },
    { key: "consumables", label: { fr: "Consommables réapprovisionnés", en: "Consumables restocked" }, done: false },
    { key: "linen", label: { fr: "Linge / literie remplacés (si applicable)", en: "Linen replaced (if applicable)" }, done: false },
    { key: "waste", label: { fr: "Déchets évacués", en: "Waste removed" }, done: false },
    { key: "equipment", label: { fr: "Équipements testés (éclairage, ventilation, SOS)", en: "Equipment tested (lighting, ventilation, SOS)" }, done: false },
    { key: "lost_items", label: { fr: "Aucun objet oublié (sinon déclaré)", en: "No forgotten items (or declared)" }, done: false },
  ];
  const existing = resourceId ? await sql`select 1 from cleaning_tasks where resource_id = ${resourceId} and status in ('pending','in_progress')` : [];
  if (existing.length) return;
  await sql`insert into cleaning_tasks (location_id, resource_id, trigger, checklist, due_at)
    values (${locationId}, ${resourceId}, ${trigger}, ${sql.json(checklist)}, now() + make_interval(mins => ${dueInMin}))`;
}

/** Fresh rotating QR token + fallback PIN for the grant owner. */
export async function getAccessCredentials(userId: string, grantId: string) {
  const g = await withUser(userId, async (tx) => {
    const [row] = await tx<Grant[]>`select * from access_grants where id = ${grantId} and user_id = ${userId}`;
    return row;
  });
  if (!g) return null;
  const active = g.status === "active" && new Date() < g.valid_until;
  return {
    active,
    token: active ? signAccessToken(env.ACCESS_TOKEN_SECRET, g.id, g.nonce, QR_TTL_SEC) : null,
    pin: active ? derivePin(env.ACCESS_TOKEN_SECRET, g.nonce) : null,
    expiresInSec: QR_TTL_SEC,
  };
}

export async function revokeGrant(actorId: string, grantId: string, reason: string) {
  const updated = await withUser(actorId, (tx) =>
    tx<{ id: string; location_id: string }[]>`update access_grants set status = 'revoked', revoked_at = now(), revoked_by = ${actorId}, revoke_reason = ${reason}
      where id = ${grantId} and status = 'active' returning id, location_id`);
  if (updated[0]) await audit({ actorId, action: "access.revoke", entity: "access_grant", entityId: grantId, locationId: updated[0].location_id, metadata: { reason } });
  return updated.length > 0;
}

/** Staff-issued grant (front desk) — the no-smartphone alternative: PIN printed or read to the customer. */
export async function staffIssueGrant(actorId: string, input: { locationId: string; serviceId: string; resourceId?: string | null; kind: string; minutes: number; reason: "accessibility" | "staff" }) {
  const { issueGrant } = await import("./booking");
  const r = await asSystem(async (tx) => {
    const ok = await tx<{ ok: boolean }[]>`select app.has_perm('access.manage', ${input.locationId}::uuid) as ok from (select set_config('app.user_id', ${actorId}, true)) s`;
    if (!ok[0]?.ok) throw new Error("forbidden");
    const [offered] = await tx`select 1 from location_services where location_id = ${input.locationId} and service_id = ${input.serviceId} and active`;
    if (!offered) throw new BookingError("forbidden_action");
    if (input.resourceId) {
      const [res] = await tx`select 1 from resources where id = ${input.resourceId} and location_id = ${input.locationId} and service_id = ${input.serviceId}`;
      if (!res) throw new BookingError("forbidden_action");
    }
    const now = new Date();
    return issueGrant(tx, { userId: null, locationId: input.locationId, serviceId: input.serviceId, resourceId: input.resourceId ?? null, kind: input.kind, validFrom: now, validUntil: new Date(now.getTime() + input.minutes * 60_000), maxUses: 1, issuedVia: input.reason });
  });
  await audit({ actorId, action: "access.staff_issue", entity: "access_grant", entityId: r.id, locationId: input.locationId, metadata: { kind: input.kind, reason: input.reason } });
  return r;
}
