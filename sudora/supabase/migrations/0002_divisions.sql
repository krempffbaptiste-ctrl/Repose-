-- SUDORA 2.0 : candidatures, projets, opportunités, accompagnements, médias, témoignages, espace partenaire.
alter type event_category add value if not exists 'dinner';
alter type event_category add value if not exists 'prive';
alter table membership_plans add column trial_days integer not null default 30 check (trial_days between 0 and 90); -- remplace trial_months
alter table users add column approval text not null default 'pending' check (approval in ('pending','approved','refused'));
alter table member_profiles add column showcase boolean not null default false; -- accord explicite pour paraître sur la page d’accueil
alter table business_profiles add column offer text not null default '', add column clients text not null default '', add column size text not null default '', add column stage text not null default 'idee' check (stage in ('idee','lancement','activite','croissance'));

create table projects (id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, title text not null check (length(title) between 2 and 120), stage text not null check (stage in ('idee','lancement','activite','croissance')), sector text not null default '', summary text not null check (length(summary) between 20 and 1500), seeks text[] not null default '{}', shared boolean not null default false, status text not null default 'soumis' check (status in ('soumis','valide','ajuster','clos')), feedback text not null default '', created_at timestamptz not null default now());
create index on projects (user_id); create index on projects (status, created_at desc);
create table project_steps (id uuid primary key default gen_random_uuid(), project_id uuid not null references projects(id) on delete cascade, title text not null, due_on date, done boolean not null default false);
create index on project_steps (project_id);

create table opportunities (id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete cascade, kind text not null check (kind in ('collaborateur','partenaire','mission','commerciale')), title text not null check (length(title) between 5 and 140), body text not null check (length(body) between 20 and 2000), city_id text not null references cities(id), sector text not null default '', until_on date not null, status text not null default 'attente' check (status in ('attente','publie','refuse','close')), created_at timestamptz not null default now());
create index on opportunities (status, until_on); create index on opportunities (user_id);
create table opportunity_replies (id uuid primary key default gen_random_uuid(), opportunity_id uuid not null references opportunities(id) on delete cascade, user_id uuid not null references users(id) on delete cascade, body text not null check (length(body) between 10 and 1000), status text not null default 'envoyee' check (status in ('envoyee','retenue','ecartee')), created_at timestamptz not null default now(), unique (opportunity_id, user_id));
create index on opportunity_replies (user_id);

create table supports (id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete set null, project_id uuid references projects(id) on delete set null, track text not null check (track in ('creation','business-model','etude-de-marche','offre','clients','strategie','developpement')), need text not null, goal text not null default '', status text not null default 'demande' check (status in ('demande','etude','proposition','encours','termine','refuse')), advisor text not null default '', created_at timestamptz not null default now());
create index on supports (user_id); create index on supports (status);
-- Contrat distinct de l’adhésion. Sans les deux signatures, aucune commission ne peut être calculée.
create table support_contracts (support_id uuid primary key references supports(id) on delete cascade, mode text not null check (mode in ('inclus','forfait','succes')), flat_cents integer not null default 0 check (flat_cents >= 0), pct numeric(5,2) not null default 0 check (pct between 0 and 100), trigger_text text not null default '', cap_cents integer not null default 0 check (cap_cents >= 0), from_on date not null, until_on date not null, member_signed_at timestamptz, club_signed_at timestamptz, document_path text,
  check (until_on > from_on), check (mode <> 'succes' or (pct > 0 and trigger_text <> '')), check (mode <> 'forfait' or flat_cents > 0), check (mode = 'succes' or (pct = 0 and cap_cents = 0)), check (club_signed_at is null or member_signed_at is not null));
