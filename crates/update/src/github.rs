use super::*;
use anyhow::Context;
use ureq::{Agent, config::Config};
fn https(timeout: u64) -> Agent {
    let config = Config::builder()
        .https_only(true)
        .max_redirects(5)
        .user_agent(concat!("Everchime/", env!("CARGO_PKG_VERSION")))
        .timeout_global(Some(Duration::from_secs(timeout)))
        .timeout_connect(Some(Duration::from_secs(8)))
        .timeout_recv_body(Some(Duration::from_secs(30)))
        .build();
    Agent::new_with_config(config)
}
/// Query the precise tag during a server transition. Never resolve a
/// user-supplied path, follow an insecure redirect or process a downgrade.
pub fn check(required: Option<&str>) -> Result<Option<Package>> {
    let suffix = if let Some(v) = required {
        ensure!(
            parse(v)? > parse(CURRENT)?,
            "The realm is running an older build"
        );
        format!("tags/v{v}")
    } else {
        "latest".to_string()
    };
    let path = format!("https://api.github.com/repos/{REPOSITORY}/releases/{suffix}");
    let mut response = match https(15)
        .get(&path)
        .header("Accept", "application/vnd.github+json")
        .call()
    {
        Ok(o) => o,
        Err(ureq::Error::StatusCode(404)) if required.is_none() => return Ok(None),
        Err(ureq::Error::StatusCode(404)) => bail!("The required package is still publishing"),
        Err(ureq::Error::StatusCode(403 | 429)) => {
            bail!("GitHub is rate limiting downloads. Try again later")
        }
        Err(e) => return Err(e).context("Unable to check GitHub Releases"),
    };
    let data = response
        .body_mut()
        .with_config()
        .limit(2 * 1024 * 1024)
        .read_to_vec()?;
    metadata(&data, required)
}
pub fn download(package: Package, mut on_progress: impl FnMut(u64, u64)) -> Result<Staged> {
    let mut response = https(600)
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
