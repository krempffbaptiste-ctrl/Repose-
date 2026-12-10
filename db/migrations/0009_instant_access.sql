-- RIPOSE — 0009 instant-access items (toilets, locker rooms) share a resource and are not exclusive
alter table booking_items add column exclusive boolean not null default true;
alter table booking_items drop constraint booking_items_no_overlap;
alter table booking_items add constraint booking_items_no_overlap exclude using gist (resource_id with =, during with &&)
  where (resource_id is not null and class_session_id is null and exclusive and status in ('held','active'));
create or replace function app.busy_intervals(res_ids uuid[], from_ts timestamptz, to_ts timestamptz)
returns table (resource_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public, app as $$
  select bi.resource_id, lower(bi.during), upper(bi.during)
  from booking_items bi
  where bi.resource_id = any(res_ids) and bi.class_session_id is null and bi.exclusive
    and bi.status in ('held','active') and (bi.status = 'active' or bi.hold_expires_at > now())
    and bi.during && tstzrange(from_ts, to_ts)
  union all
  select a.resource_id, lower(a.during), upper(a.during)
  from availability a
  where a.resource_id = any(res_ids) and a.during && tstzrange(from_ts, to_ts)
$$;
