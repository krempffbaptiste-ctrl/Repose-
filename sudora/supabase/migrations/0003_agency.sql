-- SUDORA Business Services : CRM, réseau de prestataires, devis, missions, facturation.
-- Principe : le client ne lit jamais un coût ni une marge ; le prestataire ne lit jamais un prix de vente ni le nom d’un client.
-- Ces montants vivent donc dans des tables séparées (agency_quote_private, agency_line_costs), réservées à l’équipe.
create table agency_companies (id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 2 and 160), registration text not null default '', sector text not null default '', city text not null default '', country text not null default 'France', size text not null default '', website text not null default '', source text not null check (length(source) >= 3), notes text not null default '', opt_out_on date, created_at timestamptz not null default now());
create unique index on agency_companies (registration) where registration <> '' and source <> 'demande déposée sur le site';
create table agency_contacts (id uuid primary key default gen_random_uuid(), company_id uuid not null references agency_companies(id) on delete cascade, user_id uuid unique references users(id) on delete set null, name text not null, job text not null default '', email text not null default '', phone text not null default '', decides boolean not null default false, opt_out_on date, created_at timestamptz not null default now());
create index on agency_contacts (company_id);
create table agency_deals (id uuid primary key default gen_random_uuid(), company_id uuid not null references agency_companies(id) on delete restrict, contact_id uuid references agency_contacts(id) on delete set null, dept text not null check (dept in ('digital','marketing','media','ai','sales','branding','hr','events','consulting','international','operations','procurement')), title text not null check (length(title) between 5 and 140), problem text not null default '', goal text not null default '', budget_cents bigint not null default 0 check (budget_cents >= 0), deadline date, stage text not null default 'new' check (stage in ('new','contacted','qualified','meeting','proposal','negotiation','won','lost')), origin text not null default 'demande' check (origin in ('demande','prospection','recommandation','evenement')), lost_reason text not null default '', consent_at timestamptz, closed_at timestamptz, created_at timestamptz not null default now(), check (stage <> 'lost' or lost_reason <> ''));
create index on agency_deals (company_id); create index on agency_deals (stage, created_at desc);
create table agency_meetings (id uuid primary key default gen_random_uuid(), deal_id uuid not null references agency_deals(id) on delete cascade, starts_at timestamptz not null, mode text not null check (mode in ('visio','telephone','surplace')), notes text not null default '', done boolean not null default false);
create index on agency_meetings (deal_id);

create table agency_providers (id uuid primary key default gen_random_uuid(), user_id uuid unique references users(id) on delete set null, name text not null check (length(name) between 2 and 160), contact_name text not null default '', email text not null, phone text not null default '', registration text not null default '', city text not null default '', country text not null default 'France', depts text[] not null check (cardinality(depts) between 1 and 4), skills text[] not null default '{}', languages text[] not null default '{}', pitch text not null default '', availability text not null default 'disponible' check (availability in ('disponible','partiel','indisponible')), available_from date not null default current_date, paused boolean not null default false, consent_at timestamptz, created_at timestamptz not null default now());
create unique index on agency_providers (lower(email));
create table agency_provider_rates (id uuid primary key default gen_random_uuid(), provider_id uuid not null references agency_providers(id) on delete cascade, label text not null, unit text not null, cents bigint not null check (cents > 0));
create index on agency_provider_rates (provider_id);
create table agency_provider_references (id uuid primary key default gen_random_uuid(), provider_id uuid not null references agency_providers(id) on delete cascade, client text not null, work text not null);
create index on agency_provider_references (provider_id);
-- « ok » et « nonrequis » exigent une preuve écrite, une date et une personne.
create table agency_checks (provider_id uuid not null references agency_providers(id) on delete cascade, kind text not null check (kind in ('entreprise','vigilance','references','assurance')), status text not null default 'absent' check (status in ('absent','recu','ok','nonrequis','refuse')), proof text not null default '', checked_by uuid references users(id) on delete set null, checked_at timestamptz, expires_on date, primary key (provider_id, kind),
  check (status not in ('ok','nonrequis') or (length(proof) >= 5 and checked_at is not null)), check (not (kind = 'entreprise' and status = 'nonrequis')), check (not (kind in ('assurance','vigilance') and status = 'ok') or expires_on is not null));

