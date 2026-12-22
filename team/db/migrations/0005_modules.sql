-- 0005 — leave accrual, expenses, academy, recruiting, sales, chat
-- ---------------------------------------------------------------- new permissions
insert into role_permissions (role_key, permission) values
 ('founder','expenses.approve'),('founder','training.read'),('founder','training.manage'),('founder','recruiting.manage'),('founder','sales.read'),('founder','sales.manage'),
 ('ceo','expenses.approve'),('ceo','training.read'),('ceo','sales.read'),
 ('subsidiary_director','expenses.approve'),('subsidiary_director','training.read'),('subsidiary_director','sales.read'),
 ('branch_director','expenses.approve'),('branch_director','training.read'),('branch_director','sales.read'),
 ('regional_director','expenses.approve'),('regional_director','training.read'),
 ('site_director','expenses.approve'),('site_director','training.read'),('site_director','recruiting.manage'),
 ('department_head','expenses.approve'),('department_head','training.read'),
 ('operations_manager','training.read'),
 ('hr_manager','training.read'),('hr_manager','training.manage'),('hr_manager','recruiting.manage'),
 ('payroll_manager','expenses.pay'),('accountant','expenses.pay'),
 ('sales_manager','sales.read'),('sales_manager','sales.manage');

-- ---------------------------------------------------------------- leave accrual
create table leave_accrual_rules (          -- nearest ancestor unit wins, like leave_policies. No rule = no automatic accrual.
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),
  leave_type text not null references leave_types(key),
  monthly_days numeric(4,2) not null check (monthly_days between 0 and 5),
  starts_on date not null check (extract(day from starts_on) = 1),   -- never credits a month before this date
  created_by uuid references users(id),
  updated_at timestamptz not null default now(),
  unique (org_unit_id, leave_type)
);
alter table leave_ledger add column accrual_month date check (extract(day from accrual_month) = 1);
create unique index leave_ledger_accrual on leave_ledger (employee_id, leave_type, accrual_month) where accrual_month is not null;

create table job_runs (key text primary key, ran_on date not null);   -- daily jobs run once a day even if the scheduler ticks every few minutes
alter table job_runs enable row level security;

-- ---------------------------------------------------------------- expenses (approval only: the platform never pays)
create table expenses (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  category text not null check (category in ('travel','meal','lodging','equipment','other')),
  spent_on date not null,
  amount_cents int not null check (amount_cents between 1 and 10000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  description text not null check (length(description) between 1 and 300),
  document_id uuid not null references documents(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled','reimbursed')),
  comment text check (length(comment) <= 500),
  decided_by uuid references users(id), decided_at timestamptz,
  reimbursed_by uuid references users(id), reimbursed_at timestamptz,
  created_at timestamptz not null default now()
);
create index expenses_emp on expenses (employee_id, spent_on desc);
create index expenses_unit on expenses (org_unit_id, status);
alter table documents drop constraint documents_category_check;
alter table documents add constraint documents_category_check check (category in ('contract','certificate','payslip','training','identity','leave_justification','policy','procedure','other','expense_receipt'));

-- ---------------------------------------------------------------- academy
create table courses (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),       -- audience: this unit and everything below
  title text not null check (length(title) between 1 and 160),
  body text not null check (length(body) between 1 and 20000),
  is_required boolean not null default false,
  validity_months int check (validity_months between 1 and 120),
  questions jsonb not null default '[]',                    -- [{"q": "...", "options": ["...", "..."]}]
  answer_key int[] not null default '{}',                   -- never readable by the runtime role
  is_active boolean not null default true,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  check (jsonb_array_length(questions) = cardinality(answer_key))
);
create table course_completions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id),
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  completed_on date not null default current_date,
  expires_on date,
  score int check (score between 0 and 100),
  source text not null default 'online' check (source in ('online','attested')),
  actor_id uuid references users(id),
  unique (course_id, employee_id, completed_on)
);
create index course_completions_emp on course_completions (employee_id, course_id, completed_on desc);
create table certifications (                               -- professional cards, first aid…: typed in by HR from the original
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id),
  org_unit_id uuid not null references org_units(id),
  title text not null check (length(title) between 1 and 160),
  number text check (length(number) <= 80),
  issued_on date,
  expires_on date,
  alerted_on date,
  revoked_at timestamptz,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  check (expires_on is null or issued_on is null or expires_on >= issued_on)
);
create index certifications_emp on certifications (employee_id);
create index certifications_expiry on certifications (expires_on) where revoked_at is null;

