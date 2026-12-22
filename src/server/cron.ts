import "server-only";
import { sql } from "./db";
import { releaseExpiredHolds } from "./booking";
import { releaseStaleOrders } from "./food";
import { processSubscriptionPeriods } from "./subscriptions";
import { notify } from "./notify";
import { connectTick } from "./connect/space";

/** Periodic maintenance. Every step is idempotent and safe to run concurrently or repeatedly. */
export async function runTick() {
  const out: Record<string, number> = {};
  await releaseExpiredHolds();
  await releaseStaleOrders();
  await processSubscriptionPeriods();
  out.grantsExpired = (await sql`update access_grants set status = 'expired' where status = 'active' and valid_until < now() returning id`).length;
  // bookings whose last item has ended: checked_in → completed, confirmed but never used → no_show
  out.completed = (await sql`update bookings b set status = 'completed' where status = 'checked_in'
    and not exists (select 1 from booking_items bi where bi.booking_id = b.id and bi.status = 'active' and bi.ends_at > now()) returning id`).length;
  out.noShow = (await sql`update bookings b set status = 'no_show' where status = 'confirmed'
    and exists (select 1 from booking_items bi where bi.booking_id = b.id)
    and not exists (select 1 from booking_items bi where bi.booking_id = b.id and bi.status = 'active' and bi.ends_at > now() - interval '15 minutes')
    and not exists (select 1 from access_grants g join booking_items bi on bi.id = g.booking_item_id where bi.booking_id = b.id and g.use_count > 0) returning id`).length;
  // used but never flagged checked_in (e.g. before the check-in rule covered every kind): complete them instead
  out.completed += (await sql`update bookings b set status = 'completed' where status = 'confirmed'
    and exists (select 1 from access_grants g join booking_items bi on bi.id = g.booking_item_id where bi.booking_id = b.id and g.use_count > 0)
    and not exists (select 1 from booking_items bi where bi.booking_id = b.id and bi.status = 'active' and bi.ends_at > now()) returning id`).length;
  // resources freed from cleaning after their buffer when no cleaning task is open
  out.resourcesReleased = (await sql`update resources r set status = 'available' where status = 'cleaning'
    and not exists (select 1 from cleaning_tasks c where c.resource_id = r.id and c.status in ('pending','in_progress','failed_qc'))
    and not exists (select 1 from booking_items bi where bi.resource_id = r.id and bi.status in ('active','held') and bi.ends_at <= now() and bi.buffer_ends_at > now()) returning id`).length;
  // reminders 60 min before start (once per booking)
  const due = await sql<{ id: string; user_id: string }[]>`select b.id, b.user_id from bookings b
    where b.status = 'confirmed' and b.user_id is not null
      and (select min(starts_at) from booking_items bi where bi.booking_id = b.id and bi.status = 'active') between now() and now() + interval '60 minutes'
      and not exists (select 1 from notifications n where n.user_id = b.user_id and n.kind = 'booking_reminder' and n.link = '/account/bookings/' || b.id)`;
  for (const b of due) await notify(b.user_id, { kind: "booking_reminder", title: { fr: "C'est bientôt", en: "Starting soon" }, body: { fr: "Votre réservation commence dans moins d'une heure. Vos codes d'accès sont dans « Mon accès ».", en: "Your booking starts within the hour. Your access codes are in “My access”." }, link: `/account/bookings/${b.id}` });
  out.reminders = due.length;
  Object.assign(out, await connectTick());
  await sql`delete from rate_limits where window_start < now() - interval '1 day'`;
  return out;
}