create table agency_invites (id uuid primary key default gen_random_uuid(), deal_id uuid not null references agency_deals(id) on delete cascade, provider_id uuid not null references agency_providers(id) on delete cascade, title text not null, model text not null check (model in ('soustraitance','apport','mandat')), brief text not null check (length(brief) >= 20), pct numeric(5,2) not null default 0 check (pct between 0 and 100), due_trigger text not null default 'encaissement' check (due_trigger in ('signature','livraison','encaissement')), until_on date not null, status text not null default 'envoyee' check (status in ('envoyee','acceptee','refusee','retiree')), price_cents bigint not null default 0 check (price_cents >= 0), days integer not null default 0, note text not null default '', answered_by uuid references users(id) on delete set null, answered_at timestamptz, created_at timestamptz not null default now(), check (model <> 'apport' or pct > 0), check (status <> 'acceptee' or (price_cents > 0 and days > 0)));
create unique index on agency_invites (deal_id, provider_id) where status in ('envoyee','acceptee'); create index on agency_invites (provider_id);

create sequence agency_quote_seq; create sequence agency_invoice_seq;
create table agency_quotes (id uuid primary key default gen_random_uuid(), number text not null unique default 'D-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('agency_quote_seq')::text, 4, '0'), deal_id uuid not null references agency_deals(id) on delete restrict, model text not null check (model in ('soustraitance','apport','mandat')), status text not null default 'brouillon' check (status in ('brouillon','envoye','accepte','refuse','remplace')), client_fee_pct numeric(5,2) not null default 0 check (client_fee_pct between 0 and 100), due_trigger text not null default 'encaissement' check (due_trigger in ('signature','livraison','encaissement')), vat numeric(4,2) not null default 20 check (vat between 0 and 30), deposit_pct integer not null default 30 check (deposit_pct between 0 and 100), pay_days integer not null default 30 check (pay_days between 0 and 60), scope text not null default '', excluded text not null default '', warranty text not null default '', days integer not null default 30 check (days > 0), until_on date not null, sent_at timestamptz, accepted_at timestamptz, accepted_by text, acceptance_proof text, answer text not null default '', created_at timestamptz not null default now(), check ((model = 'mandat') = (client_fee_pct > 0)), check (status <> 'accepte' or (accepted_at is not null and accepted_by <> '')));
create index on agency_quotes (deal_id); create unique index on agency_quotes (deal_id) where status = 'accepte'; create unique index agency_un_devis_ouvert on agency_quotes (deal_id) where status = 'envoye';
create table agency_quote_lines (id uuid primary key default gen_random_uuid(), quote_id uuid not null references agency_quotes(id) on delete cascade, label text not null, price_cents bigint not null check (price_cents > 0));
create index on agency_quote_lines (quote_id);
create table agency_line_costs (line_id uuid primary key references agency_quote_lines(id) on delete cascade, provider_id uuid not null references agency_providers(id) on delete restrict, cost_cents bigint not null check (cost_cents > 0));
create index on agency_line_costs (provider_id);
create table agency_quote_private (quote_id uuid primary key references agency_quotes(id) on delete cascade, commission_pct numeric(5,2) not null default 0 check (commission_pct between 0 and 100), fees_cents bigint not null default 0 check (fees_cents >= 0));

create table agency_missions (id uuid primary key default gen_random_uuid(), deal_id uuid not null references agency_deals(id) on delete restrict, quote_id uuid not null unique references agency_quotes(id) on delete restrict, status text not null default 'preparation' check (status in ('preparation','encours','livree','litige','validee')), starts_on date, ends_on date, delivered_at timestamptz, validated_at timestamptz, validated_by text, paid_direct_on date, dispute text not null default '');
create index on agency_missions (deal_id);
create table agency_mission_crew (mission_id uuid not null references agency_missions(id) on delete cascade, provider_id uuid not null references agency_providers(id) on delete restrict, agreed_cents bigint not null, primary key (mission_id, provider_id));
create index on agency_mission_crew (provider_id);
create table agency_steps (id uuid primary key default gen_random_uuid(), mission_id uuid not null references agency_missions(id) on delete cascade, provider_id uuid references agency_providers(id) on delete set null, title text not null, due_on date not null, done boolean not null default false);
create index on agency_steps (mission_id);
create table agency_deliveries (id uuid primary key default gen_random_uuid(), mission_id uuid not null references agency_missions(id) on delete cascade, provider_id uuid not null references agency_providers(id) on delete restrict, note text not null check (length(note) >= 5), url text not null default '' check (url = '' or url ~ '^https://'), created_at timestamptz not null default now());
create index on agency_deliveries (mission_id);
create table agency_reviews (mission_id uuid primary key references agency_missions(id) on delete cascade, score integer not null check (score between 1 and 5), comment text not null default '' check (length(comment) <= 1000), created_at timestamptz not null default now());

-- provider_id nul : conversation avec le client. Sinon : conversation avec ce prestataire. Les deux ne se mélangent jamais.
create table agency_messages (id uuid primary key default gen_random_uuid(), deal_id uuid not null references agency_deals(id) on delete cascade, provider_id uuid references agency_providers(id) on delete cascade, sender text not null check (sender in ('client','provider','admin')), body text not null check (length(body) between 1 and 4000), read_at timestamptz, created_at timestamptz not null default now());
create index on agency_messages (deal_id, created_at);
create table agency_invoices (id uuid primary key default gen_random_uuid(), number text not null, kind text not null check (kind in ('client','commission','prestataire')), due_key text not null, label text not null, quote_id uuid not null references agency_quotes(id) on delete restrict, provider_id uuid references agency_providers(id) on delete restrict, ht_cents bigint not null check (ht_cents > 0), vat numeric(4,2) not null check (vat between 0 and 30), due_on date not null, status text not null check (status in ('emise','recue','validee','payee','refusee')), paid_at timestamptz, created_at timestamptz not null default now(), check ((kind = 'client') = (provider_id is null)));
create unique index on agency_invoices (quote_id, due_key) where kind <> 'prestataire'; create unique index on agency_invoices (provider_id, number) where kind = 'prestataire';
create table agency_reminders (id uuid primary key default gen_random_uuid(), deal_id uuid references agency_deals(id) on delete cascade, title text not null, due_on date not null, done boolean not null default false);
create index on agency_reminders (deal_id);

/* ——— Qui est concerné ——— */
create function private.client_of_deal(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.agency_deals d join public.agency_contacts c on c.company_id = d.company_id where d.id = p and c.user_id = auth.uid()) $$;
create function private.client_of_quote(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.agency_quotes q where q.id = p and q.status <> 'brouillon' and private.client_of_deal(q.deal_id)) $$;
create function private.is_provider(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.agency_providers x where x.id = p and x.user_id = auth.uid()) $$;
create function private.on_mission(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.agency_mission_crew c join public.agency_providers x on x.id = c.provider_id where c.mission_id = p and x.user_id = auth.uid()) $$;
create function private.client_of_mission(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.agency_missions m where m.id = p and private.client_of_deal(m.deal_id)) $$;
create function private.provider_ready(p uuid) returns boolean language sql stable security definer set search_path = '' as $$ select count(*) = 4 from public.agency_checks c where c.provider_id = p and c.status in ('ok','nonrequis') and (c.expires_on is null or c.expires_on >= current_date) $$;
create function private.need_admin() returns void language plpgsql stable set search_path = '' as $$ begin if not private.is_admin() then raise exception 'réservé aux administrateurs' using errcode = '42501'; end if; end $$;

/* ——— Demande publique : une nouvelle fiche à chaque fois, jamais de rapprochement automatique ——— */
create function submit_service_request(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$ declare co uuid; ct uuid; d uuid; begin
  insert into public.agency_companies (name, registration, sector, city, country, source) values (p->>'company', coalesce(p->>'siren',''), coalesce(p->>'sector',''), coalesce(p->>'city',''), coalesce(nullif(p->>'country',''),'France'), 'demande déposée sur le site') returning id into co;
  insert into public.agency_contacts (company_id, name, job, email, phone) values (co, p->>'name', coalesce(p->>'role',''), p->>'email', coalesce(p->>'phone','')) returning id into ct;
  insert into public.agency_deals (company_id, contact_id, dept, title, problem, goal, budget_cents, deadline, consent_at) values (co, ct, p->>'dept', p->>'title', p->>'problem', coalesce(p->>'goal',''), coalesce((p->>'budgetCents')::bigint,0), (p->>'deadline')::date, now()) returning id into d; return d; end $$;

/* ——— Prestataire ——— */
create function answer_invite(p_id uuid, p_ok boolean, p_price_cents bigint default 0, p_days integer default 0, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$ declare i public.agency_invites; begin
  select * into i from public.agency_invites where id = p_id for update;
  if i.id is null or not (private.is_provider(i.provider_id) or private.is_admin()) then raise exception 'proposition introuvable' using errcode = 'P0002'; end if;
  if i.status <> 'envoyee' or i.until_on < current_date then raise exception 'proposition close' using errcode = 'P0001'; end if;
  if private.is_admin() and length(trim(p_note)) < 10 then raise exception 'preuve écrite requise' using errcode = 'P0001'; end if;
  update public.agency_invites set status = case when p_ok then 'acceptee' else 'refusee' end, price_cents = case when p_ok then p_price_cents else 0 end, days = case when p_ok then p_days else 0 end, note = p_note, answered_by = auth.uid(), answered_at = now() where id = p_id; end $$;
create function submit_proof(p_provider uuid, p_kind text, p_note text) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not private.is_provider(p_provider) then raise exception 'accès refusé' using errcode = '42501'; end if;
  insert into public.agency_checks (provider_id, kind, status, proof) values (p_provider, p_kind, 'recu', p_note) on conflict (provider_id, kind) do update set status = 'recu', proof = excluded.proof, checked_by = null, checked_at = null, expires_on = null; end $$;
create function record_check(p_provider uuid, p_kind text, p_status text, p_proof text, p_expires date default null) returns void language plpgsql security definer set search_path = '' as $$ declare e date := p_expires; begin
  perform private.need_admin(); if p_status not in ('ok','nonrequis','refuse') or length(trim(p_proof)) < 5 then raise exception 'conclusion et preuve requises' using errcode = '22023'; end if;
  if p_kind = 'vigilance' and p_status = 'ok' then e := least(coalesce(p_expires, 'infinity'::date), (current_date + interval '6 months')::date); end if;
  insert into public.agency_checks (provider_id, kind, status, proof, checked_by, checked_at, expires_on) values (p_provider, p_kind, p_status, p_proof, auth.uid(), now(), e) on conflict (provider_id, kind) do update set status = excluded.status, proof = excluded.proof, checked_by = excluded.checked_by, checked_at = excluded.checked_at, expires_on = excluded.expires_on;
  insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'contrôle ' || p_kind || ' : ' || p_status, p_provider::text); end $$;
-- Changer d’immatriculation annule le contrôle de l’entreprise.
create function private.recheck_provider() returns trigger language plpgsql security definer set search_path = '' as $$ begin if new.registration is distinct from old.registration then update public.agency_checks set status = 'recu', checked_by = null, checked_at = null where provider_id = new.id and kind = 'entreprise' and status = 'ok'; end if; return new; end $$;
create trigger recontroler_entreprise after update on agency_providers for each row execute function private.recheck_provider();
create function deliver_mission(p_mission uuid, p_provider uuid, p_note text, p_url text default '') returns void language plpgsql security definer set search_path = '' as $$ begin
  if not (private.is_admin() or (private.is_provider(p_provider) and private.on_mission(p_mission))) or not exists (select 1 from public.agency_mission_crew where mission_id = p_mission and provider_id = p_provider) then raise exception 'accès refusé' using errcode = '42501'; end if;
  if not exists (select 1 from public.agency_missions where id = p_mission and status in ('encours','litige')) then raise exception 'mission non ouverte' using errcode = 'P0001'; end if;
  insert into public.agency_deliveries (mission_id, provider_id, note, url) values (p_mission, p_provider, p_note, p_url); end $$;
create function submit_provider_invoice(p_mission uuid, p_number text, p_ht_cents bigint, p_vat numeric) returns void language plpgsql security definer set search_path = '' as $$ declare pr uuid; agreed bigint; q public.agency_quotes; begin
  select c.provider_id, c.agreed_cents into pr, agreed from public.agency_mission_crew c join public.agency_providers x on x.id = c.provider_id where c.mission_id = p_mission and x.user_id = auth.uid() for update of c;
  if pr is null then raise exception 'accès refusé' using errcode = '42501'; end if;
  select y.* into q from public.agency_quotes y join public.agency_missions m on m.quote_id = y.id where m.id = p_mission and m.status in ('livree','validee');
  if q.id is null or q.model <> 'soustraitance' then raise exception 'facturation non ouverte' using errcode = 'P0001'; end if;
  if p_ht_cents + coalesce((select sum(ht_cents) from public.agency_invoices where quote_id = q.id and provider_id = pr and kind = 'prestataire' and status <> 'refusee'),0) > agreed then raise exception 'montant supérieur au prix convenu' using errcode = 'P0001'; end if;
  insert into public.agency_invoices (number, kind, due_key, label, quote_id, provider_id, ht_cents, vat, due_on, status) values (trim(p_number), 'prestataire', 'p:' || trim(p_number), 'Facture prestataire', q.id, pr, p_ht_cents, p_vat, current_date + q.pay_days, 'recue'); end $$;

/* ——— Devis ——— */
create function send_quote(p_quote uuid) returns void language plpgsql security definer set search_path = '' as $$ declare q public.agency_quotes; pv public.agency_quote_private; begin
  perform private.need_admin(); select * into q from public.agency_quotes where id = p_quote for update; select * into pv from public.agency_quote_private where quote_id = p_quote;
  if q.id is null or q.status <> 'brouillon' then raise exception 'devis non modifiable' using errcode = 'P0001'; end if;
  if q.until_on < current_date or length(trim(q.scope)) < 20 or length(trim(q.warranty)) < 20 or pv.quote_id is null or not exists (select 1 from public.agency_quote_lines where quote_id = p_quote) then raise exception 'devis incomplet' using errcode = 'P0001'; end if;
  if (q.model = 'apport') <> (pv.commission_pct > 0) then raise exception 'commission à préciser' using errcode = 'P0001'; end if;
  if exists (select 1 from public.agency_quote_lines l left join public.agency_line_costs c on c.line_id = l.id where l.quote_id = p_quote and c.line_id is null) then raise exception 'une ligne n’a pas de prestataire' using errcode = 'P0001'; end if;
  -- Chaque prestataire a accepté par écrit, sous le même cadre et pour ce prix ; pour l’apport, la même commission.
  if exists (select 1 from (select c.provider_id, sum(case when q.model = 'soustraitance' then c.cost_cents else l.price_cents end) as total from public.agency_quote_lines l join public.agency_line_costs c on c.line_id = l.id where l.quote_id = p_quote group by c.provider_id) t
    where not exists (select 1 from public.agency_invites i where i.deal_id = q.deal_id and i.provider_id = t.provider_id and i.status = 'acceptee' and i.model = q.model and i.price_cents = t.total and (q.model <> 'apport' or (i.pct = pv.commission_pct and i.due_trigger = q.due_trigger)))) then raise exception 'accord du prestataire manquant ou différent' using errcode = 'P0001'; end if;
  update public.agency_quotes set status = 'remplace' where deal_id = q.deal_id and status = 'envoye'; update public.agency_quotes set status = 'envoye', sent_at = now() where id = p_quote; update public.agency_deals set stage = 'proposal' where id = q.deal_id and stage not in ('won','lost'); end $$;
create function private.guard_quote() returns trigger language plpgsql set search_path = '' as $$ begin
  if old.status <> 'brouillon' and (new.model, new.client_fee_pct, new.due_trigger, new.vat, new.deposit_pct, new.pay_days, new.scope, new.excluded, new.warranty, new.days, new.until_on, new.deal_id) is distinct from (old.model, old.client_fee_pct, old.due_trigger, old.vat, old.deposit_pct, old.pay_days, old.scope, old.excluded, old.warranty, old.days, old.until_on, old.deal_id) then raise exception 'devis envoyé, non modifiable' using errcode = '42501'; end if; return new; end $$;
create trigger devis_fige before update on agency_quotes for each row execute function private.guard_quote();
create function private.guard_quote_part() returns trigger language plpgsql security definer set search_path = '' as $$ declare r jsonb; q uuid; begin
  foreach r in array array_remove(array[case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end], null) loop
    q := coalesce((r->>'quote_id')::uuid, (select l.quote_id from public.agency_quote_lines l where l.id = (r->>'line_id')::uuid));
    if exists (select 1 from public.agency_quotes x where x.id = q and x.status <> 'brouillon') then raise exception 'devis envoyé, non modifiable' using errcode = '42501'; end if;
  end loop; return coalesce(new, old); end $$;
create trigger lignes_figees before insert or update or delete on agency_quote_lines for each row execute function private.guard_quote_part();
create trigger couts_figes before insert or update or delete on agency_line_costs for each row execute function private.guard_quote_part();
create trigger marge_figee before insert or update or delete on agency_quote_private for each row execute function private.guard_quote_part();
create function accept_quote(p_quote uuid, p_name text, p_proof text default '') returns uuid language plpgsql security definer set search_path = '' as $$ declare q public.agency_quotes; m uuid; mine boolean; begin
  select * into q from public.agency_quotes where id = p_quote for update; mine := private.client_of_quote(p_quote);
  if q.id is null or not (mine or private.is_admin()) then raise exception 'devis introuvable' using errcode = 'P0002'; end if;
  if q.status <> 'envoye' or q.until_on < current_date then raise exception 'devis fermé' using errcode = 'P0001'; end if;
  if length(trim(p_name)) < 3 or (not mine and length(trim(p_proof)) < 5) then raise exception 'signataire et preuve requis' using errcode = 'P0001'; end if;
  update public.agency_quotes set status = 'accepte', accepted_at = now(), accepted_by = trim(p_name), acceptance_proof = case when mine then 'compte ' || auth.uid()::text else p_proof end where id = p_quote;
  update public.agency_deals set stage = 'won', closed_at = now() where id = q.deal_id;
  insert into public.agency_missions (deal_id, quote_id) values (q.deal_id, q.id) returning id into m;
  insert into public.agency_mission_crew (mission_id, provider_id, agreed_cents) select m, c.provider_id, sum(case when q.model = 'soustraitance' then c.cost_cents else l.price_cents end) from public.agency_quote_lines l join public.agency_line_costs c on c.line_id = l.id where l.quote_id = p_quote group by c.provider_id;
  insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'devis accepté', q.number); return m; end $$;
create function answer_quote(p_quote uuid, p_text text, p_refuse boolean) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not private.client_of_quote(p_quote) then raise exception 'devis introuvable' using errcode = 'P0002'; end if; if length(trim(p_text)) < 5 then raise exception 'précisez votre réponse' using errcode = 'P0001'; end if;
  update public.agency_quotes set answer = p_text, status = case when p_refuse then 'refuse' else status end where id = p_quote and status = 'envoye'; if not found then raise exception 'devis fermé' using errcode = 'P0001'; end if;
  update public.agency_deals set stage = 'negotiation' where id = (select deal_id from public.agency_quotes where id = p_quote) and stage = 'proposal'; end $$;

/* ——— Mission ——— */
create function start_mission(p_mission uuid) returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin();
  if exists (select 1 from public.agency_mission_crew c where c.mission_id = p_mission and not private.provider_ready(c.provider_id)) then raise exception 'contrôles non terminés' using errcode = 'P0001'; end if;
  update public.agency_missions m set status = 'encours', starts_on = current_date, ends_on = current_date + (select days from public.agency_quotes where id = m.quote_id) where m.id = p_mission and m.status = 'preparation'; if not found then raise exception 'mission non ouverte' using errcode = 'P0001'; end if; end $$;
create function present_mission(p_mission uuid) returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin();
  if exists (select 1 from public.agency_mission_crew c where c.mission_id = p_mission and not exists (select 1 from public.agency_deliveries d where d.mission_id = p_mission and d.provider_id = c.provider_id)) then raise exception 'livraison manquante' using errcode = 'P0001'; end if;
  update public.agency_missions set status = 'livree', delivered_at = now(), dispute = '' where id = p_mission and status in ('encours','litige'); if not found then raise exception 'mission non ouverte' using errcode = 'P0001'; end if; end $$;
create function validate_mission(p_mission uuid, p_ok boolean, p_text text default '') returns void language plpgsql security definer set search_path = '' as $$ declare mine boolean := private.client_of_mission(p_mission); begin
  if not (mine or private.is_admin()) then raise exception 'mission introuvable' using errcode = 'P0002'; end if; if (not p_ok or not mine) and length(trim(p_text)) < 5 then raise exception 'précision écrite requise' using errcode = 'P0001'; end if;
  if p_ok then update public.agency_missions set status = 'validee', validated_at = now(), validated_by = case when mine then 'client' else 'agence : ' || p_text end where id = p_mission and status = 'livree'; else update public.agency_missions set status = 'litige', dispute = p_text where id = p_mission and status = 'livree'; end if;
  if not found then raise exception 'livraison non présentée' using errcode = 'P0001'; end if; end $$;
create function review_mission(p_mission uuid, p_score integer, p_comment text) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not private.client_of_mission(p_mission) or not exists (select 1 from public.agency_missions where id = p_mission and status = 'validee') then raise exception 'avis impossible' using errcode = '42501'; end if;
  insert into public.agency_reviews (mission_id, score, comment) values (p_mission, p_score, p_comment); end $$;
create function post_agency_message(p_deal uuid, p_body text, p_provider uuid default null) returns void language plpgsql security definer set search_path = '' as $$ declare who text; begin
  who := case when private.is_admin() then 'admin' when p_provider is null and private.client_of_deal(p_deal) then 'client' when p_provider is not null and private.is_provider(p_provider) and exists (select 1 from public.agency_invites where deal_id = p_deal and provider_id = p_provider and status <> 'retiree') then 'provider' end;
  if who is null then raise exception 'conversation introuvable' using errcode = '42501'; end if; insert into public.agency_messages (deal_id, provider_id, sender, body) values (p_deal, p_provider, who, p_body); end $$;

/* ——— Facturation : rien n’est exigible avant le fait prévu au contrat ——— */
create view agency_due with (security_invoker = true) as
  with q as (select q.*, m.id as mission_id, m.status as mission_status, m.paid_direct_on, pv.commission_pct from agency_quotes q join agency_missions m on m.quote_id = q.id join agency_quote_private pv on pv.quote_id = q.id where q.status = 'accepte'), t as (select quote_id, sum(price_cents) as total from agency_quote_lines group by quote_id)
  select q.id as quote_id, 'acompte' as due_key, 'client' as kind, null::uuid as provider_id, round(t.total * q.deposit_pct / 100.0)::bigint as ht_cents, true as ready from q join t on t.quote_id = q.id where q.model = 'soustraitance' and q.deposit_pct > 0
  union all select q.id, 'solde', 'client', null, (t.total - round(t.total * q.deposit_pct / 100.0))::bigint, q.mission_status = 'validee' from q join t on t.quote_id = q.id where q.model = 'soustraitance' and q.deposit_pct < 100
  union all select q.id, 'honoraires', 'client', null, round(t.total * q.client_fee_pct / 100)::bigint, case q.due_trigger when 'signature' then true when 'livraison' then q.mission_status = 'validee' else q.paid_direct_on is not null end from q join t on t.quote_id = q.id where q.model = 'mandat'
  union all select q.id, 'commission:' || c.provider_id, 'commission', c.provider_id, round(c.agreed_cents * q.commission_pct / 100)::bigint, case q.due_trigger when 'signature' then true when 'livraison' then q.mission_status = 'validee' else q.paid_direct_on is not null end from q join agency_mission_crew c on c.mission_id = q.mission_id where q.model = 'apport';
create function issue_invoice(p_quote uuid, p_key text) returns uuid language plpgsql security definer set search_path = '' as $$ declare d record; r uuid; begin perform private.need_admin();
  select x.*, q.vat, q.pay_days into d from public.agency_due x join public.agency_quotes q on q.id = x.quote_id where x.quote_id = p_quote and x.due_key = p_key; if d.quote_id is null or not d.ready then raise exception 'montant non exigible' using errcode = 'P0001'; end if;
  insert into public.agency_invoices (number, kind, due_key, label, quote_id, provider_id, ht_cents, vat, due_on, status) values ('F-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.agency_invoice_seq')::text, 4, '0'), d.kind, p_key, split_part(p_key, ':', 1), p_quote, d.provider_id, d.ht_cents, d.vat, current_date + d.pay_days, 'emise') returning id into r;
  insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'facture émise', r::text); return r; end $$;