/** Grades an attempt without ever exposing the answers. Pass mark: 80 %. Returns the score; only a pass is recorded. */
create function app.submit_course(p_course uuid, p_answers int[]) returns int
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare c courses; n int; good int := 0; score int; i int;
begin
  if app.eid() is null then raise exception 'not_active' using errcode = 'P0001'; end if;
  select * into c from courses where id = p_course and is_active and org_unit_id = any(app.my_ancestors());
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  n := cardinality(c.answer_key);
  if coalesce(cardinality(p_answers), 0) <> n then raise exception 'answers_missing' using errcode = 'P0001'; end if;
  for i in 1..n loop if p_answers[i] = c.answer_key[i] then good := good + 1; end if; end loop;
  score := case when n = 0 then 100 else good * 100 / n end;
  if score >= 80 then
    insert into course_completions (course_id, employee_id, expires_on, score, actor_id)
      values (c.id, app.eid(), (current_date + make_interval(months => c.validity_months))::date, case when n > 0 then score end, app.uid())
      on conflict (course_id, employee_id, completed_on) do nothing;
  end if;
  return score;
end $$;

-- ---------------------------------------------------------------- recruiting (no scoring, no automatic decision)
create table jobs (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),
  title text not null check (length(title) between 1 and 160),
  description text not null default '' check (length(description) <= 5000),
  contract_type text not null check (contract_type in ('permanent','fixed_term','apprenticeship','internship','temporary')),
  status text not null default 'open' check (status in ('open','closed')),
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create table candidates (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id),
  org_unit_id uuid not null references org_units(id),
  first_name text not null check (length(first_name) between 1 and 80),
  last_name text not null check (length(last_name) between 1 and 80),
  email text, phone text,
  source text check (length(source) <= 120),
  stage text not null default 'new' check (stage in ('new','interview','offer','hired','rejected')),
  delete_after date not null,                                -- personal data is erased automatically after this date
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create index candidates_job on candidates (job_id, stage);
create index candidates_purge on candidates (delete_after);
create table candidate_events (                              -- who decided what, when, and why
  id bigint generated always as identity primary key,
  candidate_id uuid not null references candidates(id) on delete cascade,
  stage text,
  note text check (length(note) <= 2000),
  actor_id uuid references users(id),
  at timestamptz not null default now()
);
create function app.candidate_unit() returns trigger language plpgsql security definer set search_path = public, app, pg_temp as $$
begin select org_unit_id into strict new.org_unit_id from jobs where id = new.job_id; return new; end $$;
create trigger candidates_unit before insert on candidates for each row execute function app.candidate_unit();

