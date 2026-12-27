<p align="center">
  <img src=".github/readme/banner.png" alt="KriKas Player Central Server" width="100%">
</p>

<p align="center">
  <a href="https://github.com/emanique/krikasplayer-central-server/releases/latest"><img alt="Latest version" src="https://img.shields.io/github/v/release/emanique/krikasplayer-central-server?style=for-the-badge&label=version&color=7c3aed"></a>
  <img alt="Linux Ubuntu · Debian" src="https://img.shields.io/badge/Linux-Ubuntu_%C2%B7_Debian-334155?style=for-the-badge&logo=linux&logoColor=white">
  <img alt="Windows 10 · 11" src="https://img.shields.io/badge/Windows-10_%C2%B7_11-334155?style=for-the-badge">
  <img alt="Rust server" src="https://img.shields.io/badge/Rust-server-334155?style=for-the-badge&logo=rust&logoColor=white">
</p>

<p align="center">
  <b>🟣 Central Server</b> ·
  <a href="https://github.com/emanique/stremio-native-app-windows">🔵 Windows App</a> ·
  <a href="https://github.com/emanique/stremio-native-app-android">🟢 Android App</a> ·
  <a href="https://github.com/emanique/stremio-native-app-androidtv">🩷 Android TV App</a> ·
  <a href="https://github.com/emanique/stremio-native-local-server">🟠 Local Server</a>
</p>

**One computer of the house keeps the films, and every other device watches them.** A streaming server with its own web player, for Linux and Windows. Nothing has to be configured. Compatible with Stremio accounts and add-ons.

<p align="center">
  <img src=".github/readme/web-player.webp" alt="The web player, with invented titles" width="100%">
</p>

> **🇵🇹 Português:** servidor central com web player para uma rede doméstica. Instala-se com um comando no Linux ou com um instalador no Windows; o endereço, a placa gráfica, os drivers, o HTTPS e o tamanho da cache são tratados automaticamente. Traz três addons, que se instalam sozinhos: MyPlaylist (os filmes do servidor), Central Subtitle (legendas em português) e IPTV (canais em directo com guia, das suas próprias listas). As apps Windows, Android e Android TV encontram-no na rede.

## ✨ Features

| | |
| --- | --- |
| 🌐 **Web player** | Opens in any browser of the network, always on the server it came from |
| 🎞️ **MyPlaylist** | The films the server keeps appear as a catalogue in every account and profile |
| 📡 **IPTV** | The channels and guide of your own M3U list (link or file) or Xtream account, set in Server Config; the players only ever talk to this server |
| 🔄 **Conversion** | Turns the video into a format the screen can play, on the graphics card when there is one |
| 💬 **Portuguese subtitles** | Made from English films, for the whole film or live while you watch |
| 📊 **Server Config** | Dashboard, cache, uploads of films and subtitles, and every setting, from the web player or the apps |
| 📌 **Cache you control** | Pin the films to keep; what is being watched is never deleted |
| 🔒 **HTTPS by itself** | Gets and renews its certificate without an account, as TVs need |
| ⬆️ **Updates** | On request or automatic, waiting until nobody is watching |

## 🧰 Add-ons that come with the server

The central server brings its own add-ons, in the format of Stremio. The apps and the web player ask it which ones it has and install them by themselves: there is no address to copy. They sit beside the add-ons of your account, which stay as they are.

| Add-on | What it gives you | Where it shows up |
| --- | --- | --- |
| 🎞️ **MyPlaylist** | The films and series the server already has, ready to play without looking for a source again | A catalogue in Home and Discover |
| 💬 **Central Subtitle** | Portuguese subtitles made from English films: live while you watch, or for the whole film. Also the subtitles you upload | The subtitle menu of the player |
| 📡 **IPTV** | The live channels of your own lists, with their programme guide | Discover, with one entry for each list and its groups as a filter |

<details>
<summary><b>📡 More about IPTV</b> (central server 1.0.9 or newer)</summary>