create function settle_agency_invoice(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$ declare i public.agency_invoices; begin perform private.need_admin(); select * into i from public.agency_invoices where id = p_id for update;
  if not ((i.status = 'emise' and p_status = 'payee') or (i.status = 'recue' and p_status in ('validee','refusee')) or (i.status = 'validee' and p_status = 'payee')) or i.id is null then raise exception 'changement impossible' using errcode = 'P0001'; end if;
  if i.kind = 'prestataire' and p_status in ('validee','payee') and not exists (select 1 from public.agency_missions where quote_id = i.quote_id and status = 'validee') then raise exception 'le client n’a pas validé' using errcode = 'P0001'; end if;
  update public.agency_invoices set status = p_status, paid_at = case when p_status = 'payee' then now() end where id = p_id; insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'facture ' || p_status, i.number); end $$;
create function agency_opt_out(p_company uuid) returns void language plpgsql security definer set search_path = '' as $$ begin perform private.need_admin(); update public.agency_companies set opt_out_on = coalesce(opt_out_on, current_date) where id = p_company; update public.agency_contacts set opt_out_on = coalesce(opt_out_on, current_date) where company_id = p_company; insert into public.audit_logs (actor_id, action, target) values (auth.uid(), 'opposition à la prospection', p_company::text); end $$;

