-- 0003 — roles, permissions, Row Level Security. A role is always granted ON A UNIT and covers its whole subtree.
insert into roles (key, rank, requires_mfa) values
 ('founder',1,true),('ceo',2,true),('subsidiary_director',3,true),('branch_director',4,true),('regional_director',5,true),
 ('site_director',6,true),('department_head',7,true),('hr_manager',8,true),('payroll_manager',9,true),('accountant',10,true),
 ('sales_manager',11,true),('operations_manager',12,true),
 ('security_agent',13,false),('seller',14,false),('mediator',15,false),('employee',16,false);

insert into role_permissions (role_key, permission)
select r, p from (values
 -- the founder administers the platform but does NOT get private, medical or payroll data
 ('founder', array['employees.read','employees.manage','contracts.read','contracts.manage','planning.read','planning.manage','planning.override','time.read','time.validate','time.export','leave.read','leave.approve','leave.hr','announcements.publish','library.publish','analytics.read','users.manage','roles.any','org.manage','settings.manage','audit.read']),
 ('ceo', array['employees.read','contracts.read','planning.read','time.read','leave.read','leave.approve','announcements.publish','library.publish','analytics.read','audit.read']),
 ('subsidiary_director', array['employees.read','contracts.read','planning.read','time.read','leave.read','leave.approve','announcements.publish','library.publish','analytics.read']),
 ('branch_director', array['employees.read','planning.read','time.read','leave.read','leave.approve','announcements.publish','analytics.read']),
 ('regional_director', array['employees.read','planning.read','time.read','leave.read','leave.approve','announcements.publish','analytics.read']),
 ('site_director', array['employees.read','planning.read','planning.manage','planning.override','time.read','time.validate','leave.read','leave.approve','announcements.publish','analytics.read']),
 ('department_head', array['employees.read','planning.read','planning.manage','time.read','time.validate','leave.read','leave.approve','announcements.publish']),
 ('hr_manager', array['employees.read','employees.manage','employees.private','contracts.read','contracts.manage','documents.read','documents.manage','planning.read','time.read','time.export','leave.read','leave.hr','leave.confidential','announcements.publish','library.publish','analytics.read']),
 ('payroll_manager', array['employees.read','contracts.read','time.read','time.export','leave.read','payslips.manage']),
 ('accountant', array['analytics.read']),
 ('sales_manager', array['employees.read','planning.read','announcements.publish']),
 ('operations_manager', array['employees.read','planning.read','planning.manage','time.read','time.validate','leave.read'])
) v(r, ps), unnest(ps) p;

-- ---------------------------------------------------------------- identity helpers
create function app.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;
create function app.eid() returns uuid language sql stable security definer set search_path = public, app, pg_temp as $$ select id from employees where user_id = app.uid() $$;

/** Units on which the current user holds permission p. Evaluated once per query (InitPlan), not once per row. */
create function app.perm_units(p text) returns uuid[] language sql stable security definer set search_path = public, app, pg_temp as $$
  select coalesce(array_agg(distinct d.id), '{}') from role_assignments ra
  join role_permissions rp on rp.role_key = ra.role_key and rp.permission = p
  join org_units s on s.id = ra.org_unit_id
  join org_units d on d.path <@ s.path
  where ra.user_id = app.uid() and ra.starts_at <= now() and (ra.expires_at is null or ra.expires_at > now())
$$;
create function app.has_perm(p text, unit uuid) returns boolean language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from role_assignments ra
    join role_permissions rp on rp.role_key = ra.role_key and rp.permission = p
    join org_units s on s.id = ra.org_unit_id join org_units u on u.id = unit
    where ra.user_id = app.uid() and u.path <@ s.path and ra.starts_at <= now() and (ra.expires_at is null or ra.expires_at > now()))
