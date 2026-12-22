#!/usr/bin/env bash
# Install the nightly backup on a Debian server. Run from this folder with sudo.
set -euo pipefail
cd "$(dirname "$0")"

apt-get install -y rclone curl python3

install -m 755 backup.sh /usr/local/bin/interrail-backup
install -m 644 interrail-backup.service interrail-backup.timer /etc/systemd/system/

if [ ! -f /etc/interrail-backup.env ]; then
  install -m 600 backup.env.example /etc/interrail-backup.env
  echo "Created /etc/interrail-backup.env: fill in ADMIN_PASSWORD and the Tigris keys, then run:"
  echo "  sudo systemctl start interrail-backup && journalctl -u interrail-backup -n 30"
fi

systemctl daemon-reload
systemctl enable --now interrail-backup.timer
systemctl list-timers interrail-backup.timer --no-pager
