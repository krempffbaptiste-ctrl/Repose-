import "server-only";
import { asSystem, sql, withUser } from "./db";
import { hasPerm, permittedLocationIds } from "./auth";
import { audit } from "./audit";
import { BookingError } from "./booking";
import { refundPayment } from "./payments";

export class AdminError extends Error {
  constructor(public code: string) { super(code); }
}

export type KpiFilters = { from: Date; to: Date; locationId?: string | null; universe?: string | null };

/** Locations the user may see in the Command Center (analytics.read or finance.read). */
export async function analyticsScope(userId: string) {
  const [a, f] = await Promise.all([permittedLocationIds(userId, "analytics.read"), permittedLocationIds(userId, "finance.read")]);
  return [...new Set([...a, ...f])];
}

/**
 * Aggregated KPIs. Computed with system privileges, but strictly limited to the locations returned by
 * analyticsScope() — never per-person data, never appointments/health information.
 */
export async function kpis(userId: string, f: KpiFilters) {
  const scope = await analyticsScope(userId);
  const locs = f.locationId ? scope.filter((l) => l === f.locationId) : scope;
  if (!locs.length) return null;
  const uni = f.universe || null;
  const [k] = await sql<{ bookings: number; cancelled: number; incidents: number; rating: number | null; reviews: number }[]>`
    select
      (select count(*)::int from bookings b where b.location_id = any(${locs}::uuid[]) and b.created_at >= ${f.from} and b.created_at < ${f.to} and b.status in ('confirmed','checked_in','completed','no_show')
        and (${uni}::text is null or exists (select 1 from booking_items bi join services s on s.id = bi.service_id where bi.booking_id = b.id and s.universe = ${uni}))) as bookings,
      (select count(*)::int from bookings b where b.location_id = any(${locs}::uuid[]) and b.cancelled_at >= ${f.from} and b.cancelled_at < ${f.to}
        and (${uni}::text is null or exists (select 1 from booking_items bi join services s on s.id = bi.service_id where bi.booking_id = b.id and s.universe = ${uni}))) as cancelled,
      (select count(*)::int from incidents i where i.location_id = any(${locs}::uuid[]) and i.created_at >= ${f.from} and i.created_at < ${f.to}) as incidents,
      (select round(avg(rating)::numeric, 2)::float from reviews r where r.location_id = any(${locs}::uuid[]) and r.created_at >= ${f.from} and r.created_at < ${f.to}) as rating,
      (select count(*)::int from reviews r where r.location_id = any(${locs}::uuid[]) and r.created_at >= ${f.from} and r.created_at < ${f.to}) as reviews`;
  // Money is never summed across currencies: one total per currency.
  const money = await sql<{ currency: string; revenue: number; refunded: number }[]>`
    select p.currency, coalesce(sum(p.amount_cents),0)::int as revenue, coalesce(sum(p.refunded_cents),0)::int as refunded
    from payments p left join bookings b on b.id = p.booking_id left join orders o on o.id = p.order_id
    where coalesce(b.location_id, o.location_id) = any(${locs}::uuid[]) and p.succeeded_at >= ${f.from} and p.succeeded_at < ${f.to} and p.status in ('succeeded','partially_refunded','refunded')
      and (${uni}::text is null or (p.order_id is not null and ${uni} = 'food') or exists (select 1 from booking_items bi join services s on s.id = bi.service_id where bi.booking_id = p.booking_id and s.universe = ${uni}))
    group by p.currency order by revenue desc`;
  const currency = money[0]?.currency ?? "EUR";
  // Occupancy of exclusive bookable resources: booked minutes / available minutes (24h basis, simplification documented).
  const [occ] = await sql<{ booked_min: number; resources: number }[]>`
    select coalesce(sum(extract(epoch from (least(bi.ends_at, ${f.to}) - greatest(bi.starts_at, ${f.from}))) / 60),0)::int as booked_min,
      (select count(*)::int from resources r join services s on s.id = r.service_id where r.location_id = any(${locs}::uuid[]) and s.booking_mode = 'slot' and (${uni}::text is null or s.universe = ${uni})) as resources
    from booking_items bi join bookings b on b.id = bi.booking_id join services s on s.id = bi.service_id
    where b.location_id = any(${locs}::uuid[]) and bi.status = 'active' and bi.exclusive and bi.resource_id is not null and s.booking_mode = 'slot'
      and bi.starts_at < ${f.to} and bi.ends_at > ${f.from} and (${uni}::text is null or s.universe = ${uni})`;
  const periodMin = Math.max(1, (f.to.getTime() - f.from.getTime()) / 60000);
  const occupancy = occ && occ.resources ? Math.min(1, occ.booked_min / (occ.resources * periodMin)) : null;
  const byService = await sql<{ key: string; universe: string; name: Record<string, string>; items: number; revenue: number }[]>`
    select s.key, s.universe, s.name, count(*)::int as items, coalesce(sum(bi.total_cents),0)::int as revenue
    from booking_items bi join bookings b on b.id = bi.booking_id join services s on s.id = bi.service_id
    where b.location_id = any(${locs}::uuid[]) and bi.status = 'active' and b.status in ('confirmed','checked_in','completed') and b.created_at >= ${f.from} and b.created_at < ${f.to}
      and b.currency = ${currency} and (${uni}::text is null or s.universe = ${uni})
    group by s.key, s.universe, s.name order by revenue desc`;
  const daily = await sql<{ day: string; revenue: number }[]>`
    select to_char(d, 'YYYY-MM-DD') as day, coalesce((select sum(p.amount_cents) from payments p left join bookings b on b.id = p.booking_id left join orders o on o.id = p.order_id
      where coalesce(b.location_id, o.location_id) = any(${locs}::uuid[]) and p.currency = ${currency} and p.status in ('succeeded','partially_refunded','refunded') and p.succeeded_at >= d and p.succeeded_at < d + interval '1 day'), 0)::int as revenue
    from generate_series(date_trunc('day', ${f.from}::timestamptz), ${f.to}::timestamptz - interval '1 second', interval '1 day') d order by d`;
  const byLocation = await sql<{ id: string; name: string; status: string; bookings: number; incidents_open: number; out_of_service: number }[]>`
    select l.id, l.name, l.status,
      (select count(*)::int from bookings b where b.location_id = l.id and b.created_at >= ${f.from} and b.created_at < ${f.to} and b.status in ('confirmed','checked_in','completed')) as bookings,
      (select count(*)::int from incidents i where i.location_id = l.id and i.status in ('open','acknowledged')) as incidents_open,
      (select count(*)::int from resources r where r.location_id = l.id and r.status in ('out_of_service','maintenance','emergency')) as out_of_service
    from locations l where l.id = any(${locs}::uuid[]) order by l.name`;
  return { ...k!, money, currency, occupancy, byService, daily, byLocation, scopeSize: scope.length };
}