-- ---------------------------------------------------------------- sales
create table clients (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references org_units(id),
  name text not null check (length(name) between 1 and 160),
  registration_number text check (length(registration_number) <= 40),
  contact_name text check (length(contact_name) <= 120),
  contact_email text check (length(contact_email) <= 200),
  contact_phone text check (length(contact_phone) <= 40),
  is_active boolean not null default true,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create table deals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id),
  org_unit_id uuid not null references org_units(id),
  title text not null check (length(title) between 1 and 160),
  stage text not null default 'lead' check (stage in ('lead','quote','negotiation','won','lost')),
  amount_cents bigint not null check (amount_cents between 0 and 100000000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  expected_on date,
  owner_id uuid references users(id),
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index deals_unit on deals (org_unit_id, stage);
create function app.deal_unit() returns trigger language plpgsql security definer set search_path = public, app, pg_temp as $$
begin select o.id, o.currency into strict new.org_unit_id, new.currency from clients c join org_units o on o.id = c.org_unit_id where c.id = new.client_id; return new; end $$;
create trigger deals_unit_fill before insert on deals for each row execute function app.deal_unit();

-- ---------------------------------------------------------------- chat: members only. No administrator can read a conversation.
create table conversations (
  id uuid primary key default gen_random_uuid(),
  title text check (length(title) between 1 and 120),        -- null for a one-to-one conversation
  pair_key text unique,                                      -- one conversation per pair of people
  created_by uuid references users(id),
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table conversation_members (
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  last_read_at timestamptz not null default 'epoch',
  primary key (conversation_id, user_id)
);
create index conversation_members_user on conversation_members (user_id);
create table chat_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  body text not null check (length(body) between 1 and 4000),
  deleted_at timestamptz,
  at timestamptz not null default now()
);
create index chat_messages_conv on chat_messages (conversation_id, id desc);

create function app.my_conversations() returns uuid[] language sql stable security definer set search_path = public, app, pg_temp as $$
  select coalesce(array_agg(conversation_id), '{}') from conversation_members where user_id = app.uid()
$$;
/** Colleagues one may write to: same establishment (or same unit when there is none), one's manager, the people one manages or administers. */
create function app.reachable() returns table (user_id uuid, name text, job_title text)
language sql stable security definer set search_path = public, app, pg_temp as $$
  with me as (select e.id, e.manager_id, e.org_unit_id, (select a.path from org_units a join org_units mine on mine.id = e.org_unit_id where a.type = 'establishment' and a.path @> mine.path order by nlevel(a.path) desc limit 1) site
              from employees e where e.user_id = app.uid())
  select e.user_id, e.first_name || ' ' || e.last_name, e.job_title
  from employees e join users x on x.id = e.user_id and x.status = 'active' join org_units o on o.id = e.org_unit_id
  where e.status = 'active' and e.user_id <> app.uid()
    and (o.path <@ (select site from me) or e.org_unit_id = (select org_unit_id from me) or e.id = (select manager_id from me) or e.manager_id = (select id from me)
      or e.org_unit_id = any((select app.perm_units('employees.read'))::uuid[]))
$$;
create function app.directory(p_q text default null) returns table (user_id uuid, name text, job_title text)
language sql stable security definer set search_path = public, app, pg_temp as $$
  select * from app.reachable() r where p_q is null or strpos(lower(r.name), lower(p_q)) > 0 order by r.name limit 50
$$;
create function app.can_write_to(p_user uuid) returns boolean language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from app.reachable() r where r.user_id = p_user)
$$;
create function app.start_conversation(p_users uuid[], p_title text) returns uuid
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare c uuid; k text; u uuid; people uuid[];
begin
  select array_agg(distinct x) into people from unnest(p_users) x where x <> app.uid();
  if coalesce(cardinality(people), 0) not between 1 and 50 then raise exception 'invalid' using errcode = 'P0001'; end if;
  foreach u in array people loop if not app.can_write_to(u) then raise exception 'forbidden' using errcode = 'P0001'; end if; end loop;
  if cardinality(people) = 1 and p_title is null then
    k := least(people[1], app.uid())::text || ':' || greatest(people[1], app.uid())::text;
    insert into conversations (pair_key, created_by) values (k, app.uid()) on conflict (pair_key) do update set pair_key = excluded.pair_key returning id into c;
  else
    if p_title is null then raise exception 'title_required' using errcode = 'P0001'; end if;
    insert into conversations (title, created_by) values (p_title, app.uid()) returning id into c;
  end if;
  insert into conversation_members (conversation_id, user_id) select c, x from unnest(people || app.uid()) x on conflict do nothing;
  return c;
end $$;
/** Members of my conversations, with names (the employees table itself stays hidden from colleagues). */
create function app.conversation_people() returns table (conversation_id uuid, user_id uuid, name text)
language sql stable security definer set search_path = public, app, pg_temp as $$
  select m.conversation_id, m.user_id, coalesce(e.first_name || ' ' || e.last_name, '—') from conversation_members m left join employees e on e.user_id = m.user_id
  where m.conversation_id = any(app.my_conversations())
