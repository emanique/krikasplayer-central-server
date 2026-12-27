//! HTTPS without anything to configure and without asking anyone: this server is its own certificate
//! authority. The authority is made once for each installation, its key never leaves this computer,
//! and it can only vouch for [`DOMAIN`], names of the local network and private addresses. A device
//! that trusts it once (`/https` explains how; our apps do it by themselves) accepts every
//! certificate that this server makes from then on.
//!
//! [`DOMAIN`] is known only where the network's own DNS has it, so everything also works by address.

use crate::routes::system::ServerSettings;
use crate::state::AppState;
use axum::Router;
use axum::extract::State;
use axum::http::{StatusCode, header};
use axum::response::{Html, IntoResponse, Response};
use axum::routing::get;
use axum_server::tls_rustls::RustlsConfig;
use rcgen::{
    BasicConstraints, CertificateParams, CidrSubnet, DnType, ExtendedKeyUsagePurpose, GeneralSubtree, IsCa, Issuer,
    KeyPair, KeyUsagePurpose, NameConstraints, SanType,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeSet;
use std::net::{IpAddr, Ipv4Addr, SocketAddr, UdpSocket};
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime};

/// The only place where this name is written.
pub const DOMAIN: &str = "krikasplayer.rock";

const CHECK_EVERY: Duration = Duration::from_secs(3);
/// How often the addresses of this computer and the age of the certificate are looked at.
const RENEW_CHECK_EVERY: Duration = Duration::from_secs(60);
const DAY: i64 = 24 * 60 * 60;
const AUTHORITY_LASTS: i64 = 3650 * DAY;
/// Phones and browsers refuse certificates that last much longer than a year.
const CERTIFICATE_LASTS: i64 = 397 * DAY;
const RENEW_BEFORE: i64 = 60 * DAY;

const AUTHORITY_CERT: &str = "https-ca-cert.pem";
const AUTHORITY_KEY: &str = "https-ca-key.pem";
/// What the certificate in use is for. Without this file, the certificate was put there by hand
/// and is never replaced.
const MADE: &str = "https-cert.json";
/// Left by the versions that got the certificate from outside: that one is replaced.
const FETCHED: &str = "https-cert.fetched";
const ADDRESS: &str = "https-address.txt";

fn auto_https() -> bool {
    std::env::var("STREMIO_AUTO_HTTPS").as_deref() == Ok("1") || std::env::args().any(|arg| arg == "--auto-https")
}

#[derive(Serialize, Deserialize, PartialEq)]
struct Made {
    names: BTreeSet<String>,
    addresses: BTreeSet<Ipv4Addr>,
    /// Seconds since 1970.
    expires: i64,
    /// Fingerprint of the authority that signed it.
    authority: String,
}

fn seconds_now() -> i64 {
    SystemTime::now().duration_since(SystemTime::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0)
}

/// From yesterday, for devices whose clock is a little late.
fn set_dates(params: &mut CertificateParams, lasts: i64) -> Result<(), String> {
    let at = |t| time::OffsetDateTime::from_unix_timestamp(t).map_err(|e| e.to_string());
    params.not_before = at(seconds_now() - DAY)?;
    params.not_after = at(seconds_now() + lasts)?;
    Ok(())
}

/// Addresses of home and office networks, the only ones that the authority may vouch for.
fn is_private(ip: Ipv4Addr) -> bool {
    ip.is_private() || ip.is_loopback() || ip.is_link_local() || (ip.octets()[0] == 100 && ip.octets()[1] & 0xc0 == 64)
}

fn private_networks() -> [CidrSubnet; 6] {
    [([10, 0, 0, 0], 8), ([172, 16, 0, 0], 12), ([192, 168, 0, 0], 16), ([127, 0, 0, 0], 8), ([169, 254, 0, 0], 16), ([100, 64, 0, 0], 10)]
        .map(|(ip, bits)| CidrSubnet::from_v4_prefix(ip, bits))
}

fn write(path: &Path, content: &str) -> Result<(), String> {
    crate::accounts::write_private(path, content.as_bytes()).map_err(|e| format!("cannot write {}: {e}", path.display()))
}

