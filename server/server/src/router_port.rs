//! Copyright (C) 2026 KriKas (KriKas Player)
//!
//! Opens the port of the torrents on the router, by UPnP. Only the router this computer goes out
//! through is asked: another one in the same network (a second line, or the one a VPN goes around)
//! would open a door that leads nowhere. NAT-PMP, which libtorrent does, already works that way.

use crate::state::AppState;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::Mutex;
use std::time::Duration;
use tokio::net::UdpSocket;
use tokio::sync::Notify;
use url::Url;

/// The router forgets the port after this long without a new request.
const LEASE: u32 = 3600;
const AGAIN: Duration = Duration::from_secs(25 * 60);
const AFTER_A_FAILURE: Duration = Duration::from_secs(10 * 60);

static CHANGED: Notify = Notify::const_new();
static STATUS: Mutex<String> = Mutex::new(String::new());

/// How it went, for the settings screen.
pub fn status() -> String {
    STATUS.lock().unwrap().clone()
}

/// The settings changed: look at them now.
pub fn changed() {
    CHANGED.notify_one();
}

fn says(text: String) {
    let mut status = STATUS.lock().unwrap();
    if *status != text {
        tracing::info!("router port: {text}");
        *status = text;
    }
}

/// The part of the router that opens ports.
#[derive(Clone, Debug, PartialEq)]
struct Door {
    control: Url,
    service: String,
}

#[derive(Clone, Debug, PartialEq)]
struct Opened {
    door: Door,
    gateway: Ipv4Addr,
    port: u16,
}

pub async fn keep_open(state: AppState) {
    let mut opened: Option<Opened> = None;
    // The session takes a moment to have its port.
    tokio::time::sleep(Duration::from_secs(5)).await;
    loop {
        let is_wanted = state.settings.read().await.bt_map_port;
        let port = state.download_engine.listen_port().await;
        let mut wait = AGAIN;
        if !is_wanted {
            if let Some(old) = opened.take() {
                close(&old).await;
            }
            says("Desligado".to_string());
        } else {
            let gateway = gateway();
            let result = match gateway {
                _ if port == 0 => Err("O servidor ainda não tem porta para os torrents".to_string()),
                None => Err("Sem ligação à rede".to_string()),
                Some(gateway) => open(gateway, SocketAddr::new(gateway.into(), 1900), port).await,
            };
            if let Some(old) = opened.take_if(|old| old.port != port || Some(old.gateway) != gateway) {
                close(&old).await;
            }
            match result {
                Ok(new) => {
                    says(format!("Porta {port} aberta no router {}", new.gateway));
                    opened = Some(new);
                }
                Err(problem) => {
                    says(problem);
                    wait = AFTER_A_FAILURE;
                }
            }
        }
        tokio::select! {
            _ = tokio::time::sleep(wait) => {}
            _ = CHANGED.notified() => tokio::time::sleep(Duration::from_secs(2)).await,
        }
    }
}

async fn open(gateway: Ipv4Addr, ssdp: SocketAddr, port: u16) -> Result<Opened, String> {
    let quiet = || format!("O router {gateway} não abriu a porta {port}. Se for uma VPN ou não tiver UPnP, abra-a lá");
    let (location, here) = find(gateway, ssdp).await.ok_or_else(quiet)?;
    let door = door(gateway, location).await.ok_or_else(quiet)?;
    for protocol in ["TCP", "UDP"] {
        let add = |lease: u32| {
            format!(
                "<NewRemoteHost></NewRemoteHost><NewExternalPort>{port}</NewExternalPort><NewProtocol>{protocol}</NewProtocol>\
                 <NewInternalPort>{port}</NewInternalPort><NewInternalClient>{here}</NewInternalClient><NewEnabled>1</NewEnabled>\
                 <NewPortMappingDescription>KriKas Player</NewPortMappingDescription><NewLeaseDuration>{lease}</NewLeaseDuration>"
            )
        };
        let mut answer = ask(&door, "AddPortMapping", &add(LEASE)).await;
        // Some only open ports for good.
        if matches!(answer, Err(Some(402 | 725))) {
            answer = ask(&door, "AddPortMapping", &add(0)).await;
        }
        match answer {
            Ok(()) => {}
            Err(Some(718)) => return Err(format!("No router {gateway}, a porta {port} já está dada a outro computador")),
            Err(_) => return Err(quiet()),
        }
    }
    Ok(Opened { door, gateway, port })
}

