# RIPOSE — Backup & restore

PostgreSQL is the only stateful component. The app stores no files on disk: invoices are rendered from the DB, and there are no uploads in the MVP.

## Policy (proposal, to validate with the DPO)
| Layer | Frequency | Retention |
|---|---|---|
| Point-in-time recovery (WAL archiving / managed PITR) | continuous | 7–14 days |
| Full logical dump (`pg_dump -Fc`) | daily | 30 days daily + 12 monthly |
| Off-site copy (another region, same jurisdiction) | daily | same as above |

Backups contain personal data. Encrypt them at rest, restrict access to named operators, and log every access. Retention must also respect the GDPR erasure policy: a deleted account must not be restored into production. After any restore, re-apply the deletion/anonymisation log, i.e. the `audit_logs` entries for `account.deleted`.

## Logical backup

```bash
pg_dump --format=custom --no-owner --file="ripose-$(date +%F).dump" "$DATABASE_URL"
```

The dump includes the `app` schema functions, RLS policies and `schema_migrations`. The `ripose_app` role is cluster-level: it is recreated by `0001_core.sql`, or created manually before the restore.

## Restore (to a fresh database)

```bash
createdb ripose_restore
```

```bash
psql -d ripose_restore -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname='ripose_app') then create role ripose_app nologin; end if; end \$\$;"
```

```bash
pg_restore --no-owner --dbname=ripose_restore "ripose-YYYY-MM-DD.dump"
```

Then point a staging instance of the app at it and check `/api/health`.

**PITR:** use the provider's "restore to timestamp" into a new instance, then switch `DATABASE_URL`, with human validation for production.

## Restore drill (quarterly)
1. Restore the latest daily dump into an isolated environment.
2. Run `npm run db:migrate`; it should report nothing to apply.
3. Run the integration suite against a *copy* (never against production data).
4. Spot-check counts against production: bookings, payments, invoices.
5. Record the duration (RTO) and the data age (RPO) in the ops log. Targets to agree: RPO ≤ 15 min, RTO ≤ 4 h.

## Secrets
Keep `SESSION_SECRET`, `ACCESS_TOKEN_SECRET` and `ENCRYPTION_KEY` in the secret manager, with their own backup and versioning. A database restored without the matching `ENCRYPTION_KEY` cannot decrypt MFA secrets, and those users must re-enrol.
