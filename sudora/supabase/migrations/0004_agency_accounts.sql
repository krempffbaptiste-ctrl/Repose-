-- Comptes réels de SUDORA Business Services : liaison des accès, documents, journal, réglages, brouillons de devis.
alter table agency_contacts add column portal boolean not null default false; -- l’accès à l’espace client s’ouvre explicitement
alter table agency_contacts drop constraint agency_contacts_user_id_key; create index on agency_contacts (user_id);
create index on agency_contacts (lower(email));
alter table agency_invites add column dept text not null default '', add column deadline date;
alter table agency_mission_crew add column deal_id uuid references agency_deals(id) on delete restrict, add column title text not null default '', add column model text not null default 'soustraitance';
create table agency_settings (id boolean primary key default true check (id), data jsonb not null);
create table agency_logs (id bigint generated always as identity primary key, deal_id uuid not null references agency_deals(id) on delete cascade, body text not null, created_at timestamptz not null default now());
create index on agency_logs (deal_id, id desc);
create table agency_documents (id uuid primary key default gen_random_uuid(), deal_id uuid not null references agency_deals(id) on delete cascade, name text not null check (length(name) between 1 and 120), size integer not null check (size between 0 and 400000), data text not null check (length(data) <= 560000 and data ~ '^data:[^;,]*;base64,'), created_at timestamptz not null default now());
create index on agency_documents (deal_id);
-- Codes de connexion : freine les envois répétés et les essais au hasard.
create table agency_login_events (id bigint generated always as identity primary key, email text not null, kind text not null check (kind in ('envoi','essai')), created_at timestamptz not null default now());
create index on agency_login_events (email, created_at);

-- Un brouillon peut être incomplet ; l’envoi vérifie tout.
alter table agency_quote_lines drop constraint agency_quote_lines_price_cents_check, add check (price_cents >= 0);
alter table agency_line_costs drop constraint agency_line_costs_cost_cents_check, add check (cost_cents >= 0), alter column provider_id drop not null;
do $$ declare c text; begin select conname into c from pg_constraint where conrelid = 'agency_quotes'::regclass and pg_get_constraintdef(oid) like '%mandat%client_fee_pct%'; execute format('alter table agency_quotes drop constraint %I', c); end $$;
alter table agency_quotes add check (model = 'mandat' or client_fee_pct = 0);
create function private.quote_complete() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  if new.status = 'envoye' and old.status = 'brouillon' and ((new.model = 'mandat' and new.client_fee_pct <= 0) or exists (select 1 from public.agency_quote_lines l left join public.agency_line_costs c on c.line_id = l.id where l.quote_id = new.id and (l.price_cents <= 0 or trim(l.label) = '' or c.provider_id is null or c.cost_cents <= 0))) then raise exception 'devis incomplet' using errcode = 'P0001'; end if; return new; end $$;
create trigger devis_complet before update on agency_quotes for each row execute function private.quote_complete();

/* ——— Accès ——— */
/** Qui est connecté : équipe, prestataire ou client. Aucune donnée interne. */
create function agency_me() returns jsonb language sql stable security definer set search_path = '' as $$ select coalesce(
  case when private.is_admin() then jsonb_build_object('role','admin','id','admin') end,
  (select jsonb_build_object('role','provider','id',p.id) from public.agency_providers p where p.user_id = auth.uid()),
  (select jsonb_build_object('role','client','id',c.id,'company',jsonb_build_object('id',o.id,'name',o.name)) from public.agency_contacts c join public.agency_companies o on o.id = c.company_id where c.user_id = auth.uid() order by c.created_at, c.id limit 1)) $$;
