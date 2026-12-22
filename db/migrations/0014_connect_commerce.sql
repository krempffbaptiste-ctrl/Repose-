-- RIPOSE CONNECT — B2B commerce for RIPOSE COCOON equipment:
-- catalogue, options, quotes, orders, deliveries, rental contracts, installed cocoons, service requests.
--
-- Honesty is enforced by the schema, not only by the UI:
--   * a product cannot be orderable unless it is commercially available, its price is confirmed and its real stock is known;
--   * a connect payment can only go through a real provider (never the sandbox), so no payment is ever simulated.

-- ------------------------------------------------------------------ settings (single row)
create table connect_settings (
  id boolean primary key default true check (id),
  direct_orders_enabled boolean not null default false,
  terms_validated boolean not null default false,          -- general terms of sale validated by counsel
  large_order_threshold integer not null default 5 check (large_order_threshold > 0), -- from this quantity: quote only
  quote_validity_days integer not null default 30 check (quote_validity_days between 1 and 365),
  vat_rate numeric(5,4) not null default 0.2000 check (vat_rate >= 0 and vat_rate < 1),
  seller_name text, seller_address text, seller_registration text, seller_vat_number text, -- empty until the company is registered
  updated_at timestamptz not null default now(),
  constraint direct_orders_need_terms check (not direct_orders_enabled or terms_validated)
);
insert into connect_settings default values;

-- ------------------------------------------------------------------ catalogue
create table connect_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  name text not null,
  tagline jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  status text not null default 'concept' check (status in ('concept','prototype','available','discontinued')),
  published boolean not null default false,
  purchase_price_cents integer check (purchase_price_cents >= 0),
  rental_price_cents integer check (rental_price_cents >= 0), -- per month
  currency char(3) not null default 'EUR',
  price_indicative boolean not null default true,
  orderable boolean not null default false,
  stock_quantity integer check (stock_quantity >= 0),        -- null = not tracked / not communicated
  features jsonb not null default '[]'::jsonb,               -- [{fr, en, state: planned|to_validate|confirmed}]
  comparison jsonb not null default '{}'::jsonb,             -- {privacy: {fr, en}, ...}
  images jsonb not null default '[]'::jsonb,                 -- [{src, alt: {fr, en}}]
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orderable_is_real check (not orderable or (status = 'available' and not price_indicative and purchase_price_cents is not null and stock_quantity is not null))
);

create table connect_options (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9_]{2,60}$'),
  name jsonb not null,
  description jsonb not null default '{}'::jsonb,
  purchase_price_cents integer check (purchase_price_cents >= 0), -- null = priced in the quote
  rental_price_cents integer check (rental_price_cents >= 0),
  published boolean not null default true,
  sort_order integer not null default 100
);
create table connect_product_options (
  product_id uuid not null references connect_products(id) on delete cascade,
  option_id uuid not null references connect_options(id) on delete cascade,
  primary key (product_id, option_id)
);

