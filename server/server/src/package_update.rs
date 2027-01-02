//! Updates of an installed central server, from the releases of its own repository only.
//!
//! The server has few rights and no password, so it does not install anything: it leaves a request
//! file, and an updater that runs with the rights of the system picks the latest release by itself.
//! Only a packaged installation has that updater next to the program; elsewhere this is switched off.

use crate::state::AppState;
use axum::{
    Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode, Uri, header},
    response::IntoResponse,
    routing::get,
};
use serde_json::json;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{Duration, Instant};

const LATEST: &str = "https://github.com/emanique/krikasplayer-central-server/releases/latest";
const ASK_AGAIN_AFTER: Duration = Duration::from_secs(15 * 60);
static SEEN: Mutex<Option<(Instant, String)>> = Mutex::new(None);

pub fn router() -> Router<AppState> {
    Router::new().route("/package-update", get(status).post(install))
}

/// Where the updater of the installation writes what it is doing, when there is one.
fn updater_status_file() -> Option<PathBuf> {
    let dir = std::env::current_exe().ok()?.parent()?.to_path_buf();
    if cfg!(windows) {
        dir.join("update.ps1").is_file().then(|| dir.join("update-status.txt"))
    } else {
        dir.join("update.sh").is_file().then(|| PathBuf::from("/run/krikasplayer-central-update/status"))
    }
}

fn numbers(version: &str) -> Option<[u32; 3]> {
    let mut parts = version.split('.').map(|p| p.parse().ok());
    let out = [parts.next()??, parts.next()??, parts.next()??];
    parts.next().is_none().then_some(out)
}

fn is_newer(latest: &str, current: &str) -> bool {
    matches!((numbers(latest), numbers(current)), (Some(l), Some(c)) if l > c)
}

/// A page of another site must not start an update through the browser of someone in this network.
pub(crate) fn is_from_this_server(uri: &Uri, headers: &HeaderMap) -> bool {
    let text = |name| headers.get(name).and_then(|v| v.to_str().ok());
    match text(header::ORIGIN) {
        None => true,
        // HTTP/2, used on the https port, names the server in the address and sends no Host.
        Some(origin) => {
            let asked = uri.authority().map(|a| a.as_str()).or_else(|| text(header::HOST));
            origin.split_once("://").map(|(_, host)| host) == asked
        }
    }
}

async fn latest_version() -> Option<String> {
    if let Some((at, version)) = SEEN.lock().ok()?.clone()
        && at.elapsed() < ASK_AGAIN_AFTER
    {
        return Some(version);
    }
    // GitHub answers with a redirection to the page of the tag.
    let response = reqwest::Client::new()
        .head(LATEST)
        .timeout(Duration::from_secs(10))
        .send()
        .await
        .ok()?;
    let version = response.url().path().rsplit_once("/tag/v")?.1.to_string();
    numbers(&version)?;
    *SEEN.lock().ok()? = Some((Instant::now(), version.clone()));
    Some(version)
}

/// Whether this installation has an updater next to the program.
pub fn is_packaged() -> bool {
    updater_status_file().is_some()
}

/// What the updater says it is doing. A status left behind by a restart of the machine stops counting.
fn working(status: &std::path::Path) -> Option<String> {
    let text = std::fs::read_to_string(status).ok()?.trim().to_string();
    let hours = match text.split_whitespace().next()? {
        "waiting" => 8,
        "downloading" | "installing" => 1,
        _ => return None,
    };
    let written = std::fs::metadata(status).and_then(|m| m.modified()).ok()?;
    // A clock that went back is not a reason to take it as old.
    let age = written.elapsed().unwrap_or_default();
    (age < Duration::from_secs(hours * 3600)).then_some(text)
}

/// Downloading or installing: another request would change nothing.
fn under_way(status: &std::path::Path) -> Option<String> {
    working(status).filter(|s| !s.starts_with("waiting"))
}

/// What to show: the update that is being made comes before a request still to be read, and that
/// request before how the last update ended.
fn shown(status: &std::path::Path, requested: bool) -> Option<String> {
    under_way(status).or_else(|| requested.then(|| "requested".to_string())).or_else(|| {
        let text = std::fs::read_to_string(status).ok()?.trim().to_string();
        (text.starts_with("failed") || working(status).is_some()).then_some(text)
    })
}

/// Windows looks for a request every minute. The installer lets the server start that task at
/// once; where it did not, the minute still counts.
#[cfg(windows)]
fn start_updater() {
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let started = tokio::process::Command::new("schtasks.exe")
        .args(["/run", "/tn", "KriKas Player Central Server update"])
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .creation_flags(CREATE_NO_WINDOW)
        .spawn();
    if let Err(error) = started {
        tracing::warn!(%error, "the updater starts within a minute");
    }
}
#[cfg(not(windows))]
fn start_updater() {}

