#!/usr/bin/env bash
# Nightly copy of the database and uploaded files into .server-backups, kept
# for 14 days. Installed in the app user's crontab, see README "Backups".
set -euo pipefail
umask 077

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$APP_DIR/.server-backups/nightly"
STAMP="$(date +%Y-%m-%d_%H%M)"
mkdir -p "$OUT"

URL="$(sed -n 's/^MIGRATE_DATABASE_URL=//p' "$APP_DIR/.env" | tr -d "\"'")"
[ -n "$URL" ] || { echo "MIGRATE_DATABASE_URL missing from .env" >&2; exit 1; }

pg_dump --format=custom --file="$OUT/db-$STAMP.dump.part" "${URL%%\?*}"
pg_restore --list "$OUT/db-$STAMP.dump.part" > /dev/null
mv "$OUT/db-$STAMP.dump.part" "$OUT/db-$STAMP.dump"

if [ -d "$APP_DIR/storage" ]; then
  tar -czf "$OUT/files-$STAMP.tar.gz" -C "$APP_DIR" storage
fi

find "$OUT" -type f -mtime +13 -delete
echo "$(date -Is) backup ok: $STAMP"