$$;
create function app.my_perms() returns text[] language sql stable security definer set search_path = public, app, pg_temp as $$
  select coalesce(array_agg(distinct rp.permission), '{}') from role_assignments ra join role_permissions rp on rp.role_key = ra.role_key
  where ra.user_id = app.uid() and ra.starts_at <= now() and (ra.expires_at is null or ra.expires_at > now())
$$;
/** The user's own unit(s) and every unit above: audience of announcements and library documents. */
create function app.my_ancestors() returns uuid[] language sql stable security definer set search_path = public, app, pg_temp as $$
  select coalesce(array_agg(distinct a.id), '{}') from (
    select org_unit_id from employees where user_id = app.uid()
    union select org_unit_id from role_assignments where user_id = app.uid()) m
  join org_units u on u.id = m.org_unit_id join org_units a on a.path @> u.path
$$;
create function app.my_manager() returns table (first_name text, last_name text, job_title text, work_email text, work_phone text)
language sql stable security definer set search_path = public, app, pg_temp as $$
  select m.first_name, m.last_name, m.job_title, m.work_email, m.work_phone from employees e join employees m on m.id = e.manager_id where e.user_id = app.uid()
$$;

-- ---------------------------------------------------------------- audit & notifications (callable, not writable directly)
create function app.audit(p_action text, p_entity text, p_id text, p_unit uuid default null, p_data jsonb default '{}') returns void
language sql security definer set search_path = public, app, pg_temp as $$
  insert into audit_logs (actor_id, action, entity, entity_id, org_unit_id, data) values (app.uid(), p_action, p_entity, p_id, p_unit, coalesce(p_data, '{}'))
$$;

-- ---------------------------------------------------------------- roles: no privilege escalation, enforced in SQL
create function app.grant_role(p_user uuid, p_role text, p_unit uuid, p_expires timestamptz default null) returns uuid
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare r uuid;
begin
  if p_user = app.uid() then raise exception 'self_grant' using errcode = 'P0001'; end if;
  if not app.has_perm('users.manage', p_unit) then raise exception 'forbidden' using errcode = 'P0001'; end if;
  if p_expires is not null and p_expires <= now() then raise exception 'invalid_date' using errcode = 'P0001'; end if;
  if not app.has_perm('roles.any', p_unit) and exists (
    select 1 from role_permissions where role_key = p_role and not app.has_perm(permission, p_unit)) then
    raise exception 'role_too_high' using errcode = 'P0001';
  end if;
  -- whoever holds a pending activation link could otherwise activate the account and inherit the role
  if (select requires_mfa from roles where key = p_role) and not exists (select 1 from users where id = p_user and status = 'active') then
    raise exception 'account_not_activated' using errcode = 'P0001';
  end if;
  insert into role_assignments (user_id, role_key, org_unit_id, granted_by, expires_at) values (p_user, p_role, p_unit, app.uid(), p_expires)
    on conflict (user_id, role_key, org_unit_id) do update set expires_at = excluded.expires_at, granted_by = excluded.granted_by returning id into r;
  perform app.audit('role.grant', 'user', p_user::text, p_unit, jsonb_build_object('role', p_role, 'expires', p_expires));
  return r;
