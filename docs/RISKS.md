# RIPOSE — Risk register

Likelihood (L) and impact (I) are rated 1 (low) to 3 (high). The owner is a role to staff before opening. Review the register quarterly and before each new location.

## Physical safety & IoT

| # | Risk | L | I | Mitigation (built / required) | Owner |
|---|---|---|---|---|---|
| P1 | A person is trapped in a cabin, shower or toilet (network, payment or software failure) | 2 | 3 | **Required:** mechanical free egress on every door, independent of power, network, payment or QR. Locks are fail-safe on the inside. The software only controls *entry*; the device API answer never affects exit. | Site safety lead |
| P2 | The IT system is treated as the only safety device | 2 | 3 | Building fire alarm, emergency lighting and evacuation per local code are independent of RIPOSE. SOS buttons are wired to staff/security with a non-IT fallback (intercom, physical alarm). Ops screens only support staff. | Site safety lead |
| P3 | Medical emergency during sleep or a shower | 2 | 3 | SOS button in each space, staff trained in first aid, maximum session durations, wellness/check-in rounds without entering an occupied space unless there is an alarm. | Location manager |
| P4 | Privacy violation by cameras | 1 | 3 | **No camera inside cabins, toilets, showers or any occupied private space.** Corridor cameras only where lawful, with signage and a DPIA. | DPO |
| P5 | Compromised device key or reader | 2 | 2 | Per-device keys stored hashed, revocable devices, rate limits (8 PIN tries per minute), single-use claims done atomically in SQL, access events logged. **Required:** hardware with secure element and tamper detection. | Tech lead |
| P6 | Unauthorised entry with a screenshot or shared code | 2 | 2 | QR rotates every 60 s, grants are bounded in time and door, single-use for sanitary access, staff can revoke. | Ops |
| P7 | Hygiene failure (space released before cleaning) | 2 | 2 | Cleaning buffer in the booking engine. Checklist enforcement before release. Use thresholds create cleaning tasks. | Location manager |

## Data, privacy & health

| # | Risk | L | I | Mitigation | Owner |
|---|---|---|---|---|---|
| D1 | Health data exposure (to admins, employers, AI) | 1 | 3 | MVP stores **scheduling only**, with no medical record. RLS restricts appointments to the patient and practitioner. Employers are excluded from health; BUSINESS insights exclude health and enforce k ≥ 5. The AI never diagnoses. **HDS hosting is mandatory** before any medical data. | DPO |
| D2 | Personal data breach | 2 | 3 | RLS on top of server checks, hashed sessions/keys/PINs, AES-GCM for MFA secrets, CSP with nonce, rate limits, audit logs. **Required:** pen test, breach procedure (72 h CNIL notification). | CTO / DPO |
| D3 | Unlawful processing (consent, retention) | 2 | 2 | Consent records with history, GDPR export and deletion, retention defined in the privacy policy. **Required:** processing register, DPIA, DPO appointed. | DPO |
| D4 | Personal data sent to AI provider | 2 | 2 | External AI only with explicit `ai_assistant` consent; message text only; local fallback. **Required:** DPA, transfer assessment. | DPO |
| D5 | Data loss | 1 | 3 | PITR and daily dumps, quarterly restore drill (BACKUP_RESTORE.md). | Ops |

## Payments & fraud

| # | Risk | L | I | Mitigation | Owner |
|---|---|---|---|---|---|
| F1 | Booking confirmed without payment | 1 | 2 | Confirmation only through server-side `confirmPayment` after a signed webhook (amount, currency and reference checked) or the sandbox server action. Idempotency keys. | Tech lead |
| F2 | Card data exposure | 1 | 3 | Stripe Checkout (hosted); no card data stored → PCI SAQ A scope. | Finance |
| F3 | Promo, referral or subscription abuse | 2 | 1 | Bounded quotas, promo limits, rate limits, audit. | Finance |
| F4 | Corporate credit misuse | 1 | 2 | Allowance, budget and balance checks under a row lock; admin-only management; audit. | Finance |
| F5 | Double booking | 1 | 2 | Database exclusion constraint (tested under concurrency). | Tech lead |

## Product, legal & business

| # | Risk | L | I | Mitigation | Owner |
|---|---|---|---|---|---|
| B1 | Misleading claims (fake partners, locations, reviews) | 1 | 3 | Honesty rules in CLAUDE.md. Demo data flagged and labelled. `/status` lists real / simulated / planned. | Founder |
| B2 | Prices presented as final | 2 | 2 | Plans flagged as hypotheses in the DB and the UI. | Founder |
| B3 | Accessibility non-compliance (EAA 2025, WCAG 2.2 AA) | 2 | 2 | Accessible primitives, keyboard support, contrast tokens. **Required:** external audit and an accessibility statement. | Product |
| B4 | Regulatory classification (ERP, hotel / rest-space rules, sanitary rules) per country | 2 | 3 | Legal review per site before opening. | Legal |
| B5 | Vendor lock-in or outage (hosting, Stripe, email) | 2 | 2 | Adapter pattern; sandbox fallback; documented deploy options. | CTO |
| B6 | Insurance gaps (liability, cyber, property) | 2 | 3 | Policies to be in place before opening (PRE_PRODUCTION_CHECKLIST). | Founder |
