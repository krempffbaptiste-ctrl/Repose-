import "server-only";
import { sql, withUser } from "./db";
import { hasPerm, permittedLocationIds } from "./auth";
import { audit } from "./audit";
import { verifyAccess } from "./access";
import { AdminError } from "./admin";

export { AdminError as OpsError };

/** Locations where the user holds any of the given permissions. */
export async function opsLocations(userId: string, perms: string[]) {
  const ids = new Set<string>();
  for (const p of perms) for (const id of await permittedLocationIds(userId, p)) ids.add(id);
  if (!ids.size) return [];
  return sql<{ id: string; name: string; timezone: string; is_demo: boolean }[]>`select id, name, timezone, is_demo from locations where id = any(${[...ids]}::uuid[]) order by name`;
}

/* ---------------------------------------------------------------- front desk */
export async function todaysBookings(userId: string, locationId: string, tz: string) {
  return withUser(userId, (tx) => tx<{ id: string; reference: string; status: string; first_start: Date; last_end: Date; customer: string | null; items: { service: Record<string, string>; resource: string | null; starts_at: string; ends_at: string; status: string }[] }[]>`
    select b.id, b.reference, b.status, min(bi.starts_at) as first_start, max(bi.ends_at) as last_end,
      (select coalesce(p.display_name, p.first_name) from profiles p where p.user_id = b.user_id) as customer,
      json_agg(json_build_object('service', s.name, 'resource', r.name, 'starts_at', bi.starts_at, 'ends_at', bi.ends_at, 'status', bi.status) order by bi.starts_at) as items
    from bookings b join booking_items bi on bi.booking_id = b.id join services s on s.id = bi.service_id left join resources r on r.id = bi.resource_id
    where b.location_id = ${locationId} and b.status in ('confirmed','checked_in','completed','pending_payment')
      and bi.starts_at < (date_trunc('day', now() at time zone ${tz}) + interval '1 day') at time zone ${tz}
      and bi.ends_at > date_trunc('day', now() at time zone ${tz}) at time zone ${tz}
    group by b.id order by min(bi.starts_at)`);
}

export async function checkIn(actorId: string, bookingId: string) {
  const r = await withUser(actorId, (tx) => tx<{ location_id: string }[]>`update bookings set status = 'checked_in' where id = ${bookingId} and status = 'confirmed' and app.has_perm('bookings.manage', location_id) returning location_id`);
  if (!r[0]) throw new AdminError("forbidden");
  await audit({ actorId, action: "booking.check_in", entity: "booking", entityId: bookingId, locationId: r[0].location_id });
}

export async function activeStaffGrants(userId: string, locationId: string) {
  return withUser(userId, (tx) => tx<{ id: string; kind: string; issued_via: string; valid_until: Date; use_count: number; max_uses: number }[]>`
    select id, kind, issued_via, valid_until, use_count, max_uses from access_grants
    where location_id = ${locationId} and status = 'active' and valid_until > now() and issued_via in ('accessibility','staff') order by created_at desc limit 30`);
}

export async function servicesForLocation(locationId: string) {
  return sql<{ id: string; key: string; name: Record<string, string>; booking_mode: string }[]>`
    select s.id, s.key, s.name, s.booking_mode from services s join location_services ls on ls.service_id = s.id and ls.location_id = ${locationId} and ls.active where s.active order by s.sort_order`;
}

export async function resourcesAt(locationId: string) {
  return sql<{ id: string; code: string; name: string; status: string; category: string; service_key: string; accessible: boolean }[]>`
    select r.id, r.code, r.name, r.status, r.category, s.key as service_key, r.accessible from resources r join services s on s.id = r.service_id where r.location_id = ${locationId} order by r.code`;
}

/* ---------------------------------------------------------------- cleaning */
type ChecklistItem = { key: string; label: Record<string, string>; done: boolean };
export async function cleaningTasks(userId: string, locationId: string) {
  return withUser(userId, (tx) => tx<{ id: string; status: string; trigger: string; due_at: Date; checklist: ChecklistItem[]; resource: string | null; resource_id: string | null; resource_status: string | null; notes: string | null }[]>`
    select t.id, t.status, t.trigger, t.due_at, t.checklist, r.name as resource, r.id as resource_id, r.status as resource_status, t.notes
    from cleaning_tasks t left join resources r on r.id = t.resource_id
    where t.location_id = ${locationId} and (t.status in ('pending','in_progress','failed_qc') or t.completed_at > now() - interval '12 hours')
    order by (t.status in ('done','verified')), t.due_at limit 100`);
}

