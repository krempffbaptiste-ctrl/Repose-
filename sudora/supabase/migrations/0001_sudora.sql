-- SUDORA : schéma initial pour Supabase (PostgreSQL 15+). auth.users et auth.uid() sont fournis par Supabase.
-- Principe : RLS partout. Le client n’écrit jamais un statut d’abonnement, un paiement ou une réservation en direct.
create extension if not exists pgcrypto;
create schema if not exists private;

create type event_category as enum ('breakfast','lunch','afterwork','masterclass','conference','networking','coworking','thematique');
create type venue_type as enum ('restaurant','coffee','coworking','hotel','salle','evenementiel');
create type pipeline_stage as enum ('prospect','contacte','rendezvous','negociation','confirme');
create type sub_status as enum ('incomplete','trialing','active','past_due','canceled');
create type profile_visibility as enum ('members','connections','hidden');
create type booking_status as enum ('confirmed','waitlist','cancelled','attended','noshow');
create type admin_role as enum ('owner','manager','city_lead','support');

create table cities (id text primary key, name text not null, department text not null, lat double precision not null, lon double precision not null, status text not null default 'preparation' check (status in ('preparation','lancement')), intro text not null default '', created_at timestamptz not null default now());
create table users (id uuid primary key references auth.users(id) on delete cascade, email text not null unique, suspended_at timestamptz, created_at timestamptz not null default now());
create table admin_users (user_id uuid primary key references users(id) on delete cascade, role admin_role not null, city_id text references cities(id), created_at timestamptz not null default now());
alter table cities add column lead_user_id uuid references users(id) on delete set null;

create table member_profiles (
  user_id uuid primary key references users(id) on delete cascade, first_name text not null check (length(first_name) between 1 and 80), last_name text not null check (length(last_name) between 1 and 80),
  city_id text not null references cities(id), sector text not null default '', bio text not null default '' check (length(bio) <= 600), photo_path text,
  skills text[] not null default '{}', goals text[] not null default '{}', needs text[] not null default '{}', interests text[] not null default '{}',
  visibility profile_visibility not null default 'members', show_email boolean not null default false, updated_at timestamptz not null default now());
create index on member_profiles (city_id); create index on member_profiles (sector); create index on member_profiles using gin (skills);
-- Coordonnées privées, séparées du profil visible dans l’annuaire.
create table member_private (user_id uuid primary key references users(id) on delete cascade, phone text, referral_code text not null unique default upper(encode(gen_random_bytes(5),'hex')), referred_by uuid references users(id) on delete set null);
create table business_profiles (id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, name text not null, project_type text not null check (project_type in ('creation','independant','entreprise','investisseur','etudiant')), website text check (website is null or website ~ '^https?://'), description text not null default '');
create index on business_profiles (user_id);

-- Hypothèse commerciale modifiable en base : jamais codée en dur côté serveur.
create table membership_plans (id text primary key, name text not null, price_cents integer not null check (price_cents >= 0), currency char(3) not null default 'EUR', trial_months integer not null default 1, stripe_price_id text, active boolean not null default true);
create table promo_codes (code text primary key check (code ~ '^[A-Z0-9]{4,20}$'), label text not null, discount_pct integer not null check (discount_pct between 1 and 100), months integer not null check (months between 1 and 24), stripe_coupon_id text, active boolean not null default true);
create table subscriptions (user_id uuid primary key references users(id) on delete cascade, plan_id text not null references membership_plans(id), status sub_status not null default 'incomplete', stripe_customer_id text unique, stripe_subscription_id text unique, trial_used boolean not null default false, trial_end timestamptz, current_period_end timestamptz, cancel_at_period_end boolean not null default false, canceled_at timestamptz, last_event_at timestamptz, updated_at timestamptz not null default now());
create index on subscriptions (status);
-- on delete set null : la pièce comptable survit à la suppression du compte, sans identité. Aucune donnée de carte ici.
create table payments (id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete set null, stripe_invoice_id text not null unique, stripe_payment_intent_id text, amount_cents integer not null, refunded_cents integer not null default 0, currency char(3) not null, status text not null check (status in ('paid','failed','refunded')), hosted_invoice_url text, created_at timestamptz not null default now());
create index on payments (user_id, created_at desc);
create table stripe_events (id text primary key, type text not null, received_at timestamptz not null default now());

