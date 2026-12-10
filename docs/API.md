# RIPOSE — HTTP API

The machine-readable spec (OpenAPI 3.1) is served at **`GET /api/openapi.json`**. This page summarises the same endpoints. All responses are JSON unless stated otherwise. Keys in the examples are placeholders.

The base URL is `APP_URL` (for example `http://localhost:3000` in development).

## Authentication schemes

| Scheme | Header | Used by | Storage |
|---|---|---|---|
| Device key | `Authorization: Device <key>` | Access readers (doors, lockers, kiosks) | SHA-256 in `access_devices.api_key_hash` |
| Partner key | `Authorization: Bearer <key>` | Travel / B2B partners | SHA-256 in `partners.api_key_hash`. Inactive partners are refused. |
| Cron secret | `Authorization: Bearer $CRON_SECRET` | Scheduler | Env var, compared in constant time |
| Stripe signature | `Stripe-Signature` | Stripe | Verified with `STRIPE_WEBHOOK_SECRET` |
| Session cookie | (browser) | Signed-in users | Hash in `auth_sessions` |

## Endpoints

### `POST /api/v1/access/verify` (device)
Body: exactly one of `{"token":"RPS1...."}` or `{"pin":"123456"}`.

```bash
curl -s -X POST "$APP_URL/api/v1/access/verify" \
  -H "Authorization: Device DEVICE_KEY_PLACEHOLDER" -H "Content-Type: application/json" \
  -d '{"pin":"123456"}'
```

Response: `{"result":"granted"|"denied","unlock":bool,"simulated":bool}` (HTTP 429 when rate limited). The precise reason (invalid, expired, used, revoked, wrong device, …) is never returned to the device; it is recorded in `access_events` and shown to staff in the operations reader console.

Status codes:
- 401: unknown device
- 400: bad body
- 429: rate-limited (PIN: 8 per minute per device; QR: 60 per minute per device)

`simulated: true` means no physical lock was actuated. The device must keep mechanical free egress whatever the answer.

### `GET /api/v1/partner/locations` (partner)
Lists bookable locations, excluding those in `preparing` status. Each one carries a `demo` flag.

```bash
curl -s "$APP_URL/api/v1/partner/locations" -H "Authorization: Bearer PARTNER_KEY_PLACEHOLDER"
```

### `GET /api/v1/partner/availability` (partner)
Query parameters:
- `location` (slug, required)
- `service` (key, for example `sleep.cabin`, required)
- `date` (YYYY-MM-DD, optional)
- `duration` (minutes, optional)

Returns prices per category, free start times per resource, and a `bookUrl`. **The customer books and pays on RIPOSE with their own account.** The API is read-only.

```bash
curl -s "$APP_URL/api/v1/partner/availability?location=demo-paris-airport&service=sleep.cabin&duration=90" \
  -H "Authorization: Bearer PARTNER_KEY_PLACEHOLDER"
```

Limits and errors:
- Rate limit: 120 requests per minute per partner (429 `rate_limited`).
- CORS: only for origins listed in `partners.allowed_origins`.
- 404 `not_found`: unknown location or service.
- 422 `service_not_slot_bookable_here`.

### `POST|GET /api/cron/tick` (scheduler)
Runs the maintenance tick (see ARCHITECTURE §9) and returns counters.

- If `CRON_SECRET` is set, a missing or wrong header returns 401.
- In production, if `CRON_SECRET` is unset, the endpoint returns 503 `cron_not_configured`.

```bash
curl -s -X POST "$APP_URL/api/cron/tick" -H "Authorization: Bearer $CRON_SECRET"
```

### `POST /api/webhooks/stripe` (Stripe)
Handles these events:
- `checkout.session.completed` and `checkout.session.async_payment_succeeded`: confirm the payment after checking amount, currency and reference;
- `checkout.session.expired` and `checkout.session.async_payment_failed`: mark it failed.

Behaviour:
- Events are deduplicated by `webhook_events.id`.
- Returns 503 `stripe_not_configured` until both Stripe env vars are set, and 400 on a bad signature.

### `GET /api/health`
Liveness and readiness: `{"ok":bool,"db":bool,"integrations":{stripe,email,ai,iot,sentry,...},"at":...}`. Returns 503 if the DB is unreachable. It exposes no secrets.

### `GET /api/account/export` (session)
GDPR export (access and portability) of everything the user can read through RLS. Hashes, nonces and PIN lookups are excluded. Limited to 5 per hour per user, and audited.

### `POST /api/push/subscribe` (session)
Stores a Web Push subscription (`endpoint` must be HTTPS). Same-origin only. It returns `{"ok":true,"sending":false}`: push sending is not implemented yet.

## Versioning
Machine APIs live under `/api/v1`. Breaking changes will go to `/api/v2`, and v1 will stay available for a documented deprecation period.