/** Faut-il envoyer un code à cette adresse ? Une par minute, cinq par heure. Réservé au serveur. */
create function agency_code_allowed(p_email text) returns boolean language plpgsql security definer set search_path = '' as $$ declare e text := lower(trim(p_email)); begin
  perform pg_advisory_xact_lock(hashtextextended(e, 0)); delete from public.agency_login_events where created_at < now() - interval '1 day';
  if not exists (select 1 from public.agency_contacts where lower(email) = e and portal) and not exists (select 1 from public.agency_providers where lower(email) = e) and not exists (select 1 from public.admin_users a join public.users u on u.id = a.user_id where lower(u.email) = e) then return false; end if;
  if exists (select 1 from public.agency_login_events where email = e and kind = 'envoi' and created_at > now() - interval '1 minute') or (select count(*) from public.agency_login_events where email = e and kind = 'envoi' and created_at > now() - interval '1 hour') >= 5 then return false; end if;
  insert into public.agency_login_events (email, kind) values (e, 'envoi'); return true; end $$;
/** Dix essais par heure et par adresse. */
create function agency_code_attempt(p_email text) returns boolean language plpgsql security definer set search_path = '' as $$ declare e text := lower(trim(p_email)); begin
  perform pg_advisory_xact_lock(hashtextextended(e, 1)); if (select count(*) from public.agency_login_events where email = e and kind = 'essai' and created_at > now() - interval '1 hour') >= 10 then return false; end if;
  insert into public.agency_login_events (email, kind) values (e, 'essai'); return true; end $$;
/** Relie le compte aux fiches portant la même adresse. Appelée par le serveur, juste après la vérification du code. Renvoie le nombre de liens créés. */
create function agency_link(p_user uuid) returns integer language plpgsql security definer set search_path = '' as $$ declare e text; n integer; m integer; begin
  select lower(email) into e from public.users where id = p_user; if e is null then return 0; end if;
  update public.agency_contacts set user_id = p_user where lower(email) = e and portal and user_id is null; get diagnostics n = row_count;
  update public.agency_providers set user_id = p_user where lower(email) = e and user_id is null; get diagnostics m = row_count; return n + m; end $$;
