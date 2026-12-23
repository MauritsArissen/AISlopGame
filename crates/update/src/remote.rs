use super::*;
use anyhow::Context;
use ureq::{Agent, config::Config};
fn https(timeout: u64) -> Agent {
    let config = Config::builder()
        .https_only(true)
        .max_redirects(0)
        .user_agent(concat!("Everchime/", env!("CARGO_PKG_VERSION")))
        .timeout_global(Some(Duration::from_secs(timeout)))
        .timeout_connect(Some(Duration::from_secs(8)))
        .timeout_recv_body(Some(Duration::from_secs(30)))
        .build();
    Agent::new_with_config(config)
}
/// Rehearsals fetch the art from this computer. The program itself, with the
/// digest of every block, never comes from anywhere but the real server.
pub(super) fn downloads_root() -> String {
    std::env::var("EVERCHIME_LOCAL_DOWNLOADS")
        .ok()
        .filter(|s| s.starts_with("http://127.0.0.1:"))
        .unwrap_or_else(|| RELEASES.to_string())
}
pub(super) fn downloads() -> Agent {
    let config = Config::builder()
        .https_only(downloads_root() == RELEASES)
        .max_redirects(0)
        .user_agent(concat!("Everchime/", env!("CARGO_PKG_VERSION")))
        .timeout_global(Some(Duration::from_secs(900)))
        .timeout_connect(Some(Duration::from_secs(8)))
        .timeout_recv_body(Some(Duration::from_secs(600)))
        .build();
    Agent::new_with_config(config)
}
/// Part of a file. A server that answers with the whole file is refused.
pub(super) fn stretch(agent: &Agent, url: &str, start: u64, len: u64) -> Result<impl Read + use<>> {
    let response = agent
        .get(url)
        .header("Accept", "application/octet-stream")
        .header("Range", format!("bytes={start}-{}", start + len - 1))
        .call()
        .context("Unable to reach the Everchime download server")?;
    ensure!(
        response.status().as_u16() == 206,
        "The download server did not send the part that was asked for"
    );
    Ok(response.into_body().into_reader().take(len))
}
/// Ask for the precise version during a server transition. Its manifest is
/// staged before the realm restarts. Without one, read the manifest of the
/// running realm. Never resolve a user-supplied path, follow a redirect or
/// process a downgrade.
pub fn check(required: Option<&str>) -> Result<Option<Package>> {
    let path = if let Some(v) = required {
        ensure!(
            parse(v)? > parse(CURRENT)?,
            "The realm is running an older build"
        );
        format!("{RELEASES}/v{v}/manifest.json")
    } else {
        format!("{RELEASES}/manifest.json")
    };
    let mut response = match https(15)
        .get(&path)
        .header("Accept", "application/json")
        .call()
    {
        Ok(o) => o,
        Err(ureq::Error::StatusCode(404)) if required.is_none() => return Ok(None),
        Err(ureq::Error::StatusCode(404)) => bail!("The required package is still publishing"),
        Err(ureq::Error::StatusCode(429 | 503)) => {
            bail!("The download server is busy. Try again later")
        }
        Err(e) => return Err(e).context("Unable to reach the Everchime download server"),
    };
    let data = response
        .body_mut()
        .with_config()
        .limit(64 * 1024)
        .read_to_vec()?;
    metadata(&data, required, &keys::trusted()?)
}
pub fn download(package: Package, mut on_progress: impl FnMut(u64, u64)) -> Result<Staged> {
    let mut response = https(900)
        .get(&package.url())
        .header("Accept", "application/octet-stream")
        .call()
        .context("Unable to download the update")?;
    let dest = std::env::current_exe()?;
    install::stage(
        dest,
        package,
        response.body_mut().as_reader(),
        &mut on_progress,
    )
}
