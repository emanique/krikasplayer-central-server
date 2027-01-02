<p align="center">
  <img src=".github/readme/banner.png" alt="KriKas Player Central Server" width="100%">
</p>

<p align="center">
  <a href="https://github.com/emanique/krikasplayer-central-server/releases/latest"><img alt="Latest version" src="https://img.shields.io/github/v/release/emanique/krikasplayer-central-server?style=for-the-badge&label=version&color=ff8a1f"></a>
  <img alt="Linux Ubuntu · Debian" src="https://img.shields.io/badge/Linux-Ubuntu_%C2%B7_Debian-334155?style=for-the-badge&logo=linux&logoColor=white">
  <img alt="Windows 10 · 11" src="https://img.shields.io/badge/Windows-10_%C2%B7_11-334155?style=for-the-badge">
  <img alt="Rust server" src="https://img.shields.io/badge/Rust-server-334155?style=for-the-badge&logo=rust&logoColor=white">
</p>

<p align="center">
  <b>🦀 Central Server</b> ·
  <a href="https://github.com/emanique/krikasplayer-app-windows">🔵 Windows App</a> ·
  <a href="https://github.com/emanique/krikasplayer-app-android">🟢 Android App</a> ·
  <a href="https://github.com/emanique/krikasplayer-app-androidtv">🩷 Android TV App</a> ·
  <a href="https://github.com/emanique/krikasplayer-local-server">🟠 Local Server</a>
</p>

**One computer of the house keeps the films, and every other device watches them.** A streaming server with its own web player, for Linux and Windows. Nothing has to be configured.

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
| 👤 **Accounts of the house** | Accounts, profiles with PIN, library and add-ons are kept on this server. No account anywhere else |
| 🔒 **HTTPS by itself** | Makes and renews its own certificate, `krikasplayer.rock`, without asking any service |
| ⬆️ **Updates** | On request, starting at once, or automatic, waiting until nobody is watching |

## 🧰 Add-ons that come with the server

The central server brings its own add-ons. The apps and the web player ask it which ones it has and install them by themselves: there is no address to copy. They sit beside the add-ons of your account, which stay as they are.

| Add-on | What it gives you | Where it shows up |
| --- | --- | --- |
| 🎞️ **MyPlaylist** | The films and series the server already has, ready to play without looking for a source again | A catalogue in Home and Discover |
| 💬 **Central Subtitle** | Portuguese subtitles made from English films: live while you watch, or for the whole film. Also the subtitles you upload | The subtitle menu of the player |
| 📡 **IPTV** | The live channels of your own lists, with their programme guide | Discover, with one entry for each list and its groups as a filter |

<details>
<summary><b>📡 More about IPTV</b></summary>

- **Your lists:** an M3U link, an M3U file or an Xtream account. The guide comes with the list, or from an XMLTV address of your choice.
- **Your order:** hide groups or channels, rename them and put the favourites first.
- **Private:** the address and the account stay on the server. The players only ever talk to it.
- **One connection for each channel:** several people on the same channel count as one for the provider, and the connection closes soon after the last one leaves.
- **Original quality:** the channel is only converted when the player cannot show it as it comes.
- **Where to set it up:** in the web player, **Settings → Server Config → IPTV**. After that you can watch in all the apps.

No channels or lists are included: a new installation starts empty.

</details>

## 🧩 The KriKas Player ecosystem

Five repositories, one system. Each app works alone with the server it has inside, or together with the central server of the house. The highlighted box is this repository.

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

    style central fill:#ff8a1f,color:#17121c,stroke:#facc15,stroke-width:5px
    style win fill:#1d4ed8,color:#ffffff,stroke:#1d4ed8,stroke-width:1px
    style phone fill:#15803d,color:#ffffff,stroke:#15803d,stroke-width:1px
    style tv fill:#be185d,color:#ffffff,stroke:#be185d,stroke-width:1px
    style local fill:#c2410c,color:#ffffff,stroke:#c2410c,stroke-width:1px
    style web fill:#475569,color:#ffffff,stroke:#475569