end $$;
create function app.revoke_role(p_assignment uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare a role_assignments;
begin
  select * into a from role_assignments where id = p_assignment;
  if a.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if not (app.has_perm('users.manage', a.org_unit_id) or (a.granted_by = app.uid() and a.expires_at is not null)) then raise exception 'forbidden' using errcode = 'P0001'; end if;
  if a.role_key = 'founder' then
    perform 1 from role_assignments where role_key = 'founder' for update;
    if (select count(*) from role_assignments ra join users u on u.id = ra.user_id where ra.role_key = 'founder' and ra.expires_at is null and u.status = 'active' and ra.id <> a.id) = 0 then
      raise exception 'last_founder' using errcode = 'P0001';
    end if;
  end if;
  delete from role_assignments where id = p_assignment;
  perform app.audit('role.revoke', 'user', a.user_id::text, a.org_unit_id, jsonb_build_object('role', a.role_key));
end $$;
/** Temporary delegation of one of MY OWN permanent roles to a colleague I manage (max 60 days). */
create function app.delegate_role(p_assignment uuid, p_employee uuid, p_expires timestamptz) returns uuid
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare a role_assignments; target employees; r uuid;
begin
  select * into a from role_assignments where id = p_assignment and user_id = app.uid() and expires_at is null;
  if a.id is null or a.role_key in ('founder','hr_manager','payroll_manager') then raise exception 'not_delegable' using errcode = 'P0001'; end if;
  if p_expires is null or p_expires <= now() or p_expires > now() + interval '60 days' then raise exception 'invalid_date' using errcode = 'P0001'; end if;
  select * into target from employees where id = p_employee and status = 'active' and user_id is not null and user_id <> app.uid() and exists (select 1 from users x where x.id = employees.user_id and x.status = 'active');
  if target.id is null or not app.has_perm('employees.read', target.org_unit_id) then raise exception 'forbidden' using errcode = 'P0001'; end if;
  insert into role_assignments (user_id, role_key, org_unit_id, granted_by, expires_at) values (target.user_id, a.role_key, a.org_unit_id, app.uid(), p_expires)
    on conflict (user_id, role_key, org_unit_id) do nothing returning id into r;
  if r is null then raise exception 'already_exists' using errcode = 'P0001'; end if;
  perform app.audit('role.delegate', 'user', target.user_id::text, a.org_unit_id, jsonb_build_object('role', a.role_key, 'expires', p_expires));
  return r;
end $$;

-- ---------------------------------------------------------------- time clock state machine (atomic, per-employee lock)
create function app.punch_for(p_employee uuid, p_kind text, p_source text, p_kiosk uuid default null) returns text
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare e employees; s work_sessions; b work_breaks; tz text;
begin
  select * into e from employees where id = p_employee for update;
  if e.id is null or e.status <> 'active' then raise exception 'not_active' using errcode = 'P0001'; end if;
  select timezone into tz from org_units where id = e.org_unit_id;
  select * into s from work_sessions where employee_id = e.id and status = 'open';
  -- a session left open for more than 16 h is a forgotten clock-out: flagged for correction, never auto-filled
  if s.id is not null and s.started_at < now() - interval '16 hours' then
    update work_sessions set status = 'incomplete' where id = s.id;
    s := null;
  end if;
  if s.id is not null then select * into b from work_breaks where session_id = s.id and ended_at is null; end if;
  if p_kind = 'in' then
    if s.id is not null then raise exception 'already_in' using errcode = 'P0001'; end if;
    insert into work_sessions (employee_id, org_unit_id, work_date, started_at, source) values (e.id, e.org_unit_id, (now() at time zone tz)::date, now(), p_source);
  elsif p_kind in ('out','break_start','break_end') then
    if s.id is null then raise exception 'not_in' using errcode = 'P0001'; end if;
    if p_kind = 'break_start' then
      if b.id is not null then raise exception 'on_break' using errcode = 'P0001'; end if;
      insert into work_breaks (session_id, started_at) values (s.id, now());
    elsif p_kind = 'break_end' then
      if b.id is null then raise exception 'not_on_break' using errcode = 'P0001'; end if;
      update work_breaks set ended_at = now() where id = b.id;
    else
      update work_breaks set ended_at = now() where session_id = s.id and ended_at is null;
      update work_sessions set ended_at = now(), status = 'closed' where id = s.id;
    end if;
  else raise exception 'invalid' using errcode = 'P0001';
  end if;
  insert into clock_events (employee_id, kind, source, kiosk_id) values (e.id, p_kind, p_source, p_kiosk);
  return case p_kind when 'in' then 'working' when 'break_end' then 'working' when 'break_start' then 'break' else 'off' end;
end $$;
create function app.punch(p_kind text, p_source text) returns text language sql security definer set search_path = public, app, pg_temp as $$
  select app.punch_for(app.eid(), p_kind, case when p_source = 'mobile' then 'mobile' else 'web' end)
$$;

/** Net worked minutes of a session (breaks deducted). */
create function app.session_minutes(p uuid) returns int language sql stable set search_path = public, app, pg_temp as $$
  select greatest(0, floor(extract(epoch from (s.ended_at - s.started_at)) / 60)::int
    - coalesce((select sum(floor(extract(epoch from (coalesce(b.ended_at, s.ended_at) - b.started_at)) / 60))::int from work_breaks b where b.session_id = s.id), 0))
  from work_sessions s where s.id = p and s.status = 'closed'
$$;

/** Who is away, WITHOUT the reason when it is confidential (sick leave…): planners need the fact, not the cause. */
create function app.absences(p_from date, p_to date) returns table (request_id uuid, employee_id uuid, org_unit_id uuid, start_date date, end_date date, half_day boolean, status text, leave_type text)
language sql stable security definer set search_path = public, app, pg_temp as $$
  select l.id, l.employee_id, l.org_unit_id, l.start_date, l.end_date, l.half_day, l.status,
    case when t.is_confidential and not l.org_unit_id = any((select app.perm_units('leave.confidential'))::uuid[]) and l.employee_id is distinct from app.eid() then null else l.leave_type end
  from leave_requests l join leave_types t on t.key = l.leave_type
  where l.start_date <= p_to and l.end_date >= p_from and l.status in ('pending','approved')
    and (l.org_unit_id = any((select app.perm_units('leave.read'))::uuid[]) or l.org_unit_id = any((select app.perm_units('planning.manage'))::uuid[]) or l.employee_id = app.eid())
    and (l.status = 'approved' or not t.is_confidential or l.employee_id = app.eid() or l.org_unit_id = any((select app.perm_units('leave.confidential'))::uuid[]))
$$;

create function app.log_shift() returns trigger language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  insert into shift_log (shift_id, org_unit_id, op, before, after, actor_id) values (coalesce(new.id, old.id), coalesce(new.org_unit_id, old.org_unit_id), lower(tg_op),
    case when tg_op <> 'INSERT' then to_jsonb(old) - 'during' end, case when tg_op <> 'DELETE' then to_jsonb(new) - 'during' end, app.uid());
  return null;
end $$;
create trigger shifts_log after insert or update or delete on shifts for each row execute function app.log_shift();

-- ---------------------------------------------------------------- privileges of the runtime role
grant usage on schema public, app to ripose_team_app;
revoke all on all functions in schema app from public;
grant execute on function app.uid(), app.eid(), app.perm_units(text), app.has_perm(text, uuid), app.my_perms(), app.my_ancestors(), app.my_manager(),
  app.audit(text, text, text, uuid, jsonb), app.grant_role(uuid, text, uuid, timestamptz), app.revoke_role(uuid), app.delegate_role(uuid, uuid, timestamptz),
  app.punch(text, text), app.session_minutes(uuid), app.absences(date, date) to ripose_team_app;
-- (app.punch_for is NOT granted: only the server's kiosk flow may punch for someone else)

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename <> 'schema_migrations' loop
    execute format('alter table %I enable row level security', t);   -- default: deny
  end loop;
end $$;

grant select on org_units, roles, role_permissions, role_assignments, employees, employee_private, contracts, employee_events, audit_logs, notifications,
  labor_rules, public_holidays, shifts, shift_log, planning_overrides, shift_requests, unavailabilities, work_sessions, work_breaks, clock_events, time_corrections, timesheets,
  kiosks, leave_types, leave_policies, leave_requests, leave_decisions, leave_ledger, documents, document_blobs, document_acks, announcements, announcement_reads,
  workflow_definitions, workflow_runs, tasks to ripose_team_app;
grant select (id, email, status, locale, mfa_enabled, last_login_at, created_at) on users to ripose_team_app;   -- never the hashes or MFA secrets
grant insert, update on org_units, employees, employee_private, labor_rules, leave_policies, documents, time_corrections, work_sessions, shift_requests, timesheets, leave_requests to ripose_team_app;
grant insert on contracts, employee_events, planning_overrides, work_breaks, leave_decisions, leave_ledger, document_blobs, document_acks, announcements, announcement_reads to ripose_team_app;
grant insert, update, delete on shifts, unavailabilities to ripose_team_app;
grant delete on timesheets, announcements to ripose_team_app;
grant update (enabled, steps, updated_at) on workflow_definitions to ripose_team_app;
grant update (read_at) on notifications to ripose_team_app;
grant update (status, done_by, done_at) on tasks to ripose_team_app;
grant usage on sequence employee_number_seq to ripose_team_app;

-- ---------------------------------------------------------------- policies
create policy s on roles for select using (true);
create policy s on role_permissions for select using (true);
create policy s on labor_rules for select using (true);
create policy s on public_holidays for select using (true);
create policy s on leave_types for select using (true);
create policy s on leave_policies for select using (true);
create policy s on workflow_definitions for select using (cardinality((select app.perm_units('settings.manage'))) > 0 or cardinality((select app.perm_units('employees.manage'))) > 0);
create policy i on labor_rules for insert with check (cardinality((select app.perm_units('settings.manage'))) > 0);
create policy u on labor_rules for update using (cardinality((select app.perm_units('settings.manage'))) > 0);
create policy u on workflow_definitions for update using (cardinality((select app.perm_units('settings.manage'))) > 0);
create policy i on leave_policies for insert with check (org_unit_id = any((select app.perm_units('settings.manage'))::uuid[]));
create policy u on leave_policies for update using (org_unit_id = any((select app.perm_units('settings.manage'))::uuid[]));

-- the structure (names of units) is internal, non-personal information: visible to every signed-in colleague
create policy s on org_units for select using ((select app.uid()) is not null);
create policy i on org_units for insert with check (parent_id = any((select app.perm_units('org.manage'))::uuid[]));
create policy u on org_units for update using (id = any((select app.perm_units('org.manage'))::uuid[])) with check (id = any((select app.perm_units('org.manage'))::uuid[]) and (parent_id is null or parent_id = any((select app.perm_units('org.manage'))::uuid[])));

create policy s on employees for select using (user_id = (select app.uid()) or org_unit_id = any((select app.perm_units('employees.read'))::uuid[]));
create policy i on employees for insert with check (org_unit_id = any((select app.perm_units('employees.manage'))::uuid[]));
create policy u on employees for update using (org_unit_id = any((select app.perm_units('employees.manage'))::uuid[]));

create policy s on users for select using (id = (select app.uid()) or cardinality((select app.perm_units('roles.any'))) > 0
  or id in (select user_id from employees where org_unit_id = any((select app.perm_units('employees.manage'))::uuid[])));
create policy s on role_assignments for select using (user_id = (select app.uid()) or granted_by = (select app.uid()) or org_unit_id = any((select app.perm_units('users.manage'))::uuid[]));

create policy s on employee_private for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('employees.private'))::uuid[]));
create policy i on employee_private for insert with check (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('employees.private'))::uuid[]));
create policy u on employee_private for update using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('employees.private'))::uuid[]));

