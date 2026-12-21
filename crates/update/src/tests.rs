use super::*;
use serde_json::{Value, json};

const FUTURE: &str = "999.91.21";
fn release() -> Value {
    json!({"tag_name":format!("v{FUTURE}"),"draft":false,"prerelease":false,"assets":[
     {"name":"Everchime.exe","browser_download_url":asset_url(FUTURE),"state":"uploaded","size":3,"digest":format!("sha256:{:x}",Sha256::digest(b"abc"))}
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
fn github_release_and_exact_version() {
    let input = release();
    let bytes = input.to_string();
    let file = metadata(bytes.as_bytes(), Some(FUTURE)).unwrap().unwrap();
    assert_eq!(file.version(), FUTURE);
    assert_eq!(
        file.url(),
        "https://github.com/MauritsArissen/AISlopGame/releases/download/v999.91.21/Everchime.exe"
    );
    assert!(metadata(bytes.as_bytes(), Some("999.92.0")).is_err());
    for (path, value) in [
        ("/draft", json!(true)),
        ("/prerelease", json!(true)),
        ("/assets/0/digest", Value::Null),
        ("/assets/0/digest", json!("sha256:example")),
        ("/assets/0/state", json!("starter")),
        ("/assets/0/size", json!(999999999)),
        (
            "/assets/0/browser_download_url",
            json!("https://example.org/Everchime.exe"),
        ),
        ("/assets/0/name", json!("../Everchime.exe")),
    ] {
        let mut v = input.clone();
        *v.pointer_mut(path).unwrap() = value;
        assert!(metadata(v.to_string().as_bytes(), None).is_err(), "{path}");
    }
}
#[test]
fn truncated_extra_corrupt_and_valid_downloads() -> Result<()> {
    let file = metadata(release().to_string().as_bytes(), None)?.unwrap();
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