/// The authority of this installation, made the first time.
fn authority(dir: &Path) -> Result<Issuer<'static, KeyPair>, String> {
    let (cert, key) = (dir.join(AUTHORITY_CERT), dir.join(AUTHORITY_KEY));
    if !cert.exists() || !key.exists() {
        let pair = KeyPair::generate().map_err(|e| e.to_string())?;
        let mut params = CertificateParams::default();
        // The name of the computer tells the authorities of two servers apart.
        let host = sysinfo::System::host_name().unwrap_or_default();
        params.distinguished_name.push(DnType::CommonName, format!("KriKas Player {host}").trim().to_owned());
        params.is_ca = IsCa::Ca(BasicConstraints::Constrained(0));
        params.key_usages = vec![KeyUsagePurpose::KeyCertSign, KeyUsagePurpose::CrlSign];
        params.name_constraints = Some(NameConstraints {
            permitted_subtrees: [DOMAIN, "localhost", "local"]
                .map(|name| GeneralSubtree::DnsName(name.to_owned()))
                .into_iter()
                .chain(private_networks().map(GeneralSubtree::IpAddress))
                .collect(),
            excluded_subtrees: Vec::new(),
        });
        set_dates(&mut params, AUTHORITY_LASTS)?;
        let made = params.self_signed(&pair).map_err(|e| e.to_string())?;
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        write(&key, &pair.serialize_pem())?;
        write(&cert, &made.pem())?;
        tracing::info!("HTTPS authority of this server created");
    }
    let read = |path: &Path| std::fs::read_to_string(path).map_err(|e| format!("cannot read {}: {e}", path.display()));
    let pair = KeyPair::from_pem(&read(&key)?).map_err(|e| e.to_string())?;
    Issuer::from_ca_cert_pem(&read(&cert)?, pair).map_err(|e| e.to_string())
}

fn authority_der(dir: &Path) -> Option<Vec<u8>> {
    use base64::Engine;
    let pem = std::fs::read_to_string(dir.join(AUTHORITY_CERT)).ok()?;
    let text: String = pem.lines().filter(|l| !l.starts_with("-----")).collect();
    base64::engine::general_purpose::STANDARD.decode(text.trim()).ok()
}

/// SHA-256 of the authority, for an app or a person to know that it is the right one.
pub fn fingerprint(dir: &Path) -> Option<String> {
    Some(hex::encode(Sha256::digest(authority_der(dir)?)))
}

pub fn address(dir: &Path) -> Option<String> {
    Some(std::fs::read_to_string(dir.join(ADDRESS)).ok()?.trim().to_owned())
}

fn wanted_names() -> BTreeSet<String> {
    let mut names: BTreeSet<String> = [DOMAIN.to_owned(), format!("*.{DOMAIN}"), "localhost".to_owned()].into();
    if let Some(host) = sysinfo::System::host_name() {
        let host = host.split('.').next().unwrap_or("").to_lowercase();
        if !host.is_empty() && host.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') {
            names.insert(format!("{host}.local"));
        }
    }
    names
}

fn wanted_addresses(also: Ipv4Addr) -> BTreeSet<Ipv4Addr> {
    let mut all: BTreeSet<Ipv4Addr> = if_addrs::get_if_addrs()
        .unwrap_or_default()
        .into_iter()
        .filter_map(|i| match i.ip() {
            IpAddr::V4(ip) => Some(ip),
            IpAddr::V6(_) => None,
        })
        .filter(|ip| is_private(*ip))
        .collect();
    all.extend([Ipv4Addr::LOCALHOST, also]);
    all
}

/// Makes a certificate when there is none, when it is about to end, when this computer has an
/// address that is not in it, or when the authority is another one.
fn make_certificate(dir: &Path, ip: Ipv4Addr) -> Result<(), String> {
    let (cert, made) = (dir.join("https-cert.pem"), dir.join(MADE));
    let old: Option<Made> = std::fs::read(&made).ok().and_then(|c| serde_json::from_slice(&c).ok());
    let by_hand = cert.exists() && !made.exists() && !dir.join(FETCHED).exists();
    if !by_hand {
        let issuer = authority(dir)?;
        let signer = fingerprint(dir).ok_or("the authority cannot be read")?;
        let names = wanted_names();
        let mut addresses = wanted_addresses(ip);
        let good = cert.exists()
            && old.as_ref().is_some_and(|old| {
                old.expires - RENEW_BEFORE > seconds_now()
                    && old.authority == signer
                    && names.is_subset(&old.names)
                    && addresses.is_subset(&old.addresses)
            });
        if !good {
            // An address that comes and goes (a VPN) does not make a new certificate every time.
            addresses.extend(old.into_iter().flat_map(|o| o.addresses).take(50));
            let mut params = CertificateParams::default();
            params.distinguished_name.push(DnType::CommonName, DOMAIN);
            for name in &names {
                params.subject_alt_names.push(SanType::DnsName(name.as_str().try_into().map_err(|_| format!("bad name {name}"))?));
            }
            params.subject_alt_names.extend(addresses.iter().map(|ip| SanType::IpAddress(IpAddr::V4(*ip))));
            params.key_usages = vec![KeyUsagePurpose::DigitalSignature];
            params.extended_key_usages = vec![ExtendedKeyUsagePurpose::ServerAuth];
            params.use_authority_key_identifier_extension = true;
            set_dates(&mut params, CERTIFICATE_LASTS)?;
            let pair = KeyPair::generate().map_err(|e| e.to_string())?;
            let signed = params.signed_by(&pair, &issuer).map_err(|e| e.to_string())?;
            write(&dir.join("https-key.pem"), &pair.serialize_pem())?;
            write(&cert, &signed.pem())?;
            let content = Made { names, addresses, expires: seconds_now() + CERTIFICATE_LASTS, authority: signer };
            write(&made, &serde_json::to_string(&content).map_err(|e| e.to_string())?)?;
            let _ = std::fs::remove_file(dir.join(FETCHED));
            tracing::info!("HTTPS certificate created");
        }
    }
    // Read by the installers, which show it at the end, and by the apps.
    let url = format!("https://{ip}:{}", crate::DEFAULT_HTTPS_PORT);
    if address(dir).as_deref() != Some(&url) {
        write(&dir.join(ADDRESS), &url)?;
    }
    Ok(())
}