async fn close(opened: &Opened) {
    for protocol in ["TCP", "UDP"] {
        let port = opened.port;
        let _ = ask(&opened.door, "DeletePortMapping", &format!(
            "<NewRemoteHost></NewRemoteHost><NewExternalPort>{port}</NewExternalPort><NewProtocol>{protocol}</NewProtocol>"
        )).await;
    }
}

/// Where the router describes itself, and the address of this computer that it sees.
async fn find(gateway: Ipv4Addr, ssdp: SocketAddr) -> Option<(Url, IpAddr)> {
    let socket = UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0)).await.ok()?;
    let here = {
        let to_router = std::net::UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0)).ok()?;
        to_router.connect(ssdp).ok()?;
        to_router.local_addr().ok()?.ip()
    };
    let everyone = SocketAddr::from(([239, 255, 255, 250], 1900));
    // Asked directly first. Those that only listen to the question made to the whole network get that
    // one, and the answers of the others are not used.
    for to in [ssdp, everyone] {
        for kind in ["urn:schemas-upnp-org:device:InternetGatewayDevice:1", "urn:schemas-upnp-org:device:InternetGatewayDevice:2"] {
            let question = format!("M-SEARCH * HTTP/1.1\r\nHOST: {to}\r\nMAN: \"ssdp:discover\"\r\nMX: 1\r\nST: {kind}\r\n\r\n");
            let _ = socket.send_to(question.as_bytes(), to).await;
        }
        let answers = async {
            let mut buffer = [0; 2048];
            loop {
                // Windows tells here that an earlier question was refused.
                let Ok((size, from)) = socket.recv_from(&mut buffer).await else {
                    tokio::time::sleep(Duration::from_millis(50)).await;
                    continue;
                };
                if from.ip() == IpAddr::V4(gateway)
                    && let Some(url) = location(&String::from_utf8_lossy(&buffer[..size]), gateway)
                {
                    return url;
                }
            }
        };
        if let Ok(url) = tokio::time::timeout(Duration::from_millis(2500), answers).await {
            return Some((url, here));
        }
    }
    None
}

fn location(answer: &str, gateway: Ipv4Addr) -> Option<Url> {
    let line = answer.lines().find(|l| l.get(..9).is_some_and(|name| name.eq_ignore_ascii_case("location:")))?;
    of_the_router(Url::parse(line[9..].trim()).ok()?, gateway)
}

/// Nothing is asked to any other address, whatever the answers say.
fn of_the_router(url: Url, gateway: Ipv4Addr) -> Option<Url> {
    (url.scheme() == "http" && url.host_str() == Some(gateway.to_string().as_str())).then_some(url)
}

fn client() -> Option<reqwest::Client> {
    reqwest::Client::builder().no_proxy().redirect(reqwest::redirect::Policy::none()).timeout(Duration::from_secs(6)).build().ok()
}

/// The text of an answer. A router has little to say.
async fn text(mut answer: reqwest::Response) -> String {
    let mut body = Vec::new();
    while let Ok(Some(chunk)) = answer.chunk().await {
        body.extend_from_slice(&chunk);
        if body.len() > 256 * 1024 {
            break;
        }
    }
    String::from_utf8_lossy(&body).into_owned()
}

async fn door(gateway: Ipv4Addr, location: Url) -> Option<Door> {
    let description = text(client()?.get(location.clone()).send().await.ok()?).await;
    door_in(&description, gateway, &location)
}

fn door_in(description: &str, gateway: Ipv4Addr, location: &Url) -> Option<Door> {
    description.split("<service>").skip(1).find_map(|service| {
        let kind = inside(service, "serviceType")?;
        if !(kind.contains(":WANIPConnection:") || kind.contains(":WANPPPConnection:")) || kind.contains(['"', '<', '\n']) {
            return None;
        }
        let control = location.join(&inside(service, "controlURL")?.replace("&amp;", "&")).ok()?;
        Some(Door { control: of_the_router(control, gateway)?, service: kind.to_string() })
    })
}

