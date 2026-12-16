# RIPOSE Essentiel — the simple, low-cost range

RIPOSE has two ranges, stored in `locations.tier` (migration `0014_essentiel_tier.sql`):

| | Signature | Essentiel |
|---|---|---|
| Positioning | Full experience (premium cabins, wellness, sport, health, cooked menu) | Simple, humble and calm, for small budgets |
| Typical sites | Airports, stations, campuses, city centres | Car parks and garages (`kind = 'parking'`), stations, motorway rest areas, retail parks |
| Spaces | All universes | 5 spaces: sleep, wash (shower, toilets, changing room), work (desk), store (luggage locker), eat (snack corner) |
| Front desk | Staffed | No permanent desk: a call button in every space |
| Towels / toiletries | Provided | Not provided |

**What never changes between ranges:** cleaning after each use, free mechanical egress (exit never depends on the app, payment or network), accessibility (one accessible cabin, shower and toilets), the booking engine, signed access codes, payment verification and the RIPOSE account.

## Where things live

- Page: `/essentiel` (`src/app/essentiel/page.tsx`), copy in `src/i18n/messages/essentiel.ts` (FR/EN).
- Filter: `/explore?tier=essentiel`, `/book?tier=essentiel&universe=…`. Location cards and pages show an “Essentiel” badge and a plain, flat style (`.ambience-essentiel`).
- Prices: per-site `price_rules` (all `is_hypothesis = true`), read by `tierStartingPrices()` in `src/server/catalog.ts`. Nothing is hard-coded in components.
- Service descriptions: Essentiel sites override the network-wide wording through `location_services.settings.description` (no “premium bedding” or “towels included” on a site that has none).
- Snack corner: products `ES-*`, stocked only in Essentiel sites (`inventory`).
- Plan: `ESSENTIEL` in `membership_plans` (hypothesis).
- Admin: the range is chosen when creating a location (Command Center → Locations → New).

## Demo data

`scripts/seed-essentiel.ts` creates 5 **fictitious** Essentiel sites (`status = 'demo'`, `is_demo = true`). It is idempotent and also runs on databases seeded before the range existed, so the existing demo deployment gets the sites on its next build.

Current price hypotheses (EUR, incl. VAT): cabin 1 h 6 €, 1 h 30 8 €, night (8 h) 25 €; shower 20 min 3 €, 30 min 4 €; toilets 0.50 €; changing room 1 €; desk 2 €/h, day 8 €; locker from 2 €; snacks from 0.60 €. ESSENTIEL plan 4.90 €/month. These are to be validated with real costs (see `docs/COST_ESTIMATE.md`) before any opening.

## Open points

- The modular “car-park module” format is a concept: it must be designed and validated (fire safety in car parks, ventilation, ERP classification, landlord agreements) before any real site.
- No Essentiel site is open. Opening one follows the same checklist as any location (`docs/PRE_PRODUCTION_CHECKLIST.md`).