/// Leaves the certificate ready for an address of this computer, and answers with the host to use.
pub async fn prepare_for(dir: &Path, ip_address: &str) -> Result<String, String> {
    let ip: Ipv4Addr = ip_address.parse().map_err(|_| "not an address".to_owned())?;
    if !is_private(ip) || !is_local(ip_address) {
        return Err("not an address of this server in the local network".to_owned());
    }
    let dir = dir.to_path_buf();
    tokio::task::spawn_blocking(move || make_certificate(&dir, ip)).await.map_err(|e| e.to_string())??;
    Ok(ip.to_string())
}

async fn keep_certificate(cert: PathBuf, first: String) {
    let Some(dir) = cert.parent().map(Path::to_path_buf) else { return };
    loop {
        // The address can change while the server runs.
        let ip = if is_local(&first) { first.clone() } else { lan_address().map(|ip| ip.to_string()).unwrap_or(first.clone()) };
        if let Err(error) = prepare_for(&dir, &ip).await {
            tracing::warn!(%error, "HTTPS certificate not ready, trying again later");
        }
        tokio::time::sleep(RENEW_CHECK_EVERY).await;
    }
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/https", get(trust_page))
        .route("/https/ca.crt", get(authority_file))
        .route("/https/ca.pem", get(authority_text))
}

