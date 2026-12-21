//! One-channel, versioned updates for the standalone Windows build.
//! The realm may request a version. It can never choose a repository, host,
//! filename, digest or executable path.
mod github;
mod install;

use anyhow::{Result, bail, ensure};
pub use github::{check, download};
pub use install::{Staged, cleanup};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::{
    io::{Read, Write},
    time::Duration,
};

pub const REPOSITORY: &str = "MauritsArissen/AISlopGame";
pub const CLIENT_NAME: &str = "Everchime.exe";
const LIMIT: u64 = 384 * 1024 * 1024;
const CURRENT: &str = env!("CARGO_PKG_VERSION");

#[derive(PartialOrd, Ord, PartialEq, Eq, Debug, Clone, Copy)]
struct Version([u32; 3]);
fn parse(text: &str) -> Result<Version> {
    let mut v = [0; 3];
    let mut parts = text.split('.');
    for c in &mut v {
        let Some(p) = parts.next() else {
            bail!("Incomplete version")
        };
        ensure!(
            !p.is_empty()
                && p.len() <= 8
                && p.bytes().all(|b| b.is_ascii_digit())
                && (p.len() == 1 || !p.starts_with('0')),
            "Invalid version"
        );
        *c = p.parse()?;
    }
    ensure!(parts.next().is_none(), "Expected a stable version");
    Ok(Version(v))
}
pub fn newer(v: &str) -> bool {
    parse(v).is_ok_and(|r| r > parse(CURRENT).expect("workspace version"))
}

#[derive(Clone, Debug)]
pub struct Package {
    version: String,
    size: u64,
    digest: String,
}
impl Package {
    pub fn version(&self) -> &str {
        &self.version
    }
    pub fn size(&self) -> u64 {
        self.size
    }
    fn url(&self) -> String {
        asset_url(&self.version)
    }
}
fn asset_url(v: &str) -> String {
    format!("https://github.com/{REPOSITORY}/releases/download/v{v}/{CLIENT_NAME}")
}
fn valid_digest(s: &str) -> bool {
    s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit())
}
#[derive(Deserialize)]
struct Release {
    tag_name: String,
    draft: bool,
    prerelease: bool,
    assets: Vec<Asset>,
}
#[derive(Deserialize)]
struct Asset {
    name: String,
    browser_download_url: String,
    size: u64,
    digest: Option<String>,
    state: String,
}
fn metadata(data: &[u8], required: Option<&str>) -> Result<Option<Package>> {
    let release: Release = serde_json::from_slice(data)?;
    ensure!(
        !release.draft && !release.prerelease,
        "The release is not public and stable"
    );
    let Some(v) = release.tag_name.strip_prefix('v') else {
        bail!("Unrecognized release tag")
    };
    let code = parse(v)?;
    if let Some(expected) = required {
        ensure!(expected == v, "Published version does not match the realm")
    }
    if code <= parse(CURRENT)? {
        return Ok(None);
    }
    let mut matching = release.assets.iter().filter(|a| a.name == CLIENT_NAME);
    let Some(asset) = matching.next() else {
        bail!("Waiting for the Windows package")
    };
    ensure!(
        matching.next().is_none() && asset.state == "uploaded",
        "The package is not ready"
    );
    ensure!(
        asset.browser_download_url == asset_url(v),
        "Unexpected download address"
    );
    ensure!((1..=LIMIT).contains(&asset.size), "Invalid asset size");
    let digest = asset
        .digest
        .as_deref()
        .and_then(|d| d.strip_prefix("sha256:"))
        .filter(|v| valid_digest(v));
    let Some(hash) = digest else {
        bail!("GitHub has not supplied a SHA-256 digest")
    };
    Ok(Some(Package {
        version: v.to_owned(),
        size: asset.size,
        digest: hash.to_lowercase(),
    }))
}
fn copy_verified(
    mut src: impl Read,
    mut out: impl Write,
    package: &Package,
    progress: &mut impl FnMut(u64, u64),
) -> Result<()> {
    let mut hash = Sha256::new();
    let mut buf = [0; 65536];
    let mut total = 0;
    let mut last = std::time::Instant::now();
    loop {
        let n = src.read(&mut buf)?;
        if n == 0 {
            break;
        }
        total += n as u64;
        ensure!(total <= package.size, "Download exceeded release size");
        hash.update(&buf[..n]);
        out.write_all(&buf[..n])?;
        if last.elapsed() >= Duration::from_millis(55) {
            progress(total, package.size);
            last = std::time::Instant::now()
        }
    }
    ensure!(total == package.size, "Download interrupted");
    ensure!(
        format!("{:x}", hash.finalize()) == package.digest,
        "Update verification failed"
    );
    out.flush()?;
    progress(total, total);
    Ok(())
}
#[cfg(test)]
mod tests;
