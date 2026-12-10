# RIPOSE — External integrations

The live status of each integration is exposed by `GET /api/health` (`integrations`) and derived in `src/server/env.ts`. Anything not configured runs in sandbox or simulation, with a visible badge in the UI.

| Service | Status today | Code | Env vars | Needed to go live |
|---|---|---|---|---|
| **Stripe** (payments) | Sandbox by default; Stripe adapter implemented | `src/server/adapters/payments.ts`, `src/app/api/webhooks/stripe/route.ts` | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe account and KYC, webhook endpoint, test-mode run, legal seller details on invoices, **human approval for live keys** |
| **Resend** (email) | Outbox stored as `simulated` | `src/server/adapters/email.ts` | `RESEND_API_KEY`, `EMAIL_FROM` | Verified domain (SPF/DKIM/DMARC), DPA with the provider |
| **Anthropic** (RIPOSE AI parsing) | Off by default; local parser | `src/server/ai/provider.ts` | `AI_PROVIDER=anthropic`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` (default `claude-opus-5-5`) | DPA, entry in the processing register, privacy-notice update, **human approval**. Only the message text is sent, and only with the user's `ai_assistant` consent. |
| Other AI providers | Not implemented | — | — | Add an adapter behind the provider-agnostic `parseIntent` interface and an `AI_PROVIDER` value |
| **IoT** (locks, cabin controllers, lockers, sensors) | **Always simulation** | `src/server/adapters/iot.ts` (`IoTAdapter`) | — | Choose certified hardware; write an adapter; keep mechanical free egress; on-site acceptance; **human approval** (see RISKS.md) |
| **Sentry** (errors) | Off unless DSN set | `src/server/observability.ts` | `SENTRY_DSN` | DPA; scrubbing of PII, tokens and health data verified |
| **Web Push** | Subscriptions stored; sending not implemented | `src/components/push-opt-in.tsx`, `src/app/api/push/subscribe/route.ts` | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (+ private key for a future sender) | Implement the sender, VAPID key pair |
| **Map tiles** | OpenStreetMap public tiles by default | `src/components/map/locations-map.tsx`, CSP in `src/proxy.ts` | `NEXT_PUBLIC_MAP_TILE_URL` | A commercial tile provider or self-hosted tiles: OSM's public servers are not meant for production traffic |
| **Partner API** (inbound) | Implemented; one fictitious, unsigned demo partner | `src/server/partner-api.ts`, `src/app/api/v1/partner/*` | — | A signed partner contract, per-partner key issuance, allowed origins |
| **Device API** (inbound) | Implemented; simulated devices | `src/app/api/v1/access/verify/route.ts` | — | Real readers provisioned with per-device keys |
| OAuth (Apple / Google), SMS, Apple/Google Wallet, wearables, vending, telehealth | Planned | — | — | See ROADMAP.md |

## Rules
- A new provider is always added behind an adapter interface with a sandbox implementation.
- Mark a provider as real in `src/lib/features.ts` only after it has been verified end to end.
- No sensitive data (health above all) goes to a third party without a legal basis, a DPA and appropriate safeguards.