async fn authority_file(State(state): State<AppState>) -> Response {
    match authority_der(&state.config_dir) {
        Some(der) => (
            [
                (header::CONTENT_TYPE, "application/x-x509-ca-cert"),
                (header::CONTENT_DISPOSITION, "attachment; filename=\"krikas-player-ca.crt\""),
            ],
            der,
        )
            .into_response(),
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

async fn authority_text(State(state): State<AppState>) -> Response {
    match std::fs::read_to_string(state.config_dir.join(AUTHORITY_CERT)) {
        Ok(pem) => ([(header::CONTENT_TYPE, "application/x-pem-file")], pem).into_response(),
        Err(_) => StatusCode::NOT_FOUND.into_response(),
    }
}

async fn trust_page(State(state): State<AppState>) -> Response {
    let (Some(address), Some(print)) = (address(&state.config_dir), fingerprint(&state.config_dir)) else {
        return (StatusCode::NOT_FOUND, "HTTPS is not ready on this server").into_response();
    };
    let print = print.as_bytes().chunks(2).map(String::from_utf8_lossy).collect::<Vec<_>>().join(":").to_uppercase();
    Html(include_str!("https_page.html").replace("{domain}", DOMAIN).replace("{address}", &address).replace("{fingerprint}", &print)).into_response()
}

/// The address other devices of the network reach this computer at. Nothing is sent: connecting
/// a UDP socket only makes the system choose the interface.
fn lan_address() -> Option<Ipv4Addr> {
    let socket = UdpSocket::bind("0.0.0.0:0").ok()?;
    socket.connect("192.0.2.1:9").ok()?;
    match socket.local_addr().ok()?.ip() {
        IpAddr::V4(ip) if !ip.is_loopback() && !ip.is_unspecified() => Some(ip),
        _ => None,
    }
}

fn is_local(address: &str) -> bool {
    if_addrs::get_if_addrs()
        .map(|all| all.iter().any(|i| i.ip().to_string() == address))
        .unwrap_or(true)
}

/// With `STREMIO_AUTO_HTTPS=1` or `--auto-https` (used by the installers), `remoteHttps` follows this computer's
/// address: it is filled in when empty and corrected when the address no longer exists here.
pub fn choose_address(settings: &mut ServerSettings) {
    if !auto_https() {
        return;
    }
    let current = settings.remote_https.as_deref().unwrap_or("");
    if !current.is_empty() && is_local(current) {
        return;
    }
    if let Some(ip) = lan_address() {
        tracing::info!(%ip, "HTTPS address chosen for this computer");
        settings.remote_https = Some(ip.to_string());
    }
}

fn modified(cert: &Path, key: &Path) -> Option<(SystemTime, SystemTime)> {
    let time = |path: &Path| std::fs::metadata(path).and_then(|m| m.modified()).ok();
    Some((time(cert)?, time(key)?))
}

/// Waits for a certificate, serves HTTPS with it, and loads each new one that replaces it.
pub async fn serve(addr: SocketAddr, cert: PathBuf, key: PathBuf, ip_address: Option<String>, app: Router) {
    if let Some(ip) = ip_address.filter(|ip| auto_https() && !ip.is_empty()) {
        tokio::spawn(keep_certificate(cert.clone(), ip));
    }
    let mut announced = false;
    let (config, mut loaded) = loop {
        if let Some(found) = modified(&cert, &key) {
            match RustlsConfig::from_pem_file(&cert, &key).await {
                Ok(config) => break (config, found),
                Err(error) => tracing::warn!(%error, "HTTPS certificate not usable yet"),
            }
        } else if !announced {
            announced = true;
            tracing::info!("No HTTPS certificate yet");
        }
        tokio::time::sleep(CHECK_EVERY).await;
    };
    tracing::info!("Starting HTTPS server on {addr}");
    let reload = config.clone();
    tokio::spawn(async move {
        loop {
            tokio::time::sleep(CHECK_EVERY).await;
            let Some(found) = modified(&cert, &key).filter(|found| *found != loaded) else { continue };
            match reload.reload_from_pem_file(&cert, &key).await {
                Ok(()) => {
                    loaded = found;
                    tracing::info!("HTTPS certificate renewed");
                }
                // The two files are written one after the other: tried again at the next check.
                Err(error) => tracing::warn!(%error, "new HTTPS certificate not usable yet"),
            }
        }
    });
    if let Err(error) = axum_server::bind_rustls(addr, config)
        .serve(app.into_make_service_with_connect_info::<SocketAddr>())
        .await
    {
        tracing::error!(%error, "HTTPS server error");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const LAN: Ipv4Addr = Ipv4Addr::new(192, 168, 1, 20);

    #[test]
    fn the_certificate_is_kept_until_something_changes() {
        let dir = tempfile::tempdir().unwrap();
        let read = |name: &str| std::fs::read_to_string(dir.path().join(name)).unwrap();
        make_certificate(dir.path(), LAN).unwrap();
        let (cert, authority) = (read("https-cert.pem"), read(AUTHORITY_CERT));
        assert_eq!(address(dir.path()).unwrap(), "https://192.168.1.20:12470");
        make_certificate(dir.path(), LAN).unwrap();
        assert_eq!(read("https-cert.pem"), cert);
        // Another address: a new certificate, from the same authority, that keeps the old address.
        make_certificate(dir.path(), Ipv4Addr::new(192, 168, 1, 21)).unwrap();
        assert_ne!(read("https-cert.pem"), cert);
        assert_eq!(read(AUTHORITY_CERT), authority);
        assert!(serde_json::from_str::<Made>(&read(MADE)).unwrap().addresses.contains(&LAN));
    }

    #[test]
    fn a_certificate_put_by_hand_stays_and_a_fetched_one_goes() {
        let dir = tempfile::tempdir().unwrap();
        let cert = dir.path().join("https-cert.pem");
        std::fs::write(&cert, "by hand").unwrap();
        make_certificate(dir.path(), LAN).unwrap();
        assert_eq!(std::fs::read_to_string(&cert).unwrap(), "by hand");
        std::fs::write(dir.path().join(FETCHED), "").unwrap();
        make_certificate(dir.path(), LAN).unwrap();
        assert!(std::fs::read_to_string(&cert).unwrap().contains("BEGIN CERTIFICATE"));
    }

    #[tokio::test]
    async fn only_addresses_of_this_computer_in_the_local_network() {
        let dir = tempfile::tempdir().unwrap();
        for bad in ["8.8.8.8", "192.0.2.77", "example.com", ""] {
            assert!(prepare_for(dir.path(), bad).await.is_err(), "{bad}");
        }
        assert_eq!(prepare_for(dir.path(), "127.0.0.1").await.unwrap(), "127.0.0.1");
    }
}
