-- RIPOSE — 0002 locations, services, resources, devices, pricing

create table locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  slug text not null unique,
  name text not null,
  kind text not null check (kind in ('airport','train_station','campus','mall','hotel','highway_rest_area','city_center','corporate_site')),
  -- open: operating; preparing: announced/in preparation; partner: operated by a signed partner;
  -- demo: fictitious demonstration data (never presented as real)
  status text not null check (status in ('open','preparing','partner','demo')),
  is_demo boolean not null default false,
  country_code char(2) not null,
  city text not null,
  address text not null,
  postal_code text,
  lat double precision not null,
  lng double precision not null,
  timezone text not null,
  currency char(3) not null default 'EUR',
  vat_rate numeric(5,4) not null default 0.20,
  opening_hours jsonb not null default '{}'::jsonb,  -- {"mon":[["00:00","24:00"]], ...}
  accessibility jsonb not null default '{}'::jsonb,  -- {"step_free":true,"accessible_cabins":1,...}
  description jsonb not null default '{}'::jsonb,    -- {"fr":"...","en":"..."}
  access_instructions jsonb not null default '{}'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  floor_plan_url text,
  support_phone text,
  created_at timestamptz not null default now(),
  check (status <> 'demo' or is_demo)
);
create index on locations (country_code, city);
create index on locations (status);
alter table role_assignments add constraint role_assignments_location_fk
  foreign key (location_id) references locations(id) on delete cascade;

create table services (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,            -- e.g. 'sleep.cabin', 'access.shower'
  universe text not null check (universe in ('sleep','work','wellness','health','sport','access','food','bag')),
  name jsonb not null,
  description jsonb not null default '{}'::jsonb,
  precautions jsonb not null default '{}'::jsonb,  -- wellness/sport precautions & contraindications
  booking_mode text not null check (booking_mode in ('slot','session','instant_access','order','appointment')),
  durations_min integer[] not null default '{}',
  cleaning_buffer_min integer not null default 0,
  sort_order integer not null default 0,
  active boolean not null default true
);

create table location_services (
  location_id uuid references locations(id) on delete cascade,
  service_id uuid references services(id) on delete cascade,
  active boolean not null default true,
  settings jsonb not null default '{}'::jsonb,
  primary key (location_id, service_id)
);

create table resources (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  service_id uuid not null references services(id),
  code text not null,
  name text not null,
  category text not null default 'standard', -- cabins: standard|premium|accessible ; lockers: S|M|L|XL ; work: desk|phone_booth|meeting_room|coworking|visio
  capacity integer not null default 1 check (capacity > 0),
  status text not null default 'available' check (status in ('available','reserved','occupied','cleaning','maintenance','out_of_service','emergency')),
  accessible boolean not null default false,
  amenities jsonb not null default '[]'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  floor text,
  cleaning_buffer_min integer,          -- overrides service default
  created_at timestamptz not null default now(),
  unique (location_id, code)
);
create index on resources (location_id, service_id);

create table cabins (
  resource_id uuid primary key references resources(id) on delete cascade,
  bed_type text not null default 'single',
  has_private_shower boolean not null default false,
  sound_profiles text[] not null default '{silence,rain,ocean,forest}',
  max_temp_c numeric(4,1) not null default 24.0,
  min_temp_c numeric(4,1) not null default 18.0
);

create table lockers (
  resource_id uuid primary key references resources(id) on delete cascade,
  size text not null check (size in ('S','M','L','XL')),
  dimensions_cm text not null,
  max_hours integer not null default 72
);

create table access_devices (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  resource_id uuid references resources(id) on delete set null,
  kind text not null check (kind in ('door_lock','cabin_controller','locker_lock','turnstile','vending_machine','sensor_hub')),
  adapter text not null default 'simulation',  -- 'simulation' until real hardware is certified
  label text not null,
  api_key_hash text,                           -- sha256 of the device API key
  status text not null default 'online' check (status in ('online','offline','fault','disabled')),
  state jsonb not null default '{}'::jsonb,    -- last reported/simulated state
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index on access_devices (location_id);

create table sensor_readings (
  id bigserial primary key,
  device_id uuid not null references access_devices(id) on delete cascade,
  metric text not null,       -- temperature_c, humidity, energy_kwh, occupancy, smoke
  value numeric not null,
  recorded_at timestamptz not null default now()
);
create index on sensor_readings (device_id, recorded_at desc);

-- Configurable prices. The most specific active rule with highest priority wins.
create table price_rules (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services(id) on delete cascade,
  location_id uuid references locations(id) on delete cascade,   -- null = network default
  resource_category text,                                           -- null = any
  duration_min integer,                                             -- null = any / per-unit
  unit text not null default 'per_booking' check (unit in ('per_booking','per_hour','per_unit')),
  amount_cents integer not null check (amount_cents >= 0),
  currency char(3) not null default 'EUR',
  days_of_week integer[],         -- 1=Mon..7=Sun, null = all
  start_time time,                -- local time window, null = all day
  end_time time,
  valid_from timestamptz,
  valid_to timestamptz,
  priority integer not null default 0,
  is_hypothesis boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on price_rules (service_id, location_id);

create table availability ( -- blackouts / exceptional closures per resource or location
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  resource_id uuid references resources(id) on delete cascade,
  during tstzrange not null,
  kind text not null default 'closure' check (kind in ('closure','maintenance','private_event')),
  reason text,
  created_at timestamptz not null default now()
);
create index on availability using gist (during);

create table favorites (
  user_id uuid references users(id) on delete cascade,
  location_id uuid references locations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, location_id)
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  location_id uuid not null references locations(id) on delete cascade,
  booking_id uuid unique,  -- verified review: tied to a completed booking (fk in 0003)
  rating integer not null check (rating between 1 and 5),
  comment text check (length(comment) <= 2000),
  status text not null default 'published' check (status in ('published','hidden','pending')),
  created_at timestamptz not null default now()
);
