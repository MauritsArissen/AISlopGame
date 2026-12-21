use super::*;
use ring::{
    rand::SystemRandom,
    signature::{Ed25519KeyPair, KeyPair},
};
use serde_json::{Value, json};

const FUTURE: &str = "999.91.21";
struct Signer(Ed25519KeyPair);
impl Signer {
    fn new() -> Self {
        let doc = Ed25519KeyPair::generate_pkcs8(&SystemRandom::new()).unwrap();
        Self(Ed25519KeyPair::from_pkcs8(doc.as_ref()).unwrap())
    }
    fn public(&self) -> [u8; 32] {
        self.0.public_key().as_ref().try_into().unwrap()
    }
    fn seal(&self, payload: &Value) -> Vec<u8> {
        let text = payload.to_string();
        let signature: String = self
            .0
            .sign(text.as_bytes())
            .as_ref()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect();
        json!({"payload":text,"signature":signature})
            .to_string()
            .into_bytes()
    }
}
fn release() -> Value {
    json!({"product":"Everchime","version":FUTURE,"published":"2026-12-21T00:00:00Z","files":[
     {"name":"Everchime.exe","size":3,"sha256":format!("{:x}",Sha256::digest(b"abc"))},
     {"name":format!("Everchime-{FUTURE}.zip"),"size":9,"sha256":"0".repeat(64)}
    ]})
}
#[test]
fn rejects_unsafe_and_unstable_versions() {
    for text in [
        "01.1.1",
        "v5.1.2",
        "1.2",
        "1.2.3.4",
        "../3.2.2",
        "11.0.0-rc",
        "1.2.3+1",
        "a.1.2",
        "1.2.3%20",
        "3.4.5 ",
        "-1.0.0",
    ] {
        assert!(parse(text).is_err(), "{text}")
    }
    assert!(parse("1.11.0").unwrap() > parse("1.2.9").unwrap());
    assert!(!newer(CURRENT));
    assert!(!newer("0.0.1"));
    assert!(newer(FUTURE))
}
#[test]
fn signed_manifest_and_exact_version() {
    let signer = Signer::new();
    let keys = [[7; 32], signer.public()];
    let input = release();
    let bytes = signer.seal(&input);
    let file = metadata(&bytes, Some(FUTURE), &keys).unwrap().unwrap();
    assert_eq!(file.version(), FUTURE);
    assert_eq!(file.size(), 3);
    assert_eq!(
        file.url(),
        "https://server.mauritsa.nl/releases/v999.91.21/Everchime.exe"
    );
    assert!(metadata(&bytes, Some("999.92.0"), &keys).is_err());
    let mut old = input.clone();
    old["version"] = json!(CURRENT);
    assert!(metadata(&signer.seal(&old), None, &keys).unwrap().is_none());
    for (path, value) in [
        ("/product", json!("Other")),
        ("/version", json!("v999.91.21")),
        ("/files/0/sha256", Value::Null),
        ("/files/0/sha256", json!("example")),
        ("/files/0/sha256", json!("A".repeat(64))),
        ("/files/0/size", json!(999999999)),
        ("/files/0/size", json!(0)),
        ("/files/0/name", json!("../Everchime.exe")),
        ("/files/1/name", json!("Everchime.exe")),
    ] {
        let mut v = input.clone();
        *v.pointer_mut(path).unwrap() = value;
        assert!(metadata(&signer.seal(&v), None, &keys).is_err(), "{path}");
    }
}
#[test]
fn rejects_unsigned_altered_and_foreign_manifests() {
    let signer = Signer::new();
    let keys = [signer.public()];
    let bytes = signer.seal(&release());
    assert!(metadata(&bytes, None, &keys).unwrap().is_some());
    assert!(metadata(&bytes, None, &[]).is_err());
    assert!(metadata(&Signer::new().seal(&release()), None, &keys).is_err());
    let envelope: Value = serde_json::from_slice(&bytes).unwrap();
    let mut altered = envelope.clone();
    altered["payload"] = json!(
        envelope["payload"]
            .as_str()
            .unwrap()
            .replace("\"size\":3", "\"size\":4")
    );
    assert!(metadata(altered.to_string().as_bytes(), None, &keys).is_err());
    for signature in [
        json!(""),
        json!("00".repeat(64)),
        json!("zz".repeat(64)),
        Value::Null,
    ] {
        let mut v = envelope.clone();
        v["signature"] = signature;
        assert!(metadata(v.to_string().as_bytes(), None, &keys).is_err());
    }
    assert!(metadata(release().to_string().as_bytes(), None, &keys).is_err());
}
#[test]
fn placeholder_keys_are_never_trusted() {
    assert!(keys::unhex::<32>(&"0".repeat(63)).is_err());
    assert!(keys::unhex::<2>("0g00").is_err());
    assert_eq!(keys::unhex::<2>("0aFf").unwrap(), [10, 255]);
    for key in keys::trusted().unwrap_or_default() {
        assert!(key.iter().any(|b| *b != 0))
    }
}
#[test]
fn truncated_extra_corrupt_and_valid_downloads() -> Result<()> {
    let signer = Signer::new();
    let file = metadata(&signer.seal(&release()), None, &[signer.public()])?.unwrap();
    for body in ["ab", "abz", "abcd"] {
        assert!(copy_verified(body.as_bytes(), Vec::new(), &file, &mut |_, _| {}).is_err())
    }
    let mut out = vec![];
    let mut received = 0;
    copy_verified(&b"abc"[..], &mut out, &file, &mut |n, _| received = n)?;
    assert_eq!(out, b"abc");
    assert_eq!(received, 3);
    Ok(())
}
/// Produced once by tools/signing.mjs with a discarded key. It keeps the
/// workflow's signer and the game's verifier in agreement.
#[test]
fn accepts_a_manifest_from_the_release_tooling() {
    let key = keys::unhex::<32>("a89d5329fed78ca66c349cbf56436a8b070976aba18d252f6705f3eae1ae9630")
        .unwrap();
    let sealed = r#"{"payload":"{\"product\":\"Everchime\",\"version\":\"999.91.21\",\"published\":\"2026-12-21T00:00:00Z\",\"files\":[{\"name\":\"Everchime.exe\",\"size\":3,\"sha256\":\"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad\"}]}","signature":"4e85c0db8354bc74f8c6f8bc901928abef2d3b74f751082d4f36dbcd1cac2997b0fb3da60369d52809a535fb9e97fbc5e5f39f03673fec4fa86ac8c4c372b909"}"#;
    let file = metadata(sealed.as_bytes(), Some(FUTURE), &[key])
        .unwrap()
        .unwrap();
    assert_eq!(file.url(), asset_url(FUTURE));
    assert!(copy_verified(&b"abc"[..], Vec::new(), &file, &mut |_, _| {}).is_ok());
    assert!(
        metadata(
            sealed.replace("999.91.21", "999.91.22").as_bytes(),
            None,
            &[key]
        )
        .is_err()
    );
}
