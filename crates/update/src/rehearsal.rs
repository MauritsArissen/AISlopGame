//! Offline rehearsal with the packaged game. The test process is the old
//! install. Its original path is replaced while that process is running.
use super::*;

const TEST: &str = "install::rehearsal::packaged_client_replaces_running_process";

fn launch_silent(path: &Path) -> Result<()> {
    let status = Command::new(path)
        .env("EVERCHIME_TEST_SILENT", "1")
        .args(["--verify-package", CURRENT])
        .status()?;
    ensure!(status.success(), "The replacement failed to start");
    Ok(())
}

#[test]
#[ignore = "requires an optimized Windows game built by the packaging job"]
fn packaged_client_replaces_running_process() -> Result<()> {
    let current = std::env::current_exe()?;
    if current.file_name().unwrap_or_default() != CLIENT_NAME {
        let root = std::env::temp_dir().join(format!(
            "Everchime update rehearsal {}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)?
                .as_nanos()
        ));
        let client = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../releases")
            .join(CURRENT)
            .join("client")
            .join(CLIENT_NAME);
        ensure!(
            client.is_file(),
            "Build the release ZIP before running this test"
        );
        fs::create_dir(&root)?;
        let installed = root.join(CLIENT_NAME);
        let fixture = root.join("package.data");
        fs::copy(&current, &installed)?;
        fs::copy(&client, &fixture)?;
        let status = Command::new(&installed)
            .args(["--exact", TEST, "--ignored", "--nocapture"])
            .status()?;
        ensure!(status.success(), "Running-process replacement failed");
        let hash = digest(&current)?;
        let backup = sibling(&installed, &format!(".previous-{hash}.exe"));
        assert!(backup.is_file());
        assert_eq!(digest(&backup)?, hash);
        assert_eq!(digest(&client)?, digest(&installed)?);
        launch_silent(&installed)?;
        fs::remove_dir_all(&root)?;
        return Ok(());
    }

    // Only the child of this test has both this name and an adjacent fixture.
    let folder = current.parent().unwrap();
    ensure!(folder.parent().unwrap().canonicalize()? == std::env::temp_dir().canonicalize()?);
    ensure!(
        folder
            .file_name()
            .unwrap()
            .to_string_lossy()
            .starts_with("Everchime update rehearsal ")
    );
    let fixture = folder.join("package.data");
    let hash = digest(&fixture)?;
    let size = fixture.metadata()?.len();
    let package = Package {
        version: CURRENT.into(),
        size,
        digest: hash,
    };
    let mut progress = (0, 0);
    let next = stage(
        current,
        package,
        File::open(&fixture)?,
        &mut |done, total| {
            assert!(progress.0 <= done && done <= total);
            progress = (done, total);
        },
    )?;
    assert_eq!(progress, (size, size));
    launch_silent(&next.temp)?;
    next.replace(|new, previous| {
        ensure!(sibling(new, &format!(".previous-{previous}.exe")).is_file());
        launch_silent(new)
    })
}