```

Solid lines are used while you watch; dotted lines are code shared when each project is built.

| Repository | What it does |
| --- | --- |
| 🦀 **Central Server** (this one) | Keeps the films on one computer and serves them to the whole house, with a web player for any browser |
| 🔵 [Windows App](https://github.com/emanique/krikasplayer-app-windows) | Desktop app for Windows 10 and 11 |
| 🟢 [Android App](https://github.com/emanique/krikasplayer-app-android) | App for phones and tablets |
| 🩷 [Android TV App](https://github.com/emanique/krikasplayer-app-androidtv) | App for TVs and TV boxes, used with the remote control |
| 🟠 [Local Server](https://github.com/emanique/krikasplayer-local-server) | The streaming engine: inside the three apps, and the base of the central server |

### What each screen can do

| | 🔵 Windows | 🟢 Android | 🩷 Android TV | 🌐 Web player |
| --- | :---: | :---: | :---: | :---: |
| Works without a central server | ✅ | ✅ | ✅ | |
| Finds the central server on the network | ✅ | ✅ | ✅ | comes from it |
| MyPlaylist: the films the server keeps, in every account | ✅ | ✅ | ✅ | ✅ |
| Continue Watching: same source and same minute on any screen of the account | ✅ | ✅ | ✅ | ✅ |
| Continue Watching: remove a title, and a row of its own for live TV | ✅ | ✅ | ✅ | ✅ |
| Accounts and profiles kept by your own server | ✅ | ✅ | ✅ | ✅ |
| Live TV with programme guide (IPTV) | ✅ | ✅ | ✅ | ✅ |
| Installs the add-ons of the server by itself | ✅ | ✅ | ✅ | ✅ |
| Server Config: dashboard, cache and settings | ✅ | ✅ | ✅ | ✅ |
| Server Config: IPTV lists | | | | ✅ |
| Live Portuguese subtitles, made by the central server | ✅ | ✅ | ✅ | ✅ |
| Video converted by the central server when needed | ✅ | ✅ | ✅ | ✅ |
| Updates | by itself | by itself | by itself | with the server |

> [!IMPORTANT]
> **Phone and TV apps, version 1.5.1 or older:** version 1.5.2 installs beside the old app instead of replacing it, only this once. Before you uninstall the old one, follow the steps for the [Android App](https://github.com/emanique/krikasplayer-app-android#-coming-from-an-older-version) or the [Android TV App](https://github.com/emanique/krikasplayer-app-androidtv#-coming-from-an-older-version).
>
> **🇵🇹 Apps de telemóvel e TV, 1.5.1 ou anterior:** a 1.5.2 instala-se ao lado da antiga, só desta vez. Antes de desinstalar a antiga, siga os passos do [telemóvel](https://github.com/emanique/krikasplayer-app-android#-vir-da-151-ou-anterior) ou da [TV](https://github.com/emanique/krikasplayer-app-androidtv#-vir-da-151-ou-anterior).

## 🚀 Install

Install it on one computer of the house that stays on. The other devices only need a browser or one of the apps.

| | You need |
| --- | --- |
| 🐧 **Linux** | Ubuntu 22.04 or newer (tested on 22.04 and 24.04). Debian 12 or newer and systems based on either should work. 64-bit Intel or AMD |
| 🪟 **Windows** | Windows 10 (1809) or 11, 64 bits, and an administrator account |
| **Both** | Internet during the installation, and ports 11470 and 12470 free |

### 🐧 Install on Linux

1. Open a terminal on that computer and run:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/emanique/krikasplayer-central-server/main/packaging/linux/install.sh | sudo bash
   ```

2. Wait for **Ready**. The first time takes a few minutes, because about 900 MB are downloaded for the subtitles. To leave them out, end the command with `sudo bash -s -- --no-subtitles`.
3. Write down the address it shows, and restart the computer if it asks you to (only with a new NVIDIA driver).

### 🪟 Install on Windows

