#!/usr/bin/env bash
# Start the Vespor backend for local development with sign-in skipped.
#
#   npm run dev:local
#
# What it does:
#   - uses a LOCAL Postgres database (default `vespor_dev` on localhost:5433,
#     created and migrated on first run) — never the production database that
#     frontend/.env.local points at
#   - turns on the dev auth bypass (lib/auth/dev-bypass.ts): every request is one
#     fixed dev user, no login
#   - blanks the Supabase service-role key so file uploads cannot write to the
#     PRODUCTION storage bucket (uploads return an error locally)
#
# Options (environment variables):
#   VESPOR_DEV_DB      database name            (default vespor_dev)
#   VESPOR_PG_URL      server URL without a db  (default postgresql://$USER@localhost:5433)
#   DEV_AUTH_EMAIL     dev user's email         (default dev@vespor.local)
#   DEV_AUTH_PLAN      FREE or PRO              (default FREE)
#   PORT               dev server port          (default 3100)

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_NAME="${VESPOR_DEV_DB:-vespor_dev}"
PG="${VESPOR_PG_URL:-postgresql://$(whoami)@localhost:5433}"

if ! psql "$PG/postgres" -Atc "select 1" >/dev/null 2>&1; then
  echo "Cannot reach local Postgres at $PG." >&2
  echo "Start it (Homebrew: brew services start postgresql@17, port 5433) or set VESPOR_PG_URL." >&2
  exit 1
fi

if ! psql "$PG/postgres" -Atc "select 1 from pg_database where datname = '$DB_NAME'" | grep -q 1; then
  echo "Creating local database $DB_NAME ..."
  psql "$PG/postgres" -c "create database \"$DB_NAME\"" >/dev/null
  psql "$PG/$DB_NAME" -c "create extension if not exists vector" >/dev/null
fi

# Explicit values override anything in .env.local (Next and Prisma never
# override variables that are already set in the shell).
export DATABASE_URL="$PG/$DB_NAME"
export DIRECT_URL="$PG/$DB_NAME"
export SHADOW_DATABASE_URL="$PG/vespor_shadow"

echo "Applying migrations to $DB_NAME ..."
npx prisma migrate deploy --schema "$ROOT/database/prisma/schema.prisma" >/dev/null

echo "Seeding grade scales ..."
(cd "$ROOT/database" && npx tsx prisma/seed.ts) >/dev/null

export DEV_AUTH_BYPASS=1
export DEV_AUTH_EMAIL="${DEV_AUTH_EMAIL:-dev@vespor.local}"
export DEV_AUTH_PLAN="${DEV_AUTH_PLAN:-FREE}"
export SUPABASE_SERVICE_ROLE_KEY=""

# A dedicated port (not 3000) so this never collides with another dev server on
# the machine, and the iOS Debug build (API_BASE_URL in ios-native/project.yml)
# always reaches THIS server. `-p` makes Next fail if the port is busy instead of
# silently moving to another one.
PORT="${PORT:-3100}"

echo
echo "Vespor dev server: http://localhost:$PORT"
echo "  database : $DB_NAME (local)"
echo "  sign-in  : skipped, acting as $DEV_AUTH_EMAIL ($DEV_AUTH_PLAN)"
echo

cd "$ROOT"
exec npm run dev -w frontend -- -p "$PORT"
