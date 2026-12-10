-- RIPOSE — 0006 roles, permissions, Row Level Security

insert into roles (key, label, description) values
 ('customer',          '{"fr":"Client","en":"Customer"}', 'Default role, implicit for every account'),
 ('practitioner',      '{"fr":"Praticien","en":"Practitioner"}', 'Verified health/wellbeing practitioner'),
 ('coach',             '{"fr":"Coach sportif","en":"Coach"}', 'Sport coach or wellness instructor'),
 ('front_desk',        '{"fr":"Agent d''accueil","en":"Front desk agent"}', 'Location reception'),
 ('cleaner',           '{"fr":"Agent de nettoyage","en":"Cleaning agent"}', 'Cleaning missions only'),
 ('security',          '{"fr":"Agent de sécurité","en":"Security agent"}', 'SOS and access supervision'),
 ('technician',        '{"fr":"Technicien","en":"Technician"}', 'Maintenance; no access to customer data'),
 ('location_manager',  '{"fr":"Responsable d''établissement","en":"Location manager"}', 'Manages one location'),
 ('regional_manager',  '{"fr":"Responsable régional","en":"Regional manager"}', 'Manages an organization''s locations'),
 ('partner',           '{"fr":"Partenaire","en":"Partner"}', 'Travel / B2B partner portal'),
 ('franchisee',        '{"fr":"Franchisé","en":"Franchisee"}', 'Franchise organization owner'),
 ('accountant',        '{"fr":"Comptable","en":"Accountant"}', 'Finance read & refunds'),
 ('admin',             '{"fr":"Administrateur","en":"Administrator"}', 'Network administration (no health data)'),
 ('superadmin',        '{"fr":"Superadministrateur","en":"Super administrator"}', 'Founder / platform owner');

insert into permissions (key, description) values
 ('catalog.manage','Create/edit services, resources, prices, products at scope'),
 ('locations.create','Create new locations'),
 ('bookings.read','Read bookings at scope'),
 ('bookings.manage','Check-in / cancel bookings on behalf of customers'),
 ('access.manage','Revoke access grants, read access events, staff override'),
 ('ops.cleaning','Cleaning missions'),
 ('ops.maintenance','Maintenance, devices, spare parts, sensors'),
 ('ops.incidents','Incidents and lost items'),
 ('ops.security','SOS and emergency supervision'),
 ('food.manage','Orders preparation, inventory'),
 ('finance.read','Payments, invoices, revenue'),
 ('finance.refund','Issue refunds'),
 ('analytics.read','Command center KPIs'),
 ('users.manage','Assign roles, manage accounts'),
 ('roles.superadmin','Assign admin/superadmin roles'),
 ('audit.read','Read audit logs'),
 ('practitioners.verify','Verify practitioner and coach qualifications'),
 ('network.manage','Franchises, partners, applications, organizations'),
 ('support.manage','Handle support tickets'),
 ('partner.portal','Partner portal (own organization)'),
 ('practitioner.portal','Practitioner workspace (own data)'),
 ('coach.portal','Coach workspace (own data)');

insert into role_permissions (role_key, permission_key)
select r, p from (values
 ('practitioner','practitioner.portal'),
 ('coach','coach.portal'),
 ('front_desk','bookings.read'),('front_desk','bookings.manage'),('front_desk','access.manage'),('front_desk','ops.incidents'),('front_desk','food.manage'),('front_desk','support.manage'),
 ('cleaner','ops.cleaning'),
 ('security','access.manage'),('security','ops.incidents'),('security','ops.security'),
 ('technician','ops.maintenance'),('technician','ops.incidents'),
 ('accountant','finance.read'),('accountant','finance.refund'),
 ('partner','partner.portal'),
 ('franchisee','catalog.manage'),('franchisee','bookings.read'),('franchisee','finance.read'),('franchisee','analytics.read'),
 ('location_manager','catalog.manage'),('location_manager','bookings.read'),('location_manager','bookings.manage'),('location_manager','access.manage'),
 ('location_manager','ops.cleaning'),('location_manager','ops.maintenance'),('location_manager','ops.incidents'),('location_manager','ops.security'),
 ('location_manager','food.manage'),('location_manager','finance.read'),('location_manager','finance.refund'),('location_manager','analytics.read'),('location_manager','support.manage'),
 ('regional_manager','catalog.manage'),('regional_manager','bookings.read'),('regional_manager','bookings.manage'),('regional_manager','access.manage'),
 ('regional_manager','ops.cleaning'),('regional_manager','ops.maintenance'),('regional_manager','ops.incidents'),('regional_manager','ops.security'),
 ('regional_manager','food.manage'),('regional_manager','finance.read'),('regional_manager','analytics.read'),('regional_manager','support.manage')
) v(r,p);
-- admin & superadmin get everything except superadmin role management for admin
insert into role_permissions (role_key, permission_key)
select 'admin', key from permissions where key not in ('roles.superadmin','partner.portal','practitioner.portal','coach.portal');
insert into role_permissions (role_key, permission_key)
select 'superadmin', key from permissions where key not in ('partner.portal','practitioner.portal','coach.portal');

