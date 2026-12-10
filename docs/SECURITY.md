# RIPOSE — Security

## Reporting a vulnerability
Do not open a public issue. Contact the RIPOSE team privately; a dedicated security address is to be set up and published, for example in a `/.well-known/security.txt`, before production. Include the steps to reproduce. Please don't access other users' data or disrupt service while testing. We will acknowledge receipt and agree on a disclosure timeline.

## Threat model summary

| Asset | Threats | Controls in code |
|---|---|---|
| Accounts | Credential stuffing, session theft | scrypt hashes, login rate limits, optional TOTP MFA, hashed revocable sessions, `HttpOnly` cookies |
| Customer data | IDOR, over-privileged staff | Server-side checks **and** Postgres RLS via `withUser()` / `ripose_app`; scoped roles; least privilege (cleaners and technicians see no customer data) |
| Health scheduling | Exposure to admins and employers | Appointments readable by patient and practitioner only; never company-payable; excluded from BUSINESS insights |
| Payments | Forged confirmations, replay | Signed Stripe webhook, event dedupe, amount/currency/reference match, idempotency keys, hosted checkout |
| Physical access | Forged, replayed or shared codes; rogue devices | HMAC-signed rotating QR (60 s), PIN stored only as an HMAC lookup, atomic single-use claims, device keys hashed, rate-limited verification, revocation, access event log. Exit never depends on the system. |
| Web front end | XSS, clickjacking, CSRF | Nonce-based CSP with `strict-dynamic`, React escaping, server actions (origin-checked by Next.js), `form-action` restricted |
| Partner API | Key leakage, abuse | Hashed keys, per-partner rate limit, CORS allow-list, read-only API |
| Admin actions | Insider misuse | Audit log for sensitive actions; admin and superadmin grants need `roles.superadmin` |
| AI | Data leakage, unsafe advice | Consent-gated, text-only, structured output, local fallback; no diagnosis or prescription |
| Observability | PII in logs | Sentry adapter with scrubbing, enabled only when `SENTRY_DSN` is set |

## Secrets
- Secrets are loaded only from env vars and validated in `src/server/env.ts`; production refuses weak or missing values.
- Nothing secret may carry the `NEXT_PUBLIC_` prefix.
- Generate secrets with `openssl rand -base64 48`.

## Known limitations
- IoT is simulated: hardware security (secure elements, tamper detection) is not yet in scope.
- No WAF or bot protection is configured by the app itself; add one at the edge.
- An external penetration test has not been performed yet.