fn inside<'a>(text: &'a str, tag: &str) -> Option<&'a str> {
    let begin = text.find(&format!("<{tag}>"))? + tag.len() + 2;
    let end = text[begin..].find("</")? + begin;
    Some(text[begin..end].trim())
}

/// Err has the number the router gives for the reason, if it gave one.
async fn ask(door: &Door, action: &str, arguments: &str) -> Result<(), Option<u32>> {
    let service = &door.service;
    let body = format!(
        "<?xml version=\"1.0\"?>\r\n<s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\" \
         s:encodingStyle=\"http://schemas.xmlsoap.org/soap/encoding/\"><s:Body><u:{action} xmlns:u=\"{service}\">{arguments}</u:{action}></s:Body></s:Envelope>"
    );
    let request = client().ok_or(None)?.post(door.control.clone());
    let request = request.header("Content-Type", "text/xml; charset=\"utf-8\"").header("SOAPAction", format!("\"{service}#{action}\""));
    let answer = request.body(body).send().await.map_err(|_| None)?;
    if answer.status().is_success() {
        return Ok(());
    }
    Err(inside(&text(answer).await, "errorCode").and_then(|code| code.parse().ok()))
}

/// The router this computer uses to go out to the internet.
#[cfg(target_os = "linux")]
fn gateway() -> Option<Ipv4Addr> {
    gateway_in(&std::fs::read_to_string("/proc/net/route").ok()?)
}

/// Since Android 10 an app cannot read the routes, and can still ask for the one to an address.
#[cfg(target_os = "android")]
fn gateway() -> Option<Ipv4Addr> {
    let routes = std::fs::read_to_string("/proc/net/route").ok();
    routes.and_then(|routes| gateway_in(&routes)).or_else(|| {
        let answer = std::process::Command::new("/system/bin/ip").args(["route", "get", "1.1.1.1"]).output().ok()?;
        gateway_to(&String::from_utf8_lossy(&answer.stdout))
    })
}

#[cfg(any(target_os = "android", test))]
fn gateway_to(route: &str) -> Option<Ipv4Addr> {
    route.split_whitespace().skip_while(|word| *word != "via").nth(1)?.parse().ok()
}

/// From /proc/net/route: of the ways to everywhere, the one with the lowest metric.
#[cfg(any(target_os = "linux", target_os = "android"))]
fn gateway_in(routes: &str) -> Option<Ipv4Addr> {
    let routes = routes.lines().skip(1).filter_map(|line| {
        let f: Vec<&str> = line.split_whitespace().collect();
        let gateway = Ipv4Addr::from(u32::from_str_radix(f.get(2)?, 16).ok()?.to_ne_bytes());
        let is_default = *f.get(1)? == "00000000" && *f.get(7)? == "00000000" && !gateway.is_unspecified();
        is_default.then_some((f.get(6)?.parse::<u32>().ok()?, gateway))
    });
    routes.min_by_key(|(metric, _)| *metric).map(|(_, gateway)| gateway)
}

#[cfg(windows)]
fn gateway() -> Option<Ipv4Addr> {
    use windows::Win32::NetworkManagement::IpHelper::{GetBestRoute, MIB_IPFORWARDROW};
    let mut route = MIB_IPFORWARDROW::default();
    // Any address of the internet: nothing is sent to it.
    let somewhere = u32::from_ne_bytes([1, 1, 1, 1]);
    // SAFETY: `route` is valid for writing for the whole call.
    let result = unsafe { GetBestRoute(somewhere, None, &mut route) };
    let gateway = Ipv4Addr::from(route.dwForwardNextHop.to_ne_bytes());
    (result == 0 && !gateway.is_unspecified()).then_some(gateway)
}