create policy s on contracts for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('contracts.read'))::uuid[]));
create policy i on contracts for insert with check (org_unit_id = any((select app.perm_units('contracts.manage'))::uuid[]) and employee_id is distinct from (select app.eid()));
create policy s on employee_events for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('employees.read'))::uuid[]));
create policy i on employee_events for insert with check (org_unit_id = any((select app.perm_units('employees.manage'))::uuid[]) and actor_id = (select app.uid()));

create policy s on audit_logs for select using (org_unit_id = any((select app.perm_units('audit.read'))::uuid[]) or (org_unit_id is null and cardinality((select app.perm_units('roles.any'))) > 0));
create policy s on notifications for select using (user_id = (select app.uid()));
create policy u on notifications for update using (user_id = (select app.uid()));

create policy s on shifts for select using ((employee_id = (select app.eid()) and status = 'published') or org_unit_id = any((select app.perm_units('planning.read'))::uuid[]));
create policy w on shifts for all using (org_unit_id = any((select app.perm_units('planning.manage'))::uuid[])) with check (org_unit_id = any((select app.perm_units('planning.manage'))::uuid[]));
create policy s on shift_log for select using (org_unit_id = any((select app.perm_units('planning.read'))::uuid[]));
create policy s on planning_overrides for select using (org_unit_id = any((select app.perm_units('planning.read'))::uuid[]));
create policy i on planning_overrides for insert with check (org_unit_id = any((select app.perm_units('planning.override'))::uuid[]) and actor_id = (select app.uid()));
create policy s on shift_requests for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('planning.manage'))::uuid[]));
create policy i on shift_requests for insert with check (employee_id = (select app.eid()) and status = 'pending' and shift_id in (select id from shifts where employee_id = (select app.eid())));
create policy u on shift_requests for update using (org_unit_id = any((select app.perm_units('planning.manage'))::uuid[]) and employee_id is distinct from (select app.eid()));
create policy s on unavailabilities for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('planning.manage'))::uuid[]));
create policy i on unavailabilities for insert with check (employee_id = (select app.eid()));
create policy d on unavailabilities for delete using (employee_id = (select app.eid()));

