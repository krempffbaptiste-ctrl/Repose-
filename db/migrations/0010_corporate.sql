-- Corporate leads from /business and corporate bookings support
alter table applications drop constraint if exists applications_kind_check;
alter table applications add constraint applications_kind_check check (kind in ('franchise','investor','landlord','institutional_partner','travel_partner','practitioner','coach','corporate'));
create index if not exists bookings_corporate_idx on bookings (corporate_account_id, created_at) where corporate_account_id is not null;