export async function toggleChecklist(actorId: string, taskId: string, key: string) {
  const r = await withUser(actorId, async (tx) => {
    const [t] = await tx<{ checklist: ChecklistItem[]; status: string }[]>`select checklist, status from cleaning_tasks where id = ${taskId} for update`;
    if (!t || ["done", "verified"].includes(t.status)) return null;
    const list = t.checklist.map((c) => (c.key === key ? { ...c, done: !c.done } : c));
    return tx`update cleaning_tasks set checklist = ${tx.json(list as never)}, status = 'in_progress', assigned_to = coalesce(assigned_to, ${actorId}), started_at = coalesce(started_at, now()) where id = ${taskId} returning id`;
  });
  if (!r?.length) throw new AdminError("forbidden");
}

/** Completing a task requires every checklist item; the resource then becomes available again (unless under maintenance). */
export async function completeCleaning(actorId: string, taskId: string, notes: string) {
  const r = await withUser(actorId, async (tx) => {
    const [t] = await tx<{ checklist: ChecklistItem[]; resource_id: string | null; location_id: string }[]>`select checklist, resource_id, location_id from cleaning_tasks where id = ${taskId} and status in ('pending','in_progress','failed_qc') for update`;
    if (!t) throw new AdminError("forbidden");
    if (t.checklist.some((c) => !c.done)) throw new AdminError("checklist_incomplete");
    await tx`update cleaning_tasks set status = 'done', completed_at = now(), assigned_to = coalesce(assigned_to, ${actorId}), notes = ${notes.slice(0, 1000) || null} where id = ${taskId}`;
    if (t.resource_id) await tx`update resources set status = 'available', uses_since_clean = 0 where id = ${t.resource_id} and status in ('cleaning','reserved','occupied')`;
    return t;
  });
  await audit({ actorId, action: "cleaning.complete", entity: "cleaning_task", entityId: taskId, locationId: r.location_id });
}

export async function createManualCleaning(actorId: string, locationId: string, resourceId: string | null) {
  if (!(await hasPerm(actorId, "ops.cleaning", locationId))) throw new AdminError("forbidden");
  if (resourceId) {
    const [r] = await sql`select 1 from resources where id = ${resourceId} and location_id = ${locationId}`;
    if (!r) throw new AdminError("forbidden");
  }
  const { createCleaningTask } = await import("./access");
  await createCleaningTask(locationId, resourceId, "manual", 15);
  await audit({ actorId, action: "ops.cleaning_manual", entity: "resource", entityId: resourceId, locationId });
}

/* ---------------------------------------------------------------- maintenance */
export async function maintenanceData(userId: string, locationId: string) {
  return withUser(userId, async (tx) => ({
    tasks: await tx<{ id: string; kind: string; priority: string; status: string; title: string; description: string | null; resource: string | null; created_at: Date }[]>`
      select t.id, t.kind, t.priority, t.status, t.title, t.description, r.name as resource, t.created_at from maintenance_tasks t left join resources r on r.id = t.resource_id
      where t.location_id = ${locationId} and (t.status not in ('done','cancelled') or t.completed_at > now() - interval '7 days')
      order by (t.status in ('done','cancelled')), case t.priority when 'critical' then 0 when 'high' then 1 when 'normal' then 2 else 3 end, t.created_at`,
    parts: await tx<{ id: string; sku: string; name: string; quantity: number; min_quantity: number }[]>`select id, sku, name, quantity, min_quantity from spare_parts where location_id = ${locationId} order by name`,
    devices: await tx<{ id: string; label: string; kind: string; adapter: string; status: string; last_seen_at: Date | null }[]>`select id, label, kind, adapter, status, last_seen_at from access_devices where location_id = ${locationId} order by label`,
  }));
}

export async function createMaintenance(actorId: string, i: { locationId: string; resourceId: string | null; kind: "preventive" | "corrective"; priority: string; title: string; description: string }) {
  const r = await withUser(actorId, (tx) => tx<{ id: string }[]>`insert into maintenance_tasks (location_id, resource_id, kind, priority, title, description, created_by)
    values (${i.locationId}, ${i.resourceId}, ${i.kind}, ${i.priority}, ${i.title}, ${i.description || null}, ${actorId}) returning id`).catch(() => []);
  if (!r[0]) throw new AdminError("forbidden");
  await audit({ actorId, action: "maintenance.create", entity: "maintenance_task", entityId: r[0].id, locationId: i.locationId });
}

export async function setMaintenanceStatus(actorId: string, taskId: string, status: string) {
  if (!["open", "in_progress", "waiting_parts", "done", "cancelled"].includes(status)) throw new AdminError("invalid");
  const r = await withUser(actorId, (tx) => tx<{ location_id: string }[]>`update maintenance_tasks set status = ${status}, completed_at = case when ${status} in ('done','cancelled') then now() else null end,
    assigned_to = coalesce(assigned_to, ${actorId}) where id = ${taskId} returning location_id`);
  if (!r[0]) throw new AdminError("forbidden");
  await audit({ actorId, action: "maintenance.status", entity: "maintenance_task", entityId: taskId, locationId: r[0].location_id, metadata: { status } });
}

