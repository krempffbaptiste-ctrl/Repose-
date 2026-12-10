-- RIPOSE — 0005 subscriptions, loyalty, notifications, partners, franchises

create table membership_plans (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name jsonb not null,
  description jsonb not null default '{}'::jsonb,
  audience text not null default 'general' check (audience in ('general','student','sport','business','traveler')),
  price_cents integer not null check (price_cents >= 0),
  currency char(3) not null default 'EUR',
  billing_interval text not null default 'month' check (billing_interval in ('month','year','one_time')),
  monthly_credit_cents integer not null default 0,
  discount_pct integer not null default 0 check (discount_pct between 0 and 100),
  included_access jsonb not null default '{}'::jsonb,  -- {"toilet":{"per_month":30},"shower":{"per_month":4}} — always bounded
  priority_booking boolean not null default false,
  benefits jsonb not null default '[]'::jsonb,         -- i18n bullet list
  is_hypothesis boolean not null default true,         -- commercial hypothesis, not a final offer
  sort_order integer not null default 0,
  active boolean not null default true
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  corporate_account_id uuid references corporate_accounts(id) on delete cascade,
  plan_id uuid not null references membership_plans(id),
  status text not null default 'pending_payment' check (status in ('pending_payment','active','past_due','cancelled','expired')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  credits_remaining_cents integer not null default 0,
  provider text not null default 'sandbox',
  provider_ref text unique,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  check (user_id is not null or corporate_account_id is not null)
);
create unique index subscriptions_one_active_per_user on subscriptions (user_id) where status in ('active','past_due','pending_payment') and user_id is not null;
alter table payments add constraint payments_subscription_fk foreign key (subscription_id) references subscriptions(id);

create table subscription_usage (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references subscriptions(id) on delete cascade,
  access_kind text not null,
  period_start timestamptz not null,
  used_at timestamptz not null default now()
);
create index on subscription_usage (subscription_id, access_kind, period_start);

create table loyalty_accounts (
  user_id uuid primary key references users(id) on delete cascade,
  points_balance integer not null default 0 check (points_balance >= 0),
  lifetime_points integer not null default 0,
  tier text not null default 'essential' check (tier in ('essential','silver','gold','platinum')),
  updated_at timestamptz not null default now()
);
create table loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  points integer not null,
  reason text not null check (reason in ('booking','order','referral','reward_redeemed','adjustment','refund_reversal')),
  ref_id uuid,
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref_id)
);

create table referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references users(id) on delete cascade,
  code citext not null unique,
  referee_id uuid unique references users(id) on delete set null,
  status text not null default 'open' check (status in ('open','signed_up','rewarded')),
  rewarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table gift_cards (
  id uuid primary key default gen_random_uuid(),
  code_hash bytea not null unique,
  code_last4 text not null,
  initial_cents integer not null check (initial_cents > 0),
  balance_cents integer not null check (balance_cents >= 0),
  currency char(3) not null default 'EUR',
  purchaser_id uuid references users(id) on delete set null,
  redeemed_by uuid references users(id) on delete set null,
  status text not null default 'pending_payment' check (status in ('pending_payment','active','redeemed','expired','cancelled')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  category text not null check (category in ('service','marketing')),
  kind text not null,
  title jsonb not null,
  body jsonb not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, created_at desc);

create table email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email citext not null,
  template text not null,
  subject text not null,
  payload jsonb not null default '{}'::jsonb,
  category text not null default 'service' check (category in ('service','marketing')),
  status text not null default 'queued' check (status in ('queued','sent','failed','simulated')),
  provider text,
  provider_ref text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ partners / travel access
create table partners (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id),
  name text not null,
  kind text not null check (kind in ('airport','airline','rail_station','rail_operator','lounge','travel_agency','hotel','transport','other')),
  -- Only 'signed' partners may ever be shown publicly as partners.
  status text not null default 'prospect' check (status in ('prospect','negotiating','signed','inactive')),
  is_demo boolean not null default false,
  commission_pct numeric(5,2) not null default 0,
  api_key_hash text unique,
  allowed_origins text[] not null default '{}',
  contract_signed_at timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'signed' or contract_signed_at is not null)
);
alter table bookings add constraint bookings_partner_fk foreign key (partner_id) references partners(id);

create table partner_vouchers (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  code_hash bytea not null unique,
  reason text not null check (reason in ('delay','connection','compensation','promotion')),
  universes text[] not null default '{sleep,access,food}',
  value_cents integer not null check (value_cents > 0),
  currency char(3) not null default 'EUR',
  valid_until timestamptz not null,
  redeemed_by uuid references users(id),
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

create table partner_commissions (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  booking_id uuid references bookings(id),
  amount_cents integer not null,
  currency char(3) not null default 'EUR',
  status text not null default 'accrued' check (status in ('accrued','invoiced','paid','cancelled')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ franchises
create table franchises (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references organizations(id),
  territory text not null,
  license_number text unique,
  royalty_pct numeric(5,2) not null default 0,
  marketing_fee_pct numeric(5,2) not null default 0,
  status text not null default 'candidate' check (status in ('candidate','signed','active','suspended','terminated')),
  contract_start date,
  contract_end date,
  quality_score numeric(5,2),
  created_at timestamptz not null default now()
);

create table applications ( -- "Ouvrir un RIPOSE" / investors / partners / landlords
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('franchise','investor','landlord','institutional_partner','travel_partner','practitioner','coach')),
  full_name text not null check (length(full_name) <= 120),
  email citext not null,
  company text,
  country text,
  city text,
  message text check (length(message) <= 4000),
  status text not null default 'new' check (status in ('new','reviewing','accepted','rejected')),
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table cost_entries ( -- for operating margin computations
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  period_month date not null,
  category text not null check (category in ('rent','staff','energy','cleaning','maintenance','consumables','other')),
  amount_cents integer not null check (amount_cents >= 0),
  currency char(3) not null default 'EUR',
  created_at timestamptz not null default now()
);
