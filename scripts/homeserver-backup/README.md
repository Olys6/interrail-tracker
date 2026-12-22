# Homeserver backup

Nightly copy of the trip to a Debian server:

- **Photos**: every file in the Tigris bucket, copied with `rclone` into
  `$BACKUP_DIR/photos`. Copy-only: nothing is ever deleted locally.
- **Data**: the admin export (check-ins, photos, guestbook) saved as
  `$BACKUP_DIR/data/interrail-YYYY-MM-DD.json`, with `latest.json` pointing at
  the newest. The last 30 days are kept.

## Install

1. In the Tigris dashboard, create a **read-only** access key for the
   `interrail-tracker-photos` bucket.
2. On the server, from this folder: `sudo ./install.sh`
3. Fill in `/etc/interrail-backup.env` (admin password + the Tigris key).
4. Run it once and check the log:
   `sudo systemctl start interrail-backup && journalctl -u interrail-backup -n 30`

It then runs every night around 03:30. `systemctl list-timers interrail-backup.timer`
shows the next run; a failed run shows up in `systemctl --failed`.

## Restore

The photos are the original files named by their key in the bucket, and
`latest.json` holds every row, with each photo's `blob_url` ending in that key.
