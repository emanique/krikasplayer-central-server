# Streaming server

The server of the [KriKas Player Central Server](../README.md). It is a changed version of [stream-server](https://github.com/perpetus/stream-server), © perpetus, under the [MIT licence](LICENSE).

It answers the same requests as the streaming server of Stremio, so it keeps those addresses, the `STREMIO_*` variables and the `stremio-server` settings folder.

| Folder | |
| --- | --- |
| `server/` | HTTP and HTTPS server: films, conversion, add-ons, IPTV, subtitles, Server Config |
| `enginefs/` | Torrents and cache |
| `bindings/` | libtorrent, RAR and 7z |

```bash
bash packaging/linux/install-libtorrent.sh   # from the root of the repository, once
cd server
cargo build --release --locked -p server --bin server
cargo test --locked -p server -p enginefs
```
