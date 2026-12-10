-- RIPOSE — 0007 booking helper functions

-- Release expired payment holds (and restore buffers shortened by a lapsed extension).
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
  update bookings b set status = 'expired'
  where b.status = 'pending_payment' and b.hold_expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- Serialize capacity bookings for a class session.
create or replace function app.lock_session(sid uuid) returns void
language sql security definer set search_path = public, app as $$
  select 1 from class_sessions where id = sid for update
$$;

-- Lookup a promo code without granting read access to the whole table.
create or replace function app.find_promo(c text)
returns table (id uuid, kind text, value integer, universes text[])
language sql stable security definer set search_path = public, app as $$
  select id, kind, value, universes from promo_codes
  where code = c::citext and active
    and (valid_from is null or valid_from <= now()) and (valid_to is null or valid_to > now())
    and (max_redemptions is null or redeemed_count < max_redemptions)
$$;

-- Active subscription benefits for the current user.
create or replace function app.my_membership()
returns table (subscription_id uuid, plan_key text, discount_pct integer, included_access jsonb, credits_remaining_cents integer, period_start timestamptz, priority_booking boolean)
language sql stable security definer set search_path = public, app as $$
  select s.id, p.key, p.discount_pct, p.included_access, s.credits_remaining_cents, s.current_period_start, p.priority_booking
  from subscriptions s join membership_plans p on p.id = s.plan_id
  where s.user_id = app.current_user_id() and s.status = 'active' and s.current_period_end > now()
  limit 1
$$;

grant execute on all functions in schema app to ripose_app;