- **Your lists:** an M3U link, an M3U file or an Xtream account. The guide comes with the list, or from an XMLTV address of your choice.
- **Your order:** hide groups or channels, rename them and put the favourites first.
- **Private:** the address and the account stay on the server. The players only ever talk to it.
- **One connection for each channel:** several people on the same channel count as one for the provider, and the connection closes soon after the last one leaves.
- **Original quality:** the channel is only converted when the player cannot show it as it comes.
- **Where to set it up:** in the web player, **Settings → Server Config → IPTV**. After that you can watch in all the apps, from Windows 1.1.4 and Android 1.3.5 on.

No channels or lists are included: a new installation starts empty.

</details>

## 🧩 The KriKas Player ecosystem

Five repositories, one system. The apps are moving to the name KriKas Player too, so some of them still show the old one, Stremio Native. Each app works alone with the server it has inside, or together with the central server of the house. The highlighted box is this repository.

```mermaid
flowchart TB
    subgraph screens["📺 Where you watch"]
        direction LR
        win["🔵 Windows App"]
        phone["🟢 Android App"]
        tv["🩷 Android TV App"]
        web["🌐 Any browser"]
    end
    central["🟣 Central Server<br/>films, live TV, subtitles,<br/>web player, conversion"]
    local["🟠 Local Server<br/>shared streaming engine"]

    win & phone & tv -->|"home network"| central
    web -->|"web player"| central
    local -.->|"built into"| win & phone & tv
    local -.->|"base of"| central

    style central fill:#7c3aed,color:#ffffff,stroke:#facc15,stroke-width:5px
    style win fill:#1d4ed8,color:#ffffff,stroke:#1d4ed8,stroke-width:1px
    style phone fill:#15803d,color:#ffffff,stroke:#15803d,stroke-width:1px
    style tv fill:#be185d,color:#ffffff,stroke:#be185d,stroke-width:1px
    style local fill:#c2410c,color:#ffffff,stroke:#c2410c,stroke-width:1px
    style web fill:#475569,color:#ffffff,stroke:#475569
```

Solid lines are used while you watch; dotted lines are code shared when each project is built.

