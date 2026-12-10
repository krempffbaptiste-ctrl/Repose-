-- RIPOSE — 0003 booking engine, payments, invoices, access control

create table coaches ( -- sport coaches and wellness instructors
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete set null,
  field text not null check (field in ('sport','wellness')),
  display_name text not null,
  bio jsonb not null default '{}'::jsonb,
  specialties text[] not null default '{}',
  certifications jsonb not null default '[]'::jsonb, -- [{"name":"...","verified":false}]
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected','suspended')),
  languages text[] not null default '{fr}',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table class_sessions ( -- group classes / workshops with capacity
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  service_id uuid not null references services(id),
  resource_id uuid references resources(id),
  coach_id uuid references coaches(id),
  title jsonb not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity integer not null check (capacity > 0),
  price_cents integer,                 -- null => price_rules
  level text,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled','completed')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index on class_sessions (location_id, starts_at);

create table promo_codes (
  id uuid primary key default gen_random_uuid(),
  code citext not null unique,
  kind text not null check (kind in ('percent','fixed')),
  value integer not null check (value > 0),
  currency char(3) default 'EUR',
  universes text[],
  max_redemptions integer,
  redeemed_count integer not null default 0,
  valid_from timestamptz,
  valid_to timestamptz,
  active boolean not null default true,
  check (kind <> 'percent' or value <= 100)
);

create table corporate_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id),
  name text not null,
  billing_email citext not null,
  vat_number text,
  credit_balance_cents integer not null default 0,
  monthly_budget_cents integer,
  currency char(3) not null default 'EUR',
  status text not null default 'active' check (status in ('active','suspended','closed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create table corporate_members (
  corporate_account_id uuid references corporate_accounts(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  invited_email citext,
  role text not null default 'member' check (role in ('admin','member')),
  status text not null default 'active' check (status in ('invited','active','removed')),
  monthly_allowance_cents integer,
  created_at timestamptz not null default now(),
  primary key (corporate_account_id, user_id)
);
create table corporate_invitations (
  id uuid primary key default gen_random_uuid(),
  corporate_account_id uuid not null references corporate_accounts(id) on delete cascade,
  email citext not null,
  token_hash bytea not null unique,
  invited_by uuid references users(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  user_id uuid references users(id) on delete set null,
  location_id uuid not null references locations(id),
  status text not null default 'pending_payment' check (status in ('pending_payment','confirmed','checked_in','completed','cancelled','expired','no_show')),
  subtotal_cents integer not null default 0,
  discount_cents integer not null default 0,
  tax_cents integer not null default 0,
  total_cents integer not null default 0,
  currency char(3) not null default 'EUR',
  promo_code_id uuid references promo_codes(id),
  corporate_account_id uuid references corporate_accounts(id),
  source text not null default 'web' check (source in ('web','ai','partner','staff','pwa')),
  partner_id uuid,
  group_size integer not null default 1,
  recurrence_group uuid,               -- recurring bookings share this id
  hold_expires_at timestamptz,         -- pending_payment holds are released after this
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now()
);
create index on bookings (user_id, created_at desc);
create index on bookings (location_id, created_at desc);
alter table reviews add constraint reviews_booking_fk foreign key (booking_id) references bookings(id) on delete set null;

create table booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  service_id uuid not null references services(id),
  resource_id uuid references resources(id),
  class_session_id uuid references class_sessions(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  buffer_ends_at timestamptz not null,       -- ends_at + cleaning buffer
  quantity integer not null default 1 check (quantity > 0),
  unit_price_cents integer not null,
  total_cents integer not null,
  tax_rate numeric(5,4) not null default 0.20,
  status text not null default 'held' check (status in ('held','active','cancelled')),
  hold_expires_at timestamptz,
  extended_from uuid references booking_items(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and buffer_ends_at >= ends_at),
  during tstzrange generated always as (tstzrange(starts_at, buffer_ends_at, '[)')) stored,
  -- Transactional guarantee against double booking of an exclusive resource
  -- (cleaning buffer included). Class sessions use capacity locking instead.
  constraint booking_items_no_overlap exclude using gist (resource_id with =, during with &&)
    where (resource_id is not null and class_session_id is null and status in ('held','active'))
);
create index on booking_items (booking_id);
create index on booking_items (class_session_id) where class_session_id is not null;

create table waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  service_id uuid not null references services(id),
  class_session_id uuid references class_sessions(id) on delete cascade,
  practitioner_id uuid,
  desired_start timestamptz,
  desired_end timestamptz,
  status text not null default 'waiting' check (status in ('waiting','notified','converted','cancelled')),
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  booking_id uuid references bookings(id),
  order_id uuid,          -- fk in 0004
  subscription_id uuid,   -- fk in 0005
  purpose text not null check (purpose in ('booking','order','subscription','gift_card','corporate_credit')),
  provider text not null check (provider in ('sandbox','stripe','corporate_credit','wallet_credit','subscription_credit')),
  provider_ref text unique,
  idempotency_key text not null unique,
  amount_cents integer not null check (amount_cents >= 0),
  refunded_cents integer not null default 0,
  currency char(3) not null default 'EUR',
  status text not null default 'requires_payment' check (status in ('requires_payment','processing','succeeded','failed','cancelled','refunded','partially_refunded')),
  failure_reason text,
  created_at timestamptz not null default now(),
  succeeded_at timestamptz
);
create index on payments (user_id);
create index on payments (booking_id);

create table refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references payments(id),
  amount_cents integer not null check (amount_cents > 0),
  reason text not null,
  status text not null default 'pending' check (status in ('pending','succeeded','failed')),
  provider_ref text,
  idempotency_key text not null unique,
  requested_by uuid references users(id),
  created_at timestamptz not null default now()
);

create sequence invoice_seq;
create table invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  user_id uuid references users(id) on delete set null,
  corporate_account_id uuid references corporate_accounts(id),
  payment_id uuid references payments(id),
  kind text not null default 'invoice' check (kind in ('invoice','credit_note')),
  seller jsonb not null,
  buyer jsonb not null,
  lines jsonb not null,
  subtotal_cents integer not null,
  tax_cents integer not null,
  total_cents integer not null,
  currency char(3) not null,
  issued_at timestamptz not null default now()
);
create index on invoices (user_id);

create table wallet_ledger ( -- store credits (avoirs)
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  amount_cents integer not null,
  currency char(3) not null default 'EUR',
  reason text not null,
  ref_type text,
  ref_id uuid,
  created_at timestamptz not null default now()
);
create index on wallet_ledger (user_id);

create table webhook_events (
  id text primary key,            -- provider event id (idempotency)
  provider text not null,
  type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

-- ------------------------------------------------------------ access control
create table access_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  location_id uuid not null references locations(id),
  resource_id uuid references resources(id),
  service_id uuid references services(id),
  booking_item_id uuid references booking_items(id) on delete cascade,
  order_id uuid,
  kind text not null check (kind in ('cabin','toilet','shower','locker_room','locker','workspace','gym','wellness','pickup','consultation_room')),
  nonce bytea not null unique,        -- 128-bit random, embedded in signed QR payload
  pin_hash text,                      -- sha256(pepper || pin), for no-smartphone fallback
  pin_lookup text,                    -- hmac(location, pin) to find candidates without exposing the pin
  valid_from timestamptz not null,
  valid_until timestamptz not null,
  max_uses integer not null default 1 check (max_uses > 0),
  use_count integer not null default 0,
  status text not null default 'active' check (status in ('active','used','revoked','expired')),
  revoked_at timestamptz,
  revoked_by uuid references users(id),
  revoke_reason text,
  issued_via text not null default 'payment' check (issued_via in ('payment','subscription','free_rule','staff','voucher','accessibility')),
  created_at timestamptz not null default now(),
  check (valid_until > valid_from)
);
create index on access_grants (user_id, valid_until desc);
create index on access_grants (pin_lookup) where pin_lookup is not null;

create table access_events (
  id bigserial primary key,
  grant_id uuid references access_grants(id) on delete set null,
  device_id uuid references access_devices(id) on delete set null,
  location_id uuid not null references locations(id),
  resource_id uuid references resources(id),
  method text not null check (method in ('qr','pin','staff_override','emergency_release')),
  result text not null check (result in ('granted','denied_invalid','denied_expired','denied_not_yet_valid','denied_used','denied_revoked','denied_wrong_device','denied_device_disabled','denied_rate_limited')),
  created_at timestamptz not null default now()
);
create index on access_events (location_id, created_at desc);
