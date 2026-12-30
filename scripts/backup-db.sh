#!/usr/bin/env bash
# Save a copy of the database to this Mac. The free Supabase plan has no
# downloadable backups, so this is the only copy: run it weekly, and before
# every migration.
#
#   npm run db:backup
#
# Reads the database, never writes to it. The file holds students' data, so it
# goes to ~/Vespor-backups (readable only by you) and must never be committed
# or uploaded: this repository is public.
#
# Restore into an EMPTY local database to look inside or to test the copy:
#   createdb -p 5433 vespor_restore
#   psql -p 5433 vespor_restore -c 'create extension vector'
#   pg_restore -p 5433 -d vespor_restore --no-owner --no-privileges <file>

set -euo pipefail
umask 077

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${VESPOR_BACKUP_DIR:-$HOME/Vespor-backups}"
URL="${VESPOR_BACKUP_URL:-}"

if [ -z "$URL" ]; then
  ENV_FILE="${VESPOR_ENV_FILE:-$ROOT/frontend/.env.local}"
  [ -f "$ENV_FILE" ] || { echo "No $ENV_FILE to read DIRECT_URL from." >&2; exit 1; }
  URL="$(sed -n 's/^DIRECT_URL=//p' "$ENV_FILE" | tail -1 | sed "s/^[\"']//; s/[\"']$//")"
fi
[ -n "$URL" ] || { echo "DIRECT_URL is empty." >&2; exit 1; }

# pg_dump must be at least as new as the server (Postgres 17).
DUMP="$(command -v pg_dump || true)"
for dir in /opt/homebrew/opt/postgresql@17/bin /usr/local/opt/postgresql@17/bin; do
  [ -x "$dir/pg_dump" ] && DUMP="$dir/pg_dump"
done
[ -n "$DUMP" ] || { echo "pg_dump not found: brew install postgresql@17" >&2; exit 1; }

case "$OUT" in "$ROOT"*) echo "Refusing to write a backup inside the repository." >&2; exit 1 ;; esac
mkdir -p "$OUT"
FILE="$OUT/vespor-$(date +%Y-%m-%d-%H%M%S).dump"

# The address holds the password, so pass it through the environment: command
# arguments are visible to every program on the Mac.
eval "$(VESPOR_URL="$URL" node -e '
  const u = new URL(process.env.VESPOR_URL), q = (s) => "\x27" + decodeURIComponent(s).replaceAll("\x27", "\x27\\\x27\x27") + "\x27"
  const v = { PGHOST: u.hostname, PGPORT: u.port || "5432", PGUSER: u.username, PGPASSWORD: u.password, PGDATABASE: u.pathname.slice(1) }
  if (!["localhost", "127.0.0.1"].includes(u.hostname)) v.PGSSLMODE = "require"
  for (const [k, s] of Object.entries(v)) if (s) console.log(`export ${k}=${q(s)}`)
')"
"$DUMP" --format=custom --schema=public --no-owner --no-privileges --file "$FILE.part" 2>/dev/null \
  || { rm -f "$FILE.part"; echo "Backup failed: the database did not answer. Is the Supabase project paused?" >&2; exit 1; }
mv "$FILE.part" "$FILE"

TABLES="$("$(dirname "$DUMP")/pg_restore" --list "$FILE" | grep -c 'TABLE DATA')"
echo "Saved $FILE ($(du -h "$FILE" | cut -f1 | tr -d ' '), $TABLES tables)"