| Repository | What it does |
| --- | --- |
| 🟣 **Central Server** (this one) | Keeps the films on one computer and serves them to the whole house, with a web player for any browser |
| 🔵 [Windows App](https://github.com/emanique/stremio-native-app-windows) | Desktop app for Windows 10 and 11 |
| 🟢 [Android App](https://github.com/emanique/stremio-native-app-android) | App for phones and tablets |
| 🩷 [Android TV App](https://github.com/emanique/stremio-native-app-androidtv) | App for TVs and TV boxes, used with the remote control |
| 🟠 [Local Server](https://github.com/emanique/stremio-native-local-server) | The streaming engine: inside the three apps, and the base of the central server |

### What each screen can do

| | 🔵 Windows | 🟢 Android | 🩷 Android TV | 🌐 Web player |
| --- | :---: | :---: | :---: | :---: |
| Works without a central server | ✅ | ✅ | ✅ | |
| Finds the central server on the network | ✅ | ✅ | ✅ | comes from it |
| MyPlaylist: the films the server keeps, in every account | ✅ | ✅ | ✅ | ✅ |
| Continue Watching uses the source the server already has | ✅ | ✅ | ✅ | ✅ |
| Live TV with programme guide (IPTV) | ✅ | ✅ | ✅ | ✅ |
| Installs the add-ons of the server by itself | ✅ | ✅ | ✅ | ✅ |
| Server Config: dashboard, cache and settings | ✅ | ✅ | ✅ | ✅ |
| Server Config: IPTV lists | | | | ✅ |
| Live Portuguese subtitles, made by the central server | ✅ | ✅ | ✅ | ✅ |
| Video converted by the central server when needed | ✅ | ✅ | ✅ | ✅ |
| Updates | by itself | by itself | by itself | with the server |

## 🚀 Install

### 🐧 Linux

Ubuntu 22.04 or newer (tested on 22.04 and 24.04). Debian 12 or newer and systems based on either should work. 64-bit Intel or AMD.

```bash
curl -fsSL https://raw.githubusercontent.com/emanique/krikasplayer-central-server/main/packaging/linux/install.sh | sudo bash
```

### 🪟 Windows

Windows 10 (1809) or 11, 64 bits. Download `krikasplayer-central-server-…-windows-x86_64.exe` from [Releases](https://github.com/emanique/krikasplayer-central-server/releases/latest) and run it. The installer is not signed, so Windows SmartScreen asks for confirmation.

### ▶️ Open it

Go to `http://<address of that computer>:11470` on any device of the network; the Linux installer prints the address. In the apps, use the search in the streaming settings. Running the installer again updates or repairs, keeping the cache and the settings.

### 🔁 Coming from Stremio Native Central Server

Run this installer on the same computer. It takes over the films, the settings and the models of the old server, and then removes it. The address and the ports stay the same, so the apps need no change.

> [!IMPORTANT]
> The server has no password of its own: whoever reaches ports 11470 and 12470 can watch and change its settings. Keep it inside your network and do not forward those ports on the router.

## 🤖 What is automatic

| | |
| --- | --- |
| **Address** | Found at each start, never written in a file by hand. |
| **Graphics card** | Intel, AMD (VAAPI) and NVIDIA (NVENC) on Linux; NVIDIA, Intel and AMD on Windows. Each encoder is tried before it is used; without one, the processor converts the video. |
| **Drivers** | Linux: installed from the distribution's packages. Windows: looked for in Windows Update when the card has none. A new NVIDIA driver on Linux needs one restart, and with Secure Boot on the system may ask to enroll a key. |
| **HTTPS (port 12470)** | The server asks Stremio's service (api.strem.io) for the certificate and renews it. The address is shown at the end of the installation and saved in `https-address.txt` beside the settings. |
| **Cache** | 50 GB on a new installation, never more than half of the free disk. Change it in Server Config. |
| **Updates** | Server Config shows when there is a new version and installs it on request, once nothing is playing. Installing them by itself is off by default; it waits for 10 minutes without anyone watching. |
| **FFmpeg** | Linux: downloaded by the installer. Windows: included. |
| **Start** | With the computer, before anyone signs in, under an account without privileges. |
| **Subtitles** | whisper.cpp and a translation model, both on this computer. About 900 MB are downloaded during installation, and about 1.5 GB of free memory is needed. |

## ⚙️ Options

<details>
<summary><b>Installer, service, data folders and removal</b></summary>

Linux installer: `--no-drivers`, `--no-subtitles`, `--version X.Y.Z` (after `sudo bash -s --`).

`/etc/default/krikasplayer-central-server` (Linux, optional), one `NAME=value` per line:

- `STREMIO_VAAPI_DEVICE=/dev/dri/renderD129`: which graphics card to use, when there are several
- `CENTRAL_THREADS=4`: processor threads for subtitles

| | Linux | Windows |
| --- | --- | --- |
| Data | `/var/lib/krikasplayer-central-server` | `C:\ProgramData\KriKas Player Central Server` |
| Service | `systemctl status krikasplayer-central-server` | starts with the computer |
| Log | `journalctl -u krikasplayer-central-server` | |
| Remove | `sudo /opt/krikasplayer-central-server/uninstall.sh` (`--purge` also deletes cache and settings) | Settings → Apps |

</details>

## 🛠️ Build

`packaging/linux/build.sh` in a clean Ubuntu 22.04 container, then `packaging/windows/build.ps1` on Windows. GitHub Actions does both for each `vX.Y.Z` tag that matches `VERSION`, and publishes the result.

| Folder | |
| --- | --- |
| `server/` | Streaming server (Rust), a copy of the code of the [Local Server](https://github.com/emanique/stremio-native-local-server) |
| `web/` | Web player |
| `core/` | Core of the web player (Rust, WebAssembly) |
| `subtitles/` | Subtitle scripts |
| `packaging/` | Installers |

## 📄 Licence

`server/` and `core/` are MIT, `web/` is GPL-2.0. They are changed versions of [stream-server](https://github.com/perpetus/stream-server), [stremio-core](https://github.com/Stremio/stremio-core) and [stremio-web](https://github.com/Stremio/stremio-web), and keep the notices of their authors. Every component and its source is in [packaging/THIRD-PARTY.md](packaging/THIRD-PARTY.md).

---

<p align="center"><sub>Independent community project, compatible with Stremio but not affiliated with or endorsed by it. Stremio is a trademark of its owner.</sub></p>