-- Delivery is estimated only when real carrier rates are configured here (empty by default).
create table connect_shipping_rates (
  id uuid primary key default gen_random_uuid(),
  carrier text not null,
  country_code char(2) not null default 'FR',
  postal_prefix text not null default '' check (postal_prefix ~ '^[0-9A-Z]{0,6}$'),
  base_cents integer not null check (base_cents >= 0),
  per_unit_cents integer not null check (per_unit_cents >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ establishments
create table connect_customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  segment text not null default 'company' check (segment in ('company','university','public','health','mobility','other')),
  vat_number text,
  phone text,
  billing jsonb not null default '{}'::jsonb,   -- {line1, line2, postalCode, city, country}
  delivery jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table connect_members (
  customer_id uuid not null references connect_customers(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','manager','member')),
  created_at timestamptz not null default now(),
  primary key (customer_id, user_id)
);
create index on connect_members (user_id);
create table connect_invitations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references connect_customers(id) on delete cascade,
  email citext not null,
  role text not null check (role in ('manager','member')),
  token_hash bytea not null unique,
  invited_by uuid references users(id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ requests & quotes
create sequence connect_ref_seq;
create table connect_quotes (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  kind text not null default 'quote' check (kind in ('quote','callback','demo','contact')),
  status text not null default 'new' check (status in ('new','in_review','sent','accepted','declined','expired','cancelled','closed')),
  acquisition text check (acquisition in ('purchase','rental')),
  customer_id uuid references connect_customers(id) on delete set null,
  user_id uuid references users(id) on delete set null,
  establishment text not null,
  segment text not null default 'company' check (segment in ('company','university','public','health','mobility','other')),
  contact_name text not null,
  email citext not null,
  phone text,
  vat_number text,
  billing jsonb not null default '{}'::jsonb,
  delivery jsonb not null default '{}'::jsonb,   -- {type, line1, …, floor, access, elevator, parking, receptionContact, slots, installation}
  customization text,
  message text,
  currency char(3) not null default 'EUR',
  vat_rate numeric(5,4) not null default 0.2000,
  subtotal_cents integer not null default 0,      -- excl. VAT; per month for rentals
  shipping_cents integer,                         -- null = to be quoted
  has_unpriced boolean not null default false,
  indicative boolean not null default true,
  valid_until date,
  sent_at timestamptz,
  decided_at timestamptz,
  seller_message text,
  token_hash bytea not null unique,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on connect_quotes (customer_id);
create index on connect_quotes (status, created_at desc);
create table connect_quote_lines (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references connect_quotes(id) on delete cascade,
  product_id uuid references connect_products(id),
  option_id uuid references connect_options(id),
  label text not null,
  quantity integer not null check (quantity between 1 and 1000),
  unit_cents integer check (unit_cents >= 0),     -- null = to be priced
  position integer not null default 0
);
create index on connect_quote_lines (quote_id);

-- ------------------------------------------------------------------ orders & deliveries
create table connect_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references connect_customers(id),
  user_id uuid references users(id) on delete set null,
  quote_id uuid unique references connect_quotes(id),
  acquisition text not null check (acquisition in ('purchase','rental')),
  status text not null check (status in ('pending_payment','confirmed','in_preparation','shipped','delivered','installed','cancelled')),
  payment_method text not null check (payment_method in ('card','bank_transfer')),
  payment_status text not null default 'awaiting' check (payment_status in ('awaiting','paid','refunded')),
  contact_name text not null,
  email citext not null,
  phone text,
  vat_number text,
  billing jsonb not null,
  delivery jsonb not null,
  currency char(3) not null default 'EUR',
  vat_rate numeric(5,4) not null,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  tax_cents integer not null check (tax_cents >= 0),
  total_cents integer not null check (total_cents = subtotal_cents + shipping_cents + tax_cents),
  carrier text,
  tracking_number text,
  planned_delivery date,           -- only ever set by the team; never estimated automatically
  stock_held boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on connect_orders (customer_id, created_at desc);
create table connect_order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references connect_orders(id) on delete cascade,
  product_id uuid references connect_products(id),
  option_id uuid references connect_options(id),
  label text not null,
  quantity integer not null check (quantity > 0),
  unit_cents integer not null check (unit_cents >= 0),
  position integer not null default 0
);
create index on connect_order_lines (order_id);
create table connect_order_events (
  id bigserial primary key,
  order_id uuid not null references connect_orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);
create index on connect_order_events (order_id, created_at);

create table connect_contracts (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references connect_customers(id),
  order_id uuid references connect_orders(id),
  status text not null default 'draft' check (status in ('draft','active','ended','terminated')),
  monthly_cents integer not null check (monthly_cents >= 0), -- excl. VAT
  currency char(3) not null default 'EUR',
  starts_on date,
  ends_on date,
  terms text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on > starts_on),
  check (status <> 'active' or starts_on is not null)
);
create index on connect_contracts (customer_id);

-- ------------------------------------------------------------------ installed cocoons
create table connect_units (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references connect_customers(id) on delete cascade,
  product_id uuid not null references connect_products(id),
  order_id uuid references connect_orders(id),
  label text not null,
  serial_number text unique,
  site text not null default '',
  room text not null default '',
  status text not null default 'in_service' check (status in ('in_service','cleaning','maintenance','retired')),
  timezone text not null default 'Europe/Paris',
  last_cleaned_at timestamptz,
  installed_on date,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on connect_units (customer_id);
create table connect_cleanings (
  id bigserial primary key,
  unit_id uuid not null references connect_units(id) on delete cascade,
  note text,
  cleaned_at timestamptz not null default now()
  -- deliberately no "cleaned by": this is an equipment log, not staff monitoring
);
create index on connect_cleanings (unit_id, cleaned_at desc);
create table connect_reservations (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references connect_units(id) on delete cascade,
  user_id uuid references users(id) on delete cascade, -- erased by cron 35 days after the slot
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'booked' check (status in ('booked','cancelled')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at <= starts_at + interval '2 hours'),
  constraint connect_reservations_no_overlap exclude using gist (unit_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'booked')
);
create index on connect_reservations (user_id);

create table connect_service_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references connect_customers(id) on delete cascade,
  unit_id uuid references connect_units(id) on delete set null,
  user_id uuid references users(id) on delete set null,
  category text not null check (category in ('breakdown','wear','cleaning','safety','question')),
  description text not null,
  status text not null default 'open' check (status in ('open','scheduled','in_progress','resolved','closed')),
  scheduled_for date,
  reply text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on connect_service_requests (customer_id, created_at desc);

-- ------------------------------------------------------------------ payments & invoices (shared ledger, one numbering)
alter table payments add column connect_order_id uuid references connect_orders(id);
alter table payments drop constraint payments_purpose_check;
alter table payments add constraint payments_purpose_check check (purpose in ('booking','order','subscription','gift_card','corporate_credit','connect_order'));
alter table payments add constraint connect_payments_are_real check (purpose <> 'connect_order' or (provider = 'stripe' and connect_order_id is not null));
create unique index payments_one_open_per_connect_order on payments (connect_order_id) where status = 'requires_payment' and connect_order_id is not null;
alter table invoices add column connect_order_id uuid references connect_orders(id);
create index on invoices (connect_order_id) where connect_order_id is not null;

-- ------------------------------------------------------------------ permission
insert into permissions (key, description) values ('connect.manage', 'RIPOSE CONNECT: catalogue, prices, stock, quotes, orders, customers, contracts, service');
insert into role_permissions (role_key, permission_key) values ('admin', 'connect.manage'), ('superadmin', 'connect.manage');

-- ------------------------------------------------------------------ helpers
create or replace function app.connect_role(cust uuid) returns text
language sql stable security definer set search_path = public, app as $$
  select role from connect_members where customer_id = cust and user_id = app.current_user_id()
$$;
create or replace function app.connect_is_buyer(cust uuid) returns boolean
language sql stable security definer set search_path = public, app as $$
  select coalesce(app.connect_role(cust) in ('owner','manager'), false)
$$;
create or replace function app.connect_unit_customer(u uuid) returns uuid
language sql stable security definer set search_path = public, app as $$
  select customer_id from connect_units where id = u
$$;

-- Busy slots of the caller's own establishment, WITHOUT who booked them.
create or replace function app.connect_busy(cust uuid, from_ts timestamptz, to_ts timestamptz)
returns table (unit_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public, app as $$
  select r.unit_id, r.starts_at, r.ends_at from connect_reservations r join connect_units u on u.id = r.unit_id
  where u.customer_id = cust and app.connect_role(cust) is not null
    and r.status = 'booked' and r.starts_at < to_ts and r.ends_at > from_ts
$$;

-- Aggregated use over the last 28 days. Any group with fewer than 5 distinct people is suppressed.
create or replace function app.connect_usage(cust uuid)
returns table (bucket text, reservations integer)
language sql stable security definer set search_path = public, app as $$
  with r as (
    select r.user_id, extract(hour from r.starts_at at time zone u.timezone) as h
    from connect_reservations r join connect_units u on u.id = r.unit_id
    where u.customer_id = cust and app.connect_is_buyer(cust) and r.status = 'booked'
      and r.starts_at >= now() - interval '28 days' and r.starts_at < now()
  ), g as (
    select case when h < 12 then 'morning' when h < 14 then 'midday' when h < 18 then 'afternoon' else 'evening' end as bucket, user_id from r
  )
  select bucket, count(*)::int from g group by bucket having count(distinct user_id) >= 5
$$;

-- Users authorised on an establishment (visible to its owner/managers only).
create or replace function app.connect_team(cust uuid)
returns table (user_id uuid, email text, display_name text, role text, created_at timestamptz)
language sql stable security definer set search_path = public, app as $$
  select m.user_id, u.email::text, p.display_name, m.role, m.created_at
  from connect_members m join users u on u.id = m.user_id left join profiles p on p.user_id = u.id
  where m.customer_id = cust and (app.connect_is_buyer(cust) or app.has_perm('connect.manage'))
  order by m.created_at
$$;

-- ------------------------------------------------------------------ Row Level Security
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename like 'connect\_%' loop
    execute format('alter table %I enable row level security', t);
    execute format('grant select, insert, update, delete on %I to ripose_app', t);
    execute format('create policy %I on %I for all using (app.has_perm(''connect.manage'')) with check (app.has_perm(''connect.manage''))', t || '_admin', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to ripose_app;
grant execute on all functions in schema app to ripose_app;
revoke all on connect_invitations from ripose_app;

create policy connect_settings_read on connect_settings for select using (true);
create policy connect_products_read on connect_products for select using (published);
create policy connect_options_read on connect_options for select using (published);
create policy connect_product_options_read on connect_product_options for select using (true);
create policy connect_shipping_read on connect_shipping_rates for select using (active);

create policy connect_customers_read on connect_customers for select using (app.connect_role(id) is not null);
create policy connect_customers_upd on connect_customers for update using (app.connect_is_buyer(id)) with check (app.connect_is_buyer(id));
create policy connect_members_read on connect_members for select using (user_id = app.uid() or app.connect_is_buyer(customer_id));

create policy connect_quotes_read on connect_quotes for select using (user_id = app.uid() or app.connect_is_buyer(customer_id));
create policy connect_quote_lines_read on connect_quote_lines for select using (exists (select 1 from connect_quotes q where q.id = quote_id));
create policy connect_orders_read on connect_orders for select using (app.connect_is_buyer(customer_id));
create policy connect_order_lines_read on connect_order_lines for select using (exists (select 1 from connect_orders o where o.id = order_id));
create policy connect_order_events_read on connect_order_events for select using (exists (select 1 from connect_orders o where o.id = order_id));
create policy connect_contracts_read on connect_contracts for select using (app.connect_is_buyer(customer_id));
create policy invoices_connect on invoices for select using (connect_order_id is not null and exists (select 1 from connect_orders o where o.id = connect_order_id));

create policy connect_units_read on connect_units for select using (app.connect_role(customer_id) is not null);
create policy connect_cleanings_read on connect_cleanings for select using (app.connect_role(app.connect_unit_customer(unit_id)) is not null);
create policy connect_cleanings_ins on connect_cleanings for insert with check (app.connect_is_buyer(app.connect_unit_customer(unit_id)));
-- Reservations: only the person who booked. Not the establishment, not RIPOSE staff.
drop policy connect_reservations_admin on connect_reservations;
create policy connect_reservations_own on connect_reservations for select using (user_id = app.uid());
create policy connect_reservations_ins on connect_reservations for insert with check (user_id = app.uid() and app.connect_role(app.connect_unit_customer(unit_id)) is not null);
create policy connect_reservations_upd on connect_reservations for update using (user_id = app.uid()) with check (user_id = app.uid());

create policy connect_service_read on connect_service_requests for select using (user_id = app.uid() or app.connect_is_buyer(customer_id));
create policy connect_service_ins on connect_service_requests for insert with check (user_id = app.uid() and app.connect_role(customer_id) is not null and status = 'open' and (unit_id is null or app.connect_unit_customer(unit_id) = customer_id));

-- ------------------------------------------------------------------ initial catalogue (commercial hypotheses, nothing orderable)
insert into connect_products (slug, name, tagline, description, status, published, purchase_price_cents, rental_price_cents, sort_order, features, comparison, images) values
('ripose-cocoon-essential', 'RIPOSE COCOON ESSENTIAL',
 '{"fr":"L''essentiel du repos, partout où l''on travaille.","en":"The essentials of rest, wherever people work."}',
 '{"fr":"Un fauteuil inclinable avec repose-jambes, protégé par un écran enveloppant. Pensé pour les espaces ouverts, les salles de pause et les petites surfaces.","en":"A reclining chair with leg rest, sheltered by a wrap-around screen. Designed for open spaces, break rooms and small areas."}',
 'concept', true, 159000, 6900, 10,
 '[{"fr":"Fauteuil ergonomique inclinable","en":"Ergonomic reclining chair","state":"planned"},{"fr":"Repose-jambes","en":"Leg rest","state":"planned"},{"fr":"Protection visuelle","en":"Visual screening","state":"planned"},{"fr":"Revêtement nettoyable","en":"Cleanable upholstery","state":"planned"},{"fr":"Conception modulaire","en":"Modular design","state":"planned"},{"fr":"Port USB-C","en":"USB-C port","state":"to_validate"},{"fr":"Maintenance simplifiée","en":"Simplified maintenance","state":"planned"}]',
 '{"use":{"fr":"Salles de pause, open spaces","en":"Break rooms, open spaces"},"privacy":{"fr":"Écran périphérique ouvert","en":"Open wrap-around screen"},"light":{"fr":"—","en":"—"},"audio":{"fr":"—","en":"—"},"connected":{"fr":"—","en":"—"},"custom":{"fr":"Coloris","en":"Colours"},"support":{"fr":"Standard","en":"Standard"}}',
 '[{"src":"/connect/essential-studio.webp","alt":{"fr":"Rendu 3D de concept : fauteuil inclinable bleu marine entouré d''un écran bleu clair et écru","en":"3D concept rendering: navy reclining chair surrounded by a light blue and off-white screen"}},{"src":"/connect/essential-room.webp","alt":{"fr":"Rendu 3D de concept : COCOON ESSENTIAL dans un espace de pause","en":"3D concept rendering: COCOON ESSENTIAL in a break area"}},{"src":"/connect/essential-detail.webp","alt":{"fr":"Rendu 3D de concept : détail de l''assise et de la tablette en bois","en":"3D concept rendering: close-up of the seat and wooden tablet"}}]'),
('ripose-cocoon-signature', 'RIPOSE COCOON SIGNATURE',
 '{"fr":"Une canopée enveloppante, le calme à portée de main.","en":"An enveloping canopy, with calm within reach."}',
 '{"fr":"Une coque galbée isole visuellement de l''environnement. Lumière d''ambiance réglable, sons de relaxation et finitions premium pour les lieux qui soignent l''accueil.","en":"A curved shell visually isolates you from the surroundings. Adjustable ambient light, relaxation audio and premium finishes for places that care about hospitality."}',
 'concept', true, 229000, 9900, 20,
 '[{"fr":"Canopée enveloppante","en":"Enveloping canopy","state":"planned"},{"fr":"Inclinaison ergonomique","en":"Ergonomic recline","state":"planned"},{"fr":"Éclairage personnalisé","en":"Personalised lighting","state":"planned"},{"fr":"Audio de relaxation","en":"Relaxation audio","state":"planned"},{"fr":"Réservation numérique","en":"Digital booking","state":"planned"},{"fr":"Finitions premium","en":"Premium finishes","state":"planned"}]',
 '{"use":{"fr":"Lounges, campus, halls","en":"Lounges, campuses, lobbies"},"privacy":{"fr":"Canopée enveloppante","en":"Enveloping canopy"},"light":{"fr":"Éclairage réglable","en":"Adjustable lighting"},"audio":{"fr":"Audio de relaxation","en":"Relaxation audio"},"connected":{"fr":"Réservation numérique","en":"Digital booking"},"custom":{"fr":"Coloris et finitions premium","en":"Colours and premium finishes"},"support":{"fr":"Standard","en":"Standard"}}',
 '[{"src":"/connect/signature-studio.webp","alt":{"fr":"Rendu 3D de concept : fauteuil écru dans une coque ovoïde blanche à intérieur bleu marine","en":"3D concept rendering: off-white chair inside a white egg-shaped shell with a navy interior"}},{"src":"/connect/signature-room.webp","alt":{"fr":"Rendu 3D de concept : COCOON SIGNATURE dans un salon d''entreprise","en":"3D concept rendering: COCOON SIGNATURE in a company lounge"}},{"src":"/connect/signature-detail.webp","alt":{"fr":"Rendu 3D de concept : détail de l''assise et de l''éclairage intégré","en":"3D concept rendering: close-up of the seat and built-in lighting"}}]'),
('ripose-cocoon-pro', 'RIPOSE COCOON PRO',
 '{"fr":"L''espace de repos complet, piloté et suivi.","en":"The complete rest space, managed and monitored."}',
 '{"fr":"Un volume intime avec toit et écran coulissant, conçu pour un usage intensif et une gestion multi-sites : tableau de bord, suivi de maintenance et assistance prioritaire.","en":"An intimate volume with roof and sliding screen, designed for intensive use and multi-site management: dashboard, maintenance tracking and priority support."}',
 'concept', true, 299000, 12900, 30,
 '[{"fr":"Intimité renforcée","en":"Enhanced privacy","state":"planned"},{"fr":"Gestion connectée","en":"Connected management","state":"planned"},{"fr":"Tableau de bord","en":"Dashboard","state":"planned"},{"fr":"Suivi de maintenance","en":"Maintenance tracking","state":"planned"},{"fr":"Personnalisation professionnelle","en":"Professional customisation","state":"planned"},{"fr":"Assistance prioritaire","en":"Priority support","state":"planned"}]',
 '{"use":{"fr":"Sites à forte fréquentation, multi-sites","en":"High-traffic and multi-site venues"},"privacy":{"fr":"Volume fermé par écran coulissant","en":"Enclosure with sliding screen"},"light":{"fr":"Éclairage réglable","en":"Adjustable lighting"},"audio":{"fr":"À préciser","en":"To be specified"},"connected":{"fr":"Gestion connectée et tableau de bord","en":"Connected management and dashboard"},"custom":{"fr":"Personnalisation professionnelle","en":"Professional customisation"},"support":{"fr":"Prioritaire","en":"Priority"}}',
 '[{"src":"/connect/pro-studio.webp","alt":{"fr":"Rendu 3D de concept : cocon fermé avec toit, écran coulissant en bois et écran de contrôle","en":"3D concept rendering: enclosed cocoon with roof, sliding wooden screen and control display"}},{"src":"/connect/pro-room.webp","alt":{"fr":"Rendu 3D de concept : COCOON PRO dans un espace d''accueil","en":"3D concept rendering: COCOON PRO in a reception area"}},{"src":"/connect/pro-detail.webp","alt":{"fr":"Rendu 3D de concept : intérieur du cocon et fauteuil incliné","en":"3D concept rendering: cocoon interior and reclined chair"}}]');

insert into connect_options (key, name, description, sort_order) values
('logo', '{"fr":"Marquage à votre logo","en":"Your logo"}', '{"fr":"Logo de l''établissement sur la structure.","en":"Establishment logo on the structure."}', 10),
('custom_colour', '{"fr":"Coloris personnalisé","en":"Custom colour"}', '{"fr":"Teintes accordées à votre identité.","en":"Shades matched to your identity."}', 20),
('usb_c', '{"fr":"Port USB-C","en":"USB-C port"}', '{"fr":"Sous réserve de validation technique.","en":"Subject to technical validation."}', 30),
('hygiene_kit', '{"fr":"Kit d''hygiène","en":"Hygiene kit"}', '{"fr":"Protections d''assise et produits d''entretien adaptés.","en":"Seat covers and suitable cleaning products."}', 40),
('maintenance_plan', '{"fr":"Contrat de maintenance","en":"Maintenance plan"}', '{"fr":"Visites et interventions définies au contrat.","en":"Visits and interventions defined in the contract."}', 50),
('installation', '{"fr":"Livraison avec installation","en":"Delivery with installation"}', '{"fr":"Mise en place dans vos locaux, sur devis.","en":"Set-up on your premises, quoted separately."}', 60);
insert into connect_product_options (product_id, option_id)
select p.id, o.id from connect_products p cross join connect_options o where not (o.key = 'usb_c' and p.slug <> 'ripose-cocoon-essential');
