# RIPOSE — Roadmap

Statuses below come from the code. `docs/FEATURES_STATUS.md` (mirroring `src/lib/features.ts`) is authoritative for each feature.

## Done

| Phase | Scope |
|---|---|
| 1. Foundation | Design system (light/dark, palette, accessible primitives), i18n (FR/EN complete; ES/DE/IT/AR/ZH/JA prepared, RTL), RIPOSE ID auth with TOTP MFA, locations and map, fictitious seed |
| 2. Booking & payments | Transactional booking engine (exclusion constraint, 10-min holds, cleaning buffers, capacities, waitlist), cart, payment adapters (sandbox / Stripe Checkout + signed webhook), invoices and credit notes, signed rotating access codes |
| 3–7. Universes & operations | SLEEP (cabin controls via the simulated adapter), WORK, WELLNESS, SPORT, ACCESS (toilets/showers/lockers), BAG, FOOD click & collect, HEALTH scheduling (consent, verified practitioners), RIPOSE PASS (hypothesis plans, bounded quotas), RIPOSE AI planner, BUSINESS company accounts, Command Center, operations (front desk, cleaning, maintenance, incidents, security, kitchen), partner portal and API, franchise/investor/partner applications, support tickets, legal drafts, GDPR export and deletion, PWA, CSP |
| 8. Quality (in progress) | Unit and integration tests (Vitest on real Postgres), Playwright e2e, CI, Sentry adapter, documentation |
- RIPOSE CONNECT: equipment catalogue, comparison, configurator, quotes, orders (closed until validated), customer space, cocoon management, administration.

## Next: before any real opening

1. Complete [`docs/PRE_PRODUCTION_CHECKLIST.md`](docs/PRE_PRODUCTION_CHECKLIST.md): legal mentions, GDPR register, DPIA, security audit, accessibility audit.
2. Connect live Stripe (with human validation), Resend with a verified domain, and Sentry.
3. Choose certified lock and controller hardware. Write a real `IoTAdapter`, keeping mechanical free egress. Run site acceptance tests.
4. Make the first real location `open`. This requires explicit confirmation, and the location must not carry the demo flag.

## Planned features (not implemented)

| Key | Feature | Notes |
|---|---|---|
| `oauth` | Sign in with Apple / Google | Needs provider apps and review |
| `push` | Sending push notifications | Subscriptions are already stored; sending needs VAPID keys and a sender |
| `sms` | SMS and phone verification | Provider to choose |
| `telehealth` | Teleconsultation / medical documents | Requires certified HDS hosting and a medical partner; out of MVP scope |
| `vending` | Connected vending machines | Hardware integration |
| `wallet` | Apple Wallet / Google Wallet passes | Signing certificates |
| `giftcards` | Gift cards | Accounting treatment to define |
| `wearables` | Apple Health, Health Connect, Garmin, Strava | Explicit consent; sport data only |
| `corporate_topup` | Company credit top-up by bank transfer / invoice | Credit is currently set by admins |
| `plan_credits` | Spending the monthly credits included in PASS plans | Plans display credits as a hypothesis; they cannot be spent yet |
- RIPOSE CONNECT: automatic rental payments (Stripe Billing), picture upload in the admin, PDF quotes and electronic signature, connected cocoons (presence, light, audio), customer orders to several delivery addresses.

## Also open

- Only the `local` and `anthropic` AI providers exist; other providers need an adapter behind the same interface.
- Bookings coming from the partner widget link are not attributed to the partner; only the API is.
- Automatic subscription renewal through Stripe Billing.
- Front desk can't see customer names, because profiles are restricted to `users.manage` by RLS.