/** Booking-level CSV for the user's analytics scope (no personal data beyond booking reference). */
export async function bookingsCsv(userId: string, f: KpiFilters) {
  const scope = await analyticsScope(userId);
  const locs = f.locationId ? scope.filter((l) => l === f.locationId) : scope;
  if (!locs.length) throw new AdminError("forbidden");
  const rows = await sql<Record<string, string | number | Date | null>[]>`
    select b.reference, l.name as location, b.status, b.source, b.created_at, (select min(starts_at) from booking_items where booking_id = b.id) as starts_at,
      (select string_agg(distinct s.key, '|') from booking_items bi join services s on s.id = bi.service_id where bi.booking_id = b.id) as services,
      b.subtotal_cents, b.discount_cents, b.tax_cents, b.total_cents, b.currency, b.cancelled_at
    from bookings b join locations l on l.id = b.location_id
    where b.location_id = any(${locs}::uuid[]) and b.created_at >= ${f.from} and b.created_at < ${f.to}
    order by b.created_at limit 50000`;
  await audit({ actorId: userId, action: "admin.export_csv", entity: "bookings", metadata: { from: f.from, to: f.to, locationId: f.locationId ?? null, rows: rows.length } });
  return toCsv(rows);
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]!);
  const esc = (v: unknown) => {
    if (v == null) return "";
    let s = v instanceof Date ? v.toISOString() : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // CSV formula injection guard
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

/* ---------------------------------------------------------------- users & roles */
const PRIVILEGED = ["admin", "superadmin"];

export async function searchUsers(actorId: string, q: string) {
  if (!(await hasPerm(actorId, "users.manage"))) throw new AdminError("forbidden");
  const term = `%${q.trim().slice(0, 100)}%`;
  if (q.trim()) await audit({ actorId, action: "users.search", entity: "user", metadata: { length: q.trim().length } });
  return withUser(actorId, (tx) => tx<{ id: string; email: string; status: string; is_demo: boolean; created_at: Date; display_name: string | null; roles: { id: string; role_key: string; location: string | null; organization: string | null }[] }[]>`
    select u.id, u.email::text, u.status, u.is_demo, u.created_at, p.display_name,
      coalesce((select json_agg(json_build_object('id', ra.id, 'role_key', ra.role_key, 'location', l.name, 'organization', o.name)) from role_assignments ra
        left join locations l on l.id = ra.location_id left join organizations o on o.id = ra.organization_id where ra.user_id = u.id), '[]') as roles
    from users u left join profiles p on p.user_id = u.id
    where u.status <> 'deleted' and (${q.trim() === ""} or u.email ilike ${term} or p.display_name ilike ${term})
    order by u.created_at desc limit 50`);
}

export async function grantRole(actorId: string, input: { userId: string; role: string; locationId: string | null; organizationId: string | null }) {
  if (!(await hasPerm(actorId, "users.manage"))) throw new AdminError("forbidden");
  if (PRIVILEGED.includes(input.role) && !(await hasPerm(actorId, "roles.superadmin"))) throw new AdminError("superadmin_required");
  if (input.role === "customer") throw new AdminError("invalid");
  if (input.locationId && input.organizationId) throw new AdminError("invalid");
  // role_assignments has no write policy for the app role: written with system privileges after the checks above.
  const [r] = await asSystem(async (tx) => {
    const ok = await tx`select 1 from roles where key = ${input.role}`;
    if (!ok.length) throw new AdminError("invalid");
    const row = await tx<{ id: string }[]>`insert into role_assignments (user_id, role_key, location_id, organization_id, created_by)
      values (${input.userId}, ${input.role}, ${input.locationId}, ${input.organizationId}, ${actorId}) on conflict do nothing returning id`;
    await audit({ actorId, action: "role.grant", entity: "user", entityId: input.userId, locationId: input.locationId, organizationId: input.organizationId, metadata: { role: input.role } }, tx);
    return row;
  });
  return r?.id ?? null;
}

export async function revokeRole(actorId: string, assignmentId: string) {
  if (!(await hasPerm(actorId, "users.manage"))) throw new AdminError("forbidden");
  const [ra] = await sql<{ user_id: string; role_key: string; location_id: string | null; organization_id: string | null }[]>`select user_id, role_key, location_id, organization_id from role_assignments where id = ${assignmentId}`;
  if (!ra) throw new AdminError("not_found");
  if (PRIVILEGED.includes(ra.role_key) && !(await hasPerm(actorId, "roles.superadmin"))) throw new AdminError("superadmin_required");
  if (ra.user_id === actorId && ra.role_key === "superadmin") throw new AdminError("self_lockout");
  await asSystem(async (tx) => {
    await tx`delete from role_assignments where id = ${assignmentId}`;
    await audit({ actorId, action: "role.revoke", entity: "user", entityId: ra.user_id, locationId: ra.location_id, organizationId: ra.organization_id, metadata: { role: ra.role_key } }, tx);
  });
}

export async function setUserStatus(actorId: string, userId: string, status: "active" | "suspended") {
  if (!(await hasPerm(actorId, "users.manage"))) throw new AdminError("forbidden");
  if (userId === actorId) throw new AdminError("self_lockout");
  await asSystem(async (tx) => {
    await tx`update users set status = ${status} where id = ${userId} and status <> 'deleted'`;
    if (status === "suspended") await tx`update auth_sessions set revoked_at = now() where user_id = ${userId} and revoked_at is null`;
    await audit({ actorId, action: `user.${status === "suspended" ? "suspend" : "reactivate"}`, entity: "user", entityId: userId }, tx);
  });
}

/* ---------------------------------------------------------------- outbox (system table) */
export async function emailOutbox(actorId: string) {
  if (!(await hasPerm(actorId, "users.manage")) && !(await hasPerm(actorId, "support.manage"))) throw new AdminError("forbidden");
  await audit({ actorId, action: "email_outbox.view", entity: "email_outbox" });
  // Recipient addresses are masked: the viewer is for delivery monitoring, not for reading customer emails.
  return sql<{ id: string; to_masked: string; template: string; subject: string; category: string; status: string; provider: string | null; created_at: Date }[]>`
    select id, regexp_replace(to_email::text, '^(.).*(@.*)$', '\\1***\\2') as to_masked, template, subject, category, status, provider, created_at
    from email_outbox order by created_at desc limit 100`;
}

/* ---------------------------------------------------------------- finance */
export async function refundablePayments(actorId: string, q: string) {
  const locs = await permittedLocationIds(actorId, "finance.refund");
  if (!locs.length) throw new AdminError("forbidden");
  const term = q.trim().toUpperCase().slice(0, 20);
  return sql<{ id: string; reference: string | null; location: string; amount_cents: number; refunded_cents: number; currency: string; status: string; provider: string; succeeded_at: Date | null; location_id: string }[]>`
    select p.id, coalesce(b.reference, o.reference) as reference, l.name as location, l.id as location_id, p.amount_cents, p.refunded_cents, p.currency, p.status, p.provider, p.succeeded_at
    from payments p left join bookings b on b.id = p.booking_id left join orders o on o.id = p.order_id
    join locations l on l.id = coalesce(b.location_id, o.location_id)
    where l.id = any(${locs}::uuid[]) and p.status in ('succeeded','partially_refunded','refunded')
      and (${term} = '' or b.reference = ${term} or o.reference = ${term})
    order by p.succeeded_at desc nulls last limit 50`;
}

export async function adminRefund(actorId: string, paymentId: string, amountCents: number, reason: string) {
  const [p] = await sql<{ location_id: string | null }[]>`select coalesce(b.location_id, o.location_id) as location_id from payments p left join bookings b on b.id = p.booking_id left join orders o on o.id = p.order_id where p.id = ${paymentId}`;
  if (!p?.location_id || !(await hasPerm(actorId, "finance.refund", p.location_id))) throw new AdminError("forbidden");
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new AdminError("invalid");
  try {
    const r = await refundPayment(paymentId, amountCents, reason.slice(0, 200) || "staff_refund", actorId);
    if (!r.ok) throw new AdminError("refund_failed");
    await audit({ actorId, action: "finance.refund", entity: "payment", entityId: paymentId, locationId: p.location_id, metadata: { amountCents: r.amount, reason } });
    return r;
  } catch (e) {
    if (e instanceof BookingError) throw new AdminError(e.code);
    throw e;
  }
}

/* ---------------------------------------------------------------- catalog (RLS-enforced writes) */
export type LocationInput = {
  slug: string; name: string; kind: string; tier: "signature" | "essentiel"; status: "open" | "preparing" | "partner" | "demo"; isDemo: boolean; organizationId: string;
  countryCode: string; city: string; address: string; postalCode: string | null; lat: number; lng: number; timezone: string; currency: string; vatRate: number;
  descriptionFr: string; descriptionEn: string; supportPhone: string | null; confirmOpen: boolean;
};
const DEFAULT_HOURS = { mon: [["07:00", "22:00"]], tue: [["07:00", "22:00"]], wed: [["07:00", "22:00"]], thu: [["07:00", "22:00"]], fri: [["07:00", "22:00"]], sat: [["08:00", "20:00"]], sun: [["08:00", "20:00"]] };

function checkStatus(i: { status: string; isDemo: boolean; confirmOpen: boolean }) {
  // Honesty rule: a location may only be marked "open" / "partner" with an explicit confirmation that it really operates.
  if ((i.status === "open" || i.status === "partner") && (!i.confirmOpen || i.isDemo)) throw new AdminError("confirm_open_required");
  if (i.status === "demo" && !i.isDemo) throw new AdminError("invalid");
}

export async function createLocation(actorId: string, i: LocationInput) {
  checkStatus(i);
  try {
    const [row] = await withUser(actorId, (tx) => tx<{ id: string }[]>`
      insert into locations (organization_id, slug, name, kind, tier, status, is_demo, country_code, city, address, postal_code, lat, lng, timezone, currency, vat_rate, opening_hours, description, support_phone)
      values (${i.organizationId}, ${i.slug}, ${i.name}, ${i.kind}, ${i.tier}, ${i.status}, ${i.isDemo}, ${i.countryCode}, ${i.city}, ${i.address}, ${i.postalCode}, ${i.lat}, ${i.lng}, ${i.timezone}, ${i.currency}, ${i.vatRate},
        ${tx.json(DEFAULT_HOURS)}, ${tx.json({ fr: i.descriptionFr, en: i.descriptionEn })}, ${i.supportPhone}) returning id`);
    await audit({ actorId, action: "location.create", entity: "location", entityId: row!.id, locationId: row!.id, metadata: { status: i.status, isDemo: i.isDemo, tier: i.tier } });
    return row!.id;
  } catch (e) { throw mapPg(e); }
}

export async function updateLocation(actorId: string, id: string, i: { status: LocationInput["status"]; isDemo: boolean; confirmOpen: boolean; name: string; address: string; supportPhone: string | null; descriptionFr: string; descriptionEn: string; openingHours: Record<string, [string, string][]> }) {
  checkStatus(i);
  try {
    const r = await withUser(actorId, (tx) => tx`update locations set status = ${i.status}, is_demo = ${i.isDemo}, name = ${i.name}, address = ${i.address}, support_phone = ${i.supportPhone},
      description = ${tx.json({ fr: i.descriptionFr, en: i.descriptionEn })}, opening_hours = ${tx.json(i.openingHours)} where id = ${id} returning id`);
    if (!r.length) throw new AdminError("forbidden");
    await audit({ actorId, action: "location.update", entity: "location", entityId: id, locationId: id, metadata: { status: i.status } });
  } catch (e) { throw mapPg(e); }
}

export async function setLocationService(actorId: string, locationId: string, serviceId: string, active: boolean) {
  const r = await withUser(actorId, (tx) => tx`insert into location_services (location_id, service_id, active) values (${locationId}, ${serviceId}, ${active})
    on conflict (location_id, service_id) do update set active = excluded.active returning location_id`).catch((e) => { throw mapPg(e); });
  if (!r.length) throw new AdminError("forbidden");
  await audit({ actorId, action: "location.service_toggle", entity: "location", entityId: locationId, locationId, metadata: { serviceId, active } });
}

export async function createResource(actorId: string, i: { locationId: string; serviceId: string; code: string; name: string; category: string; capacity: number; accessible: boolean; cleaningBufferMin: number | null }) {
  try {
    const [r] = await withUser(actorId, (tx) => tx<{ id: string }[]>`insert into resources (location_id, service_id, code, name, category, capacity, accessible, cleaning_buffer_min)
      values (${i.locationId}, ${i.serviceId}, ${i.code}, ${i.name}, ${i.category}, ${i.capacity}, ${i.accessible}, ${i.cleaningBufferMin}) returning id`);
    // Every new resource gets a simulated controller until certified hardware is installed (never a real lock by default).
    await sql`insert into access_devices (location_id, resource_id, kind, adapter, label) values (${i.locationId}, ${r!.id}, 'door_lock', 'simulation', ${`${i.code} (simulation)`})`;
    await audit({ actorId, action: "resource.create", entity: "resource", entityId: r!.id, locationId: i.locationId });
    return r!.id;
  } catch (e) { throw mapPg(e); }
}

export async function setResourceStatus(actorId: string, resourceId: string, status: string) {
  if (!["available", "cleaning", "maintenance", "out_of_service"].includes(status)) throw new AdminError("invalid");
  const r = await withUser(actorId, (tx) => tx<{ location_id: string }[]>`update resources set status = ${status} where id = ${resourceId} returning location_id`);
  if (!r[0]) throw new AdminError("forbidden");
  await audit({ actorId, action: "resource.status", entity: "resource", entityId: resourceId, locationId: r[0].location_id, metadata: { status } });
}

export async function createPriceRule(actorId: string, i: { serviceId: string; locationId: string | null; category: string | null; durationMin: number | null; unit: string; amountCents: number; currency: string; days: number[] | null; startTime: string | null; endTime: string | null; priority: number }) {
  if (!i.locationId && !(await hasPerm(actorId, "catalog.manage"))) throw new AdminError("forbidden");
  try {
    const [r] = await withUser(actorId, (tx) => tx<{ id: string }[]>`insert into price_rules (service_id, location_id, resource_category, duration_min, unit, amount_cents, currency, days_of_week, start_time, end_time, priority, is_hypothesis)
      values (${i.serviceId}, ${i.locationId}, ${i.category}, ${i.durationMin}, ${i.unit}, ${i.amountCents}, ${i.currency}, ${i.days}, ${i.startTime}, ${i.endTime}, ${i.priority}, true) returning id`);
    await audit({ actorId, action: "price_rule.create", entity: "price_rule", entityId: r!.id, locationId: i.locationId, metadata: { amountCents: i.amountCents, unit: i.unit } });
    return r!.id;
  } catch (e) { throw mapPg(e); }
}

export async function deactivatePriceRule(actorId: string, id: string) {
  const r = await withUser(actorId, (tx) => tx<{ location_id: string | null }[]>`update price_rules set active = false where id = ${id} returning location_id`);
  if (!r[0]) throw new AdminError("forbidden");
  await audit({ actorId, action: "price_rule.deactivate", entity: "price_rule", entityId: id, locationId: r[0].location_id });
}

export async function createPromo(actorId: string, i: { code: string; kind: "percent" | "fixed"; value: number; maxRedemptions: number | null; validTo: Date | null; universes: string[] | null }) {
  try {
    const [r] = await withUser(actorId, (tx) => tx<{ id: string }[]>`insert into promo_codes (code, kind, value, max_redemptions, valid_to, universes) values (${i.code}, ${i.kind}, ${i.value}, ${i.maxRedemptions}, ${i.validTo}, ${i.universes}) returning id`);
    await audit({ actorId, action: "promo.create", entity: "promo_code", entityId: r!.id, metadata: { code: i.code } });
  } catch (e) { throw mapPg(e); }
}
export async function togglePromo(actorId: string, id: string, active: boolean) {
  const r = await withUser(actorId, (tx) => tx`update promo_codes set active = ${active} where id = ${id} returning id`);
  if (!r.length) throw new AdminError("forbidden");
  await audit({ actorId, action: "promo.toggle", entity: "promo_code", entityId: id, metadata: { active } });
}

export async function updatePlan(actorId: string, id: string, i: { priceCents: number; monthlyCreditCents: number; discountPct: number; isHypothesis: boolean; active: boolean }) {
  try {
    const r = await withUser(actorId, (tx) => tx`update membership_plans set price_cents = ${i.priceCents}, monthly_credit_cents = ${i.monthlyCreditCents}, discount_pct = ${i.discountPct},
      is_hypothesis = ${i.isHypothesis}, active = ${i.active} where id = ${id} returning id`);
    if (!r.length) throw new AdminError("forbidden");
    await audit({ actorId, action: "plan.update", entity: "membership_plan", entityId: id, metadata: i });
  } catch (e) { throw mapPg(e); }
}

export async function setApplicationStatus(actorId: string, id: string, status: "new" | "reviewing" | "accepted" | "rejected") {
  const r = await withUser(actorId, (tx) => tx`update applications set status = ${status} where id = ${id} returning id`);
  if (!r.length) throw new AdminError("forbidden");
  await audit({ actorId, action: "application.status", entity: "application", entityId: id, metadata: { status } });
}

export async function addCostEntry(actorId: string, i: { locationId: string; month: string; category: string; amountCents: number; currency: string }) {
  try {
    await withUser(actorId, (tx) => tx`insert into cost_entries (location_id, period_month, category, amount_cents, currency) values (${i.locationId}, ${`${i.month}-01`}, ${i.category}, ${i.amountCents}, ${i.currency})`);
    await audit({ actorId, action: "cost.create", entity: "cost_entry", locationId: i.locationId, metadata: { category: i.category, amountCents: i.amountCents } });
  } catch (e) { throw mapPg(e); }
}

function mapPg(e: unknown): Error {
  if (e instanceof AdminError) return e;
  const code = (e as { code?: string }).code;
  if (code === "42501") return new AdminError("forbidden");          // RLS violation
  if (code === "23505") return new AdminError("duplicate");
  if (code === "23514" || code === "22P02" || code === "23503" || code === "22007" || code === "22008") return new AdminError("invalid");
  return e as Error;
}

/** Which of the given permissions the user holds anywhere (global, org or location scope). */
export async function myPerms(userId: string, perms: string[]): Promise<Set<string>> {
  const rows = await withUser(userId, (tx) => tx<{ p: string; ok: boolean }[]>`
    select p, (app.has_perm(p, null) or exists (select 1 from locations l where app.has_perm(p, l.id))) as ok from unnest(${perms}::text[]) p`);
  return new Set(rows.filter((r) => r.ok).map((r) => r.p));
}
export const ADMIN_PERMS = ["analytics.read", "finance.read", "finance.refund", "catalog.manage", "locations.create", "users.manage", "roles.superadmin", "audit.read", "practitioners.verify", "network.manage", "support.manage"];