/* ——— RLS : tout est fermé, puis ouvert ligne par ligne ——— */
do $$ declare t text; begin
  foreach t in array array['companies','contacts','deals','meetings','providers','provider_rates','provider_references','checks','invites','quotes','quote_lines','line_costs','quote_private','missions','mission_crew','steps','deliveries','reviews','messages','invoices','reminders'] loop
    execute format('alter table public.agency_%s enable row level security', t); execute format('revoke all on public.agency_%s from anon, authenticated', t); execute format('grant select on public.agency_%s to authenticated', t); execute format('create policy admin_read on public.agency_%s for select to authenticated using (private.is_admin())', t); end loop;
  -- Écritures directes de l’équipe. Les étapes sensibles (contrôles, accords, devis envoyés, factures) n’existent que par fonction.
  foreach t in array array['companies','contacts','deals','meetings','providers','provider_rates','provider_references','quote_lines','line_costs','quote_private','steps','reminders'] loop
    execute format('grant insert, update, delete on public.agency_%s to authenticated', t); execute format('create policy admin_write on public.agency_%s for all to authenticated using (private.is_admin()) with check (private.is_admin())', t); end loop;
end $$;
revoke all on agency_due from anon, authenticated; revoke all on sequence agency_quote_seq, agency_invoice_seq from anon, authenticated; grant usage on sequence agency_quote_seq to authenticated;
revoke insert, update on agency_deals from authenticated; grant insert (company_id, contact_id, dept, title, problem, goal, budget_cents, deadline, stage, origin, lost_reason), update (contact_id, dept, title, problem, goal, budget_cents, deadline, stage, lost_reason) on agency_deals to authenticated;
create function private.guard_stage() returns trigger language plpgsql set search_path = '' as $$ begin if new.stage = 'won' and not exists (select 1 from public.agency_quotes where deal_id = new.id and status = 'accepte') then raise exception 'une affaire se gagne par un devis accepté' using errcode = 'P0001'; end if; return new; end $$;
create trigger affaire_gagnee before insert or update on agency_deals for each row execute function private.guard_stage();
grant insert (deal_id, provider_id, title, model, brief, pct, due_trigger, until_on) on agency_invites to authenticated; create policy admin_insert on agency_invites for insert to authenticated with check (private.is_admin());
grant insert (deal_id, model, client_fee_pct, due_trigger, vat, deposit_pct, pay_days, scope, excluded, warranty, days, until_on), update (model, client_fee_pct, due_trigger, vat, deposit_pct, pay_days, scope, excluded, warranty, days, until_on) on agency_quotes to authenticated;
create policy admin_insert on agency_quotes for insert to authenticated with check (private.is_admin()); create policy admin_update on agency_quotes for update to authenticated using (private.is_admin()) with check (private.is_admin());
grant update (paid_direct_on) on agency_missions to authenticated; create policy admin_update on agency_missions for update to authenticated using (private.is_admin()) with check (private.is_admin());