create table venues (id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, type venue_type not null, city_id text not null references cities(id), address text not null, lat double precision, lon double precision, description text not null default '', services text[] not null default '{}', photos text[] not null default '{}', published boolean not null default false, is_demo boolean not null default false);
create index on venues (city_id, type);
create table venue_partnerships (venue_id uuid primary key references venues(id) on delete cascade, stage pipeline_stage not null default 'prospect', signed_at date, perks text[] not null default '{}',
  constraint accord_signe check (stage <> 'confirme' or signed_at is not null)); -- jamais « confirmé » sans date de signature

create table events (id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, category event_category not null, city_id text not null references cities(id), venue_id uuid references venues(id) on delete set null, description text not null default '', photo text, starts_at timestamptz not null, ends_at timestamptz not null, address text not null, seats integer not null check (seats > 0), price_cents integer not null default 0 check (price_cents >= 0), status text not null default 'draft' check (status in ('draft','open','cancelled')), is_demo boolean not null default false, check (ends_at > starts_at));
create index on events (city_id, starts_at); create index on events (category, starts_at);
create table masterclasses (id uuid primary key default gen_random_uuid(), event_id uuid not null unique references events(id) on delete cascade, theme text not null, level text not null, speaker_name text, speaker_confirmed boolean not null default false, programme text[] not null default '{}');
create table event_bookings (id uuid primary key default gen_random_uuid(), event_id uuid not null references events(id) on delete cascade, user_id uuid not null references users(id) on delete cascade, status booking_status not null, created_at timestamptz not null default clock_timestamp());
create unique index une_reservation_active on event_bookings (event_id, user_id) where status <> 'cancelled';
create index on event_bookings (user_id); create index on event_bookings (event_id, status, created_at);

create table connections (id uuid primary key default gen_random_uuid(), requester_id uuid not null references users(id) on delete cascade, addressee_id uuid not null references users(id) on delete cascade, status text not null default 'pending' check (status in ('pending','accepted','declined')), note text not null default '' check (length(note) <= 400), created_at timestamptz not null default now(), check (requester_id <> addressee_id));
create unique index une_relation_par_paire on connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index on connections (addressee_id, status);
create table messages (id uuid primary key default gen_random_uuid(), sender_id uuid not null references users(id) on delete cascade, recipient_id uuid not null references users(id) on delete cascade, body text not null check (length(body) between 1 and 2000), read_at timestamptz, created_at timestamptz not null default now());
create index on messages (recipient_id, created_at desc); create index on messages (sender_id, created_at desc);
create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, title text not null, body text not null default '', read_at timestamptz, created_at timestamptz not null default now());
create index on notifications (user_id, created_at desc);
create table announcements (id uuid primary key default gen_random_uuid(), title text not null, body text not null, city_id text references cities(id), published_at timestamptz not null default now());

create table crm_contacts (id uuid primary key default gen_random_uuid(), company text not null, activity text not null default '', contact_name text not null, email text, phone text, address text, website text, first_contact_on date not null default current_date, stage pipeline_stage not null default 'prospect', value_cents integer not null default 0 check (value_cents >= 0), revenue_source text, next_action text, next_action_on date, origin text not null default 'prospection' check (origin in ('prospection','candidature')), proposal text not null default '', venue_id uuid references venues(id) on delete set null, owner_id uuid references users(id) on delete set null, created_at timestamptz not null default now());
create index on crm_contacts (stage, next_action_on);
create table crm_interactions (id uuid primary key default gen_random_uuid(), contact_id uuid not null references crm_contacts(id) on delete cascade, author_id uuid references users(id) on delete set null, kind text not null check (kind in ('appel','email','visite','note')), body text not null, created_at timestamptz not null default now());
create index on crm_interactions (contact_id, created_at desc);
create table leads (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('preinscription','newsletter','ambassadeur')), email text not null, first_name text not null default '', city_id text references cities(id), note text not null default '', consent_at timestamptz not null, unsubscribed_at timestamptz, created_at timestamptz not null default now(), unique (kind, email));
create table consents (id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, document text not null, version text not null, accepted_at timestamptz not null default now());
create table audit_logs (id bigint generated always as identity primary key, actor_id uuid references users(id) on delete set null, action text not null, target text, created_at timestamptz not null default now());

