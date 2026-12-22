\set ON_ERROR_STOP on
create function pg_temp.act(u text) returns void language sql as $$ select set_config('app.uid', u, false) $$;
create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$ begin if c is not true then raise exception 'ÉCHEC : %', label; end if; raise notice 'ok : %', label; end $$;
create function pg_temp.denied(q text, label text) returns void language plpgsql as $$ declare hit boolean := false; begin begin execute q; exception when others then hit := true; end; perform pg_temp.ok(hit, label); end $$;
insert into auth.users (id, email) select ('00000000-0000-0000-0000-00000000000'||i)::uuid, 'u'||i||'@exemple.invalid' from generate_series(1,6) i;
\set a '00000000-0000-0000-0000-000000000001'
\set b '00000000-0000-0000-0000-000000000002'
\set c '00000000-0000-0000-0000-000000000003'
insert into member_profiles (user_id, first_name, last_name, city_id, visibility) select id, 'P', email, 'marseille', case right(id::text,1) when '3' then 'hidden' when '4' then 'connections' else 'members' end::profile_visibility from users;
insert into subscriptions (user_id, plan_id, status) select id, 'membership', case right(id::text,1) when '5' then 'canceled' else 'active' end::sub_status from users where right(id::text,1) <> '6';
update users set approval = 'approved';
insert into admin_users values ('00000000-0000-0000-0000-000000000006','owner');
insert into payments (user_id, stripe_invoice_id, amount_cents, currency, status) values (:'b','in_b',4900,'EUR','paid');
insert into events (id, slug, title, category, city_id, starts_at, ends_at, address, seats, status) values ('10000000-0000-0000-0000-000000000001','e','E','breakfast','marseille',now()+interval '3 day',now()+interval '3 day 2 hour','x',1,'open');
set role anon;
select pg_temp.denied('select * from member_profiles','un visiteur ne lit pas l’annuaire'); select pg_temp.denied('select * from leads','un visiteur ne lit pas les contacts'); select pg_temp.ok((select count(*)=1 from events),'un visiteur lit le calendrier');
reset role; set role authenticated; select pg_temp.act(:'a');
select pg_temp.ok((select count(*)=0 from payments),'un membre ne voit pas les paiements d’un autre');
select pg_temp.ok((select count(*)=1 from subscriptions),'un membre ne voit que son abonnement');
select pg_temp.ok((select count(*)=2 from member_profiles),'profils masqué, restreint, résilié et sans abonnement invisibles');
select pg_temp.denied($$update subscriptions set status='active'$$,'un membre ne modifie pas son abonnement'); select pg_temp.denied($$insert into admin_users values (auth.uid(),'owner')$$,'un membre ne se nomme pas administrateur');
select pg_temp.denied($$insert into event_bookings (event_id,user_id,status) values ('10000000-0000-0000-0000-000000000001',auth.uid(),'confirmed')$$,'une réservation passe par book_event');
select pg_temp.ok((select count(*)=0 from crm_contacts),'CRM vide pour un membre'); select pg_temp.denied($$insert into crm_contacts (company,contact_name) values ('x','y')$$,'un membre n’écrit pas dans le CRM');
with u as (update member_profiles set bio='pirate' where user_id <> auth.uid() returning 1) select pg_temp.ok((select count(*)=0 from u),'un membre ne modifie pas un autre profil');
select pg_temp.denied(format('insert into messages (sender_id,recipient_id,body) values (auth.uid(),%L,%L)',:'b','x'),'pas de message sans connexion acceptée');
insert into connections (requester_id, addressee_id) values (auth.uid(), :'b');
select pg_temp.denied('select respond_connection((select id from connections), true)','le demandeur n’accepte pas sa propre demande');
select pg_temp.act(:'b'); select respond_connection((select id from connections), true);
select pg_temp.act(:'a'); insert into messages (sender_id, recipient_id, body) values (auth.uid(), :'b', 'bonjour');
select pg_temp.denied(format('insert into messages (sender_id,recipient_id,body) values (%L,auth.uid(),%L)',:'b','x'),'pas d’usurpation d’expéditeur');
select pg_temp.act(:'c'); select pg_temp.ok((select count(*)=0 from messages),'un tiers ne lit pas les messages');
select pg_temp.act('00000000-0000-0000-0000-000000000006'); select pg_temp.ok((select count(*)=0 from messages),'un administrateur ne lit pas les messages privés'); select pg_temp.ok((select count(*)=6 from member_profiles),'un administrateur voit tous les profils');
insert into crm_contacts (company, contact_name) values ('Test','Contact'); select pg_temp.denied($$insert into venue_partnerships (venue_id,stage) select gen_random_uuid(),'confirme'$$,'pas de partenaire confirmé sans signature');
select pg_temp.act(:'a'); select pg_temp.ok(book_event('10000000-0000-0000-0000-000000000001')='confirmed','première place confirmée');
select pg_temp.ok(book_event('10000000-0000-0000-0000-000000000001')='confirmed','réservation idempotente');
select pg_temp.act(:'b'); select pg_temp.ok(book_event('10000000-0000-0000-0000-000000000001')='waitlist','seconde personne en liste d’attente');
select pg_temp.act('00000000-0000-0000-0000-000000000005'); select pg_temp.denied($$select book_event('10000000-0000-0000-0000-000000000001')$$,'un abonnement résilié ne réserve pas');
select pg_temp.act(:'a'); select cancel_booking((select id from event_bookings));
select pg_temp.act(:'b'); select pg_temp.ok((select status='confirmed' from event_bookings),'la liste d’attente est promue'); select pg_temp.ok((select count(*)=1 from notifications),'la personne promue est prévenue');
reset role; delete from auth.users where id = :'b'; select pg_temp.ok((select count(*)=1 from payments where user_id is null),'la facture survit à la suppression du compte');
