# RIPOSE — Platform cost estimate (order of magnitude)

> **Assumptions, not quotes.** These figures are rough monthly ranges for the *software platform only*, based on typical public pricing tiers of the kinds of services the architecture uses. No vendor was contacted. Prices change: check each provider's current pricing before budgeting. Excluded: real estate, construction, hardware (cabins, locks, sensors), staff, insurance, legal and payment-processing fees beyond the notes below.

## Scenarios
- **Pilot:** 1–3 locations, a few thousand bookings per month, a small team.
- **Scale:** about 50 locations in several countries, hundreds of thousands of bookings per month.

| Item | Pilot (€/month) | Scale (€/month) | Notes |
|---|---|---|---|
| App hosting (Next.js on Vercel-type PaaS or containers) | 20 – 150 | 500 – 3 000 | Depends on traffic and region; EU hosting preferred |
| Managed PostgreSQL with PITR + replica | 30 – 200 | 800 – 4 000 | HA and read replica at scale |
| Backups / object storage, off-site | 5 – 30 | 100 – 500 | |
| Transactional email | 0 – 30 | 100 – 600 | Volume-based tiers |
| Error monitoring (Sentry-type) | 0 – 30 | 100 – 500 | Event-volume based |
| Map tiles (commercial provider) | 0 – 50 | 200 – 1 500 | OSM public tiles are not for production |
| AI parsing (optional, per request) | 0 – 50 | 200 – 2 000 | Short requests with low effort; only for consenting users; local parser otherwise |
| SMS (when implemented) | 0 – 50 | 300 – 3 000 | Country-dependent |
| HDS-certified hosting (only if medical data is ever stored) | — | 1 000 – 5 000+ | Not needed for scheduling-only MVP |
| Security: pen test, WAF/DDoS | one-off 5 000 – 20 000 per test | 200 – 2 000 + yearly tests | |
| Accessibility audit | one-off 3 000 – 15 000 | yearly | |

**Payment processing** is a percentage per transaction plus a fixed fee, with rates that vary by card type and region. Model it as a share of revenue, not as a monthly cost.

**Rough total, excluding one-off audits:** pilot about **100 – 700 €/month**, scale about **3 000 – 20 000 €/month**. Treat these as starting hypotheses for the business plan, to be replaced with actual quotes.
