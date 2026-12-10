-- RIPOSE — 0008 additions
alter table payments add column gift_card_id uuid references gift_cards(id);
alter table payments drop constraint payments_purpose_check;
alter table payments add constraint payments_purpose_check check (purpose in ('booking','order','subscription','gift_card','corporate_credit'));
-- cleaning rule: create a cleaning task every N single-use accesses on a sanitary resource
alter table resources add column clean_every_uses integer;
alter table resources add column uses_since_clean integer not null default 0;