-- ---------------------------------------------------------------- helpers
-- Does the current user hold permission p for location loc (or globally when loc is null)?
create or replace function app.has_perm(p text, loc uuid default null) returns boolean
language sql stable security definer set search_path = public, app as $$
  select exists (
    select 1
    from role_assignments ra
    join role_permissions rp on rp.role_key = ra.role_key and rp.permission_key = p
    left join locations l on l.id = loc
    where ra.user_id = app.current_user_id()
      and (
        (ra.organization_id is null and ra.location_id is null)                -- global scope
        or (loc is not null and ra.location_id = loc)                           -- location scope
        or (loc is not null and ra.location_id is null and ra.organization_id = l.organization_id) -- org scope
      )
  )
$$;

create or replace function app.has_org_perm(p text, org uuid) returns boolean
language sql stable security definer set search_path = public, app as $$
  select exists (
    select 1 from role_assignments ra
    join role_permissions rp on rp.role_key = ra.role_key and rp.permission_key = p
    where ra.user_id = app.current_user_id()
      and ((ra.organization_id is null and ra.location_id is null) or ra.organization_id = org)
  )
$$;

-- Busy intervals for availability computation, without exposing who booked.
create or replace function app.busy_intervals(res_ids uuid[], from_ts timestamptz, to_ts timestamptz)
returns table (resource_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public, app as $$
  select bi.resource_id, lower(bi.during), upper(bi.during)
  from booking_items bi
  where bi.resource_id = any(res_ids)
    and bi.class_session_id is null
    and bi.status in ('held','active')
    and (bi.status = 'active' or bi.hold_expires_at > now())
    and bi.during && tstzrange(from_ts, to_ts)
  union all
  select a.resource_id, lower(a.during), upper(a.during)
  from availability a
  where a.resource_id = any(res_ids) and a.during && tstzrange(from_ts, to_ts)
$$;

create or replace function app.session_booked(session_ids uuid[])
returns table (class_session_id uuid, booked integer)
language sql stable security definer set search_path = public, app as $$
  select bi.class_session_id, coalesce(sum(bi.quantity),0)::int
  from booking_items bi
  where bi.class_session_id = any(session_ids)
    and bi.status in ('held','active')
    and (bi.status = 'active' or bi.hold_expires_at > now())
  group by bi.class_session_id
$$;

create or replace function app.practitioner_busy(prac uuid, from_ts timestamptz, to_ts timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public, app as $$
  select starts_at, ends_at from appointments
  where practitioner_id = prac and status in ('pending_payment','confirmed')
    and during && tstzrange(from_ts, to_ts)
$$;

-- Aggregated health activity for the command center: counts & revenue only,
-- never patient identity. Commercial admins cannot read `appointments` rows.
create or replace function app.health_activity_summary(from_ts timestamptz, to_ts timestamptz)
returns table (location_id uuid, appointments integer, revenue_cents bigint)
language sql stable security definer set search_path = public, app as $$
  select a.location_id, count(*)::int, coalesce(sum(a.price_cents),0)::bigint
  from appointments a
  where a.status in ('confirmed','completed') and a.starts_at >= from_ts and a.starts_at < to_ts
    and app.has_perm('analytics.read', a.location_id)
  group by a.location_id
$$;

create or replace function app.corp_role(corp uuid) returns text
language sql stable security definer set search_path = public, app as $$
  select role from corporate_members where corporate_account_id = corp and user_id = app.current_user_id() and status = 'active'
$$;
grant execute on function app.corp_role(uuid) to ripose_app;

-- ---------------------------------------------------------------- RLS
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

grant select, insert, update, delete on all tables in schema public to ripose_app;
grant usage, select on all sequences in schema public to ripose_app;
grant execute on all functions in schema app to ripose_app;
-- system-only tables: the app role has no access at all
revoke all on auth_sessions, auth_tokens, rate_limits, webhook_events, email_outbox, audit_logs from ripose_app;
grant select on audit_logs to ripose_app;
grant select, update on auth_sessions to ripose_app;

-- shorthand
create or replace function app.uid() returns uuid language sql stable as $$ select app.current_user_id() $$;

-- identity
create policy users_self on users for select using (id = app.uid() or app.has_perm('users.manage'));
create policy profiles_self on profiles for all using (user_id = app.uid()) with check (user_id = app.uid());
create policy profiles_admin on profiles for select using (app.has_perm('users.manage'));
create policy sessions_self on auth_sessions for select using (user_id = app.uid());
create policy sessions_self_revoke on auth_sessions for update using (user_id = app.uid()) with check (user_id = app.uid());
create policy consent_self on consent_records for select using (user_id = app.uid());
create policy consent_self_ins on consent_records for insert with check (user_id = app.uid());
create policy audit_read on audit_logs for select using (app.has_perm('audit.read'));

-- reference / RBAC
create policy roles_read on roles for select using (true);
create policy perms_read on permissions for select using (true);
create policy role_perms_read on role_permissions for select using (true);
create policy ra_read on role_assignments for select using (user_id = app.uid() or app.has_perm('users.manage'));
create policy orgs_read on organizations for select using (true);
create policy orgs_write on organizations for all using (app.has_perm('network.manage')) with check (app.has_perm('network.manage'));

-- public catalog (read for everyone, write by catalog managers at scope)
create policy loc_read on locations for select using (true);
create policy loc_insert on locations for insert with check (app.has_perm('locations.create'));
create policy loc_update on locations for update using (app.has_perm('catalog.manage', id)) with check (app.has_perm('catalog.manage', id));
create policy svc_read on services for select using (true);
create policy svc_write on services for all using (app.has_perm('catalog.manage')) with check (app.has_perm('catalog.manage'));
create policy ls_read on location_services for select using (true);
create policy ls_write on location_services for all using (app.has_perm('catalog.manage', location_id)) with check (app.has_perm('catalog.manage', location_id));
create policy res_read on resources for select using (true);
create policy res_write on resources for all using (app.has_perm('catalog.manage', location_id) or app.has_perm('ops.maintenance', location_id) or app.has_perm('ops.cleaning', location_id))
  with check (app.has_perm('catalog.manage', location_id) or app.has_perm('ops.maintenance', location_id) or app.has_perm('ops.cleaning', location_id));
create policy cabins_read on cabins for select using (true);
create policy lockers_read on lockers for select using (true);
create policy price_read on price_rules for select using (active);
create policy price_write on price_rules for all using (app.has_perm('catalog.manage', location_id)) with check (app.has_perm('catalog.manage', location_id));
create policy avail_read on availability for select using (true);
create policy avail_write on availability for all using (app.has_perm('catalog.manage', location_id) or app.has_perm('ops.maintenance', location_id))
  with check (app.has_perm('catalog.manage', location_id) or app.has_perm('ops.maintenance', location_id));
create policy sessions_read on class_sessions for select using (true);
create policy sessions_write on class_sessions for all using (app.has_perm('catalog.manage', location_id)) with check (app.has_perm('catalog.manage', location_id));
create policy coaches_read on coaches for select using (verification_status = 'verified' or user_id = app.uid() or app.has_perm('practitioners.verify'));
create policy coaches_self on coaches for update using (user_id = app.uid() or app.has_perm('practitioners.verify')) with check (user_id = app.uid() or app.has_perm('practitioners.verify'));
create policy products_read on products for select using (true);
create policy products_write on products for all using (app.has_perm('catalog.manage')) with check (app.has_perm('catalog.manage'));
create policy inventory_read on inventory for select using (true);
create policy inventory_write on inventory for all using (app.has_perm('food.manage', location_id)) with check (app.has_perm('food.manage', location_id));
create policy plans_read on membership_plans for select using (true);
create policy plans_write on membership_plans for all using (app.has_perm('catalog.manage')) with check (app.has_perm('catalog.manage'));
create policy reviews_read on reviews for select using (status = 'published' or user_id = app.uid());
create policy reviews_ins on reviews for insert with check (user_id = app.uid());
create policy reviews_mod on reviews for update using (app.has_perm('catalog.manage', location_id));
create policy favorites_self on favorites for all using (user_id = app.uid()) with check (user_id = app.uid());

-- devices & sensors: operational staff only (customers interact through server checks)
create policy devices_staff on access_devices for select using (app.has_perm('ops.maintenance', location_id) or app.has_perm('access.manage', location_id));
create policy devices_write on access_devices for update using (app.has_perm('ops.maintenance', location_id));
create policy sensors_staff on sensor_readings for select using (exists (select 1 from access_devices d where d.id = device_id and app.has_perm('ops.maintenance', d.location_id)));

-- bookings & payments
create policy bookings_own on bookings for select using (user_id = app.uid() or app.has_perm('bookings.read', location_id));
create policy bookings_ins on bookings for insert with check (user_id = app.uid());
create policy bookings_upd on bookings for update using (user_id = app.uid() or app.has_perm('bookings.manage', location_id));
create policy items_own on booking_items for select using (exists (select 1 from bookings b where b.id = booking_id and (b.user_id = app.uid() or app.has_perm('bookings.read', b.location_id))));
create policy items_ins on booking_items for insert with check (exists (select 1 from bookings b where b.id = booking_id and b.user_id = app.uid()));
create policy items_upd on booking_items for update using (exists (select 1 from bookings b where b.id = booking_id and (b.user_id = app.uid() or app.has_perm('bookings.manage', b.location_id))));
create policy waitlist_self on waitlist_entries for all using (user_id = app.uid()) with check (user_id = app.uid());
create policy payments_own on payments for select using (user_id = app.uid() or app.has_perm('finance.read'));
create policy refunds_read on refunds for select using (app.has_perm('finance.read') or exists (select 1 from payments p where p.id = payment_id and p.user_id = app.uid()));
create policy invoices_own on invoices for select using (user_id = app.uid() or app.has_perm('finance.read')
  or app.corp_role(corporate_account_id) = 'admin');
create policy wallet_own on wallet_ledger for select using (user_id = app.uid());
create policy promo_admin on promo_codes for all using (app.has_perm('catalog.manage')) with check (app.has_perm('catalog.manage'));

-- access control
create policy grants_own on access_grants for select using (user_id = app.uid() or app.has_perm('access.manage', location_id));
create policy grants_revoke on access_grants for update using (user_id = app.uid() or app.has_perm('access.manage', location_id));
create policy access_events_staff on access_events for select using (app.has_perm('access.manage', location_id));

-- health: patient & practitioner only. NO admin/employer policy on purpose.
create policy prac_read on practitioners for select using (verification_status = 'verified' or user_id = app.uid() or app.has_perm('practitioners.verify'));
create policy prac_upd on practitioners for update using (user_id = app.uid() or app.has_perm('practitioners.verify')) with check (user_id = app.uid() or app.has_perm('practitioners.verify'));
create policy prac_verif on practitioner_verifications for select using (app.has_perm('practitioners.verify') or exists (select 1 from practitioners p where p.id = practitioner_id and p.user_id = app.uid()));
create policy prac_verif_w on practitioner_verifications for all using (app.has_perm('practitioners.verify')) with check (app.has_perm('practitioners.verify'));
create policy prac_avail_read on practitioner_availability for select using (true);
create policy prac_avail_w on practitioner_availability for all
  using (exists (select 1 from practitioners p where p.id = practitioner_id and p.user_id = app.uid()))
  with check (exists (select 1 from practitioners p where p.id = practitioner_id and p.user_id = app.uid()));
create policy appt_patient on appointments for select using (patient_id = app.uid());
create policy appt_prac on appointments for select using (exists (select 1 from practitioners p where p.id = practitioner_id and p.user_id = app.uid()));
create policy appt_ins on appointments for insert with check (patient_id = app.uid());
create policy appt_upd on appointments for update using (patient_id = app.uid() or exists (select 1 from practitioners p where p.id = practitioner_id and p.user_id = app.uid()));

-- sport personal data: owner only
create policy goals_self on fitness_goals for all using (user_id = app.uid()) with check (user_id = app.uid());
create policy workouts_self on workouts for all using (user_id = app.uid()) with check (user_id = app.uid());

-- food
create policy orders_own on orders for select using (user_id = app.uid() or app.has_perm('food.manage', location_id));
create policy orders_ins on orders for insert with check (user_id = app.uid());
create policy orders_upd on orders for update using (app.has_perm('food.manage', location_id) or user_id = app.uid());
create policy order_items_own on order_items for select using (exists (select 1 from orders o where o.id = order_id and (o.user_id = app.uid() or app.has_perm('food.manage', o.location_id))));
create policy order_items_ins on order_items for insert with check (exists (select 1 from orders o where o.id = order_id and o.user_id = app.uid()));

-- operations
create policy cleaning_staff on cleaning_tasks for all using (app.has_perm('ops.cleaning', location_id)) with check (app.has_perm('ops.cleaning', location_id));
create policy maint_staff on maintenance_tasks for all using (app.has_perm('ops.maintenance', location_id)) with check (app.has_perm('ops.maintenance', location_id));
create policy parts_staff on spare_parts for all using (app.has_perm('ops.maintenance', location_id)) with check (app.has_perm('ops.maintenance', location_id));
create policy incidents_read on incidents for select using (reported_by = app.uid() or app.has_perm('ops.incidents', location_id) or app.has_perm('ops.security', location_id));
create policy incidents_ins on incidents for insert with check (reported_by = app.uid() or app.has_perm('ops.incidents', location_id));
create policy incidents_upd on incidents for update using (app.has_perm('ops.incidents', location_id) or app.has_perm('ops.security', location_id));
create policy lost_staff on lost_items for all using (app.has_perm('ops.incidents', location_id)) with check (app.has_perm('ops.incidents', location_id));
create policy tickets_own on support_tickets for select using (user_id = app.uid() or app.has_perm('support.manage', location_id) or app.has_perm('support.manage'));
create policy tickets_ins on support_tickets for insert with check (user_id = app.uid());
create policy tickets_upd on support_tickets for update using (user_id = app.uid() or app.has_perm('support.manage'));
create policy msgs_own on support_messages for select using (exists (select 1 from support_tickets t where t.id = ticket_id and (t.user_id = app.uid() or app.has_perm('support.manage'))));
create policy msgs_ins on support_messages for insert with check (author_id = app.uid() and exists (select 1 from support_tickets t where t.id = ticket_id and (t.user_id = app.uid() or app.has_perm('support.manage'))));

-- commerce
create policy subs_own on subscriptions for select using (user_id = app.uid() or app.has_perm('finance.read')
  or app.corp_role(corporate_account_id) = 'admin');
create policy subs_upd on subscriptions for update using (user_id = app.uid());
create policy subs_usage on subscription_usage for select using (exists (select 1 from subscriptions s where s.id = subscription_id and s.user_id = app.uid()));
create policy loyalty_own on loyalty_accounts for select using (user_id = app.uid());
create policy loyalty_tx_own on loyalty_transactions for select using (user_id = app.uid());
create policy referrals_own on referrals for select using (referrer_id = app.uid());
create policy giftcards_own on gift_cards for select using (purchaser_id = app.uid() or redeemed_by = app.uid());
create policy notif_own on notifications for select using (user_id = app.uid());
create policy notif_read on notifications for update using (user_id = app.uid()) with check (user_id = app.uid());
create policy push_own on push_subscriptions for all using (user_id = app.uid()) with check (user_id = app.uid());

-- corporate (employers never see health data: no policy links them to appointments)
create policy corp_read on corporate_accounts for select using (app.has_perm('finance.read') or app.corp_role(id) is not null);
create policy corp_upd on corporate_accounts for update using (app.corp_role(id) = 'admin');
create policy corp_members_read on corporate_members for select using (user_id = app.uid() or app.corp_role(corporate_account_id) = 'admin');
create policy corp_inv_read on corporate_invitations for select using (app.corp_role(corporate_account_id) = 'admin');

-- network
create policy partners_read on partners for select using (app.has_perm('network.manage') or app.has_org_perm('partner.portal', organization_id));
create policy partners_w on partners for all using (app.has_perm('network.manage')) with check (app.has_perm('network.manage'));
create policy vouchers_read on partner_vouchers for select using (app.has_perm('network.manage') or exists (select 1 from partners p where p.id = partner_id and app.has_org_perm('partner.portal', p.organization_id)));
create policy commissions_read on partner_commissions for select using (app.has_perm('finance.read') or exists (select 1 from partners p where p.id = partner_id and app.has_org_perm('partner.portal', p.organization_id)));
create policy franchises_read on franchises for select using (app.has_perm('network.manage') or app.has_org_perm('analytics.read', organization_id));
create policy franchises_w on franchises for all using (app.has_perm('network.manage')) with check (app.has_perm('network.manage'));
create policy applications_ins on applications for insert with check (true);
create policy applications_read on applications for select using (app.has_perm('network.manage'));
create policy applications_upd on applications for update using (app.has_perm('network.manage'));
create policy costs_rw on cost_entries for all using (app.has_perm('finance.read', location_id)) with check (app.has_perm('finance.read', location_id));
