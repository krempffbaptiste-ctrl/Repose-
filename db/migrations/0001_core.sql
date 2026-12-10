-- RIPOSE — 0001 core: extensions, identity, organizations, RBAC, audit, consent
create extension if not exists pgcrypto;
create extension if not exists btree_gist;
create extension if not exists citext;

create schema if not exists app;

-- Application role used for every user-scoped query (RLS enforced).
-- On Supabase, this maps naturally to the `authenticated` role (see ARCHITECTURE.md).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'ripose_app') then
    create role ripose_app nologin;
  end if;
end $$;
grant usage on schema public, app to ripose_app;

-- Current user resolution. To migrate to Supabase Auth, redefine this single
-- function as `select auth.uid()`.
create or replace function app.current_user_id() returns uuid
language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid
$$;

-- ------------------------------------------------------------------ users
create table users (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  password_hash text,
  email_verified_at timestamptz,
  phone text,
  phone_verified_at timestamptz,
  mfa_secret_enc text,          -- AES-256-GCM encrypted TOTP secret (app-level key)
  mfa_enabled boolean not null default false,
  status text not null default 'active' check (status in ('active','suspended','deleted')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table profiles (
  user_id uuid primary key references users(id) on delete cascade,
  first_name text,
  last_name text,
  display_name text,
  avatar_url text,
  locale text not null default 'fr',
  currency char(3) not null default 'EUR',
  timezone text not null default 'Europe/Paris',
  preferences jsonb not null default '{}'::jsonb,
  notification_prefs jsonb not null default '{"email":true,"push":false,"sms":false,"marketing":false}'::jsonb,
  updated_at timestamptz not null default now()
);

create table auth_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash bytea not null unique,
  mfa_passed boolean not null default false,
  user_agent text,
  ip_hash text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index on auth_sessions (user_id);

create table auth_tokens ( -- email verification, password reset (single use)
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  purpose text not null check (purpose in ('verify_email','reset_password','verify_phone')),
  token_hash bytea not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);

-- ------------------------------------------------------------ organizations
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('ripose_hq','franchise','independent','partner','corporate')),
  parent_id uuid references organizations(id),
  country_code char(2),
  currency char(3) not null default 'EUR',
  status text not null default 'active' check (status in ('active','prospect','suspended','closed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ RBAC
create table roles (
  key text primary key,
  label jsonb not null,
  description text
);
create table permissions (
  key text primary key,
  description text not null
);
create table role_permissions (
  role_key text references roles(key) on delete cascade,
  permission_key text references permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);
create table role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  role_key text not null references roles(key),
  organization_id uuid references organizations(id),
  location_id uuid,  -- fk added in 0002
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, role_key, organization_id, location_id)
);
create index on role_assignments (user_id);

-- ------------------------------------------------------------ audit & consent
create table audit_logs (
  id bigserial primary key,
  actor_id uuid references users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  organization_id uuid,
  location_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index on audit_logs (created_at desc);
create index on audit_logs (entity, entity_id);
-- Append-only: no one (including the app role) may update/delete audit rows.
create or replace function app.audit_immutable() returns trigger language plpgsql as $$
begin raise exception 'audit_logs is append-only'; end $$;
create trigger audit_logs_immutable before update or delete on audit_logs
  for each row execute function app.audit_immutable();

create table consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  purpose text not null check (purpose in ('terms','privacy','marketing_email','marketing_push','personalized_offers','analytics','ai_assistant','health_booking')),
  granted boolean not null,
  policy_version text not null,
  source text not null default 'web',
  created_at timestamptz not null default now()
);
create index on consent_records (user_id, purpose, created_at desc);