create policy s on work_sessions for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('time.read'))::uuid[]));
create policy i on work_sessions for insert with check (org_unit_id = any((select app.perm_units('time.validate'))::uuid[]) and employee_id is distinct from (select app.eid()) and source = 'correction');
create policy u on work_sessions for update using (org_unit_id = any((select app.perm_units('time.validate'))::uuid[]) and employee_id is distinct from (select app.eid())) with check (status = 'superseded');
create policy s on work_breaks for select using (session_id in (select id from work_sessions));
create policy i on work_breaks for insert with check (session_id in (select id from work_sessions where source = 'correction' and org_unit_id = any((select app.perm_units('time.validate'))::uuid[]) and employee_id is distinct from (select app.eid())));
create policy s on clock_events for select using (employee_id = (select app.eid()) or employee_id in (select id from employees where org_unit_id = any((select app.perm_units('time.read'))::uuid[])));
create policy s on time_corrections for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('time.read'))::uuid[]));
create policy i on time_corrections for insert with check (employee_id = (select app.eid()) and status = 'pending');
create policy u on time_corrections for update using (org_unit_id = any((select app.perm_units('time.validate'))::uuid[]) and employee_id is distinct from (select app.eid()));
create policy s on timesheets for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('time.read'))::uuid[]));
create policy i on timesheets for insert with check (org_unit_id = any((select app.perm_units('time.validate'))::uuid[]) and employee_id is distinct from (select app.eid()) and approved_by = (select app.uid()));
create policy d on timesheets for delete using (org_unit_id = any((select app.perm_units('time.validate'))::uuid[]) and employee_id is distinct from (select app.eid()));
create policy s on kiosks for select using (org_unit_id = any((select app.perm_units('settings.manage'))::uuid[]));

