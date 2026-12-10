# RIPOSE

**EXPERIENCE YOUR BEST SLEEP!** — *Rest. Work. Move. Live.*
Founder: Baptiste Krempff · Target domain: ripose.ai

> **FR —** RIPOSE est une plateforme web (Next.js + PostgreSQL) pour un réseau d'espaces de repos, de travail, de bien-être, de santé, de sport et d'accès sanitaire (toilettes, douches, casiers). Le dépôt contient un produit fonctionnel : comptes, réservation transactionnelle, paiement (sandbox / Stripe), codes d'accès signés, back-office et opérations. **Tous les établissements, praticiens, partenaires et entreprises affichés sont fictifs.** Les intégrations externes non configurées tournent en mode simulation et sont signalées comme telles dans l'interface.

## Honest status

- This is a working platform, not a mock-up: real database, auth, booking engine, payment flow, access-code verification, admin and ops tools.
- **No RIPOSE location is operating.** All seeded locations are `is_demo = true` and labelled "Démo fictive" in the UI.
- **No partner, corporate client or practitioner is real.** Seeded ones are marked fictitious / unsigned.
- Payments run in **sandbox** until Stripe keys and a webhook secret are configured. Door locks, cabins and sensors always run through the **simulation** IoT adapter: no hardware is connected.
- Subscription plans and prices are **hypotheses** stored in the database (`membership_plans.is_hypothesis`).
- The full real / simulated / planned list lives in [`docs/FEATURES_STATUS.md`](docs/FEATURES_STATUS.md). The same list is rendered at `/status`.

## Stack

- Next.js 16 (App Router, server actions, `src/proxy.ts` for the CSP nonce), React 19, TypeScript strict
- Tailwind CSS v4 with cva-based UI primitives, lucide-react, motion
- PostgreSQL 16 with Row Level Security (`postgres` driver, plain SQL migrations)
- zod validation; Stripe SDK (optional); Resend over HTTP (optional); `@anthropic-ai/sdk` (optional, consent-gated)
- Leaflet maps, QR codes (`qrcode`), PWA (manifest + service worker)
- Vitest (unit + integration against a real Postgres), Playwright (e2e)

## Prerequisites

- Node.js ≥ 20.9
- PostgreSQL 16 with the `btree_gist`, `citext` and `pgcrypto` extensions, created by the migrations. Run the migrations as a role that can create roles: they create the non-privileged `ripose_app` role used for RLS.

## Install

Run these from the repository root.

```bash
npm ci
```

```bash
cp .env.example .env
```

```bash
npm run db:migrate
```

```bash
DEMO_PASSWORD='choose-a-demo-password' npm run db:seed
```

```bash
npm run dev
```

Open http://localhost:3000. In development, `src/server/env.ts` supplies insecure defaults for the secrets. In production every secret must be set; the app refuses to start otherwise.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js dev server, production build, production server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:migrate` | Apply `db/migrations/*.sql` in order. Applied versions are tracked in `schema_migrations`. |
| `npm run db:seed` | Insert fictitious demo data |
| `npm run db:reset` | **Destructive**: drop and recreate the schema, then seed. Local only. |
| `npm test` | All Vitest suites. Integration tests need `DATABASE_URL` pointing to a migrated and seeded DB. |
| `npm run test:unit` / `test:integration` | Each Vitest suite on its own |
| `npm run test:e2e` | Playwright end-to-end tests against a running app |

## Demo accounts

The seed creates the 14 accounts below. `corporate@` has no platform role: its admin rights come from the company account. They are fictitious and flagged `is_demo`. The password is the value of `DEMO_PASSWORD` at seed time; if it is unset, a random password is generated and printed **once** in the seed output.

Demo sign-in is controlled by `ALLOW_DEMO_ACCOUNTS`. It defaults to `"true"` in development and `"false"` in production. **Never enable demo accounts on a public production deployment.**

| Email | Role (scope) |
|---|---|
| client@demo.ripose.ai | Customer; member of the demo company account (allowance 150 €) |
| founder@demo.ripose.ai | `superadmin` (global) |
| admin@demo.ripose.ai | `admin` (global) |
| manager@demo.ripose.ai | `location_manager` (Paris Airport Hub) |
| frontdesk@demo.ripose.ai | `front_desk` (Paris Airport Hub) |
| cleaner@demo.ripose.ai | `cleaner` (Paris Airport Hub) |
| tech@demo.ripose.ai | `technician` (Paris Airport Hub) |
| security@demo.ripose.ai | `security` (Paris Airport Hub) |
| accountant@demo.ripose.ai | `accountant` (global) |
| franchisee@demo.ripose.ai | `franchisee` (demo franchise organization) |
| partner@demo.ripose.ai | `partner` (fictitious, unsigned travel partner) |
| practitioner@demo.ripose.ai | `practitioner` |
| coach@demo.ripose.ai | `coach` |
| corporate@demo.ripose.ai | Company-account administrator of "Entreprise Démo SAS (fictive)" |

The demo partner API key is `demo-partner-key`. It only works against seeded data.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): layers, security model, booking, payments, access, AI, BUSINESS
- [ROADMAP.md](ROADMAP.md)
- [CLAUDE.md](CLAUDE.md): permanent contribution rules (honesty, security, conventions)
- `docs/`:
  - [FEATURES_STATUS](docs/FEATURES_STATUS.md)
  - [API](docs/API.md)
  - [USER_GUIDE](docs/USER_GUIDE.md)
  - [ADMIN_GUIDE](docs/ADMIN_GUIDE.md)
  - [DEPLOYMENT](docs/DEPLOYMENT.md)
  - [BACKUP_RESTORE](docs/BACKUP_RESTORE.md)
  - [RISKS](docs/RISKS.md)
  - [INTEGRATIONS](docs/INTEGRATIONS.md)
  - [COST_ESTIMATE](docs/COST_ESTIMATE.md)
  - [PRE_PRODUCTION_CHECKLIST](docs/PRE_PRODUCTION_CHECKLIST.md)
  - [SECURITY](docs/SECURITY.md)