1. Download `krikasplayer-central-server-…-windows-x86_64.exe` from [Releases](https://github.com/emanique/krikasplayer-central-server/releases/latest).
2. Run it. The installer is not signed: if Windows SmartScreen shows a warning, choose **More info → Run anyway**. Then accept the administrator request.
3. Choose whether you want the Portuguese subtitles (about 900 MB) and the search for a graphics driver, and press **Install**.
4. The last page shows the address of the web player. Leave **Open the web player** ticked to open it.

The server starts with the computer. It has an icon next to the clock (Windows may keep it behind the **^** arrow): its menu opens the web player, the dashboard, the IPTV lists and the settings, tells when there is a new version, and restarts, stops or starts the server.

### ▶️ The first time

1. Open `https://<address of that computer>:12470` in a browser. On the other computers and phones, install the certificate of the server first, only once, as [below](#-trust-the-https-address). `http://<address of that computer>:11470` works without it.
2. Choose **Create an account**.
3. In the apps, search for the server in the streaming settings. They need no certificate step.

### ⬆️ Update or repair

Use **Server Config** when it says there is a new version, or run the installer again. The films, the accounts and the settings stay.

### 🔁 Coming from version 1.0.9 or older

The server had another name then. Run this installer on the same computer: it takes over the films, the settings and the models of the old server, and then removes it. The address and the ports stay the same, so films, lists and subtitles keep working in the apps. Accounts start again on this server: create them in the web player.

> [!IMPORTANT]
> The server has no password of its own: whoever reaches ports 11470 and 12470 can watch and change its settings. Keep it inside your network and do not forward those ports on the router. On Windows, the devices of the same network reach it even when Windows calls that network public: stop the server on a laptop that you take to other networks.

### 👤 Accounts

The first time, choose **Create an account** in the web player. The account lives on this server: email and password are only used to sign in here, and no email is ever sent. Each account has profiles, each with its own library, *Continue Watching*, add-ons and optional PIN.

- **Password forgotten:** *Forgot password* writes a code to `krikasplayer-password-reset.txt`, in the `config` folder of the server. Whoever runs the server reads it there (on Windows, as administrator) and gives it to the person.
- **Library from somewhere else:** *Settings → Account → Bring in a file* adds the library and the add-ons of an exported file.
- **Open to the network:** anyone who reaches the server can create an account on it. Over `http` the password travels without encryption inside your network: use the `https` address to avoid it.

### 🔒 Trust the HTTPS address

Each server has its own certificate authority, made on that computer when it is installed. Its private key never leaves it, and it is only good for `krikasplayer.rock` and private network addresses.

| | |
| --- | --- |
| The Windows computer of the server | Nothing to do: the installer adds the authority to that computer, and removing the program takes it out |
| Other computers and phones | Open `http://<address>:11470/https` once and follow the page. Compare the fingerprint with the one the installer shows |
| TV browsers that take no certificates | Use the `http` address |

How an app gets and keeps the authority of a server is in [docs/https-for-apps.md](docs/https-for-apps.md).

## 🗑️ Uninstall

You choose whether to keep the data. **The data is the films in the cache, the accounts with their libraries, the IPTV lists and the settings.** Keep it if you mean to install again; once deleted, it cannot be recovered.

### 🐧 Uninstall on Linux

| | Command |
| --- | --- |
| Remove the server, **keep the data** | `sudo /opt/krikasplayer-central-server/uninstall.sh` |
| Remove the server **and delete the data** | `sudo /opt/krikasplayer-central-server/uninstall.sh --purge` |

If you kept the data and want to delete it later:

```bash
sudo rm -rf /var/lib/krikasplayer-central-server /etc/default/krikasplayer-central-server
```

The system packages and graphics drivers stay, because other programs may use them. So do the firewall rules. If you use `ufw`, this closes the ports again:

```bash
for p in 11470/tcp 12470/tcp 42000:42010/tcp 42000:42010/udp; do sudo ufw delete allow $p; done
```

### 🪟 Uninstall on Windows

1. Open **Settings → Apps** (**Installed apps** on Windows 11), find **KriKas Player Central Server** and choose **Uninstall**.
2. At the end it asks **Delete the cached films and the settings too?** **No** keeps the data, **Yes** deletes it, accounts included.

The service, the icon next to the clock, the firewall rules and the certificate of the server on that computer are removed as well. If you kept the data and want to delete it later, delete the folder `C:\ProgramData\KriKas Player Central Server`.

### 📱 On the other devices

The apps go on working with the server they have inside: choose it again in the streaming settings. If you installed the certificate on a computer or phone, you can remove it from the trusted certificates of that device; its name starts with **KriKas Player**.

<details>
<summary><b>🇵🇹 Instalar e desinstalar, em português</b></summary>

**Instalar no Linux:** abra um terminal e corra o comando de [Install on Linux](#-install-on-linux). No fim aparece o endereço do web player.

**Instalar no Windows:** descarregue o `.exe` em [Releases](https://github.com/emanique/krikasplayer-central-server/releases/latest) e abra-o. Se o SmartScreen avisar, escolha **Mais informações → Executar mesmo assim**. A última página mostra o endereço do web player.

**Primeira vez:** abra o endereço, escolha criar conta e, nas apps, procure o servidor na rede.

**Desinstalar no Linux:** `sudo /opt/krikasplayer-central-server/uninstall.sh` guarda os filmes, as contas e as definições. Com `--purge` no fim, apaga tudo.

**Desinstalar no Windows:** **Definições → Aplicações**, **KriKas Player Central Server**, **Desinstalar**. No fim pergunta se também quer apagar os filmes e as definições: **Não** guarda tudo, **Sim** apaga, incluindo as contas.

</details>

## 🤖 What is automatic

| | |
| --- | --- |
| **Address** | Found at each start, never written in a file by hand. |
| **Graphics card** | Intel, AMD (VAAPI) and NVIDIA (NVENC) on Linux; NVIDIA, Intel and AMD on Windows. Each encoder is tried before it is used; without one, the processor converts the video. |
| **Drivers** | Linux: installed from the distribution's packages. Windows: looked for in Windows Update when the card has none. A new NVIDIA driver on Linux needs one restart, and with Secure Boot on the system may ask to enroll a key. |
| **HTTPS (port 12470)** | The server makes its own certificate, renews it 60 days before it ends and makes another when the address of the computer changes, without stopping and with nothing to do on the devices. The address is shown at the end of the installation and saved in `https-address.txt` beside the settings. |
| **Cache** | 50 GB on a new installation, never more than half of the free disk. Change it in Server Config. With size 0 a film plays and is deleted some minutes after it is left; the position is kept. A film larger than the free disk plays too, keeping only the part being watched. |
| **Updates** | Server Config shows when there is a new version and installs it on request: it starts at once, even if someone is watching, and shows how much is downloaded. Installing them by itself is off by default; it waits for 10 minutes without anyone watching. |
| **FFmpeg** | Linux: downloaded by the installer. Windows: included. |
| **Start** | With the computer, before anyone signs in, under an account without privileges. |
| **Subtitles** | whisper.cpp and a translation model, both on this computer. About 900 MB are downloaded during installation, and about 1.5 GB of free memory is needed. |

## ⚙️ Options

<details>
<summary><b>Installer, service and data folders</b></summary>

Linux installer: `--no-drivers`, `--no-subtitles`, `--version X.Y.Z` (after `sudo bash -s --`).

`/etc/default/krikasplayer-central-server` (Linux, optional), one `NAME=value` per line:

- `KRIKAS_VAAPI_DEVICE=/dev/dri/renderD129`: which graphics card to use, when there are several
- `CENTRAL_THREADS=4`: processor threads for subtitles

| | Linux | Windows |
| --- | --- | --- |
| Data | `/var/lib/krikasplayer-central-server` | `C:\ProgramData\KriKas Player Central Server` |
| Service | `systemctl status krikasplayer-central-server` | starts with the computer |
| Log | `journalctl -u krikasplayer-central-server` | |
| Remove | [Uninstall on Linux](#-uninstall-on-linux) | [Uninstall on Windows](#-uninstall-on-windows) |

</details>

## 🛠️ Build

`packaging/linux/build.sh` in a clean Ubuntu 22.04 container, then `packaging/windows/build.ps1` on Windows. GitHub Actions does both for each `vX.Y.Z` tag that matches `VERSION`, and publishes the result.

| Folder | |
| --- | --- |
| `server/` | Streaming server (Rust), a copy of the code of the [Local Server](https://github.com/emanique/krikasplayer-local-server) |
| `web/` | Web player |
| `core/` | Core of the web player (Rust, WebAssembly) |
| `subtitles/` | Subtitle scripts |
| `packaging/` | Installers |

## 📄 Licence

`server/` and `core/` are MIT, `web/` is GPL-2.0; [web/CHANGES.md](web/CHANGES.md) says what was changed from the original web player. Every component and its source is in [packaging/THIRD-PARTY.md](packaging/THIRD-PARTY.md), and the packages bring the licence texts in the `licenses` folder.

<a href="https://slint.dev"><img src=".github/readme/made-with-slint.png" alt="Made with Slint" height="80"></a>

---

<p align="center"><sub>Independent community project. Authors and licences of every part: <a href="packaging/THIRD-PARTY.md">THIRD-PARTY.md</a>.</sub></p>
