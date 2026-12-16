-- RIPOSE — 0014 product tiers: "signature" (full experience) and "essentiel" (simple, low-cost).
-- Essentiel locations keep the same safety, cleanliness and access guarantees; they simply offer
-- fewer, plainer services at lower prices (prices stay in price_rules, as hypotheses).
-- Also adds the 'parking' location kind: Essentiel modules are designed to fit in car parks / garages.

alter table locations add column tier text not null default 'signature'
  check (tier in ('signature', 'essentiel'));
create index on locations (tier);

alter table locations drop constraint locations_kind_check;
alter table locations add constraint locations_kind_check
  check (kind in ('airport','train_station','campus','mall','hotel','highway_rest_area','city_center','corporate_site','parking'));
