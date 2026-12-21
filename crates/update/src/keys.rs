//! Ed25519 public keys that may sign a release manifest. The first is in use
//! and the second is the spare for a rotation. Their private halves stay with
//! the release workflow and never reach the download server.
//! Written by `node tools/signing.mjs --keygen`.
use anyhow::{Result, ensure};

pub(crate) const KEYS: [&str; 2] = [
    "7dd92790804c20cd3068905208df20e62648cf937217b4415103c717481ec506",
    "0e16687b67338ddd439a59145f1fa2ce03555141a024bae7578ce74f14bd1ab9",
];

pub(crate) fn unhex<const N: usize>(text: &str) -> Result<[u8; N]> {
    ensure!(
        text.len() == N * 2 && text.bytes().all(|b| b.is_ascii_hexdigit()),
        "Invalid hex field"
    );
    let mut out = [0; N];
    for (i, byte) in out.iter_mut().enumerate() {
        *byte = u8::from_str_radix(&text[i * 2..i * 2 + 2], 16)?;
    }
    Ok(out)
}
pub(crate) fn trusted() -> Result<Vec<[u8; 32]>> {
    let keys: Vec<[u8; 32]> = KEYS
        .iter()
        .filter_map(|k| unhex(k).ok())
        .filter(|k| k.iter().any(|b| *b != 0))
        .collect();
    ensure!(!keys.is_empty(), "This build has no update signing key");
    Ok(keys)
}