$$;
create function app.touch_conversation() returns trigger language plpgsql security definer set search_path = public, app, pg_temp as $$
begin update conversations set last_at = new.at where id = new.conversation_id; return null; end $$;
create trigger chat_messages_touch after insert on chat_messages for each row execute function app.touch_conversation();

-- ---------------------------------------------------------------- unit follows the employee
do $$ declare t text; begin
  foreach t in array array['expenses','course_completions','certifications'] loop
    execute format('create trigger %I_unit before insert on %I for each row execute function app.fill_unit()', t, t);
  end loop;
end $$;
create or replace function app.sync_unit() returns trigger language plpgsql security definer set search_path = public, app, pg_temp as $$
declare t text;
begin
  foreach t in array array['employee_private','contracts','employee_events','shift_requests','unavailabilities','leave_requests','leave_ledger','documents','tasks','expenses','course_completions','certifications'] loop
    execute format('update %I set org_unit_id = $1 where employee_id = $2', t) using new.org_unit_id, new.id;
  end loop;
  return null;
end $$;

-- ---------------------------------------------------------------- privileges and policies
do $$ declare t text; begin
  foreach t in array array['leave_accrual_rules','expenses','courses','course_completions','certifications','jobs','candidates','candidate_events','clients','deals','conversations','conversation_members','chat_messages'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
revoke all on function app.submit_course(uuid, int[]), app.my_conversations(), app.reachable(), app.directory(text), app.can_write_to(uuid), app.start_conversation(uuid[], text), app.conversation_people(), app.candidate_unit(), app.deal_unit(), app.touch_conversation() from public;
grant execute on function app.submit_course(uuid, int[]), app.my_conversations(), app.directory(text), app.start_conversation(uuid[], text), app.conversation_people() to ripose_team_app;

grant select on leave_accrual_rules, expenses, course_completions, certifications, jobs, candidates, candidate_events, clients, deals, conversations, conversation_members, chat_messages to ripose_team_app;
grant select (id, org_unit_id, title, body, is_required, validity_months, questions, is_active, created_by, created_at) on courses to ripose_team_app;   -- never answer_key
grant insert, update, delete on leave_accrual_rules to ripose_team_app;
grant insert on expenses, courses, course_completions, certifications, jobs, candidates, candidate_events, clients, deals, chat_messages to ripose_team_app;
grant update (status, comment, decided_by, decided_at, reimbursed_by, reimbursed_at) on expenses to ripose_team_app;
grant update (is_active) on courses to ripose_team_app;
grant update (revoked_at) on certifications to ripose_team_app;
grant update (status) on jobs to ripose_team_app;
grant update (stage) on candidates to ripose_team_app;
grant delete on candidates to ripose_team_app;
grant update (name, registration_number, contact_name, contact_email, contact_phone, is_active) on clients to ripose_team_app;
grant update (stage, closed_at) on deals to ripose_team_app;
grant update (last_read_at) on conversation_members to ripose_team_app;
grant update (body, deleted_at) on chat_messages to ripose_team_app;

create policy s on leave_accrual_rules for select using ((select app.uid()) is not null);
create policy w on leave_accrual_rules for all using (org_unit_id = any((select app.perm_units('settings.manage'))::uuid[])) with check (org_unit_id = any((select app.perm_units('settings.manage'))::uuid[]));

create policy s on expenses for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('expenses.approve'))::uuid[]) or org_unit_id = any((select app.perm_units('expenses.pay'))::uuid[]));
create policy i on expenses for insert with check (employee_id = (select app.eid()) and status = 'pending' and decided_by is null and document_id in (select id from documents where uploaded_by = (select app.uid()) and category = 'expense_receipt'));
create policy cancel on expenses for update using (employee_id = (select app.eid()) and status = 'pending') with check (employee_id = (select app.eid()) and status = 'cancelled');
create policy decide on expenses for update using (employee_id is distinct from (select app.eid()) and status = 'pending' and org_unit_id = any((select app.perm_units('expenses.approve'))::uuid[]))
  with check (employee_id is distinct from (select app.eid()) and status in ('approved','rejected') and decided_by = (select app.uid()));
