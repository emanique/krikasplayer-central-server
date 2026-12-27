#!/usr/bin/env bash
# Removes the server. The cache and the settings stay, unless --purge is given.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "run it with sudo" >&2; exit 1; }
systemctl disable --now krikasplayer-central-server 2>/dev/null || true
rm -f /etc/systemd/system/krikasplayer-central-server.service
systemctl disable --now krikasplayer-central-update.path 2>/dev/null || true
rm -f /etc/systemd/system/krikasplayer-central-update.service /etc/systemd/system/krikasplayer-central-update.path
systemctl daemon-reload
rm -rf /opt/krikasplayer-central-server
if [ "${1:-}" = --purge ]; then
  rm -rf /var/lib/krikasplayer-central-server /etc/default/krikasplayer-central-server
  userdel krikasplayer 2>/dev/null || true
  echo "Removed, with its cache and settings."
else
  echo "Removed. Cache and settings kept in /var/lib/krikasplayer-central-server (--purge deletes them)."
fi