export async function adjustPart(actorId: string, partId: string, delta: number) {
  if (![-1, 1].includes(delta)) throw new AdminError("invalid");
  const r = await withUser(actorId, (tx) => tx<{ id: string; location_id: string | null }[]>`update spare_parts set quantity = greatest(0, quantity + ${delta}) where id = ${partId} returning id, location_id`);
  if (!r.length) throw new AdminError("forbidden");
  await audit({ actorId, action: "ops.spare_part_adjust", entity: "spare_part", entityId: partId, locationId: r[0]!.location_id, metadata: { delta } });
}

/* ---------------------------------------------------------------- incidents & SOS */
export async function incidents(userId: string, locationId: string) {
  return withUser(userId, (tx) => tx<{ id: string; kind: string; severity: string; status: string; description: string | null; resource: string | null; created_at: Date; acknowledged_at: Date | null }[]>`
    select i.id, i.kind, i.severity, i.status, i.description, r.name as resource, i.created_at, i.acknowledged_at
    from incidents i left join resources r on r.id = i.resource_id
    where i.location_id = ${locationId} and (i.status in ('open','acknowledged') or i.resolved_at > now() - interval '24 hours')
    order by (i.status in ('resolved','closed')), case i.severity when 'critical' then 0 when 'high' then 1 when 'normal' then 2 else 3 end, i.created_at desc limit 100`);
}

export async function updateIncident(actorId: string, id: string, action: "acknowledge" | "resolve") {
  const r = await withUser(actorId, (tx) => action === "acknowledge"
    ? tx<{ location_id: string; kind: string; resource_id: string | null }[]>`update incidents set status = 'acknowledged', acknowledged_by = ${actorId}, acknowledged_at = now() where id = ${id} and status = 'open' returning location_id, kind, resource_id`
    : tx<{ location_id: string; kind: string; resource_id: string | null }[]>`update incidents set status = 'resolved', resolved_at = now(), acknowledged_by = coalesce(acknowledged_by, ${actorId}), acknowledged_at = coalesce(acknowledged_at, now()) where id = ${id} and status in ('open','acknowledged') returning location_id, kind, resource_id`);
  const row = r[0];
  if (!row) throw new AdminError("forbidden");
  // After an SOS, the space is never silently re-opened: it goes to cleaning/inspection first.
  if (action === "resolve" && row.kind === "sos" && row.resource_id) await sql`update resources set status = 'cleaning' where id = ${row.resource_id} and status = 'emergency'`;
  await audit({ actorId, action: `incident.${action}`, entity: "incident", entityId: id, locationId: row.location_id, metadata: { kind: row.kind } });
}

/* ---------------------------------------------------------------- kitchen */
export async function kitchenOrders(userId: string, locationId: string) {
  return withUser(userId, (tx) => tx<{ id: string; reference: string; status: string; created_at: Date; pickup_after: Date | null; items: { name: Record<string, string>; quantity: number }[] }[]>`
    select o.id, o.reference, o.status, o.created_at, o.pickup_after,
      coalesce((select json_agg(json_build_object('name', p.name, 'quantity', oi.quantity)) from order_items oi join products p on p.id = oi.product_id where oi.order_id = o.id), '[]') as items
    from orders o where o.location_id = ${locationId} and (o.status in ('paid','preparing','ready') or (o.status = 'collected' and o.created_at > now() - interval '6 hours'))
    order by case o.status when 'paid' then 0 when 'preparing' then 1 when 'ready' then 2 else 3 end, o.created_at`);
}

/* ---------------------------------------------------------------- device simulation console */
export async function simulateReader(actorId: string, deviceId: string, input: { token?: string; pin?: string }) {
  const [d] = await withUser(actorId, (tx) => tx<{ id: string; location_id: string; resource_id: string | null; kind: string; adapter: string; status: string }[]>`
    select id, location_id, resource_id, kind, adapter, status from access_devices where id = ${deviceId} and app.has_perm('access.manage', location_id)`);
  if (!d) throw new AdminError("forbidden");
  if (d.adapter !== "simulation") throw new AdminError("not_simulated"); // real hardware is never driven from the console
  const r = await verifyAccess(d, input);
  await audit({ actorId, action: "access.simulated_scan", entity: "access_device", entityId: deviceId, locationId: d.location_id, metadata: { result: r.result, method: input.pin ? "pin" : "qr" } });
  return r;
}

export async function recentAccessEvents(userId: string, locationId: string) {
  return withUser(userId, (tx) => tx<{ id: string; method: string; result: string; created_at: Date; device: string | null }[]>`
    select e.id::text, e.method, e.result, e.created_at, d.label as device from access_events e left join access_devices d on d.id = e.device_id
    where e.location_id = ${locationId} order by e.created_at desc limit 20`);
}
