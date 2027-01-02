#!/usr/bin/env bash
# Run as root by krikasplayer-central-update.service when someone asks for an update in the web player.
# The request only says "now": what is installed is always the latest release of the repository below.
set -Eeuo pipefail

main() {
  local repo=emanique/krikasplayer-central-server app=/opt/krikasplayer-central-server
  local request=/var/lib/krikasplayer-central-server/config/stremio-server/update-request
  local out=/run/krikasplayer-central-update latest current name tmp flags auto=0
  mkdir -p $out
  state() { echo "$*" > $out/status; }
  trap 'state "failed: see journalctl -u krikasplayer-central-update"' ERR
  # What someone confirmed starts at once. Only an automatic update, that nobody asked for, waits.
  if grep -qx auto $request 2>/dev/null; then auto=1; fi
  # Said before the request goes, so that an older failure does not show meanwhile.
  if [ $auto = 1 ]; then state waiting; else state downloading; fi
  rm -f $request

  latest=$(curl -fsSLI -o /dev/null -w '%{url_effective}' "https://github.com/$repo/releases/latest" | sed -n 's#.*/tag/v##p')
  [[ $latest =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
  current=$(cat $app/VERSION)
  if [ "$(printf '%s\n%s\n' "$latest" "$current" | sort -V | tail -1)" = "$current" ]; then rm -f $out/status; return 0; fi

  if [ $auto = 1 ]; then
    state waiting
    wait_quiet || { state "failed: the server was still in use"; return 0; }
  fi

  # Someone may have installed it by hand while this was waiting.
  current=$(cat $app/VERSION)
  if [ "$(printf '%s\n%s\n' "$latest" "$current" | sort -V | tail -1)" = "$current" ]; then rm -f $out/status; return 0; fi

  state downloading
  tmp=$(mktemp -d)
  name=krikasplayer-central-server-$latest-linux-x86_64
  local from=https://github.com/$repo/releases/download/v$latest
  download "$from/$name.tar.gz" "$tmp/$name.tar.gz"
  curl -fsSL --retry 5 -o "$tmp/$name.tar.gz.sha256" "$from/$name.tar.gz.sha256"
  (cd "$tmp" && sha256sum --check --quiet "$name.tar.gz.sha256")
  state installing
  tar -xzf "$tmp/$name.tar.gz" -C "$tmp"
  # Someone may have started a film during the download.
  if [ $auto = 1 ] && ! idle; then
    state waiting
    wait_quiet || { rm -rf "$tmp"; state "failed: the server was still in use"; return 0; }
    state installing
  fi
  # An automatic update that was switched off meanwhile is dropped.
  if [ $auto = 1 ] && ! curl -fs -m 20 http://127.0.0.1:11470/settings | grep -q '"autoUpdateEnabled":true'; then
    rm -rf "$tmp" $out/status; return 0
  fi
  flags=(--no-drivers)
  [ -x $app/subtitles/venv/bin/python ] || flags+=(--no-subtitles)
  bash "$tmp/$name/install.sh" "${flags[@]}"
  rm -rf "$tmp" $out/status
}

# Tells how much is done, in per cent: on a slow connection this takes minutes.
download() {
  local size pid
  size=$(curl -fsSLI "$1" | tr -d '\r' | sed -n 's/^content-length: //Ip' | tail -1)
  curl -fsSL --retry 5 --connect-timeout 30 --speed-limit 1000 --speed-time 60 -o "$2" "$1" &
  pid=$!
  while kill -0 $pid 2>/dev/null; do
    [ "${size:-0}" -lt 1 ] || [ ! -f "$2" ] || state "downloading $(($(stat -c %s "$2") * 100 / size))"
    sleep 2
  done
  wait $pid
}

# Up to 6 hours, until nobody used the server for 10 minutes, as a film may be paused. Someone who
# confirms the update meanwhile ends the wait: from then on it is no longer an automatic one.
wait_quiet() {
  local i calm=0
  for i in $(seq 4320); do
    if [ -e $request ]; then rm -f $request; auto=0; return 0; fi
    if [ $((i % 6)) = 1 ]; then
      if idle; then calm=$((calm + 1)); else calm=0; fi
      [ $calm -ge 20 ] && return 0
    fi
    sleep 5
  done
  return 1
}

idle() {
  pgrep -f 'central_subs\.py' >/dev/null && return 1
  local dashboard
  dashboard=$(curl -fs -m 20 http://127.0.0.1:11470/dashboard.json) || return 0
  python3 -c 'import json,sys; d=json.load(sys.stdin); sys.exit(1 if d.get("playing") or d.get("transcoding",{}).get("hlsSessions") else 0)' <<<"$dashboard"
}

# On one line, so that nothing is read from the file after main: the update replaces it.
main; exit
