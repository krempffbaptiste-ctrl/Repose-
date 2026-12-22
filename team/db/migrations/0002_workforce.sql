-- 0002 — planning, time clock, leave, documents, announcements, workflows
create table labor_rules (
  country char(2) primary key,
  min_daily_rest_minutes int not null,
  min_weekly_rest_minutes int not null,
  max_daily_minutes int not null,
  max_weekly_minutes int not null,
  break_after_minutes int not null,
  min_break_minutes int not null,
  max_days_per_week int not null,
  source text not null,
  legally_validated boolean not null default false,  -- to be confirmed by counsel, per collective agreement
  updated_at timestamptz not null default now()
);
create table public_holidays (country char(2) not null, day date not null, name text not null, primary key (country, day));

create table shifts (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),
  employee_id uuid references employees(id),        -- null = open shift to fill
  job_family text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  break_minutes int not null default 0 check (break_minutes between 0 and 240),
  note text check (length(note) <= 500),
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  during tstzrange generated always as (tstzrange(starts_at, ends_at)) stored,
  check (ends_at > starts_at and ends_at <= starts_at + interval '24 hours'),
  constraint shifts_no_overlap exclude using gist (employee_id with =, during with &&) where (employee_id is not null)
);
create index shifts_unit on shifts (org_unit_id, starts_at);
create index shifts_employee on shifts (employee_id, starts_at);

create table shift_log (
  id bigint generated always as identity primary key,
  shift_id uuid not null,
  org_unit_id uuid not null,
  op text not null,
  before jsonb, after jsonb,
  actor_id uuid,
  at timestamptz not null default now()
);
create index shift_log_unit on shift_log (org_unit_id, at desc);
create table planning_overrides (           -- publication despite a rule alert: who, why, which alerts
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),
  week_start date not null,
  justification text not null check (length(justification) >= 10),
  violations jsonb not null,
  actor_id uuid not null references users(id),
  at timestamptz not null default now()
);
create table shift_requests (               -- "I cannot work this shift, please replace me"
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references shifts(id) on delete cascade,
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  reason text not null check (length(reason) between 3 and 500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references users(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index shift_requests_one on shift_requests (shift_id, employee_id) where status = 'pending';
create table unavailabilities (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  org_unit_id uuid not null references org_units(id),
  start_date date not null, end_date date not null,
  note text check (length(note) <= 200),
  check (end_date >= start_date and end_date <= start_date + 366)
);
create index unavailabilities_emp on unavailabilities (employee_id, start_date);

create table work_sessions (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  work_date date not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  status text not null default 'open' check (status in ('open','closed','incomplete','superseded')),
  source text not null default 'web' check (source in ('web','mobile','kiosk','correction')),
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at),
  check (status <> 'closed' or ended_at is not null)
);
create unique index work_sessions_one_open on work_sessions (employee_id) where status = 'open';
create index work_sessions_emp on work_sessions (employee_id, work_date);
create index work_sessions_unit on work_sessions (org_unit_id, work_date);
create table work_breaks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references work_sessions(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  check (ended_at is null or ended_at >= started_at)
);
create index work_breaks_session on work_breaks (session_id);
create unique index work_breaks_one_open on work_breaks (session_id) where ended_at is null;
create table clock_events (                  -- raw, append-only evidence of every punch. No location data, by design.
  id bigint generated always as identity primary key,
  employee_id uuid not null references employees(id),
  kind text not null check (kind in ('in','out','break_start','break_end')),
  source text not null,
  kiosk_id uuid,
  at timestamptz not null default now()
);
create index clock_events_emp on clock_events (employee_id, at desc);

create table time_corrections (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  session_id uuid references work_sessions(id),   -- null = forgotten day
  started_at timestamptz not null,
  ended_at timestamptz not null,
  break_minutes int not null default 0 check (break_minutes between 0 and 480),
  reason text not null check (length(reason) between 3 and 500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references users(id), decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (ended_at > started_at and ended_at <= started_at + interval '24 hours')
);
create index time_corrections_pending on time_corrections (org_unit_id) where status = 'pending';
create table timesheets (
  employee_id uuid not null references employees(id),
  week_start date not null check (extract(isodow from week_start) = 1),
  org_unit_id uuid not null references org_units(id),
  worked_minutes int not null,
  planned_minutes int not null,
  approved_by uuid not null references users(id),
  approved_at timestamptz not null default now(),
  primary key (employee_id, week_start)
);

create table kiosks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  org_unit_id uuid not null references org_units(id),
  key_hash bytea not null unique,
  last_seen_at timestamptz, revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create table employee_pins (employee_id uuid primary key references employees(id) on delete cascade, pin_hash text not null, updated_at timestamptz not null default now());

create table leave_types (
  key text primary key,
  uses_balance boolean not null,
  is_confidential boolean not null default false,   -- health-related or family reasons: HR only
  position int not null
);
create table leave_policies (                        -- nearest ancestor unit wins; configurable per subsidiary / country
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),
  leave_type text not null references leave_types(key),
  steps text[] not null check (steps <@ array['manager','hr'] and cardinality(steps) between 1 and 2),
  day_count text not null default 'mon_fri' check (day_count in ('mon_fri','mon_sat')),
  unique (org_unit_id, leave_type)
);
create table leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  leave_type text not null references leave_types(key),
  start_date date not null, end_date date not null,
  half_day boolean not null default false,
  days numeric(5,1) not null check (days > 0),
  note text check (length(note) <= 500),
  steps text[] not null,
  step int not null default 0,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (end_date >= start_date and end_date <= start_date + 366),
  check (not half_day or start_date = end_date),
  constraint leave_no_overlap exclude using gist (employee_id with =, daterange(start_date, end_date, '[]') with &&) where (status in ('pending','approved'))
);
create index leave_requests_unit on leave_requests (org_unit_id, start_date);
create index leave_requests_emp on leave_requests (employee_id, start_date desc);
create table leave_decisions (
  id bigint generated always as identity primary key,
  request_id uuid not null references leave_requests(id) on delete cascade,
  step text not null, decision text not null check (decision in ('approved','rejected')),
  comment text, actor_id uuid not null references users(id), at timestamptz not null default now()
);
create table leave_ledger (                          -- balance = sum(delta); every movement is explained
  id bigint generated always as identity primary key,
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  leave_type text not null references leave_types(key),
  delta numeric(6,2) not null,
  reason text not null,
  request_id uuid references leave_requests(id),
  actor_id uuid references users(id),
  at timestamptz not null default now()
);
create index leave_ledger_emp on leave_ledger (employee_id, leave_type);

create table documents (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid references employees(id),         -- null = library document for a unit and everything below
  org_unit_id uuid not null references org_units(id),
  category text not null check (category in ('contract','certificate','payslip','training','identity','leave_justification','policy','procedure','other')),
  title text not null check (length(title) between 1 and 160),
  filename text not null, mime text not null, size int not null, sha256 text not null,
  expires_on date,
  requires_ack boolean not null default false,
  uploaded_by uuid references users(id),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  check ((employee_id is null) = (category in ('policy','procedure')))
);
create index documents_emp on documents (employee_id, created_at desc);
create index documents_unit on documents (org_unit_id) where employee_id is null;
create table document_blobs (document_id uuid primary key references documents(id) on delete cascade, content bytea not null); -- AES-256-GCM
create table document_acks (document_id uuid references documents(id) on delete cascade, user_id uuid references users(id) on delete cascade, at timestamptz not null default now(), primary key (document_id, user_id));

create table announcements (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),
  channel text not null check (channel in ('direction','hr','sales','operations','site','training','support')),
  title text not null check (length(title) between 1 and 160),
  body text not null check (length(body) between 1 and 5000),
  requires_ack boolean not null default false,
  author_id uuid not null references users(id),
  published_at timestamptz not null default now()
);
create index announcements_unit on announcements (org_unit_id, published_at desc);
create table announcement_reads (announcement_id uuid references announcements(id) on delete cascade, user_id uuid references users(id) on delete cascade, at timestamptz not null default now(), primary key (announcement_id, user_id));

