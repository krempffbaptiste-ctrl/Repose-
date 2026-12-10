# RIPOSE — Deployment

> Per `CLAUDE.md`, these actions require **explicit human validation** before anyone performs them:
> - production deployment and DNS changes;
> - destructive DB operations on shared environments;
> - enabling real payments;
> - enabling real IoT door control;
> - enabling a real AI provider with personal data;
> - anything touching health-data hosting (HDS).

## 0. One-click demo deployment (Vercel + Neon)

See the **Deploy** button in the README. Only `RIPOSE_SECRET` and `DEMO_PASSWORD` are required:
- `RIPOSE_SECRET` (≥ 32 chars): `SESSION_SECRET`, `ACCESS_TOKEN_SECRET`, `ENCRYPTION_KEY` and `CRON_SECRET` are derived from it with HMAC-SHA256 under distinct labels (`src/server/env-platform.ts`). Setting one of them explicitly overrides the derived value. Rotating `RIPOSE_SECRET` rotates all of them (logs everyone out, invalidates live access codes and makes stored MFA secrets unreadable).
- `DATABASE_URL` falls back to `POSTGRES_URL` set by the Neon integration; migrations and seed use the unpooled URL when available. Pooled URLs (`-pooler`) run with `prepare: false`.
- `APP_URL` falls back to `https://$VERCEL_PROJECT_PRODUCTION_URL`.
- `npm run vercel-build` = migrate → seed (only on an empty DB, only with `ALLOW_DEMO_ACCOUNTS=true`, requires `DEMO_PASSWORD`) → `next build`.
- `.env.production` sets `ALLOW_DEMO_ACCOUNTS=true` and `ALLOW_SANDBOX_PAYMENTS=true` for this demo repository. Platform variables override it.
- Migration `0013` grants the `ripose_app` role to the migration user (required on managed Postgres, where it is not a superuser).
- `vercel.json` schedules `/api/cron/tick` once a day (Hobby plan limit). Holds also expire lazily; a more frequent tick needs a paid plan or an external scheduler.

Verified locally: a fresh database owned by a non-superuser role with only these variables builds, seeds and passes the 44 end-to-end tests.

## 1. Environment variables (`src/server/env.ts`)

| Variable | Required in prod | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Postgres 16. Use TLS (`?sslmode=require`) on managed DBs. |
| `APP_URL` | yes | Public origin, for example `https://ripose.ai`. Used in emails and redirects. |
| `SESSION_SECRET`, `ACCESS_TOKEN_SECRET`, `ENCRYPTION_KEY` | yes (≥ 32 chars each) | Generate with `openssl rand -base64 48`. Rotating `ACCESS_TOKEN_SECRET` invalidates live QR codes and PIN lookups. Rotating `ENCRYPTION_KEY` makes stored MFA secrets unreadable. |
| `CRON_SECRET` | yes (≥ 32 chars) | Without it, `/api/cron/tick` returns 503 in production. |
| `ALLOW_DEMO_ACCOUNTS` | defaults to `false` in prod | Keep `false` in public production. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | for live payments | Both are needed, otherwise sandbox. |
| `ALLOW_SANDBOX_PAYMENTS` | defaults to `false` in prod | Without Stripe, a production build refuses to start a payment unless this is `true` (demo/preview deployments only; no money moves). |
| `CLIENT_IP_HEADER` | recommended | Header your host sets with the real client IP (Vercel: `x-real-ip`). Empty = right-most `X-Forwarded-For` hop. Used by rate limits. |
| `RESEND_API_KEY`, `EMAIL_FROM` | for real email | Otherwise emails are stored as `simulated` in `email_outbox`. |
| `AI_PROVIDER` (`local`/`anthropic`), `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | optional | External AI is used only with user consent. Other providers need an adapter. |
| `SENTRY_DSN` | optional | Error monitoring with data scrubbing (`src/server/observability.ts`). |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | optional | Public key only; push sending is not implemented. |
| `NEXT_PUBLIC_MAP_TILE_URL` | optional | Map tile template. Its origin must be allowed by the CSP. |
| `DEMO_PASSWORD` | seed only | Never set in production. |

Secrets go in the platform's secret manager. Never commit `.env`, and never give a secret the `NEXT_PUBLIC_` prefix. `.env.example` lists every variable.

## 2. Database
1. Provision Postgres 16 with automated backups and PITR (see BACKUP_RESTORE.md).
2. Run migrations with a role allowed to create roles and extensions:

   ```bash
   DATABASE_URL=... npm run db:migrate
   ```

   Migrations are forward-only and tracked in `schema_migrations`. Never edit an applied file. `--reset` refuses to run when `NODE_ENV=production`.
3. **Do not run `db:seed` in production.** It creates fictitious data and demo accounts.
4. The app connects as the migration owner and switches to `ripose_app` per request for RLS. In production, use a dedicated owner role and not `postgres`.

## 3. Build and run

```bash
npm ci
```

```bash
npm run typecheck && npm test
```

```bash
npm run build
```

```bash
npm start
```

**Hosting options:**
- **Vercel** (or a similar Next.js host): set the env vars and add a Vercel Cron hitting `/api/cron/tick` every minute with the `Authorization: Bearer $CRON_SECRET` header. The DB must allow the host's egress and have connection pooling suited to serverless.
- **Container** (for example a Node 20+ image on Kubernetes, Fly, Scaleway or OVHcloud): run `npm start` behind TLS, with a systemd or Kubernetes CronJob calling the tick. Prefer EU data residency for personal data. HDS-certified hosting is required before any health data beyond scheduling.

`/api/health` is the readiness probe.

## 4. Stripe (only after validation)
1. In the Stripe dashboard, create a webhook endpoint `https://<APP_URL>/api/webhooks/stripe` with these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`
   - `checkout.session.async_payment_failed`
2. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (the endpoint signing secret).
3. Test in Stripe test mode first. `/api/health` then reports `integrations.stripe: true`.
4. Switching to live keys is a real-money action and needs explicit approval.

## 5. Email
Verify the sending domain in Resend (SPF, DKIM, DMARC), set `RESEND_API_KEY` and `EMAIL_FROM`, then check `/admin/outbox`.

## 6. Post-deploy checks
- `/api/health` returns `ok`.
- The CSP header is present.
- Demo sign-in is refused.
- The cron tick returns 200.
- A test booking works end to end in Stripe test mode.
- Run through `docs/PRE_PRODUCTION_CHECKLIST.md`.

## 7. Rollback
Redeploy the previous build. Migrations are additive. If a migration must be reverted, write a new compensating migration after a backup, never by editing history.
