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

## Put the demo online (Vercel + Neon, free tiers)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkrempffbaptiste-ctrl%2Frepose-&project-name=ripose&repository-name=ripose&env=RIPOSE_SECRET,DEMO_PASSWORD&envDescription=RIPOSE_SECRET%3A%2040%2B%20random%20characters%20(all%20app%20secrets%20are%20derived%20from%20it).%20DEMO_PASSWORD%3A%20password%20of%20the%20demo%20accounts%20(10%2B%20characters).&envLink=https%3A%2F%2Fgithub.com%2Fkrempffbaptiste-ctrl%2Frepose-%2Fblob%2Fmain%2Fdocs%2FDEPLOYMENT.md)

1. Click **Deploy**, sign in with GitHub, and fill in the two variables:
   - `RIPOSE_SECRET`: at least 40 random characters. Every app secret (sessions, access codes, encryption, cron) is derived from it.
   - `DEMO_PASSWORD`: the password of the demo accounts (`client@demo.ripose.ai`, `founder@demo.ripose.ai`, …), 10+ characters. Keep it private: these accounts include admin roles.
2. The first build stops with "No database connected". This is expected. In the new project: **Storage → Create Database → Neon (Postgres) → Connect**, then **Deployments → Redeploy**.
3. Each build applies the database migrations and, on an empty database, seeds the fictitious demo data. Your site is then live at `https://<project>.vercel.app`.

What runs in this demo deployment (`.env.production`): sandbox payments (no money moves), simulated doors/cabins, simulated emails, and the local AI assistant, all labelled as such in the UI. For a real launch, follow [docs/PRE_PRODUCTION_CHECKLIST.md](docs/PRE_PRODUCTION_CHECKLIST.md): Stripe, Resend, legal entity, `ALLOW_DEMO_ACCOUNTS=false`, `ALLOW_SANDBOX_PAYMENTS=false`, and the custom domain `ripose.ai`.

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

## IRIS VISION AI (sub-project)

[`iris/`](iris/README.md) hosts IRIS VISION AI, a self-contained photo-analysis platform (FastAPI +
Next.js, local computer-vision engines, optional Claude integration). It shares no code or database
with RIPOSE; see [`iris/README.md`](iris/README.md) to run it.

## RIPOSE TEAM (internal workforce platform)

[`team/`](team/README.md) hosts RIPOSE TEAM, the internal platform for employees, managers and HR: scheduling, time clock,
leave, documents and administration. It is a self-contained application with **its own database**; employee data never
mixes with customer data. See [`team/README.md`](team/README.md) and
[`team/docs/FEATURES_STATUS.md`](team/docs/FEATURES_STATUS.md) for what is real, simulated or planned.
