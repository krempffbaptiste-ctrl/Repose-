# RIPOSE — Architecture

## 1. Layers

```
Browser (React 19 server components + small client islands, PWA service worker)
   │  HTML / server actions / fetch
Next.js 16 App Router (src/app)
   ├─ src/proxy.ts            per-request CSP nonce + security headers
   ├─ pages & server actions  validation (zod), authz checks, redirects
   ├─ route handlers (src/app/api)  device, partner, cron, webhooks, export, health, OpenAPI
   │
src/server/**  ("server-only" domain modules)
   ├─ db.ts            postgres client; withUser() (RLS) / asSystem() (bypass)
   ├─ auth.ts          sessions, MFA, role lookup
   ├─ booking.ts       quotes, holds, confirmation, grants
   ├─ payments.ts      payment lifecycle, refunds, invoices/credit notes
   ├─ access*.ts       signed tokens, PIN, device verification
   ├─ corporate.ts, subscriptions.ts, food.ts, health.ts, practitioners.ts, admin.ts, ops.ts, partner-api.ts, cron.ts
   ├─ ai/              intent parsing (local / Anthropic), planner
   └─ adapters/        payments (sandbox|stripe), email (outbox|resend), iot (simulation)
   │
PostgreSQL 16  (db/migrations/*.sql — RLS policies, exclusion constraints, helper functions in schema `app`)
```

Domain modules never run in the browser. Every file under `src/server` starts with `import "server-only"`. Secrets come only from `src/server/env.ts`, which validates them with zod.

## 2. Security model

### Authentication
- Passwords are hashed with scrypt (`scrypt$N$r$p$salt$hash`). Session tokens are random; only their hash is stored in `auth_sessions`, and they are revocable from `/account/security`.
- TOTP MFA is optional per user. The secret is encrypted with AES-256-GCM using `ENCRYPTION_KEY`.
- Rate limits live in the `rate_limits` table (`rateLimit(key, limit, windowSec)`) and cover login, booking, AI, applications, device PINs, partner API and export.

### Authorization: server checks + Row Level Security
- `withUser(userId, fn)` opens a transaction, runs `set_config('app.user_id', …)` and `SET LOCAL ROLE ripose_app`. Every query in `fn` is then filtered by RLS.
- `asSystem(fn)` / the bare `sql` client bypass RLS. They are restricted to auth internals, webhooks, device verification, cron, seeding and aggregated metrics.
- SQL helpers (security definer):
  - `app.current_user_id()` / `app.uid()`
  - `app.has_perm(permission, location?)`: global, location or organization scope
  - `app.has_org_perm`
  - `app.corp_role(corp)`
  - `app.busy_intervals(...)`: availability without revealing who booked
- Sensitive admin actions are written to `audit_logs` via `audit()`.

### Roles → permissions (migration `0006_rbac_rls.sql`)

| Role | Permissions |
|---|---|
| customer | implicit, own data only |
| practitioner | practitioner.portal |
| coach | coach.portal |
| front_desk | bookings.read, bookings.manage, access.manage, ops.incidents, food.manage, support.manage |
| cleaner | ops.cleaning |
| security | access.manage, ops.incidents, ops.security |
| technician | ops.maintenance, ops.incidents (no customer data) |
| accountant | finance.read, finance.refund |
| partner | partner.portal |
| franchisee | catalog.manage, bookings.read, finance.read, analytics.read (own organization) |
| location_manager | catalog, bookings, access, all ops.*, food, finance.read/refund, analytics, support (own location) |
| regional_manager | same as location manager minus finance.refund (organization scope) |
| admin | every permission except roles.superadmin and the three portal permissions |
| superadmin | every permission except the portal permissions |

Health appointments are readable only by the patient and the practitioner (`appointments` policies). No admin, commercial or employer role can read them.

### HTTP hardening
- `src/proxy.ts` generates a nonce per request and sets the CSP:
  - `script-src 'self' 'nonce-…' 'strict-dynamic'`
  - `form-action 'self' https://checkout.stripe.com`
  - map tile origin allowed in `img-src`
  - `unsafe-eval` in development only
- The root layout passes the nonce to the inline theme script.

## 3. Booking engine (`src/server/booking.ts`)

- `createBooking()` validates items (durations, opening hours, capacity, resources) and prices them from `price_rules` and promo codes.
- It inserts the booking as `pending_payment` with items `held` for `HOLD_MINUTES = 10`.
- `dryRun: true` returns the same quote without writing anything; the cart and summary pages use it.
- **Double booking is impossible at the database level.** The constraint `booking_items_no_overlap exclude using gist (resource_id with =, during with &&)` covers the slot plus the cleaning buffer. Concurrent attempts fail with `slot_unavailable`, and a test covers this.
- Confirmation (`confirmBookingInTx`) turns holds into active items and issues access grants. Expired holds are released by cron.
- Subscription quotas for sanitary access go through `consumeIncludedAccess` (bounded per month). They are released if booking creation fails.

## 4. Payments (`src/server/payments.ts`, `adapters/payments.ts`)