create function set_portal(p_contact uuid, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin();
  if p_on and not exists (select 1 from public.agency_contacts where id = p_contact and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then raise exception 'adresse e-mail requise' using errcode = 'P0001'; end if;
  update public.agency_contacts set portal = p_on, user_id = case when p_on then user_id end where id = p_contact; insert into public.audit_logs (actor_id, action, target) values (auth.uid(), case when p_on then 'espace client ouvert' else 'espace client fermé' end, p_contact::text); end $$;
-- Changer l’adresse d’un contact ou d’un prestataire coupe l’accès de l’ancienne.
create function private.unlink_on_email() returns trigger language plpgsql set search_path = '' as $$ begin if lower(new.email) is distinct from lower(old.email) then new.user_id := null; end if; return new; end $$;
create trigger adresse_changee before update of email on agency_contacts for each row execute function private.unlink_on_email();
create trigger adresse_changee before update of email on agency_providers for each row execute function private.unlink_on_email();
-- Personne ne relie un compte à la main depuis l’API.
revoke insert, update on agency_contacts, agency_providers from authenticated;
grant insert (company_id, name, job, email, phone, decides, opt_out_on), update (name, job, email, phone, decides, opt_out_on) on agency_contacts to authenticated;
grant insert (name, contact_name, email, city, country, depts, pitch, languages), update (paused) on agency_providers to authenticated;

/* ——— Demandes ——— */
create function private.add_docs(p_deal uuid, p jsonb) returns void language plpgsql set search_path = '' as $$ begin
  if jsonb_typeof(p) is distinct from 'array' then return; end if; if jsonb_array_length(p) > 3 then raise exception 'trois documents au plus' using errcode = 'P0001'; end if;
  insert into public.agency_documents (deal_id, name, size, data) select p_deal, d->>'name', (d->>'size')::integer, d->>'data' from jsonb_array_elements(p) d; end $$;
create or replace function submit_service_request(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$ declare co uuid; ct uuid; d uuid; begin
  insert into public.agency_companies (name, registration, sector, city, country, source) values (p->>'company', coalesce(p->>'siren',''), coalesce(p->>'sector',''), coalesce(p->>'city',''), coalesce(nullif(p->>'country',''),'France'), 'demande déposée sur le site') returning id into co;
  insert into public.agency_contacts (company_id, name, job, email, phone, portal) values (co, p->>'name', coalesce(p->>'role',''), p->>'email', coalesce(p->>'phone',''), true) returning id into ct;
  insert into public.agency_deals (company_id, contact_id, dept, title, problem, goal, budget_cents, deadline, consent_at) values (co, ct, p->>'dept', p->>'title', p->>'problem', coalesce(p->>'goal',''), coalesce((p->>'budgetCents')::bigint,0), (p->>'deadline')::date, now()) returning id into d; return d; end $$;
/** Nouvelle demande d’un client connecté : rattachée à sa propre entreprise. */
create function client_request(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$ declare c public.agency_contacts; d uuid; begin
  select * into c from public.agency_contacts where user_id = auth.uid() order by created_at, id limit 1; if c.id is null then raise exception 'espace client requis' using errcode = '42501'; end if;
  insert into public.agency_deals (company_id, contact_id, dept, title, problem, goal, budget_cents, deadline, consent_at) values (c.company_id, c.id, p->>'dept', p->>'title', p->>'problem', coalesce(p->>'goal',''), coalesce((p->>'budgetCents')::bigint,0), nullif(p->>'deadline','')::date, now()) returning id into d; perform private.add_docs(d, p->'docs'); return d; end $$;
create function move_deal(p_deal uuid, p_stage text, p_reason text default '') returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin();
  if exists (select 1 from public.agency_deals where id = p_deal and stage = 'won') then raise exception 'affaire gagnée' using errcode = 'P0001'; end if;
  if p_stage = 'lost' then update public.agency_quotes set status = 'remplace' where deal_id = p_deal and status in ('brouillon','envoye'); update public.agency_invites set status = 'retiree' where deal_id = p_deal and status = 'envoyee'; end if;
  update public.agency_deals set stage = p_stage, lost_reason = case when p_stage = 'lost' then p_reason else '' end, closed_at = case when p_stage = 'lost' then now() end where id = p_deal; if not found then raise exception 'demande introuvable' using errcode = 'P0002'; end if; end $$;
create function add_meeting(p_deal uuid, p_at timestamp, p_mode text) returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin(); insert into public.agency_meetings (deal_id, starts_at, mode) values (p_deal, p_at at time zone 'Europe/Paris', p_mode); insert into public.agency_logs (deal_id, body) values (p_deal, 'Rendez-vous prévu le ' || to_char(p_at, 'DD/MM/YYYY') || '.'); end $$;
create function add_agency_log(p_deal uuid, p_body text) returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin(); insert into public.agency_logs (deal_id, body) values (p_deal, left(p_body, 500)); end $$;
create function erase_company(p_company uuid) returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin();
  if exists (select 1 from public.agency_quotes q join public.agency_deals d on d.id = q.deal_id where d.company_id = p_company and q.status = 'accepte') then raise exception 'un contrat existe : les pièces doivent être conservées' using errcode = 'P0001'; end if;
  delete from public.agency_quotes where deal_id in (select id from public.agency_deals where company_id = p_company); delete from public.agency_deals where company_id = p_company; delete from public.agency_companies where id = p_company;
  insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'fiche entreprise effacée', p_company::text); end $$;

/* ——— Prestataires ——— */
create function save_provider(p_id uuid, p jsonb) returns void language plpgsql security definer set search_path = '' as $$ declare mine boolean := private.is_provider(p_id); begin
  if not (mine or private.is_admin()) then raise exception 'accès refusé' using errcode = '42501'; end if;
  update public.agency_providers set name = p->>'name', contact_name = p->>'contact', phone = p->>'phone', registration = p->>'siren', city = p->>'city', country = p->>'country', pitch = p->>'pitch', availability = p->>'availability', available_from = (p->>'from')::date,
    depts = array(select jsonb_array_elements_text(p->'depts')), skills = array(select jsonb_array_elements_text(p->'skills')), languages = array(select jsonb_array_elements_text(p->'languages')) where id = p_id;
  delete from public.agency_provider_rates where provider_id = p_id; insert into public.agency_provider_rates (provider_id, label, unit, cents) select p_id, r->>'label', r->>'unit', (r->>'cents')::bigint from jsonb_array_elements(p->'rates') r;
  delete from public.agency_provider_references where provider_id = p_id; insert into public.agency_provider_references (provider_id, client, work) select p_id, r->>'client', r->>'what' from jsonb_array_elements(p->'references') r; end $$;
create function withdraw_invite(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$ declare i public.agency_invites; begin perform private.need_admin(); select * into i from public.agency_invites where id = p_id for update;
  if i.id is null or i.status not in ('envoyee','acceptee') then raise exception 'proposition close' using errcode = 'P0001'; end if;
  if exists (select 1 from public.agency_quotes q join public.agency_quote_lines l on l.quote_id = q.id join public.agency_line_costs c on c.line_id = l.id where q.deal_id = i.deal_id and q.status in ('envoye','accepte') and c.provider_id = i.provider_id) then raise exception 'ce prestataire figure dans un devis envoyé' using errcode = 'P0001'; end if;
  update public.agency_invites set status = 'retiree' where id = p_id; end $$;
create function complete_step(p_step uuid, p_done boolean) returns void language plpgsql security definer set search_path = '' as $$ begin
  update public.agency_steps s set done = p_done where s.id = p_step and (private.is_admin() or (s.provider_id is not null and private.is_provider(s.provider_id) and p_done)); if not found then raise exception 'étape introuvable' using errcode = '42501'; end if; end $$;

/* ——— Devis ——— */
create function save_quote(p_id uuid, p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$ declare q uuid := p_id; l jsonb; x uuid; m text := p->>'model'; begin perform private.need_admin();
  if q is null then insert into public.agency_quotes (deal_id, model, until_on) values ((p->>'dealId')::uuid, m, (p->>'until')::date) returning id into q; insert into public.agency_quote_private (quote_id) values (q);
  else select model into m from public.agency_quotes where id = q and status = 'brouillon' for update; if not found then raise exception 'devis non modifiable' using errcode = 'P0001'; end if; end if;
  update public.agency_quotes set client_fee_pct = case when m = 'mandat' then (p->>'pct')::numeric else 0 end, due_trigger = p->>'trigger', vat = (p->>'vat')::numeric, deposit_pct = (p->>'depositPct')::integer, pay_days = (p->>'payDays')::integer, scope = p->>'scope', excluded = p->>'excluded', warranty = p->>'warranty', days = (p->>'days')::integer, until_on = (p->>'until')::date where id = q;
  update public.agency_quote_private set commission_pct = case when m = 'apport' then (p->>'pct')::numeric else 0 end, fees_cents = (p->>'feesCents')::bigint where quote_id = q;
  delete from public.agency_quote_lines where quote_id = q;
  for l in select value from jsonb_array_elements(p->'lines') loop insert into public.agency_quote_lines (quote_id, label, price_cents) values (q, l->>'label', (l->>'priceCents')::bigint) returning id into x;
    insert into public.agency_line_costs (line_id, provider_id, cost_cents) values (x, nullif(l->>'providerId','')::uuid, case when m = 'soustraitance' then (l->>'costCents')::bigint else (l->>'priceCents')::bigint end); end loop; return q; end $$;
alter table agency_quote_lines add column pos bigint generated always as identity;
create or replace function accept_quote(p_quote uuid, p_name text, p_proof text default '') returns uuid language plpgsql security definer set search_path = '' as $$ declare q public.agency_quotes; m uuid; mine boolean; begin
  select * into q from public.agency_quotes where id = p_quote for update; mine := private.client_of_quote(p_quote);
  if q.id is null or not (mine or private.is_admin()) then raise exception 'devis introuvable' using errcode = 'P0002'; end if;
  if q.status <> 'envoye' or q.until_on < current_date then raise exception 'devis fermé' using errcode = 'P0001'; end if;
  if length(trim(p_name)) < 3 or (not mine and length(trim(p_proof)) < 5) then raise exception 'signataire et preuve requis' using errcode = 'P0001'; end if;
  update public.agency_quotes set status = 'accepte', accepted_at = now(), accepted_by = trim(p_name), acceptance_proof = case when mine then 'Accepté dans l’espace client' else p_proof end where id = p_quote;
  update public.agency_quotes set status = 'remplace' where deal_id = q.deal_id and status = 'brouillon'; update public.agency_invites set status = 'retiree' where deal_id = q.deal_id and status = 'envoyee';
  update public.agency_deals set stage = 'won', closed_at = now() where id = q.deal_id;
  insert into public.agency_missions (deal_id, quote_id) values (q.deal_id, q.id) returning id into m;
  insert into public.agency_mission_crew (mission_id, provider_id, agreed_cents, deal_id, title, model) select m, c.provider_id, sum(case when q.model = 'soustraitance' then c.cost_cents else l.price_cents end), q.deal_id, (select title from public.agency_deals where id = q.deal_id), q.model from public.agency_quote_lines l join public.agency_line_costs c on c.line_id = l.id where l.quote_id = p_quote group by c.provider_id;
  insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'devis accepté', q.number); return m; end $$;
create function read_agency_thread(p_deal uuid, p_provider uuid default null) returns void language plpgsql security definer set search_path = '' as $$ declare adm boolean := private.is_admin(); begin
  if not (adm or (p_provider is null and private.client_of_deal(p_deal)) or (p_provider is not null and private.is_provider(p_provider))) then raise exception 'conversation introuvable' using errcode = '42501'; end if;
  update public.agency_messages set read_at = now() where deal_id = p_deal and provider_id is not distinct from p_provider and read_at is null and (sender = 'admin') <> adm; end $$;

/* ——— Ce que voit le client : la fiche sans motif de perte, les rendez-vous sans compte rendu, les intervenants sans leurs documents ——— */
drop policy client_read on agency_deals;
create function agency_client_deals() returns table (id uuid, contact_id uuid, dept text, title text, problem text, goal text, budget_cents bigint, deadline date, stage text, origin text, created_at timestamptz) language sql stable security definer set search_path = '' as $$ select d.id, d.contact_id, d.dept, d.title, d.problem, d.goal, d.budget_cents, d.deadline, d.stage, d.origin, d.created_at from public.agency_deals d where private.client_of_deal(d.id) order by d.created_at desc $$;
create function agency_client_meetings() returns table (id uuid, deal_id uuid, starts_at timestamptz, mode text, done boolean) language sql stable security definer set search_path = '' as $$ select m.id, m.deal_id, m.starts_at, m.mode, m.done from public.agency_meetings m where private.client_of_deal(m.deal_id) $$;
create function agency_client_crew() returns table (line_id uuid, provider_id uuid, name text, ready boolean) language sql stable security definer set search_path = '' as $$ select l.id, p.id, p.name, private.provider_ready(p.id) from public.agency_quote_lines l join public.agency_line_costs c on c.line_id = l.id join public.agency_providers p on p.id = c.provider_id where private.client_of_quote(l.quote_id) $$;

/* ——— Historique d’une affaire, écrit par la base ——— */
create function private.agency_history() returns trigger language plpgsql security definer set search_path = '' as $$ declare t text; d uuid := new.deal_id; n jsonb := to_jsonb(new); o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end; who text; begin
  if n ? 'provider_id' then select name into who from public.agency_providers where id = (n->>'provider_id')::uuid; end if;
  if tg_table_name = 'agency_invites' and n->>'status' is distinct from o->>'status' then t := case n->>'status' when 'envoyee' then 'Mission proposée à ' || who when 'acceptee' then who || ' accepte la mission' when 'refusee' then who || ' refuse la mission' else 'Proposition retirée : ' || who end;
  elsif tg_table_name = 'agency_quotes' and n->>'status' is distinct from o->>'status' then t := case n->>'status' when 'envoye' then 'Devis ' || (n->>'number') || ' envoyé' when 'accepte' then 'Devis ' || (n->>'number') || ' accepté par ' || (n->>'accepted_by') when 'refuse' then 'Devis refusé : ' || (n->>'answer') end;
  elsif tg_table_name = 'agency_quotes' and n->>'answer' is distinct from o->>'answer' then t := 'Modification demandée : ' || (n->>'answer');
  elsif tg_table_name = 'agency_missions' and n->>'status' is distinct from o->>'status' then t := case n->>'status' when 'encours' then 'Mission démarrée' when 'livree' then 'Livraison présentée au client' when 'validee' then 'Livraison validée' when 'litige' then 'Livraison contestée : ' || (n->>'dispute') end;
  end if; if t is not null then insert into public.agency_logs (deal_id, body) values (d, left(t, 500) || '.'); end if; return null; end $$;
create trigger historique after insert or update on agency_invites for each row execute function private.agency_history();
create trigger historique after update on agency_quotes for each row execute function private.agency_history();
create trigger historique after update on agency_missions for each row execute function private.agency_history();
create function private.deal_history() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  if tg_op = 'INSERT' then insert into public.agency_logs (deal_id, body) values (new.id, case when new.origin = 'demande' then 'Demande reçue du client.' else 'Opportunité créée.' end);
  elsif new.stage is distinct from old.stage and new.stage not in ('proposal','won') then insert into public.agency_logs (deal_id, body) values (new.id, 'Étape : ' || new.stage || '.' || case when new.stage = 'lost' then ' ' || new.lost_reason else '' end); end if; return null; end $$;
create trigger historique after insert or update on agency_deals for each row execute function private.deal_history();
create function private.delivery_history() returns trigger language plpgsql security definer set search_path = '' as $$ begin insert into public.agency_logs (deal_id, body) select m.deal_id, 'Livraison de ' || p.name || '.' from public.agency_missions m, public.agency_providers p where m.id = new.mission_id and p.id = new.provider_id; return null; end $$;
create trigger historique after insert on agency_deliveries for each row execute function private.delivery_history();

/* ——— Droits ——— */
do $$ declare t text; f text; begin
  foreach t in array array['agency_settings','agency_logs','agency_documents','agency_login_events'] loop execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t); end loop;
  foreach t in array array['agency_settings','agency_logs','agency_documents'] loop execute format('grant select on public.%I to authenticated', t); execute format('create policy admin_read on public.%I for select to authenticated using (private.is_admin())', t); end loop;
  foreach f in array array['agency_me()','set_portal(uuid,boolean)','client_request(jsonb)','move_deal(uuid,text,text)','add_meeting(uuid,timestamp,text)','add_agency_log(uuid,text)','erase_company(uuid)','save_provider(uuid,jsonb)','withdraw_invite(uuid)','complete_step(uuid,boolean)','save_quote(uuid,jsonb)','read_agency_thread(uuid,uuid)','agency_client_deals()','agency_client_meetings()','agency_client_crew()'] loop
    execute format('revoke execute on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f); end loop;
  foreach f in array array['agency_code_allowed(text)','agency_code_attempt(text)','agency_link(uuid)'] loop execute format('revoke execute on function public.%s from public, anon, authenticated', f); if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function public.%s to service_role', f); end if; end loop; end $$;
grant insert (data), update (data) on agency_settings to authenticated; create policy admin_write on agency_settings for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy client_read on agency_documents for select to authenticated using (private.client_of_deal(deal_id));
grant insert (dept, deadline) on agency_invites to authenticated;
revoke execute on all functions in schema private from public;