create table workflow_definitions (
  key text primary key,
  enabled boolean not null default true,
  steps jsonb not null,           -- [{id, type: 'task'|'notify', to: 'hr'|'manager'|'employee', dueDays, enabled}]
  updated_at timestamptz not null default now()
);
create table workflow_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_key text not null references workflow_definitions(key),
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  dedupe_key text not null unique,
  log jsonb not null default '[]',
  actor_id uuid,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
create index workflow_runs_at on workflow_runs (created_at desc);
create table tasks (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references workflow_runs(id) on delete cascade,
  step_id text not null,
  employee_id uuid not null references employees(id),  -- who the task is about
  org_unit_id uuid not null references org_units(id),
  assignee text not null check (assignee in ('hr','manager','employee')),
  assignee_user_id uuid references users(id),          -- null = the HR team of the unit
  due_on date not null,
  status text not null default 'open' check (status in ('open','done','cancelled')),
  done_by uuid references users(id), done_at timestamptz,
  created_at timestamptz not null default now()
);
create index tasks_assignee on tasks (assignee_user_id, status);
create index tasks_unit on tasks (org_unit_id, status);

-- Child rows carry the employee's unit so that RLS is a simple indexed comparison.
create function app.fill_unit() returns trigger language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if new.employee_id is not null then select org_unit_id into strict new.org_unit_id from employees where id = new.employee_id; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['employee_private','contracts','employee_events','shift_requests','unavailabilities','work_sessions','time_corrections','timesheets','leave_requests','leave_ledger','documents','workflow_runs','tasks'] loop
    execute format('create trigger %I_unit before insert on %I for each row execute function app.fill_unit()', t, t);
  end loop;
end $$;
-- On transfer, the file follows the employee; historical working time stays with the unit where it was worked.
create function app.sync_unit() returns trigger language plpgsql security definer set search_path = public, app, pg_temp as $$
declare t text;
begin
  foreach t in array array['employee_private','contracts','employee_events','shift_requests','unavailabilities','leave_requests','leave_ledger','documents','tasks'] loop
    execute format('update %I set org_unit_id = $1 where employee_id = $2', t) using new.org_unit_id, new.id;
  end loop;
  return null;
end $$;
create trigger employees_transfer after update of org_unit_id on employees for each row when (old.org_unit_id is distinct from new.org_unit_id) execute function app.sync_unit();