-- Client
create policy client_read on agency_deals for select to authenticated using (private.client_of_deal(id));
create policy own_contact on agency_contacts for select to authenticated using (user_id = auth.uid());
create policy client_read on agency_quotes for select to authenticated using (status <> 'brouillon' and private.client_of_deal(deal_id));
create policy client_read on agency_quote_lines for select to authenticated using (private.client_of_quote(quote_id));
create policy client_read on agency_reviews for select to authenticated using (private.client_of_mission(mission_id) or private.on_mission(mission_id));
create policy parties on agency_missions for select to authenticated using (private.client_of_deal(deal_id) or private.on_mission(id));
create policy parties on agency_steps for select to authenticated using (private.client_of_mission(mission_id) or provider_id is not null and private.is_provider(provider_id));
create policy parties on agency_deliveries for select to authenticated using (private.is_provider(provider_id) or (private.client_of_mission(mission_id) and exists (select 1 from agency_missions m where m.id = mission_id and m.status in ('livree','validee'))));
create policy parties on agency_messages for select to authenticated using (case when provider_id is null then private.client_of_deal(deal_id) else private.is_provider(provider_id) end);
create policy parties on agency_invoices for select to authenticated using ((kind = 'client' and private.client_of_quote(quote_id)) or (provider_id is not null and private.is_provider(provider_id)));
-- Prestataire
create policy own on agency_providers for select to authenticated using (user_id = auth.uid());
create policy own on agency_provider_rates for select to authenticated using (private.is_provider(provider_id));
create policy own on agency_provider_references for select to authenticated using (private.is_provider(provider_id));
create policy own on agency_checks for select to authenticated using (private.is_provider(provider_id));
create policy own on agency_invites for select to authenticated using (status <> 'retiree' and private.is_provider(provider_id));
create policy own on agency_mission_crew for select to authenticated using (private.is_provider(provider_id));

do $$ declare f text; begin
  foreach f in array array['answer_invite(uuid,boolean,bigint,integer,text)','submit_proof(uuid,text,text)','record_check(uuid,text,text,text,date)','deliver_mission(uuid,uuid,text,text)','submit_provider_invoice(uuid,text,bigint,numeric)','send_quote(uuid)','accept_quote(uuid,text,text)','answer_quote(uuid,text,boolean)','start_mission(uuid)','present_mission(uuid)','validate_mission(uuid,boolean,text)','review_mission(uuid,integer,text)','post_agency_message(uuid,text,uuid)','issue_invoice(uuid,text)','settle_agency_invoice(uuid,text)','agency_opt_out(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f); end loop; end $$;
revoke execute on function submit_service_request(jsonb) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function submit_service_request(jsonb) to service_role; end if; end $$;
revoke execute on all functions in schema private from public;
grant execute on function private.client_of_deal(uuid), private.client_of_quote(uuid), private.is_provider(uuid), private.on_mission(uuid), private.client_of_mission(uuid) to authenticated;
