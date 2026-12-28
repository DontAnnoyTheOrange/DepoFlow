#!/usr/bin/env bash
# Starts a throwaway local backend (Postgres + Supabase Auth + PostgREST) for tests.
# Needs: PostgreSQL 16, and the `postgrest` and `auth` release binaries in $STACK_BIN.
# If you have Docker, `npx supabase start` is the easier option.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../.."
STACK_BIN="${STACK_BIN:?set STACK_BIN to the folder containing postgrest and auth}"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
DATA="${STACK_DATA:-/tmp/depoflow-pg}"
export JWT_SECRET="local-test-jwt-secret-not-for-production-0123456789"
as_pg() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }

"$HERE/stop.sh" >/dev/null 2>&1 || true
rm -rf "$DATA"; mkdir -p "$DATA"; [ "$(id -u)" = 0 ] && chown postgres "$DATA"
as_pg "$PGBIN/initdb -D $DATA/db -U postgres --auth=trust" >/dev/null
as_pg "$PGBIN/pg_ctl -D $DATA/db -o '-p 54322 -k /tmp' -l $DATA/pg.log -w start" >/dev/null
PSQL="psql -h /tmp -p 54322 -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -d postgres -c "create database depoflow"
$PSQL -d depoflow -f "$HERE/roles.sql"

export GOTRUE_DB_DRIVER=postgres
export DATABASE_URL="postgres://supabase_auth_admin:local@localhost:54322/depoflow?sslmode=disable"
export GOTRUE_DB_MIGRATIONS_PATH="$STACK_BIN/migrations"
export GOTRUE_API_HOST=127.0.0.1 PORT=9999
export API_EXTERNAL_URL=http://localhost:54321/auth/v1 GOTRUE_SITE_URL=http://localhost:3000
export GOTRUE_JWT_SECRET="$JWT_SECRET" GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated
export GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated GOTRUE_JWT_ADMIN_ROLES=service_role
export GOTRUE_DISABLE_SIGNUP=true GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_MAILER_AUTOCONFIRM=true
export GOTRUE_RATE_LIMIT_TOKEN_REFRESH=10000
"$STACK_BIN/auth" migrate >"$DATA/auth-migrate.log" 2>&1
$PSQL -d depoflow -c "grant execute on all functions in schema auth to anon, authenticated, service_role"
for f in "$ROOT"/supabase/migrations/*.sql; do $PSQL -d depoflow -f "$f"; done
$PSQL -d depoflow -c "grant all on all tables in schema public to service_role"

setsid nohup "$STACK_BIN/auth" serve >"$DATA/auth.log" 2>&1 &
PGRST_DB_URI="postgres://authenticator:local@localhost:54322/depoflow" PGRST_DB_SCHEMAS=public \
PGRST_DB_ANON_ROLE=anon PGRST_JWT_SECRET="$JWT_SECRET" PGRST_SERVER_PORT=3001 PGRST_DB_MAX_ROWS=1000 \
  setsid nohup "$STACK_BIN/postgrest" >"$DATA/postgrest.log" 2>&1 &
setsid nohup node "$HERE/gateway.mjs" >"$DATA/gateway.log" 2>&1 &

node "$HERE/keys.mjs" "$JWT_SECRET" > "$ROOT/.env.test.local"
for _ in $(seq 40); do curl -sf http://localhost:54321/auth/v1/health >/dev/null && break; sleep 0.25; done
echo "Local backend ready on http://localhost:54321 (keys in .env.test.local)"
