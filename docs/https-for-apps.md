# HTTPS for the apps

Every server is its own certificate authority. An app asks the person for nothing: it keeps the authority of a server the first time it connects to it, and uses it only for that server.

## What the server gives

| Request, on port 11470 | Answer |
| --- | --- |
| `GET /dashboard.json` | `server.httpsAddress`, such as `https://192.168.1.20:12470`, and `server.httpsAuthority`, the SHA-256 of the authority in lower case hexadecimal. Both are `null` while there is no certificate |
| `GET /https/ca.pem` | The authority, in PEM |
| `GET /https/ca.crt` | The same, in DER, for a person to install in a browser |

The fingerprint is the SHA-256 of the DER. A person sees the same one at the end of the Linux installation and in `/https`.

## First connection

1. Read `httpsAddress` and `httpsAuthority` over `http`. When they are `null`, stay on `http` and try again another time.
2. Get `/https/ca.pem` and check that its SHA-256 is `httpsAuthority`.
3. Keep the PEM beside the server in the list of servers of the app. The fingerprint is what identifies the server, not its address.
4. Connect to `httpsAddress` trusting only that authority, with the usual check of dates and of the address. Never add it to the system, use it for other sites, or turn the checks off.

The first connection is the only one where the app has to believe the network. Someone who wants to be sure compares the fingerprint.

## Afterwards

| What happens | What the app does |
| --- | --- |
| The certificate was renewed, or the server has another address | Nothing: the authority is the same. After a change of address, look for the server on the network and recognise it by `httpsAuthority` |
| The certificate is not from the authority kept | Do not connect and do not go back to `http` in silence. Say that the server is not the same one, and keep the new authority only if the person accepts it |

The authority lasts 20 years. It changes when the server is installed again without its old settings.

It is only good for `krikasplayer.rock`, `*.local`, `localhost` and private IPv4 addresses. A certificate lasts 397 days and is replaced 60 days before the end.
