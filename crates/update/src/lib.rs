//! One-channel, versioned updates for the Windows game and the art it uses.
//! The realm may request a version. It can never choose a host, filename,
//! digest or executable path. The download server only relays a manifest
//! that the release workflow signed. It cannot alter one.
pub mod content;
mod install;
mod keys;
mod remote;

use anyhow::{Result, bail, ensure};
pub use install::{Staged, cleanup};
pub use remote::{check, download};
use ring::signature::{ED25519, UnparsedPublicKey};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::{
    io::{Read, Write},
    time::Duration,
};

pub const RELEASES: &str = "https://server.mauritsa.nl/releases";
pub const PRODUCT: &str = "Everchime";
pub const CLIENT_NAME: &str = "Everchime.exe";
/// Every game up to 0.11.0 refuses a larger program. The art has its own files.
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
    format!("{RELEASES}/v{v}/{CLIENT_NAME}")
}
fn valid_digest(s: &str) -> bool {
    s.len() == 64 && s.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}
/// The signature covers the exact bytes of `payload`. Parse that string only
/// after one of the compiled-in keys has accepted it.
#[derive(Deserialize)]
struct Envelope {
    payload: String,
    signature: String,
}
#[derive(Deserialize)]
struct Release {
    product: String,
    version: String,
    files: Vec<Asset>,
}
#[derive(Deserialize)]
struct Asset {
    name: String,
    size: u64,
    sha256: String,
}
fn metadata(data: &[u8], required: Option<&str>, keys: &[[u8; 32]]) -> Result<Option<Package>> {
    let envelope: Envelope = serde_json::from_slice(data)?;
    let signature: [u8; 64] = keys::unhex(&envelope.signature)?;
    let signed = keys.iter().any(|key| {
        UnparsedPublicKey::new(&ED25519, key)
            .verify(envelope.payload.as_bytes(), &signature)
            .is_ok()
    });
    ensure!(signed, "The release manifest is not signed by Everchime");
    let release: Release = serde_json::from_str(&envelope.payload)?;
    ensure!(release.product == PRODUCT, "Unrecognized release manifest");
    let code = parse(&release.version)?;
    if let Some(expected) = required {
        ensure!(
            expected == release.version,
            "Published version does not match the realm"
        )
    }
    if code <= parse(CURRENT)? {
        return Ok(None);
    }
    let mut matching = release.files.iter().filter(|a| a.name == CLIENT_NAME);
    let Some(asset) = matching.next() else {
        bail!("Waiting for the Windows package")
    };
    ensure!(matching.next().is_none(), "The package is not ready");
    ensure!((1..=LIMIT).contains(&asset.size), "Invalid asset size");
    ensure!(valid_digest(&asset.sha256), "Invalid package digest");
    Ok(Some(Package {
        version: release.version,
        size: asset.size,
        digest: asset.sha256.clone(),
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
