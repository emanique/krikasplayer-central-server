# KriKas Player web player

The web player of the [KriKas Player Central Server](../README.md). It is a changed version of [stremio-web](https://github.com/Stremio/stremio-web), © Smart Code OOD, and stays under the same licence, [GPL-2.0](LICENSE.md).

It started from stremio-web 6.3.2 (commit `8fbf7eb9`). Each file changed since then says so, with the date, in its first lines. The main changes:

- its own look: side menu, Home, title page, player, entry page, themes, icons, letter and pictures;
- it uses the central server it was opened from, and installs the add-ons of that server;
- Server Config: dashboard, cache, uploads, IPTV lists and settings of the server;
- live subtitles, video conversion and resuming with the source the server already has.

The name, logo and pictures of Stremio are not used. "Stremio" is only written where it means the official service: the account, its terms and its add-ons.

## Build

Node.js 22 and pnpm 11. `core/stremio-core-web` has to be built first (see [`packaging/linux/build.sh`](../packaging/linux/build.sh)).

```bash
pnpm install
pnpm start        # http://localhost:8080
pnpm run build
```

`scripts/build-icons.mjs` writes `src/icons/icons.json` again. Where the icons and the letters come from is in [THIRD-PARTY.md](../packaging/THIRD-PARTY.md).