- `PaymentProvider` has two implementations: `SandboxProvider` (`simulated = true`) and `StripeProvider` (Checkout Sessions). Stripe is used only when both `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are set.
- Every payment carries an idempotency key. `confirmPayment()` is idempotent and is the only path to a confirmed booking.
- With Stripe, confirmation comes only from `/api/webhooks/stripe`:
  - it checks the signature;
  - it deduplicates events in `webhook_events`;
  - it compares amount, currency and reference before confirming.
- In sandbox mode, confirmation is a server action on the sandbox checkout page.
- Card data never touches RIPOSE.
- Refunds create numbered credit notes. Refunds of `corporate_credit` payments re-credit the company account.

## 5. Access control (`src/server/access-token.ts`, `access.ts`)

- Each confirmed item gets an `access_grants` row with a 128-bit random nonce, a validity window, `max_uses`, a status and a revocation flag.
- **QR token:** `RPS1.<grantId>.<nonce>.<exp>.<HMAC-SHA256>` signed with `ACCESS_TOKEN_SECRET`. `exp` rotates every 60 s, so screenshots expire quickly.
- **PIN:** six digits derived from the nonce by HMAC. The database stores only `pin_lookup = HMAC(secret, location:pin)`, never the PIN itself.
- **Device verification:** `POST /api/v1/access/verify` with `Authorization: Device <key>` (stored as SHA-256). The server checks:
  - the signature and expiry;
  - that the device is compatible with the grant (location, resource or service);
  - revoked / used / expired status and the validity window.
  It then claims the use atomically (`update … where use_count < max_uses`), logs `access_events` and calls the IoT adapter.
- The IoT adapter is **always simulation** for now. Physical exit never depends on this system (see `docs/RISKS.md`).

## 6. RIPOSE AI (`src/server/ai`)

- **`intent.ts`:** a zod `IntentSchema` (needs, durations, deadline, place, medical flag) plus a deterministic FR/EN local parser.
- **`provider.ts`:** calls Anthropic (`client.beta.messages.parse` with structured output, model from `ANTHROPIC_MODEL`) only when all of these hold:
  - `AI_PROVIDER=anthropic`;
  - a key is configured;
  - the user granted the `ai_assistant` consent.
  Only the message text is sent. On refusal or error it falls back to the local parser.
- **`planner.ts`:** builds a plan from **real** availability and prices (`slotsFor`, `priceGrid`, sessions). It flags `unavailable_here`, `no_slot`, `after_deadline` and similar, and keeps a 30-minute departure margin.
- Nothing is booked or paid until the user confirms. Confirmation puts the plan in the cart; payment is a separate step.
- The AI never diagnoses or prescribes. When a request mentions a medical need, the page shows a notice with a link to HEALTH scheduling.

## 7. BUSINESS (`src/server/corporate.ts`)

- Company accounts hold prepaid credit, an optional monthly budget and per-member monthly allowances.
- `payBookingWithCorporate` locks the account row, checks membership, allowance, budget, currency and balance, debits, and then goes through `confirmPayment`.
- **BUSINESS AI insights:**
  - aggregate company-paid bookings over 90 days by universe and time of day;
  - **suppress any group with fewer than `K_ANONYMITY = 5` distinct people**;
  - always exclude health.
- Administrators see each member's monthly company spend, not places or times.

## 7 bis. RIPOSE CONNECT (`/connect`, `src/server/connect`)
Equipment shop for organisations, inside the same application: it shares accounts, roles, payments, invoices, emails, i18n and the design tokens of the RIPOSE site (`.connect` in `globals.css` only changes the accents). `ChromeSwitch` swaps the header and footer under `/connect`.

| Layer | Files |
|---|---|
| Pure rules (price, delivery estimate, order conditions, validation) | `src/lib/connect.ts`, shared with the configurator; the server always recomputes |
| Catalogue, quotes, orders, space, admin | `src/server/connect/*.ts` |
| Pages | `src/app/connect/**`, `src/app/admin/connect/**` |
| Schema, RLS, constraints | `db/migrations/0014_connect_commerce.sql`, `0015_connect_demo_flag.sql` |

- **Catalogue in the database**: products, options, prices, stage (`concept` → `prototype` → `available`), stock and features are rows. Adding a product needs no code.
- **A direct paid order** requires all of: product `available` and `orderable`, confirmed price, counted stock, validated terms, complete seller, carrier rate for the address, Stripe connected, order below the quote threshold. `directOrderBlockers()` lists what is missing; the server and database constraints enforce it.
- **Never a simulated payment**: `startPayment` refuses the sandbox for `connect_order`, and `connect_payments_are_real` refuses the row. Confirmation comes only from the signed Stripe webhook. Unpaid orders are released after 24 h; a late payment is refunded.
- **Quotes**: a request opens with a 256-bit secret link (stored hashed) or from the space of its establishment. A quote on a product that is not available is sent as *indicative* and cannot be accepted. Accepting creates one order, holds stock and drafts the contract for rentals.
- **Establishment roles**: `owner`, `manager` (buy, invite), `member` (book a cocoon, report a problem). RLS isolates establishments.
- **Privacy**: a reservation is readable only by the person who made it. Colleagues, managers and RIPOSE see "taken". Usage statistics need five different people per time band. `user_id` is erased 35 days after the slot. The cleaning log does not store who cleaned.

## 8. i18n

- Messages are split by namespace in `src/i18n/messages/*.ts`.
- `defineMessages({ en, fr })` makes TypeScript enforce that FR has exactly the EN keys.
- ES, DE, IT, AR, ZH and JA are prepared as partial dictionaries that fall back to EN key by key. Arabic switches the layout to RTL.
- `t(key, params)` resolves on the server via `getI18n()`.

## 9. Background jobs (`src/server/cron.ts`)

`/api/cron/tick` (Bearer `CRON_SECRET`) runs idempotent steps:
- release expired holds and stale food orders;
- process subscription periods;
- expire grants;
- mark `checked_in → completed` and `confirmed → no_show` (15 min after end);
- release cleaned resources;
- send 60-minute booking reminders;
- purge old rate-limit rows.

Schedule it every minute to every five minutes.

## 10. Data conventions

- Money is stored as integer minor units plus an ISO currency; amounts are never summed across currencies.
- Times are `timestamptz`, displayed in the location's timezone.
- Schema changes go only through new numbered files in `db/migrations/`.
- Demo data carries `is_demo = true`, and demo locations have `status = 'demo'`.
