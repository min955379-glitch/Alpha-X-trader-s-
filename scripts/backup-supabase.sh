#!/usr/bin/env bash
# Read-only Supabase PostgreSQL backup. No database changes, no paid add-on.
# Requires pg_dump and SUPABASE_DB_URL in the environment (never committed).
set -euo pipefail
: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL in your environment before running}"
if ! command -v pg_dump >/dev/null 2>&1; then
  echo "pg_dump not found. Install PostgreSQL client tools, then retry." >&2
  exit 1
fi
OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$OUT_DIR/alpha-x-supabase-$STAMP.dump"
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges --file="$FILE"
SIZE="$(wc -c < "$FILE")"
if [ "$SIZE" -lt 100 ]; then echo "Backup looks empty; aborting." >&2; exit 1; fi
echo "Backup created: $FILE ($SIZE bytes)"
# Restore with: pg_restore --clean --if-exists --dbname="$SUPABASE_DB_URL" "$FILE"
