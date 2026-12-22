#!/usr/bin/env bash
# Nightly off-site backup of the Interrail trip: the photo files from the
# Tigris bucket, plus a JSON export of check-ins, photos and guestbook.
# Settings come from /etc/interrail-backup.env (see backup.env.example).
set -euo pipefail

ENV_FILE="${INTERRAIL_BACKUP_ENV:-/etc/interrail-backup.env}"
# set -a exports everything the file defines (the login step reads
# ADMIN_PASSWORD from the environment).
set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a

: "${BACKUP_DIR:?set BACKUP_DIR}"
: "${SITE_URL:?set SITE_URL}"
: "${ADMIN_PASSWORD:?set ADMIN_PASSWORD}"
: "${TIGRIS_BUCKET:?set TIGRIS_BUCKET}"
: "${TIGRIS_ACCESS_KEY_ID:?set TIGRIS_ACCESS_KEY_ID}"
: "${TIGRIS_SECRET_ACCESS_KEY:?set TIGRIS_SECRET_ACCESS_KEY}"
TIGRIS_ENDPOINT="${TIGRIS_ENDPOINT:-https://t3.storage.dev}"
KEEP_DAYS="${KEEP_DAYS:-30}"

log() { echo "[$(date -Is)] $*"; }

mkdir -p "$BACKUP_DIR/photos" "$BACKUP_DIR/data"

# 1. Photos. `copy`, not `sync`: never delete anything locally, so a photo
#    removed from the site (or the bucket) is still in the backup.
log "Copying photos from Tigris bucket '$TIGRIS_BUCKET'"
RCLONE_CONFIG_TIGRIS_TYPE=s3 \
RCLONE_CONFIG_TIGRIS_PROVIDER=Other \
RCLONE_CONFIG_TIGRIS_ENDPOINT="$TIGRIS_ENDPOINT" \
RCLONE_CONFIG_TIGRIS_REGION=auto \
RCLONE_CONFIG_TIGRIS_ACCESS_KEY_ID="$TIGRIS_ACCESS_KEY_ID" \
RCLONE_CONFIG_TIGRIS_SECRET_ACCESS_KEY="$TIGRIS_SECRET_ACCESS_KEY" \
  rclone copy "tigris:$TIGRIS_BUCKET" "$BACKUP_DIR/photos" \
    --fast-list --transfers 8 --stats-one-line --stats 0 -v

# 2. Data. Log in as admin, then download the export.
log "Downloading trip data export from $SITE_URL"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
python3 -c 'import json, os; print(json.dumps({"password": os.environ["ADMIN_PASSWORD"]}))' \
  > "$work/login.json"
curl -fsS --retry 3 -c "$work/cookies" -H 'Content-Type: application/json' \
  --data-binary "@$work/login.json" "$SITE_URL/api/auth/login" > /dev/null
curl -fsS --retry 3 -b "$work/cookies" "$SITE_URL/api/admin/export" -o "$work/export.json"

# Refuse to keep a broken export (e.g. an HTML error page).
python3 - "$work/export.json" <<'PY'
import json, sys
data = json.load(open(sys.argv[1]))
for key in ("check_ins", "photos", "guestbook"):
    if not isinstance(data.get(key), list):
        sys.exit(f"export is missing '{key}'")
print(f"export OK: {len(data['check_ins'])} check-ins, {len(data['photos'])} photos, {len(data['guestbook'])} guestbook entries")
PY

dated="$BACKUP_DIR/data/interrail-$(date +%F).json"
mv "$work/export.json" "$dated"
ln -sfn "$(basename "$dated")" "$BACKUP_DIR/data/latest.json"

# Keep the last $KEEP_DAYS daily exports (the photos folder is never pruned).
find "$BACKUP_DIR/data" -name 'interrail-*.json' -type f -mtime +"$KEEP_DAYS" -print -delete

photo_count="$(find "$BACKUP_DIR/photos" -type f | wc -l)"
log "Backup complete: $photo_count photo files, data in $dated"