-- a confidential request (health…) is only visible to the employee and authorised HR; managers see app.absences()
create policy s on leave_requests for select using (employee_id = (select app.eid())
  or (org_unit_id = any((select app.perm_units('leave.read'))::uuid[]) and leave_type in (select key from leave_types where not is_confidential))
  or org_unit_id = any((select app.perm_units('leave.confidential'))::uuid[]));
create policy i on leave_requests for insert with check (employee_id = (select app.eid()) and status = 'pending' and step = 0);
create policy cancel on leave_requests for update using (employee_id = (select app.eid()) and status = 'pending') with check (employee_id = (select app.eid()) and status = 'cancelled');
create policy decide on leave_requests for update using (employee_id is distinct from (select app.eid()) and status = 'pending'
  and ((steps[step + 1] = 'manager' and org_unit_id = any((select app.perm_units('leave.approve'))::uuid[])) or (steps[step + 1] = 'hr' and org_unit_id = any((select app.perm_units('leave.hr'))::uuid[]))))
  with check (employee_id is distinct from (select app.eid()));
create policy s on leave_decisions for select using (request_id in (select id from leave_requests));
create policy i on leave_decisions for insert with check (actor_id = (select app.uid()) and request_id in (select id from leave_requests where employee_id is distinct from (select app.eid())));
create policy s on leave_ledger for select using (employee_id = (select app.eid()) or org_unit_id = any((select app.perm_units('leave.read'))::uuid[]));
create policy i on leave_ledger for insert with check (org_unit_id = any((select app.perm_units('leave.hr'))::uuid[]) and employee_id is distinct from (select app.eid()) and actor_id = (select app.uid()));

