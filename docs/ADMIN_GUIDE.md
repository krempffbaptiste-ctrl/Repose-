# RIPOSE — Administration & operations guide

Access is role-based and scoped (global, organization or location). Pages check permissions server-side and the database enforces RLS. A forbidden page redirects to `/forbidden`. Role definitions: see ARCHITECTURE.md §2.

## Command Center (`/admin`)
Who can open it: roles with `analytics.read` / `catalog.manage` / `finance.read` / `users.manage` at some scope (admin, superadmin, location/regional managers, franchisee, accountant).

| Page | Purpose | Key permission |
|---|---|---|
| `/admin` | KPIs (revenue per currency, bookings, occupancy, universes), filters by period / location / universe, network map, CSV export | analytics.read |
| `/admin/locations` (+ `new`, `[id]`) | Create and edit locations, services per location, spaces (each new space gets a *simulated* controller). A location can't be set to `open` without explicit confirmation, nor while it is flagged demo. | catalog.manage, locations.create |
| `/admin/catalog`, `/admin/promos`, `/admin/plans` | Price rules, promo codes, subscription plans (with the hypothesis flag) | catalog.manage |
| `/admin/finance` | Payments, refunds (create credit notes) | finance.read, finance.refund |
| `/admin/costs` | Operating cost entries for margin estimates | finance.read |
| `/admin/users` | Assign and revoke roles. Granting `admin`/`superadmin` needs `roles.superadmin`. | users.manage |
| `/admin/practitioners` | Verify practitioner and coach qualifications | practitioners.verify |
| `/admin/applications`, `/admin/partners` | Franchise, investor, partner and company requests; partner list (unsigned partners labelled) | network.manage |
| `/admin/audit` | Audit log viewer | audit.read |
| `/admin/outbox` | Email outbox (recipients masked; `simulated` when no provider) | users.manage or support.manage |

Revenue figures include sandbox payments while Stripe is not live; the dashboard labels them.

## RIPOSE CONNECT (`/admin/connect`, permission `connect.manage`)
- **Overview**: requests, quotes, orders, revenue received (demo excluded) and the list of conditions before direct orders can open.
- **Requests and quotes**: price each line and the delivery, then send. While a product is not available, the quote goes out as an indicative proposal.
- **Orders**: move the status, enter the carrier, tracking number and the delivery date *confirmed with the carrier* (never an estimate), record a bank transfer after checking the account, refund a card payment, export CSV.
- **Products / Options**: texts, prices, stage, real stock, pictures. Pictures are files in `public/`; there is no upload yet.
- **Customers**: establishments, users, and their installed cocoons. **Contracts**, **Maintenance**, **Settings** (seller, terms, VAT, carrier rates).

## Operations (`/ops`)
| Page | Role(s) | What it does |
|---|---|---|
| `/ops` | front_desk, manager | Today's bookings, check-in, **assisted single-use access** for customers without a smartphone (the PIN is shown once), revoke grants |
| `/ops/cleaning` | cleaner, manager | Cleaning missions. Every checklist item must be ticked before marking a space clean, which makes it available again. |
| `/ops/maintenance` | technician, manager | Tasks, out-of-service toggle, spare parts with minimum stock |
| `/ops/incidents` | security, front_desk, technician | Incidents, lost items, **SOS banner**. Resolving an SOS sends the space to cleaning first. |
| `/ops/kitchen` | front_desk, manager (food.manage) | Order preparation statuses |
| `/ops/devices` | access.manage | Device list and a **simulated reader console** to test codes |

**Physical safety:** SOS and access screens support staff; they do not replace on-site procedures, alarms or mechanical free egress. See `docs/RISKS.md`.

## Support inbox (`/support/inbox`)
For `support.manage` holders: reply to tickets, resolve or reopen. Replies are audited and the customer is notified.

## Company accounts (`/corporate`)
For company administrators (not a platform role):
- invite employees;
- set monthly allowances;
- remove members;
- read anonymous insights (groups under 5 people are hidden; health is never included).

## Partner portal (`/partner`) and pro spaces (`/pro`, `/pro/coach`)
- **Partners:** see their organization, its status, whether an API key exists and the allowed CORS origins.
- **Practitioners and coaches:** see their own agenda only.

## Audit
Every sensitive action writes `audit_logs` with actor, action, entity and metadata. That includes role changes, refunds, location status, verification, invitations, ticket replies, data export and access revocation. Logs are read-only in the UI.
