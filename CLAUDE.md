# CLAUDE.md — Permanent rules for the RIPOSE platform

RIPOSE — *EXPERIENCE YOUR BEST SLEEP!* — *Rest. Work. Move. Live.*
Founder: Baptiste Krempff. Target domain: ripose.ai.

These rules apply to every contributor (human or AI). Read ARCHITECTURE.md and ROADMAP.md before changing code.

## Honesty rules (non-negotiable)
1. Never present a simulated feature as a real integration. Every adapter that is not
   connected to a real provider runs in **sandbox / simulation mode** and the UI shows a
   visible `SimulationBadge` (see `src/components/simulation-badge.tsx`).
2. Never invent partners, testimonials, certifications, press, awards or open locations.
   Demo locations are `status = 'demo'` + `is_demo = true` and display a "Démo fictive" label.
3. Prices and subscription plans are **hypotheses** (`membership_plans.is_hypothesis`,
   `price_rules`), never hard-coded in components. Always read them from the database.
4. A feature that is not implemented is listed in `docs/FEATURES_STATUS.md` and shown in
   the UI as "Bientôt disponible" / "Coming soon" — never as a working button.
5. No button may be decorative: every button performs an action or is disabled with an explanation.

## Security rules
- All authorization is enforced **server-side** (server actions / route handlers) AND by
  PostgreSQL Row Level Security (`withUser()` switches to the `ripose_app` role).
- `asSystem()` bypasses RLS: only for auth internals, webhooks, migrations, seeding, device
  verification and aggregated admin metrics. Never pass user-controlled SQL to it.
- Never import `src/server/**` from a client component. Server modules start with `import "server-only"`.
- Secrets only via environment variables (`src/server/env.ts`). Never `NEXT_PUBLIC_` a secret.
- Access codes: random nonce (≥128 bits) + HMAC signature, short TTL, single use enforced
  atomically in SQL, revocable, verified server-side. PINs are stored hashed.
- Payments are confirmed only by server-side verification (webhook signature or sandbox
  server confirmation). Use idempotency keys. Never store card data.
- Log every sensitive admin action in `audit_logs` via `audit()`.
- Health: no medical record in the MVP. `appointments` holds scheduling data only.
  Commercial admins and employers can never read individual health appointments (RLS).
  RIPOSE AI never diagnoses nor prescribes.
- Physical safety: exiting a space never depends on payment, network or QR codes. The IT
  system is never the only physical safety mechanism. No camera inside occupied private spaces.
- Never use real personal or health data in tests or seeds.

## Code conventions
- TypeScript strict, no `any` unless justified in a comment.
- Next.js App Router; server components by default; `"use client"` only where needed.
- Money: integer cents + ISO currency. Time: `timestamptz`, displayed in the location timezone.
- i18n: every user-facing string goes through `t()` (`src/i18n`). FR and EN must be complete.
- Database changes only through new numbered files in `db/migrations/` (never edit an applied one).
- Run `npm run typecheck && npm test` before committing. E2E: `npm run test:e2e`.

## Operations requiring explicit human validation
Destructive DB operations on shared environments, real payments/spend, production
deployment, DNS changes, enabling real IoT door control, enabling a real AI provider with
personal data, and anything touching health data hosting (HDS).