create policy s on documents for select using (
  employee_id = (select app.eid())
  or (employee_id is null and (org_unit_id = any((select app.my_ancestors())::uuid[]) or org_unit_id = any((select app.perm_units('library.publish'))::uuid[])))
  or (employee_id is not null and case category
        when 'leave_justification' then org_unit_id = any((select app.perm_units('leave.confidential'))::uuid[])
        when 'payslip' then org_unit_id = any((select app.perm_units('payslips.manage'))::uuid[])
        else org_unit_id = any((select app.perm_units('documents.read'))::uuid[]) end));
create policy i on documents for insert with check (uploaded_by = (select app.uid()) and (
  (employee_id = (select app.eid()) and category in ('leave_justification','identity','other'))
  or (employee_id is null and org_unit_id = any((select app.perm_units('library.publish'))::uuid[]))
  or (category = 'payslip' and org_unit_id = any((select app.perm_units('payslips.manage'))::uuid[]))
  or (employee_id is not null and category not in ('payslip','leave_justification') and org_unit_id = any((select app.perm_units('documents.manage'))::uuid[]))));
create policy u on documents for update using ((employee_id is null and org_unit_id = any((select app.perm_units('library.publish'))::uuid[]))
  or (employee_id is not null and category not in ('payslip','leave_justification') and org_unit_id = any((select app.perm_units('documents.manage'))::uuid[])));
create policy s on document_blobs for select using (document_id in (select id from documents));
create policy i on document_blobs for insert with check (document_id in (select id from documents where uploaded_by = (select app.uid())));
create policy s on document_acks for select using (user_id = (select app.uid()) or document_id in (select id from documents where uploaded_by = (select app.uid())));
create policy i on document_acks for insert with check (user_id = (select app.uid()) and document_id in (select id from documents));

create policy s on announcements for select using (org_unit_id = any((select app.my_ancestors())::uuid[]) or org_unit_id = any((select app.perm_units('announcements.publish'))::uuid[]));
create policy i on announcements for insert with check (org_unit_id = any((select app.perm_units('announcements.publish'))::uuid[]) and author_id = (select app.uid()));
create policy d on announcements for delete using (org_unit_id = any((select app.perm_units('announcements.publish'))::uuid[]) and (author_id = (select app.uid()) or cardinality((select app.perm_units('roles.any'))) > 0));
create policy s on announcement_reads for select using (user_id = (select app.uid()) or announcement_id in (select id from announcements where author_id = (select app.uid())));
create policy i on announcement_reads for insert with check (user_id = (select app.uid()) and announcement_id in (select id from announcements));

create policy s on workflow_runs for select using (org_unit_id = any((select app.perm_units('employees.manage'))::uuid[]));
create policy s on tasks for select using (assignee_user_id = (select app.uid()) or (assignee_user_id is null and org_unit_id = any((select app.perm_units('employees.manage'))::uuid[])));
create policy u on tasks for update using (assignee_user_id = (select app.uid()) or (assignee_user_id is null and org_unit_id = any((select app.perm_units('employees.manage'))::uuid[])));
