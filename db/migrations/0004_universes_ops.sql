-- RIPOSE — 0004 health (scheduling only), sport, food, operations, support

-- ------------------------------------------------------------ HEALTH (no medical record)
create table practitioners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete set null,
  profession text not null check (profession in ('psychomotor_therapist','physiotherapist','psychologist','occupational_therapist','dietitian','adapted_physical_activity','physician','other_verified')),
  display_name text not null,
  bio jsonb not null default '{}'::jsonb,
  languages text[] not null default '{fr}',
  location_id uuid references locations(id),
  fee_cents integer not null check (fee_cents >= 0),
  currency char(3) not null default 'EUR',
  consultation_min integer not null default 45,
  billing_status text not null default 'independent' check (billing_status in ('independent','employee','company')),
  teleconsultation_enabled boolean not null default false,  -- stays false until a compliant provider is integrated
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected','suspended')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table practitioner_verifications (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references practitioners(id) on delete cascade,
  document_kind text not null check (document_kind in ('diploma','professional_registry','insurance','identity')),
  registry_ref text,          -- e.g. RPPS / ADELI number (public registry identifier)
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  reviewed_by uuid references users(id),
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table practitioner_availability (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references practitioners(id) on delete cascade,
  location_id uuid not null references locations(id),
  weekday integer not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);

-- Scheduling data ONLY. No reason for visit, no notes, no clinical data.
create table appointments (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references practitioners(id),
  patient_id uuid references users(id) on delete set null,
  location_id uuid not null references locations(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending_payment' check (status in ('pending_payment','confirmed','cancelled','completed','no_show')),
  mode text not null default 'in_person' check (mode in ('in_person')),
  price_cents integer not null,
  currency char(3) not null default 'EUR',
  booking_id uuid references bookings(id),
  reminder_sent_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  during tstzrange generated always as (tstzrange(starts_at, ends_at, '[)')) stored,
  constraint appointments_no_overlap exclude using gist (practitioner_id with =, during with &&)
    where (status in ('pending_payment','confirmed'))
);
create index on appointments (patient_id);

-- ------------------------------------------------------------ SPORT (optional personal dashboard)
create table fitness_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null check (length(title) <= 120),
  target_value numeric not null,
  unit text not null,
  current_value numeric not null default 0,
  due_date date,
  created_at timestamptz not null default now()
);
create table workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null,
  performed_at timestamptz not null default now(),
  duration_min integer not null check (duration_min > 0 and duration_min <= 1440),
  intensity text check (intensity in ('low','moderate','high')),
  class_session_id uuid references class_sessions(id) on delete set null,
  notes text check (length(notes) <= 1000),
  created_at timestamptz not null default now()
);
create index on workouts (user_id, performed_at desc);

-- ------------------------------------------------------------ FOOD
create table products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  category text not null check (category in ('pizza','salad','meal','fruit','dried_fruit','drink','coffee','tea','snack','sport')),
  name jsonb not null,
  description jsonb not null default '{}'::jsonb,
  price_cents integer not null check (price_cents >= 0),
  currency char(3) not null default 'EUR',
  allergens text[] not null default '{}',     -- EU 14 allergens keys
  nutrition jsonb not null default '{}'::jsonb, -- per 100g, declared by supplier
  image_url text,
  vat_rate numeric(5,4) not null default 0.10,
  active boolean not null default true
);
create table inventory (
  location_id uuid references locations(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  vending_device_id uuid references access_devices(id),
  updated_at timestamptz not null default now(),
  primary key (location_id, product_id)
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  user_id uuid references users(id) on delete set null,
  location_id uuid not null references locations(id),
  booking_id uuid references bookings(id),
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','preparing','ready','collected','cancelled','refunded')),
  subtotal_cents integer not null,
  tax_cents integer not null,
  total_cents integer not null,
  currency char(3) not null default 'EUR',
  pickup_after timestamptz,
  created_at timestamptz not null default now()
);
create index on orders (user_id, created_at desc);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity integer not null check (quantity > 0 and quantity <= 20),
  unit_price_cents integer not null,
  vat_rate numeric(5,4) not null
);
alter table payments add constraint payments_order_fk foreign key (order_id) references orders(id);
alter table access_grants add constraint access_grants_order_fk foreign key (order_id) references orders(id) on delete cascade;

-- ------------------------------------------------------------ OPERATIONS
create table cleaning_tasks (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  resource_id uuid references resources(id) on delete cascade,
  trigger text not null check (trigger in ('after_use','scheduled','report','manual','access_threshold')),
  status text not null default 'pending' check (status in ('pending','in_progress','done','verified','failed_qc')),
  assigned_to uuid references users(id) on delete set null,
  checklist jsonb not null default '[]'::jsonb,  -- [{"key":"linen","label":{...},"done":false}]
  due_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  verified_by uuid references users(id),
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);
create index on cleaning_tasks (location_id, status, due_at);

create table spare_parts (
  id uuid primary key default gen_random_uuid(),
  location_id uuid references locations(id) on delete cascade,
  sku text not null,
  name text not null,
  quantity integer not null default 0 check (quantity >= 0),
  min_quantity integer not null default 0,
  unique (location_id, sku)
);

create table maintenance_tasks (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  resource_id uuid references resources(id) on delete set null,
  device_id uuid references access_devices(id) on delete set null,
  kind text not null check (kind in ('preventive','corrective')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  status text not null default 'open' check (status in ('open','in_progress','waiting_parts','done','cancelled')),
  title text not null,
  description text,
  assigned_to uuid references users(id) on delete set null,
  parts_used jsonb not null default '[]'::jsonb,
  scheduled_for timestamptz,
  completed_at timestamptz,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create index on maintenance_tasks (location_id, status);

create table incidents (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  resource_id uuid references resources(id) on delete set null,
  reported_by uuid references users(id) on delete set null,
  kind text not null check (kind in ('dirty','broken','access_problem','safety','sos','assistance','lost_item','noise','other')),
  severity text not null default 'normal' check (severity in ('low','normal','high','critical')),
  status text not null default 'open' check (status in ('open','acknowledged','resolved','closed')),
  description text check (length(description) <= 2000),
  acknowledged_by uuid references users(id),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index on incidents (location_id, status, created_at desc);

create table lost_items (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  resource_id uuid references resources(id) on delete set null,
  description text not null,
  status text not null default 'stored' check (status in ('stored','claimed','returned','disposed')),
  claimed_by uuid references users(id),
  found_at timestamptz not null default now(),
  dispose_after date not null default (current_date + 90)
);

create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'T-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  user_id uuid references users(id) on delete set null,
  contact_email citext,
  category text not null check (category in ('question','refund','lost_item','access_problem','technical','booking','billing','human_contact','privacy')),
  subject text not null check (length(subject) <= 200),
  status text not null default 'open' check (status in ('open','pending_customer','resolved','closed')),
  booking_id uuid references bookings(id) on delete set null,
  location_id uuid references locations(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references support_tickets(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  is_staff boolean not null default false,
  body text not null check (length(body) <= 5000),
  created_at timestamptz not null default now()
);
