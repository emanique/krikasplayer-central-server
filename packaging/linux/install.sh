#!/usr/bin/env bash
# Installs, updates or repairs the KriKas Player Central Server with its web player.
#   curl -fsSL https://raw.githubusercontent.com/emanique/krikasplayer-central-server/main/packaging/linux/install.sh | sudo bash
# or, from an extracted package: sudo ./install.sh
# Options: --no-drivers  --no-subtitles  --version X.Y.Z
set -euo pipefail

REPO=${KRIKAS_REPO:-emanique/krikasplayer-central-server}
APP=/opt/krikasplayer-central-server
DATA=/var/lib/krikasplayer-central-server
SVC=krikasplayer-central-server
USR=krikasplayer
HF=https://huggingface.co
DRIVERS=1 SUBTITLES=1 VERSION=
REBOOT=0
# The same server under the name it had up to 1.0.9: its films, settings and models are taken over.
OLD=stremio-central-server OLD_USR=stremio-central

say() { printf '\n==> %s\n' "$*"; }
warn() { printf 'WARNING: %s\n' "$*" >&2; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
# What is already installed is not asked for again, so an update downloads no system packages.
installed() { local p; for p in "$1" "${1}t64"; do dpkg-query -W -f='${Status}' "$p" 2>/dev/null | grep -q ' installed$' && return 0; done; return 1; }
LISTS=0
apt_lists() { [ $LISTS = 1 ] && return 0; LISTS=1; apt-get update -qq || warn "some package lists could not be updated"; }
apt_install() {
  local p missing=()
  for p in "$@"; do installed "$p" || missing+=("$p"); done
  [ ${#missing[@]} = 0 ] && return 0
  apt_lists
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends "${missing[@]}" >/dev/null
}
# Packages whose name or presence depends on the distribution: each one on its own, never fatal.
apt_try() { local p; for p in "$@"; do apt_install "$p" 2>/dev/null || warn "package $p is not available here"; done; }
fetch() { curl --fail --location --silent --show-error --retry 5 --retry-delay 2 --output "$2" "$1"; }

check_system() {
  [ "$(id -u)" = 0 ] || die "run it with sudo"
  [ "$(uname -m)" = x86_64 ] || die "only 64-bit Intel and AMD processors are supported (this one is $(uname -m))"
  grep -qw sse4_2 /proc/cpuinfo && grep -qw popcnt /proc/cpuinfo || die "this processor is too old (x86-64-v2 is needed)"
  command -v apt-get >/dev/null || die "only Ubuntu, Debian and systems based on them are supported"
  local glibc
  glibc=$(ldd --version | sed -n '1s/.* //p')
  [ "$(printf '%s\n2.35\n' "$glibc" | sort -V | head -1)" = 2.35 ] || die "this system is too old: Ubuntu 22.04, Debian 12 or newer is needed"
  [ -d /run/systemd/system ] || die "systemd is not running"
  if ! systemctl is-active --quiet $SVC && ! systemctl is-active --quiet $OLD && ss -Hltn 2>/dev/null | awk '{print $4}' | grep -qE ':(11470|12470)$'; then
    die "another program already uses port 11470 or 12470 (perhaps another media server): stop it and try again"
  fi
}

find_package() {
  local here
  here=$(cd "$(dirname "${BASH_SOURCE[0]:-/nonexistent}")" 2>/dev/null && pwd || true)
  if [ -n "$here" ] && [ "$here" != $APP ] && [ -x "$here/server" ] && [ -d "$here/web" ]; then PKG=$here; return; fi
  say "Downloading the package"
  TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
  if [ -z "$VERSION" ]; then
    VERSION=$(curl -fsSLI -o /dev/null -w '%{url_effective}' "https://github.com/$REPO/releases/latest" | sed -n 's#.*/tag/v##p')
    [ -n "$VERSION" ] || die "no published version found in https://github.com/$REPO/releases"
  fi
  local name=krikasplayer-central-server-$VERSION-linux-x86_64.tar.gz
  fetch "https://github.com/$REPO/releases/download/v$VERSION/$name" "$TMP/$name"
  fetch "https://github.com/$REPO/releases/download/v$VERSION/$name.sha256" "$TMP/$name.sha256"
  (cd "$TMP" && sha256sum --check --quiet "$name.sha256") || die "the download is damaged"
  tar -xzf "$TMP/$name" -C "$TMP"
  PKG=$TMP/${name%.tar.gz}
}

install_base() {
  say "System packages"
  apt_install ca-certificates curl openssl xz-utils iproute2 python3 python3-venv libgtk-3-0 libgomp1 libvulkan1 libva2 libva-drm2 || die "system packages could not be installed"
  apt_try libayatana-appindicator3-1 libxdo3
}

gpu_vendors() {
  local d
  for d in /sys/bus/pci/devices/*; do
    case $(cat "$d/class" 2>/dev/null) in 0x03*) cat "$d/vendor" ;; esac
  done | sort -u
}

install_nvidia() {
  if command -v nvidia-smi >/dev/null && nvidia-smi >/dev/null 2>&1; then echo "NVIDIA driver already working"; return; fi
  . /etc/os-release
  case " ${ID:-} ${ID_LIKE:-} " in
    *" ubuntu "*)
      apt_try ubuntu-drivers-common "linux-headers-$(uname -r)"
      ubuntu-drivers install || { warn "the NVIDIA driver could not be installed; the processor is used instead"; return; } ;;
    *)
      if ! apt-cache show nvidia-driver >/dev/null 2>&1; then
        echo "deb http://deb.debian.org/debian ${VERSION_CODENAME:-stable} contrib non-free non-free-firmware" > /etc/apt/sources.list.d/$SVC-nvidia.list
        apt-get update -qq || true
      fi
      apt_try "linux-headers-$(dpkg --print-architecture)"
      apt_install nvidia-driver nvidia-smi libnvidia-encode1 || { warn "the NVIDIA driver could not be installed; the processor is used instead"; return; } ;;
  esac
  nvidia-smi >/dev/null 2>&1 || REBOOT=1
}

install_drivers() {
  say "Graphics drivers"
  local v found=0
  for v in $(gpu_vendors); do
    case $v in
      0x8086) found=1; echo "Intel graphics found"
        # The first one covers Broadwell (2014) and newer, the second one older chips.
        if ! installed intel-media-va-driver-non-free && ! installed intel-media-va-driver; then
          apt_lists
          if apt-cache show intel-media-va-driver-non-free >/dev/null 2>&1; then apt_try intel-media-va-driver-non-free; else apt_try intel-media-va-driver; fi
        fi
        apt_try i965-va-driver mesa-vulkan-drivers ;;
      0x1002) found=1; echo "AMD graphics found"; apt_try mesa-va-drivers mesa-vulkan-drivers firmware-amd-graphics ;;
      0x10de) found=1; echo "NVIDIA graphics found"; install_nvidia ;;
    esac
  done
  [ $found = 1 ] || echo "No supported graphics card: the processor does all the work"
}

# Moves an installation of the old name to the new one. Nothing is downloaded or copied again.
take_over_old() {
  [ -d /opt/$OLD ] || [ -d /var/lib/$OLD ] || return 0
  [ ! -e $DATA/config ] || return 0
  say "Taking over the older version"
  systemctl disable --quiet --now stremio-central-update.path $OLD 2>/dev/null || true
  # The account is renamed, so that it still owns its files, wherever the cache is.
  if id $OLD_USR >/dev/null 2>&1 && ! id $USR >/dev/null 2>&1; then
    usermod --login $USR --home $DATA $OLD_USR
    ! getent group $OLD_USR >/dev/null || groupmod --new-name $USR $OLD_USR
  fi
  if [ -d /var/lib/$OLD ]; then
    # Empty, when a first try of this installer stopped halfway.
    [ ! -d $DATA ] || rmdir $DATA || die "$DATA is not empty: move it away and try again"
    mv /var/lib/$OLD $DATA
    local settings=$DATA/config/stremio-server/settings.json
    [ ! -f $settings ] || sed -i "s#/var/lib/$OLD#$DATA#g" $settings
  fi
  if [ -f /etc/default/$OLD ] && [ ! -e /etc/default/$SVC ]; then
    sed "s#/var/lib/$OLD#$DATA#g; s#/opt/$OLD#$APP#g" /etc/default/$OLD > /etc/default/$SVC
  fi
  local d
  mkdir -p $APP/subtitles/whisper
  for d in tools subtitles/venv subtitles/models subtitles/whisper/models; do
    if [ -d /opt/$OLD/$d ] && [ ! -e $APP/$d ]; then mv /opt/$OLD/$d $APP/$d; fi
  done
}

# Only once the new one is running.
remove_old() {
  [ -d /opt/$OLD ] || return 0
  rm -f /etc/systemd/system/$OLD.service /etc/systemd/system/stremio-central-update.service /etc/systemd/system/stremio-central-update.path
  systemctl daemon-reload
  rm -rf /opt/$OLD /etc/default/$OLD
}

install_files() {
  say "Server and web player"
  id $USR >/dev/null 2>&1 || useradd --system --user-group --home-dir $DATA --shell /usr/sbin/nologin $USR
  local g
  for g in render video; do getent group $g >/dev/null && usermod -aG $g $USR; done
  systemctl stop $SVC 2>/dev/null || true
  mkdir -p $APP
  # The Python environment and the models (over 800 MB) stay from one version to the next.
  rm -rf $APP/web $APP/licenses $APP/subtitles/whisper/bin
  # The updater may be the one running this: it must keep reading its own file, not the new one.
  rm -f $APP/update.sh
  cp -r "$PKG/." $APP/
  chown -R root:root $APP
  if ldd $APP/server | grep 'not found'; then die "libraries missing on this system"; fi
  install -d -o $USR -g $USR -m 750 $DATA
  install -m 644 $APP/$SVC.service /etc/systemd/system/$SVC.service
  # Lets the web player ask for an update; it is done by the system, not by the server.
  if [ -f "$PKG/update.sh" ]; then
    install -m 644 $APP/krikasplayer-central-update.service $APP/krikasplayer-central-update.path /etc/systemd/system/
    systemctl daemon-reload
    systemctl enable --quiet --now krikasplayer-central-update.path
  fi
}

# FFmpeg is not in the package: it is large and seldom changes, so it is downloaded only when
# the version installed is another one.
install_ffmpeg() {
  local dir=$APP/tools/ffmpeg version sha
  # A package of 1.0.5 or older carries FFmpeg itself.
  [ -f "$PKG/ffmpeg.env" ] || return 0
  # shellcheck disable=SC1091
  . "$PKG/ffmpeg.env"
  version=$FFMPEG_VERSION sha=$FFMPEG_SHA256_LINUX
  if [ "$(cat $dir/.version 2>/dev/null)" = "$version" ]; then return 0; fi
  # Installed by a package that carried it (1.0.5 and older).
  if [ ! -e $dir/.version ] && $dir/ffmpeg -version 2>/dev/null | grep -q "^ffmpeg version ${version%-*}-Jellyfin"; then
    echo "$version" > $dir/.version; return 0
  fi
  say "FFmpeg $version"
  local name=jellyfin-ffmpeg_${version}_portable_linux64-gpl.tar.xz tmp
  tmp=$(mktemp -d)
  fetch "https://github.com/jellyfin/jellyfin-ffmpeg/releases/download/v$version/$name" "$tmp/$name" || die "FFmpeg could not be downloaded"
  echo "$sha  $tmp/$name" | sha256sum --check --status || die "the FFmpeg download is damaged"
  rm -rf $dir && mkdir -p $dir
  tar -xf "$tmp/$name" -C $dir
  echo "$version" > $dir/.version
  rm -rf "$tmp"
}

model() { # url file sha256
  [ -s "$2" ] && return 0
  echo "  $(basename "$2")"
  fetch "$1" "$2.part" || return 1
  if [ -n "${3:-}" ] && ! echo "$3  $2.part" | sha256sum --check --status; then rm -f "$2.part"; return 1; fi
  mv "$2.part" "$2"
}

install_subtitles() {
  say "Portuguese subtitles made on this server (downloads about 900 MB the first time)"
  local s=$APP/subtitles m=$APP/subtitles/whisper/models
  mkdir -p "$m" "$s/models/opus-en-pt"
  "$s/venv/bin/python" -c '' 2>/dev/null || { rm -rf "$s/venv"; python3 -m venv "$s/venv"; } || return 1
  "$s/venv/bin/python" -m pip install --quiet --disable-pip-version-check -r "$s/requirements.txt" || return 1
  model $HF/ggerganov/whisper.cpp/resolve/main/ggml-small.bin "$m/ggml-small.bin" 1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b || return 1
  model $HF/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin "$m/ggml-base.en.bin" a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002 || return 1
  model $HF/ggml-org/whisper-vad/resolve/main/ggml-silero-v6.2.0.bin "$m/ggml-silero-v6.2.0.bin" 2aa269b785eeb53a82983a20501ddf7c1d9c48e33ab63a41391ac6c9f7fb6987 || return 1
  if [ ! -s "$s/models/opus-en-pt/model.bin" ]; then
    local t=$s/models/opus.tar.gz
    fetch "https://github.com/$REPO/releases/download/models-1/opus-en-pt-int8.tar.gz" "$t" || return 1
    tar -xzf "$t" -C "$s/models/opus-en-pt" && rm -f "$t" || return 1
  fi
}

remove_subtitles() { rm -rf $APP/subtitles/venv; }  # the server offers them only when this exists

open_firewall() {
  if command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q '^Status: active'; then
    say "Firewall"; ufw allow 11470/tcp >/dev/null; ufw allow 12470/tcp >/dev/null; ufw allow 42000:42010/tcp >/dev/null; ufw allow 42000:42010/udp >/dev/null
  elif command -v firewall-cmd >/dev/null && firewall-cmd --state >/dev/null 2>&1; then
    say "Firewall"; firewall-cmd -q --permanent --add-port={11470/tcp,12470/tcp,42000-42010/tcp,42000-42010/udp}; firewall-cmd -q --reload
  fi
}

start_server() {
  say "Starting"
  local first=0 i
  [ -e $DATA/config/stremio-server/settings.json ] || first=1
  # The settings and the accounts are for the server and the administrators only.
  install -d -o $USR -g $USR -m 700 $DATA/config
  systemctl enable --quiet $SVC
  systemctl restart $SVC
  for i in $(seq 60); do
    curl -fs -o /dev/null http://127.0.0.1:11470/settings && break
    [ "$i" = 60 ] && { journalctl -u $SVC -n 30 --no-pager >&2; die "the server did not start"; }
    sleep 1
  done
  curl -fs -o /dev/null http://127.0.0.1:11470/web/ || die "the web player does not answer"
  if [ $first = 1 ]; then
    # 50 GB of cache, never more than half of the free disk, in whole GB (the server's own rule).
    local gb
    gb=$(($(df --output=avail -B1 $DATA | tail -1) / 2 / 1073741824))
    [ $gb -gt 50 ] && gb=50
    [ $gb -lt 1 ] && gb=1
    local size=$((gb * 1073741824))
    curl -fs -o /dev/null -H 'Content-Type: application/json' -d "{\"cacheSize\":$size,\"proxyStreamsEnabled\":true,\"btMaxConnections\":400}" \
      http://127.0.0.1:11470/settings || warn "the initial settings were not saved; set them in Server Config"
  fi
}

while [ $# -gt 0 ]; do
  case $1 in
    --no-drivers) DRIVERS=0 ;;
    --no-subtitles) SUBTITLES=0 ;;
    --version) VERSION=${2:?}; shift ;;
    *) die "unknown option $1" ;;
  esac
  shift
done

main() {
  check_system
  install_base
  find_package
  [ $DRIVERS = 0 ] || install_drivers
  take_over_old
  install_files
  install_ffmpeg
  if [ $SUBTITLES = 1 ]; then
    install_subtitles || { remove_subtitles; warn "the subtitle tools could not be installed; everything else works. Run the installer again to retry."; }
  fi
  open_firewall
  start_server
  remove_old
  local ip
  ip=$(ip -4 route get 192.0.2.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -1)
  local config=$DATA/config/stremio-server http=http://${ip:-127.0.0.1}:11470 https='' _
  # Announced only when the web player really answers there with the certificate of this server.
  for _ in $(seq 20); do
    [ ! -s "$config/https-address.txt" ] || https=$(cat "$config/https-address.txt")
    [ -z "$https" ] || ! curl -fs --noproxy '*' --cacert "$config/https-ca-cert.pem" -o /dev/null "$https/web/" || break
    https=''
    sleep 1
  done
  if [ -n "$https" ]; then
    say "Ready. The web player is at $https"
    echo "The first time on each computer or phone, open $http/https and install the certificate"
    echo "of this server; after that the address above opens without warnings. The apps do not need it."
    echo "Its SHA-256 fingerprint is"
    echo "  $(openssl x509 -in "$config/https-ca-cert.pem" -noout -fingerprint -sha256 | sed 's/.*=//')"
    echo "Browsers that take no certificates, as in TVs: $http"
  else
    say "Ready. The web player is at $http"
    warn "HTTPS did not start; http works. The reason is in: journalctl -u $SVC"
  fi
  if [ $REBOOT = 1 ]; then echo "Restart this computer once, for the NVIDIA driver to start working."; fi
}
main