create table support_steps (id uuid primary key default gen_random_uuid(), support_id uuid not null references supports(id) on delete cascade, title text not null, due_on date, done boolean not null default false);
create index on support_steps (support_id);
create table support_results (id uuid primary key default gen_random_uuid(), support_id uuid not null references supports(id) on delete cascade, label text not null, base_cents integer not null check (base_cents > 0), occurred_on date not null, declared_by text not null check (declared_by in ('member','club')), status text not null default 'declare' check (status in ('declare','valide','conteste')), created_at timestamptz not null default now());
create index on support_results (support_id, occurred_on);

create table articles (id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, kind text not null check (kind in ('interview','portrait','podcast','video','reportage','actualite')), summary text not null default '', body text not null default '', photo text, media_url text check (media_url is null or media_url ~ '^https://'), status text not null default 'brouillon' check (status in ('brouillon','publie')), published_at timestamptz, is_demo boolean not null default false);
create index on articles (status, published_at desc);
create table testimonials (id uuid primary key default gen_random_uuid(), user_id uuid not null unique references users(id) on delete cascade, display_name text not null, body text not null check (length(body) between 30 and 600), consent_at timestamptz not null, status text not null default 'propose' check (status in ('propose','publie','refuse')), created_at timestamptz not null default now());

create table partner_users (user_id uuid primary key references users(id) on delete cascade, contact_id uuid not null references crm_contacts(id) on delete cascade);
create index on partner_users (contact_id);
create table partner_proposals (id uuid primary key default gen_random_uuid(), contact_id uuid not null references crm_contacts(id) on delete cascade, kind text not null check (kind in ('accueil','sponsoring','avantage','prestation')), title text not null check (length(title) between 5 and 140), body text not null default '', status text not null default 'attente' check (status in ('attente','acceptee','refusee')), created_at timestamptz not null default now());
create index on partner_proposals (contact_id);