create policy pay on expenses for update using (employee_id is distinct from (select app.eid()) and status = 'approved' and org_unit_id = any((select app.perm_units('expenses.pay'))::uuid[]))
  with check (employee_id is distinct from (select app.eid()) and status = 'reimbursed' and decided_by is not null and reimbursed_by = (select app.uid()));
create policy receipts_s on documents for select using (category = 'expense_receipt' and (org_unit_id = any((select app.perm_units('expenses.approve'))::uuid[]) or org_unit_id = any((select app.perm_units('expenses.pay'))::uuid[])));
create policy receipts_i on documents for insert with check (category = 'expense_receipt' and employee_id = (select app.eid()) and uploaded_by = (select app.uid()));

create policy s on courses for select using ((is_active and org_unit_id = any((select app.my_ancestors())::uuid[])) or org_unit_id = any((select app.perm_units('training.manage'))::uuid[]) or org_unit_id = any((select app.perm_units('training.read'))::uuid[]));
create policy i on courses for insert with check (org_unit_id = any((select app.perm_units('training.manage'))::uuid[]) and created_by = (select app.uid()));
create policy u on courses for update using (org_unit_id = any((select app.perm_units('training.manage'))::uuid[]));
create policy s on course_completions for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('training.read'))::uuid[]));
create policy i on course_completions for insert with check (org_unit_id = any((select app.perm_units('training.manage'))::uuid[]) and employee_id is distinct from (select app.eid()) and source = 'attested' and actor_id = (select app.uid()));
create policy s on certifications for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('training.read'))::uuid[]));
create policy i on certifications for insert with check (org_unit_id = any((select app.perm_units('training.manage'))::uuid[]) and employee_id is distinct from (select app.eid()));
create policy u on certifications for update using (org_unit_id = any((select app.perm_units('training.manage'))::uuid[]) and employee_id is distinct from (select app.eid()));

create policy s on jobs for select using (org_unit_id = any((select app.perm_units('recruiting.manage'))::uuid[]));
create policy i on jobs for insert with check (org_unit_id = any((select app.perm_units('recruiting.manage'))::uuid[]));
create policy u on jobs for update using (org_unit_id = any((select app.perm_units('recruiting.manage'))::uuid[]));
create policy s on candidates for select using (org_unit_id = any((select app.perm_units('recruiting.manage'))::uuid[]));
create policy i on candidates for insert with check (org_unit_id = any((select app.perm_units('recruiting.manage'))::uuid[]) and stage = 'new');
create policy u on candidates for update using (org_unit_id = any((select app.perm_units('recruiting.manage'))::uuid[]));
create policy d on candidates for delete using (org_unit_id = any((select app.perm_units('recruiting.manage'))::uuid[]));
create policy s on candidate_events for select using (candidate_id in (select id from candidates));
create policy i on candidate_events for insert with check (actor_id = (select app.uid()) and candidate_id in (select id from candidates));

create policy s on clients for select using (org_unit_id = any((select app.perm_units('sales.read'))::uuid[]));
create policy w on clients for all using (org_unit_id = any((select app.perm_units('sales.manage'))::uuid[])) with check (org_unit_id = any((select app.perm_units('sales.manage'))::uuid[]));
create policy s on deals for select using (org_unit_id = any((select app.perm_units('sales.read'))::uuid[]));
create policy w on deals for all using (org_unit_id = any((select app.perm_units('sales.manage'))::uuid[])) with check (org_unit_id = any((select app.perm_units('sales.manage'))::uuid[]));

create policy s on conversations for select using (id = any((select app.my_conversations())::uuid[]));
create policy s on conversation_members for select using (conversation_id = any((select app.my_conversations())::uuid[]));
create policy u on conversation_members for update using (user_id = (select app.uid()));
create policy s on chat_messages for select using (conversation_id = any((select app.my_conversations())::uuid[]));
create policy i on chat_messages for insert with check (author_id = (select app.uid()) and conversation_id = any((select app.my_conversations())::uuid[]));
create policy u on chat_messages for update using (author_id = (select app.uid())) with check (author_id = (select app.uid()) and deleted_at is not null);
