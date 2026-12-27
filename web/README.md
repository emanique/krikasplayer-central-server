# KriKas Player web player

The web player of the [KriKas Player Central Server](../README.md), under the [GPL-2.0](LICENSE.md). It is a changed version of another project: [CHANGES.md](CHANGES.md) says which one, by whom, and every file that was changed, with the date. The main changes:

- its own look: side menu, Home, title page, player, entry page, themes, icons, letter and pictures;
- it uses the central server it was opened from, and installs the add-ons of that server;
- Server Config: dashboard, cache, uploads, IPTV lists and settings of the server;
- accounts, profiles, library and add-ons kept on the central server;
- live subtitles, video conversion and resuming with the source the server already has.

## Build

Node.js 22 and pnpm 11. The [core](../core/README.md) has to be built first (see [`packaging/linux/build.sh`](../packaging/linux/build.sh)).

```bash
pnpm install
pnpm start        # http://localhost:8080
pnpm run build
```

`scripts/build-icons.mjs` writes `src/icons/icons.json` again. Where the icons and the letters come from is in [THIRD-PARTY.md](../packaging/THIRD-PARTY.md).