/* ——— Fonctions de droits (hors schéma exposé par l’API) ——— */
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.admin_users a join public.users u on u.id = a.user_id where a.user_id = auth.uid() and a.role in ('owner','manager') and u.suspended_at is null) $$;
create function private.active_member(uid uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.subscriptions s join public.users u on u.id = s.user_id where s.user_id = uid and s.status in ('trialing','active','past_due') and u.suspended_at is null) $$;
create function private.connected(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.connections c where c.status = 'accepted' and least(c.requester_id,c.addressee_id) = least(a,b) and greatest(c.requester_id,c.addressee_id) = greatest(a,b)) $$;
create function private.can_see(owner uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select owner = auth.uid() or private.is_admin() or (private.active_member(auth.uid()) and private.active_member(owner) and exists (
    select 1 from public.member_profiles p where p.user_id = owner and (p.visibility = 'members' or (p.visibility = 'connections' and private.connected(owner, auth.uid()))))) $$;

/* ——— Création du compte ——— */
create function private.on_signup() returns trigger language plpgsql security definer set search_path = '' as $$ begin insert into public.users (id, email) values (new.id, new.email); insert into public.member_private (user_id) values (new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.on_signup();

/* ——— Réservation : le verrou sur l’événement empêche la surréservation ——— */
create function book_event(p_event uuid) returns booking_status language plpgsql security definer set search_path = '' as $$
declare e public.events; me uuid := auth.uid(); taken int; r public.booking_status;
begin
  if me is null or not private.active_member(me) then raise exception 'abonnement requis' using errcode = '42501'; end if;
  select * into e from public.events where id = p_event for update;
  if not found or e.status <> 'open' or e.starts_at <= now() then raise exception 'événement fermé' using errcode = 'P0001'; end if;
  select status into r from public.event_bookings where event_id = p_event and user_id = me and status <> 'cancelled'; if found then return r; end if;
  select count(*) into taken from public.event_bookings where event_id = p_event and status in ('confirmed','attended');
  r := case when taken < e.seats then 'confirmed' else 'waitlist' end;
  insert into public.event_bookings (event_id, user_id, status) values (p_event, me, r); return r;
end $$;
create function cancel_booking(p_booking uuid) returns void language plpgsql security definer set search_path = '' as $$
declare b public.event_bookings; e public.events; nxt public.event_bookings;
begin
  select * into b from public.event_bookings where id = p_booking and (user_id = auth.uid() or private.is_admin()); if not found then raise exception 'réservation introuvable' using errcode = 'P0002'; end if;
  select * into e from public.events where id = b.event_id for update; -- même ordre de verrou que book_event
  select * into b from public.event_bookings where id = p_booking for update; if b.status not in ('confirmed','waitlist') then return; end if;
  update public.event_bookings set status = 'cancelled' where id = b.id; if b.status <> 'confirmed' or e.status <> 'open' or e.starts_at <= now() then return; end if;
  if (select count(*) from public.event_bookings where event_id = e.id and status in ('confirmed','attended')) >= e.seats then return; end if;
  select * into nxt from public.event_bookings where event_id = e.id and status = 'waitlist' and private.active_member(user_id) order by created_at, id limit 1;
  if found then update public.event_bookings set status = 'confirmed' where id = nxt.id; insert into public.notifications (user_id, title, body) values (nxt.user_id, 'Une place s’est libérée', e.title); end if;
end $$;
create function event_seats_left(p_event uuid) returns integer language sql stable security definer set search_path = '' as $$ select greatest(0, e.seats - (select count(*)::int from public.event_bookings b where b.event_id = e.id and b.status in ('confirmed','attended'))) from public.events e where e.id = p_event and e.status = 'open' $$;
create function respond_connection(p_id uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$ begin update public.connections set status = case when p_accept then 'accepted' else 'declined' end where id = p_id and addressee_id = auth.uid() and status = 'pending'; if not found then raise exception 'demande introuvable' using errcode = 'P0002'; end if; end $$;
create function mark_read(p_from uuid) returns void language sql security definer set search_path = '' as $$ update public.messages set read_at = now() where recipient_id = auth.uid() and sender_id = p_from and read_at is null $$;

/* ——— RLS ——— */
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  -- Administration : lecture et écriture sous contrôle de is_admin(). Abonnements, paiements, droits et journal restent réservés au serveur.
  foreach t in array array['cities','venues','venue_partnerships','events','masterclasses','announcements','promo_codes','membership_plans','crm_contacts','crm_interactions','leads'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (private.is_admin()) with check (private.is_admin())', t);
  end loop;
  foreach t in array array['users','subscriptions','payments','event_bookings','audit_logs','admin_users'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy admin_read on public.%I for select to authenticated using (private.is_admin())', t);
  end loop;
end $$;
grant select on cities, venues, venue_partnerships, events, masterclasses, membership_plans to anon;
create policy public_read on cities for select to anon, authenticated using (true);
create policy public_read on venues for select to anon, authenticated using (published);
create policy public_read on venue_partnerships for select to anon, authenticated using (exists (select 1 from venues v where v.id = venue_id and v.published));
create policy public_read on events for select to anon, authenticated using (status <> 'draft');
create policy public_read on masterclasses for select to anon, authenticated using (exists (select 1 from events e where e.id = event_id and e.status <> 'draft'));
create policy public_read on membership_plans for select to anon, authenticated using (active);
create policy member_read on announcements for select to authenticated using (private.active_member(auth.uid()) and (city_id is null or city_id = (select p.city_id from member_profiles p where p.user_id = auth.uid())));

create policy own on users for select to authenticated using (id = auth.uid());
create policy own on subscriptions for select to authenticated using (user_id = auth.uid());
create policy own on payments for select to authenticated using (user_id = auth.uid());
create policy own on event_bookings for select to authenticated using (user_id = auth.uid());
create policy own on admin_users for select to authenticated using (user_id = auth.uid());
grant select, insert, update on member_profiles to authenticated;
create policy visible on member_profiles for select to authenticated using (private.can_see(user_id));
create policy own_insert on member_profiles for insert to authenticated with check (user_id = auth.uid());
create policy own_update on member_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select on member_private to authenticated; grant update (phone) on member_private to authenticated;
create policy own on member_private for select to authenticated using (user_id = auth.uid());
create policy own_update on member_private for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on business_profiles to authenticated;
create policy visible on business_profiles for select to authenticated using (private.can_see(user_id));
create policy own_insert on business_profiles for insert to authenticated with check (user_id = auth.uid());
create policy own_update on business_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_delete on business_profiles for delete to authenticated using (user_id = auth.uid());
grant select, delete on connections to authenticated; grant insert (requester_id, addressee_id, note) on connections to authenticated;
create policy parties on connections for select to authenticated using (auth.uid() in (requester_id, addressee_id));
create policy ask on connections for insert to authenticated with check (requester_id = auth.uid() and private.active_member(auth.uid()) and private.can_see(addressee_id));
create policy withdraw on connections for delete to authenticated using (requester_id = auth.uid() and status = 'pending');
-- Les messages privés ne sont lisibles que par leurs deux correspondants, administrateurs exclus.
grant select on messages to authenticated; grant insert (sender_id, recipient_id, body) on messages to authenticated;
create policy parties on messages for select to authenticated using (auth.uid() in (sender_id, recipient_id));
create policy send on messages for insert to authenticated with check (sender_id = auth.uid() and private.active_member(auth.uid()) and private.connected(sender_id, recipient_id));
grant select on notifications to authenticated; grant update (read_at) on notifications to authenticated;
create policy own on notifications for select to authenticated using (user_id = auth.uid());
create policy own_update on notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert on consents to authenticated;
create policy own on consents for select to authenticated using (user_id = auth.uid());
create policy own_insert on consents for insert to authenticated with check (user_id = auth.uid());

revoke execute on all functions in schema public from public, anon;
grant execute on function book_event(uuid), cancel_booking(uuid), respond_connection(uuid, boolean), mark_read(uuid) to authenticated;
grant execute on function event_seats_left(uuid) to anon, authenticated;
grant usage on schema private to anon, authenticated; revoke execute on all functions in schema private from public;
grant execute on function private.is_admin(), private.active_member(uuid), private.connected(uuid,uuid), private.can_see(uuid) to authenticated;

insert into cities (id, name, department, lat, lon, status) values ('marseille','Marseille','Bouches-du-Rhône',43.2965,5.3698,'lancement'),('aix','Aix-en-Provence','Bouches-du-Rhône',43.5297,5.4474,'preparation'),('toulon','Toulon','Var',43.1242,5.9280,'preparation'),('nice','Nice','Alpes-Maritimes',43.7102,7.2620,'preparation'),('cannes','Cannes','Alpes-Maritimes',43.5528,7.0174,'preparation'),('avignon','Avignon','Vaucluse',43.9493,4.8057,'preparation');
insert into membership_plans (id, name, price_cents, trial_months) values ('membership','SUDORA Membership',4900,1);