/* ——— Droits ——— */
create function private.approved(uid uuid) returns boolean language sql stable security definer set search_path = '' as $$ select private.active_member(uid) and exists (select 1 from public.users u where u.id = uid and u.approval = 'approved') $$;
create or replace function private.can_see(owner uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select owner = auth.uid() or private.is_admin() or (private.approved(auth.uid()) and private.approved(owner) and exists (
    select 1 from public.member_profiles p where p.user_id = owner and (p.visibility = 'members' or (p.visibility = 'connections' and private.connected(owner, auth.uid()))))) $$;
create function private.owns_support(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.supports s where s.id = p and s.user_id = auth.uid()) $$;
create function private.owns_project(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.projects x where x.id = p and x.user_id = auth.uid()) $$;
create function private.owns_opportunity(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.opportunities o where o.id = p and o.user_id = auth.uid()) $$;
create function private.partner_of(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.partner_users x where x.user_id = auth.uid() and x.contact_id = p) $$;

/* ——— Le contrat signé est figé ; changer un terme efface les accords ——— */
create function private.guard_contract() returns trigger language plpgsql set search_path = '' as $$ begin
  if tg_op = 'INSERT' then
    if new.member_signed_at is not null or new.club_signed_at is not null then raise exception 'un contrat se crée sans signature' using errcode = '42501'; end if; return new;
  end if;
  if old.member_signed_at is not null and old.club_signed_at is not null then raise exception 'contrat signé, non modifiable' using errcode = '42501'; end if;
  if (new.mode, new.flat_cents, new.pct, new.trigger_text, new.cap_cents, new.from_on, new.until_on) is distinct from (old.mode, old.flat_cents, old.pct, old.trigger_text, old.cap_cents, old.from_on, old.until_on) then new.member_signed_at := null; new.club_signed_at := null; end if;
  return new; end $$;
create trigger contrat_fige before insert or update on support_contracts for each row execute function private.guard_contract();
-- Réécrire un projet déjà relu le renvoie en relecture.
create function private.recheck_project() returns trigger language plpgsql set search_path = '' as $$ begin if old.status = 'valide' and (new.title, new.summary) is distinct from (old.title, old.summary) then new.status := 'soumis'; end if; return new; end $$;
create trigger relire_projet before update on projects for each row execute function private.recheck_project();
-- Suppression d’un compte : les demandes non signées disparaissent, les contrats signés restent sans texte personnel.
create function private.forget_supports() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  delete from public.supports s where s.user_id = old.id and not exists (select 1 from public.support_contracts c where c.support_id = s.id and c.member_signed_at is not null and c.club_signed_at is not null);
  update public.supports set need = '', goal = '' where user_id = old.id; return old; end $$;
create trigger oublier_accompagnements before delete on users for each row execute function private.forget_supports();

create function decide_application(p_user uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not private.is_admin() then raise exception 'réservé aux administrateurs' using errcode = '42501'; end if;
  update public.users set approval = case when p_ok then 'approved' else 'refused' end where id = p_user and approval = 'pending'; if not found then raise exception 'candidature introuvable' using errcode = 'P0002'; end if;
  insert into public.audit_logs (actor_id, action, target) values (auth.uid(), case when p_ok then 'candidature validée' else 'candidature refusée' end, p_user::text);
  insert into public.notifications (user_id, title) values (p_user, case when p_ok then 'Candidature validée' else 'Candidature non retenue' end); end $$;
create function reply_opportunity(p_id uuid, p_body text) returns uuid language plpgsql security definer set search_path = '' as $$ declare o public.opportunities; r uuid; begin
  if not private.approved(auth.uid()) then raise exception 'membre validé requis' using errcode = '42501'; end if;
  select * into o from public.opportunities where id = p_id; if not found or o.status <> 'publie' or o.until_on < current_date or o.user_id = auth.uid() then raise exception 'opportunité fermée' using errcode = 'P0001'; end if;
  insert into public.opportunity_replies (opportunity_id, user_id, body) values (p_id, auth.uid(), p_body) returning id into r;
  if o.user_id is not null then insert into public.notifications (user_id, title, body) values (o.user_id, 'Nouvelle réponse', o.title); end if; return r; end $$;
create function settle_reply(p_reply uuid, p_keep boolean) returns void language plpgsql security definer set search_path = '' as $$ declare r public.opportunity_replies; o public.opportunities; begin
  select * into r from public.opportunity_replies where id = p_reply for update; select * into o from public.opportunities where id = r.opportunity_id;
  if r.id is null or r.status <> 'envoyee' or not (o.user_id = auth.uid() or (o.user_id is null and private.is_admin())) then raise exception 'réponse introuvable' using errcode = 'P0002'; end if;
  update public.opportunity_replies set status = case when p_keep then 'retenue' else 'ecartee' end where id = r.id;
  if p_keep and o.user_id is not null then insert into public.connections (requester_id, addressee_id, status, note) values (r.user_id, o.user_id, 'accepted', left(o.title, 400)) on conflict (least(requester_id, addressee_id), greatest(requester_id, addressee_id)) do update set status = 'accepted'; end if;
  insert into public.notifications (user_id, title, body) values (r.user_id, case when p_keep then 'Votre réponse est retenue' else 'Réponse non retenue' end, o.title); end $$;
create function sign_support(p_support uuid) returns void language plpgsql security definer set search_path = '' as $$ declare c public.support_contracts; mine boolean := private.owns_support(p_support); begin
  select * into c from public.support_contracts where support_id = p_support for update;
  if c.support_id is null or not (mine or private.is_admin()) or not exists (select 1 from public.supports where id = p_support and status = 'proposition') then raise exception 'proposition introuvable' using errcode = 'P0002'; end if;
  if mine then update public.support_contracts set member_signed_at = now() where support_id = p_support;
  elsif c.member_signed_at is null then raise exception 'le membre signe en premier' using errcode = 'P0001';
  else update public.support_contracts set club_signed_at = now() where support_id = p_support; update public.supports set status = 'encours' where id = p_support;
    insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'accompagnement signé', p_support::text); end if; end $$;
create function declare_result(p_support uuid, p_label text, p_base_cents integer, p_on date) returns uuid language plpgsql security definer set search_path = '' as $$ declare mine boolean := private.owns_support(p_support); r uuid; begin
  if not (mine or private.is_admin()) or p_on > current_date or not exists (select 1 from public.supports where id = p_support and status = 'encours') then raise exception 'déclaration impossible' using errcode = '42501'; end if;
  insert into public.support_results (support_id, label, base_cents, occurred_on, declared_by) values (p_support, p_label, p_base_cents, p_on, case when mine then 'member' else 'club' end) returning id into r; return r; end $$;
-- Celui qui déclare un résultat ne peut pas le valider lui-même.
create function judge_result(p_result uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$ declare r public.support_results; mine boolean; begin
  select * into r from public.support_results where id = p_result for update; mine := private.owns_support(r.support_id);
  if r.id is null or r.status <> 'declare' or not ((r.declared_by = 'club' and mine) or (r.declared_by = 'member' and private.is_admin() and not mine)) then raise exception 'validation impossible' using errcode = '42501'; end if;
  update public.support_results set status = case when p_ok then 'valide' else 'conteste' end where id = p_result; end $$;
-- Commission due, plafonnée. Une ligne n’existe que si toutes les conditions du contrat sont réunies.
create view success_fees with (security_invoker = true) as
  select x.support_id, x.result_id, case when x.cap_cents = 0 then x.full_cents else least(x.full_cents, greatest(0, x.cap_cents - coalesce(x.before_cents, 0))) end as fee_cents from (
    select c.support_id, r.id as result_id, c.cap_cents, round(r.base_cents * c.pct / 100)::bigint as full_cents, sum(round(r.base_cents * c.pct / 100)::bigint) over (partition by c.support_id order by r.occurred_on, r.id rows between unbounded preceding and 1 preceding) as before_cents
    from support_contracts c join support_results r on r.support_id = c.support_id
    where c.mode = 'succes' and c.member_signed_at is not null and c.club_signed_at is not null and r.status = 'valide' and r.occurred_on between c.from_on and c.until_on) x;

/* ——— RLS ——— */
do $$ declare t text; begin
  foreach t in array array['projects','project_steps','opportunities','opportunity_replies','supports','support_contracts','support_steps','support_results','articles','testimonials','partner_users','partner_proposals'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('create policy admin_read on public.%I for select to authenticated using (private.is_admin())', t); execute format('grant select on public.%I to authenticated', t);
  end loop;
  foreach t in array array['articles','partner_users'] loop execute format('grant insert, update, delete on public.%I to authenticated', t); execute format('create policy admin_write on public.%I for all to authenticated using (private.is_admin()) with check (private.is_admin())', t); end loop;
  foreach t in array array['projects','opportunities','supports','support_contracts','support_steps','partner_proposals','testimonials'] loop execute format('create policy admin_insert on public.%I for insert to authenticated with check (private.is_admin())', t); execute format('create policy admin_update on public.%I for update to authenticated using (private.is_admin()) with check (private.is_admin())', t); end loop;
end $$;
revoke all on success_fees from anon, authenticated; grant select on success_fees to authenticated;
-- Le statut et l’avis du club passent par des fonctions réservées aux administrateurs : les colonnes ne sont pas ouvertes en écriture.
create function review(p_table text, p_id uuid, p_status text, p_feedback text default null) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not private.is_admin() then raise exception 'réservé aux administrateurs' using errcode = '42501'; end if;
  case p_table
    when 'projects' then update public.projects set status = p_status, feedback = coalesce(p_feedback, feedback) where id = p_id;
    when 'opportunities' then update public.opportunities set status = p_status where id = p_id;
    when 'testimonials' then update public.testimonials set status = p_status where id = p_id;
    when 'partner_proposals' then update public.partner_proposals set status = p_status where id = p_id;
    when 'supports' then if p_status not in ('etude','proposition','termine','refuse') then raise exception 'statut réservé à la signature' using errcode = '42501'; end if; update public.supports set status = p_status, advisor = coalesce(p_feedback, advisor) where id = p_id;
    else raise exception 'table inconnue' using errcode = '22023'; end case;
  insert into public.audit_logs (actor_id, action, target) values (auth.uid(), p_table || ' : ' || p_status, p_id::text); end $$;

grant insert (user_id, title, stage, sector, summary, seeks, shared), update (title, stage, sector, summary, seeks, shared), delete on projects to authenticated;
create policy visible on projects for select to authenticated using (user_id = auth.uid() or (shared and status = 'valide' and private.approved(auth.uid()) and private.approved(user_id)));
create policy own_insert on projects for insert to authenticated with check (user_id = auth.uid());
create policy own_update on projects for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_delete on projects for delete to authenticated using (user_id = auth.uid());
grant insert, update, delete on project_steps to authenticated;
create policy own on project_steps for all to authenticated using (private.owns_project(project_id)) with check (private.owns_project(project_id));
grant insert (user_id, kind, title, body, city_id, sector, until_on), delete on opportunities to authenticated;
create policy visible on opportunities for select to authenticated using (user_id = auth.uid() or (status = 'publie' and private.approved(auth.uid())));
create policy own_insert on opportunities for insert to authenticated with check (user_id = auth.uid() and private.active_member(auth.uid()));
create policy own_delete on opportunities for delete to authenticated using (user_id = auth.uid());
create policy parties on opportunity_replies for select to authenticated using (user_id = auth.uid() or private.owns_opportunity(opportunity_id));
grant insert (user_id, project_id, track, need, goal) on supports to authenticated;
create policy own on supports for select to authenticated using (user_id = auth.uid());
create policy own_insert on supports for insert to authenticated with check (user_id = auth.uid() and private.active_member(auth.uid()) and (project_id is null or private.owns_project(project_id)));
grant insert (support_id, mode, flat_cents, pct, trigger_text, cap_cents, from_on, until_on), update (mode, flat_cents, pct, trigger_text, cap_cents, from_on, until_on) on support_contracts to authenticated; -- politiques admin_insert et admin_update
grant insert, update on support_steps to authenticated;
create policy own on support_contracts for select to authenticated using (private.owns_support(support_id));
create policy own on support_steps for select to authenticated using (private.owns_support(support_id));
create policy own on support_results for select to authenticated using (private.owns_support(support_id));
grant select on articles to anon; create policy public_read on articles for select to anon, authenticated using (status = 'publie');
grant select (id, display_name, body, created_at, status) on testimonials to anon; grant insert (user_id, display_name, body, consent_at), delete on testimonials to authenticated;
create policy public_read on testimonials for select to anon, authenticated using (status = 'publie');
create policy own on testimonials for select to authenticated using (user_id = auth.uid());
create policy own_insert on testimonials for insert to authenticated with check (user_id = auth.uid() and private.approved(auth.uid()));
create policy own_delete on testimonials for delete to authenticated using (user_id = auth.uid());
create policy own on partner_users for select to authenticated using (user_id = auth.uid());
grant insert (contact_id, kind, title, body) on partner_proposals to authenticated;
create policy own on partner_proposals for select to authenticated using (private.partner_of(contact_id));
create policy own_insert on partner_proposals for insert to authenticated with check (private.partner_of(contact_id));

revoke execute on function decide_application(uuid, boolean), reply_opportunity(uuid, text), settle_reply(uuid, boolean), sign_support(uuid), declare_result(uuid, text, integer, date), judge_result(uuid, boolean), review(text, uuid, text, text) from public, anon;
grant execute on function decide_application(uuid, boolean), reply_opportunity(uuid, text), settle_reply(uuid, boolean), sign_support(uuid), declare_result(uuid, text, integer, date), judge_result(uuid, boolean), review(text, uuid, text, text) to authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.approved(uuid), private.owns_support(uuid), private.owns_project(uuid), private.owns_opportunity(uuid), private.partner_of(uuid) to authenticated;
