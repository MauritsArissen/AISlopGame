use std::{env, fs, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rerun-if-changed=assets");
    println!("cargo:rerun-if-changed=../shared");
    println!("cargo:rerun-if-changed=../tools/art");
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let data = out.join("everchime.data");
    let release = env::var("PROFILE").is_ok_and(|p| p == "release");
    let status = Command::new("node")
        .arg("../tools/art/export.mjs")
        .arg(&data)
        // A release takes half a minute more and is a tenth smaller.
        .env("EVERCHIME_ART_LEVEL", if release { "19" } else { "3" })
        .status()
        .expect("The asset compiler requires Node.js 24");
    assert!(status.success(), "Art compilation failed");
    // The finished game looks for its art beside itself first.
    if release {
        // How deep OUT_DIR lies below the build folder differs per Cargo version.
        let build = out.ancestors().find(|p| p.ends_with("build"));
        let folder = build.and_then(|p| p.parent()).unwrap();
        let beside = folder.join("Everchime.data");
        let _ = fs::remove_file(&beside);
        fs::hard_link(&data, &beside)
            .or_else(|_| fs::copy(&data, &beside).map(|_| ()))
            .expect("Cannot place the art beside the game");
    }
}
