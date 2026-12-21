use std::{env, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rerun-if-changed=assets");
    println!("cargo:rerun-if-changed=../shared");
    println!("cargo:rerun-if-changed=../tools/art");
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("everchime.pak");
    let status = Command::new("node")
        .arg("../tools/art/export.mjs")
        .arg(out)
        .status()
        .expect("The asset compiler requires Node.js 24");
    assert!(status.success(), "Art compilation failed");
}