#[cfg(not(any(target_os = "linux", target_os = "android", windows)))]
fn gateway() -> Option<Ipv4Addr> {
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{Router, http::HeaderMap, http::StatusCode, routing::get};
    use std::sync::Arc;

    const LOCAL: Ipv4Addr = Ipv4Addr::LOCALHOST;

    #[cfg(target_os = "linux")]
    #[test]
    fn the_router_in_use_is_the_one_of_the_best_route() {
        let routes = "Iface\tDestination\tGateway \tFlags\tRefCnt\tUse\tMetric\tMask\t\tMTU\tWindow\tIRTT\n\
            eth1\t00000000\t0100000A\t0003\t0\t0\t200\t00000000\t0\t0\t0\n\
            eth0\t00000000\tFE00000A\t0003\t0\t0\t100\t00000000\t0\t0\t0\n\
            eth0\t0000000A\t00000000\t0001\t0\t0\t0\t00FFFFFF\t0\t0\t0\n";
        assert_eq!(gateway_in(routes), Some(Ipv4Addr::new(10, 0, 0, 254)));
        assert_eq!(gateway_in("Iface\n"), None);
        assert_eq!(gateway_to("1.1.1.1 via 10.0.0.1 dev wlan0 table 1021 src 10.0.0.7 uid 10123"), Some(Ipv4Addr::new(10, 0, 0, 1)));
        assert_eq!(gateway_to("1.1.1.1 dev rmnet0 src 10.1.2.3"), None);
    }

    #[test]
    fn other_addresses_are_not_asked() {
        let gateway = Ipv4Addr::new(10, 0, 0, 254);
        let answer = |host: &str| format!("HTTP/1.1 200 OK\r\nST: x\r\nLocation: http://{host}:5000/a.xml\r\n\r\n");
        assert!(location(&answer("10.0.0.254"), gateway).is_some());
        assert!(location(&answer("10.0.0.1"), gateway).is_none());
        let at = Url::parse("http://10.0.0.254:5000/a.xml").unwrap();
        let service = |control: &str| format!("<service><serviceType>urn:schemas-upnp-org:service:WANIPConnection:1</serviceType><controlURL>{control}</controlURL></service>");
        assert_eq!(door_in(&service("/ctl"), gateway, &at).unwrap().control.as_str(), "http://10.0.0.254:5000/ctl");
        assert!(door_in(&service("http://10.0.0.1/ctl"), gateway, &at).is_none());
    }

    /// A router that only opens ports for good.
    #[tokio::test]
    async fn opens_and_closes_the_port() {
        let asked: Arc<Mutex<Vec<String>>> = Arc::default();
        let heard = asked.clone();
        let control = move |headers: HeaderMap, body: String| async move {
            let action = headers["soapaction"].to_str().unwrap().split('#').nth(1).unwrap().trim_matches('"').to_string();
            let (protocol, lease) = (inside(&body, "NewProtocol").unwrap(), inside(&body, "NewLeaseDuration").unwrap_or("-"));
            heard.lock().unwrap().push(format!("{action} {protocol} {lease} {}", inside(&body, "NewInternalClient").unwrap_or("-")));
            if lease == "3600" { (StatusCode::INTERNAL_SERVER_ERROR, "<errorCode>725</errorCode>") } else { (StatusCode::OK, "") }
        };
        let description = "<service><serviceType>urn:schemas-upnp-org:service:Layer3Forwarding:1</serviceType><controlURL>/no</controlURL></service>\
            <service><serviceType>urn:schemas-upnp-org:service:WANIPConnection:1</serviceType><controlURL>/ctl</controlURL></service>";
        let app = Router::new().route("/d.xml", get(move || async move { description })).route("/ctl", axum::routing::post(control));
        let web = tokio::net::TcpListener::bind((LOCAL, 0)).await.unwrap();
        let address = web.local_addr().unwrap();
        tokio::spawn(async move { axum::serve(web, app).await.unwrap() });
        let ssdp = UdpSocket::bind((LOCAL, 0)).await.unwrap();
        let ssdp_address = ssdp.local_addr().unwrap();
        tokio::spawn(async move {
            let mut buffer = [0; 1024];
            let (_, from) = ssdp.recv_from(&mut buffer).await.unwrap();
            let _ = ssdp.send_to(format!("HTTP/1.1 200 OK\r\nLOCATION: http://{address}/d.xml\r\n\r\n").as_bytes(), from).await;
        });
        let opened = open(LOCAL, ssdp_address, 62000).await.unwrap();
        close(&opened).await;
        assert_eq!(*asked.lock().unwrap(), [
            "AddPortMapping TCP 3600 127.0.0.1", "AddPortMapping TCP 0 127.0.0.1", "AddPortMapping UDP 3600 127.0.0.1", "AddPortMapping UDP 0 127.0.0.1",
            "DeletePortMapping TCP - -", "DeletePortMapping UDP - -",
        ]);
    }
}
