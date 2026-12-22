-- 0001 — organisation, accounts, employees. RIPOSE TEAM uses its OWN database (never the customer platform's).
create extension if not exists ltree;
create extension if not exists btree_gist;
create extension if not exists pg_trgm;
create schema if not exists app;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'ripose_team_app') then create role ripose_team_app nologin; end if;
end $$;
do $$ begin
  execute format('grant ripose_team_app to %I', current_user);
exception when others then raise notice 'grant skipped: %', sqlerrm;
end $$;

create type unit_type as enum ('group','subsidiary','branch','directorate','region','establishment','department','team');

create table org_units (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references org_units(id),
  type unit_type not null,
  name text not null check (length(name) between 1 and 120),
  legal_name text,
  registration_number text,
  country char(2) not null,
  timezone text not null,
  currency char(3) not null,
  path ltree not null,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check ((type = 'group') = (parent_id is null))
);
create index org_units_path_gist on org_units using gist (path);
create index org_units_parent on org_units (parent_id);

-- The materialised path makes "everything below unit X" an index lookup at any depth.
create function app.unit_path() returns trigger language plpgsql as $$
declare p org_units;
begin
  if new.parent_id is null then
    new.path := text2ltree(replace(new.id::text, '-', ''));
  else
    select * into p from org_units where id = new.parent_id;
    if p.type >= new.type then raise exception 'unit_hierarchy' using errcode = 'P0001'; end if; -- also prevents cycles
    new.path := p.path || replace(new.id::text, '-', '');
  end if;
  return new;
end $$;
create trigger org_units_path before insert or update of parent_id, type on org_units for each row execute function app.unit_path();
create function app.unit_move() returns trigger language plpgsql as $$
begin
  if new.path is distinct from old.path then
    update org_units set path = new.path || subpath(path, nlevel(old.path))
      where path <@ old.path and id <> new.id;
  end if;
  if exists (select 1 from org_units c where c.parent_id = new.id and c.type <= new.type) then
    raise exception 'unit_hierarchy' using errcode = 'P0001';
  end if;
  return null;
end $$;
create trigger org_units_move after update of parent_id, type on org_units for each row execute function app.unit_move();

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text,
  status text not null default 'invited' check (status in ('invited','active','disabled')),
  locale text not null default 'fr',
  mfa_enabled boolean not null default false,
  mfa_secret text,               -- AES-256-GCM, key outside the database
  mfa_last_counter bigint,       -- TOTP replay protection
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index users_email on users (lower(email));

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash bytea not null unique,
  mfa_passed boolean not null default false,
  kind text not null default 'web' check (kind in ('web','api')),
  device_id uuid,
  user_agent text,
  ip_hash text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index sessions_user on sessions (user_id) where revoked_at is null;

create table devices (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  label text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index devices_user on devices (user_id);

-- Activation (invitation) and password reset links; only a hash is stored.
create table one_time_tokens (
  token_hash bytea primary key,
  user_id uuid not null references users(id) on delete cascade,
  purpose text not null check (purpose in ('activate','reset')),
  expires_at timestamptz not null,
  used_at timestamptz
);

create table auth_events (
  id bigint generated always as identity primary key,
  user_id uuid references users(id) on delete set null,
  kind text not null,
  ip_hash text,
  user_agent text,
  at timestamptz not null default now()
);
create index auth_events_user on auth_events (user_id, at desc);
create table rate_limits (key text primary key, window_start timestamptz not null, count int not null);

create sequence employee_number_seq;
create table employees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete set null,
  employee_number text not null unique default 'RT-' || lpad(nextval('employee_number_seq')::text, 6, '0'),
  first_name text not null check (length(first_name) between 1 and 80),
  last_name text not null check (length(last_name) between 1 and 80),
  job_title text not null,
  job_family text not null default 'other' check (job_family in ('security','sales','mediation','operations','management','support','other')),
  org_unit_id uuid not null references org_units(id),
  manager_id uuid references employees(id),
  work_email text,
  work_phone text,
  hire_date date not null,
  end_date date,
  status text not null default 'active' check (status in ('active','suspended','departed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= hire_date),
  check (manager_id is distinct from id)
);
create index employees_unit on employees (org_unit_id, last_name, first_name);
create index employees_name on employees (last_name, first_name, id);
create index employees_manager on employees (manager_id);
create index employees_search on employees using gin ((lower(first_name || ' ' || last_name || ' ' || employee_number)) gin_trgm_ops);

-- Private contact data lives apart: its own permission (employees.private), never granted to managers.
create table employee_private (
  employee_id uuid primary key references employees(id) on delete cascade,
  org_unit_id uuid not null references org_units(id),
  birth_date date,
  personal_email text,
  personal_phone text,
  address text,
  emergency_contact text,
  updated_at timestamptz not null default now()
);

create table contracts (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  org_unit_id uuid not null references org_units(id),
  kind text not null default 'original' check (kind in ('original','amendment')),
  type text not null check (type in ('permanent','fixed_term','apprenticeship','internship','temporary')),
  job_title text not null,
  weekly_minutes int not null check (weekly_minutes between 0 and 3600),
  start_date date not null,
  end_date date,
  trial_end_date date,
  note text,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (type = 'permanent' or end_date is not null)
);
create index contracts_employee on contracts (employee_id, start_date desc);
create index contracts_end on contracts (end_date) where end_date is not null;

create table employee_events (
  id bigint generated always as identity primary key,
  employee_id uuid not null references employees(id) on delete cascade,
  org_unit_id uuid not null references org_units(id),
  kind text not null,
  effective_on date not null default current_date,
  data jsonb not null default '{}',
  actor_id uuid references users(id),
  at timestamptz not null default now()
);
create index employee_events_emp on employee_events (employee_id, at desc);

create table roles (key text primary key, rank int not null, requires_mfa boolean not null default true);
create table role_permissions (role_key text references roles(key) on delete cascade, permission text not null, primary key (role_key, permission));
create table role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  role_key text not null references roles(key),
  org_unit_id uuid not null references org_units(id),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,        -- set for temporary delegations
  granted_by uuid references users(id),
  created_at timestamptz not null default now(),
  unique (user_id, role_key, org_unit_id)
);

create table audit_logs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  org_unit_id uuid,
  data jsonb not null default '{}'
);
create index audit_logs_at on audit_logs (at desc);
create index audit_logs_entity on audit_logs (entity, entity_id);
create function app.audit_immutable() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' and current_setting('app.retention_purge', true) = 'on' then return null; end if;
  raise exception 'audit_logs is append-only';
end $$;
create trigger audit_logs_immutable before update or delete or truncate on audit_logs for each statement execute function app.audit_immutable();

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null,
  params jsonb not null default '{}',
  link text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user on notifications (user_id, created_at desc);

create table email_outbox (
  id uuid primary key default gen_random_uuid(),
  recipient text not null,
  subject text not null,
  body text not null,
  status text not null default 'queued' check (status in ('queued','simulated','sent','failed')),
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index email_outbox_queue on email_outbox (created_at) where status = 'queued';