/// With automatic updates switched on, asks for each new version. The updater then waits until
/// nobody has watched for a while. The button does not wait.
pub async fn run_automatic(state: AppState) {
    let mut looked: Option<Instant> = None;
    loop {
        tokio::time::sleep(Duration::from_secs(60)).await;
        let (on, hours) = {
            let s = state.settings.read().await;
            (s.auto_update_enabled, s.update_check_interval_hours.max(1))
        };
        if !on {
            looked = None;
            continue;
        }
        let every = Duration::from_secs(hours.saturating_mul(3600));
        if looked.is_some_and(|at| at.elapsed() < every) {
            continue;
        }
        let Some(status) = updater_status_file() else {
            continue;
        };
        let request = state.config_dir.join("update-request");
        if request.exists() || working(&status).is_some() {
            continue;
        }
        looked = Some(Instant::now());
        if latest_version()
            .await
            .is_some_and(|l| is_newer(&l, crate::VERSION))
            && let Err(err) = std::fs::write(request, b"auto\n")
        {
            tracing::warn!(error = %err, "the automatic update could not be requested");
        }
    }
}

async fn status(State(state): State<AppState>) -> impl IntoResponse {
    let Some(file) = updater_status_file() else {
        return Json(json!({ "supported": false, "current": crate::VERSION }));
    };
    let latest = latest_version().await;
    // The new server may answer while the updater is still finishing, and an update that failed no
    // longer matters once the latest version is there.
    let done = latest.as_deref().is_some_and(|l| !is_newer(l, crate::VERSION));
    let requested = state.config_dir.join("update-request").exists();
    let running = if done { None } else { shown(&file, requested) };
    Json(json!({
        "supported": true,
        "current": crate::VERSION,
        "latest": latest,
        "available": latest.as_deref().is_some_and(|l| is_newer(l, crate::VERSION)),
        "state": running,
    }))
}

async fn install(State(state): State<AppState>, uri: Uri, headers: HeaderMap) -> impl IntoResponse {
    let Some(file) = updater_status_file() else {
        return (StatusCode::NOT_FOUND, "this installation is not updated from here");
    };
    if !is_from_this_server(&uri, &headers) {
        return (StatusCode::FORBIDDEN, "open the web player of this server to update it");
    }
    // Pressed twice, or on two devices.
    if under_way(&file).is_some() {
        return (StatusCode::ACCEPTED, "already being updated");
    }
    match std::fs::write(state.config_dir.join("update-request"), b"update\n") {
        Ok(()) => {
            start_updater();
            (StatusCode::ACCEPTED, "update requested")
        }
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "the request could not be saved"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_a_newer_version_is_offered() {
        assert!(is_newer("1.0.10", "1.0.9"));
        assert!(!is_newer("1.0.6", "1.0.6"));
        assert!(!is_newer("1.0.5", "1.0.6"));
        assert!(!is_newer("1.0.6-evil", "1.0.5"));
    }

    #[test]
    fn the_update_being_made_is_what_shows() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("status");
        assert_eq!(shown(&file, false), None);
        assert_eq!(shown(&file, true).as_deref(), Some("requested"));
        std::fs::write(&file, "failed: no network\n").unwrap();
        assert_eq!(shown(&file, false).as_deref(), Some("failed: no network"));
        // Asked for again: the old failure no longer matters.
        assert_eq!(shown(&file, true).as_deref(), Some("requested"));
        std::fs::write(&file, "waiting\n").unwrap();
        assert!(under_way(&file).is_none() && working(&file).is_some());
        assert_eq!(shown(&file, true).as_deref(), Some("requested"));
        assert_eq!(shown(&file, false).as_deref(), Some("waiting"));
        // Pressed a second time while it downloads.
        std::fs::write(&file, "downloading 42\n").unwrap();
        assert_eq!(shown(&file, true).as_deref(), Some("downloading 42"));
        // Left behind by a computer that was switched off.
        let old = std::time::SystemTime::now() - Duration::from_secs(2 * 3600);
        std::fs::File::options().write(true).open(&file).unwrap().set_modified(old).unwrap();
        assert_eq!(shown(&file, false), None);
        assert_eq!(shown(&file, true).as_deref(), Some("requested"));
    }

    #[test]
    fn another_site_cannot_ask_for_an_update() {
        let headers = |origin: Option<&str>| {
            let mut h = HeaderMap::new();
            h.insert(header::HOST, "192.0.2.5:11470".parse().unwrap());
            if let Some(o) = origin {
                h.insert(header::ORIGIN, o.parse().unwrap());
            }
            h
        };
        let path: Uri = "/package-update".parse().unwrap();
        assert!(is_from_this_server(&path, &headers(None)));
        assert!(is_from_this_server(&path, &headers(Some("http://192.0.2.5:11470"))));
        assert!(!is_from_this_server(&path, &headers(Some("https://example.com"))));
        assert!(!is_from_this_server(&path, &headers(Some("null"))));
        // HTTP/2: no Host header, the server is named in the address.
        let h2: Uri = "https://server.example:12470/package-update".parse().unwrap();
        let mut only_origin = HeaderMap::new();
        only_origin.insert(header::ORIGIN, "https://server.example:12470".parse().unwrap());
        assert!(is_from_this_server(&h2, &only_origin));
        only_origin.insert(header::ORIGIN, "https://example.com".parse().unwrap());
        assert!(!is_from_this_server(&h2, &only_origin));
    }
}
