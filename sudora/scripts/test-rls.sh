#!/usr/bin/env bash
# Applique la migration sur une base temporaire et vérifie les politiques d’accès. Usage : PGURL=postgres://… npm run test:rls
set -euo pipefail
cd "$(dirname "$0")/.."; ADMIN="${PGURL:-postgres://postgres:postgres@localhost:5432/postgres}"; DB="sudora_rls_$$"
psql "$ADMIN" -qc "create database $DB"; trap 'psql "$ADMIN" -qc "drop database $DB"' EXIT; URL="${ADMIN%/*}/$DB"
psql "$URL" -q -v ON_ERROR_STOP=1 <<'SQL'
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; create table auth.users (id uuid primary key, email text); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$; grant usage on schema auth to anon, authenticated;
SQL
for m in supabase/migrations/*.sql; do psql "$URL" -q -v ON_ERROR_STOP=1 -f "$m"; done
for f in tests/rls.sql tests/rls-divisions.sql tests/rls-agency.sql; do psql "$URL" -qAt -v ON_ERROR_STOP=1 -f "$f" 2>&1 | sed 's/^.*NOTICE:  //' | grep "^ok\|ERROR\|ÉCHEC"; done
