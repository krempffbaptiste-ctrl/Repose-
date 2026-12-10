-- Payment and booking integrity (audit fixes).

-- 1. A payment can never be refunded beyond what was paid.
alter table payments add constraint payments_refund_bounds check (refunded_cents >= 0 and refunded_cents <= amount_cents);

-- 2. At most one open checkout per booking / order / subscription (double-click → one provider session).
create unique index payments_one_open_per_booking on payments (booking_id) where status = 'requires_payment' and booking_id is not null;
create unique index payments_one_open_per_order on payments (order_id) where status = 'requires_payment' and order_id is not null;
create unique index payments_one_open_per_subscription on payments (subscription_id) where status = 'requires_payment' and subscription_id is not null;

-- 3. Included subscription accesses are tied to the booking that used them, so they can be given back.
alter table subscription_usage add column booking_id uuid references bookings(id) on delete set null;
create index subscription_usage_booking_idx on subscription_usage (booking_id) where booking_id is not null;

-- 4. Promo codes are reserved when the booking is created (not when it is paid), so max_redemptions
--    cannot be exceeded by concurrent checkouts; the reservation is released if the booking never completes.
alter table bookings add column promo_reserved boolean not null default false;

drop function if exists app.find_promo(text);
create function app.find_promo(c text)
returns table (id uuid, kind text, value integer, universes text[], currency text)
language sql stable security definer set search_path = public, app as $$
  select id, kind, value, universes, currency::text from promo_codes
  where code = c::citext and active
    and (valid_from is null or valid_from <= now()) and (valid_to is null or valid_to > now())
    and (max_redemptions is null or redeemed_count < max_redemptions)
$$;
grant execute on function app.find_promo(text) to ripose_app;

create or replace function app.reserve_promo(pid uuid) returns boolean
language sql security definer set search_path = public, app as $$
  with u as (
    update promo_codes set redeemed_count = redeemed_count + 1
    where id = pid and active and (max_redemptions is null or redeemed_count < max_redemptions)
    returning 1
  ) select exists (select 1 from u)
$$;
grant execute on function app.reserve_promo(uuid) to ripose_app;

-- 5. Instant-access resources (shared WC, showers area…) have a capacity: serialize and count concurrent use.
create or replace function app.resource_load(rid uuid, s timestamptz, e timestamptz) returns integer
language plpgsql security definer set search_path = public, app as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(rid::text, 0));
  select coalesce(sum(quantity), 0) into n from booking_items
  where resource_id = rid and status in ('held', 'active') and tstzrange(starts_at, ends_at) && tstzrange(s, e);
  return n;
end $$;
grant execute on function app.resource_load(uuid, timestamptz, timestamptz) to ripose_app;

-- 6. Expired holds also give back their promo reservation and included subscription accesses.
create or replace function app.release_expired_holds() returns integer
language plpgsql security definer set search_path = public, app as $$
declare n integer; e record;
begin
  for e in
    update booking_items set status = 'cancelled'
    where status = 'held' and hold_expires_at < now()
    returning id, extended_from
  loop
    if e.extended_from is not null then
      begin
        update booking_items p set buffer_ends_at = p.ends_at + make_interval(mins => coalesce(r.cleaning_buffer_min, s.cleaning_buffer_min))
        from resources r, services s
        where p.id = e.extended_from and r.id = p.resource_id and s.id = p.service_id and p.status = 'active';
      exception when exclusion_violation then
        null; -- slot rebooked meanwhile: keep the shortened buffer
      end;
    end if;
  end loop;
  with x as (
    update bookings b set status = 'expired'
    where b.status = 'pending_payment' and b.hold_expires_at < now()
    returning b.id, b.promo_code_id, b.promo_reserved
  ), p as (
    update promo_codes pc set redeemed_count = greatest(0, pc.redeemed_count - r.n)
    from (select promo_code_id, count(*)::int as n from x where promo_reserved and promo_code_id is not null group by 1) r
    where pc.id = r.promo_code_id
    returning 1
  ), q as (
    update bookings b set promo_reserved = false from x where b.id = x.id and x.promo_reserved returning 1
  ), u as (
    delete from subscription_usage su using x where su.booking_id = x.id returning 1
  ), c as (
    update payments pay set status = 'cancelled' from x where pay.booking_id = x.id and pay.status = 'requires_payment' returning 1
  )
  select count(*) into n from x;
  return n;
end $$;
