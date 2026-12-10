import "server-only";
import { withUser } from "./db";

export type GrantView = { id: string; kind: string; status: string; valid_from: Date; valid_until: Date; use_count: number; max_uses: number; location_name: string; timezone: string; resource_name: string | null; booking_id: string | null; booking_item_id: string | null; order_id: string | null };

export async function myGrants(userId: string) {
  return withUser(userId, (tx) => tx<GrantView[]>`
    select g.id, g.kind, case when g.status = 'active' and g.valid_until < now() then 'expired' else g.status end as status,
      g.valid_from, g.valid_until, g.use_count, g.max_uses, l.name as location_name, l.timezone, r.name as resource_name,
      bi.booking_id, g.booking_item_id, g.order_id
    from access_grants g join locations l on l.id = g.location_id left join resources r on r.id = g.resource_id
    left join booking_items bi on bi.id = g.booking_item_id
    where g.user_id = ${userId} and g.valid_until > now() - interval '3 days'
    order by (g.status = 'active' and g.valid_until > now()) desc, g.valid_from asc limit 50`);
}
