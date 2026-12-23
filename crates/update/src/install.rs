use super::*;
use anyhow::Context;
use std::{
    fs::{self, File, OpenOptions},
    path::{Path, PathBuf},
    process::Command,
};

fn sibling(path: &Path, postfix: &str) -> PathBuf {
    let mut s = path.as_os_str().to_os_string();
    s.push(postfix);
    s.into()
}
fn digest(path: &Path) -> Result<String> {
    let mut source = File::open(path)?;
    let mut hash = Sha256::new();
    std::io::copy(&mut source, &mut hash)?;
    Ok(format!("{:x}", hash.finalize()))
}
/// Staging and replacement are always siblings, so neither rename crosses
/// filesystems. Keep the old image until the new client can present a frame.
pub struct Staged {
    current: PathBuf,
    temp: PathBuf,
    package: Package,
    old_digest: String,
    _lock: File,
}
impl Drop for Staged {
    fn drop(&mut self) {
        let _ = fs::remove_file(&self.temp);
    }
}
pub(super) fn stage(
    current: PathBuf,
    package: Package,
    src: impl Read,
    progress: &mut impl FnMut(u64, u64),
) -> Result<Staged> {
    let lock_path = sibling(&current, ".everchime.lock");
    let lock = OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(lock_path)
        .context("Move Everchime to a writable folder to update")?;
    lock.try_lock()
        .context("Another Everchime client is updating")?;
    let old_digest = digest(&current)?;
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)?
        .as_nanos();
    let temp = sibling(
        &current,
        &format!(".stage-{}-{stamp}.exe", std::process::id()),
    );
    let mut file = File::create_new(&temp)?;
    let staged = Staged {
        current,
        temp,
        package,
        old_digest,
        _lock: lock,
    };
    let result = copy_verified(src, &mut file, &staged.package, progress);
    file.sync_all()?;
    drop(file);
    result?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&staged.temp, fs::Permissions::from_mode(0o700))?;
    }
    Ok(staged)
}
impl Staged {
    pub fn version(&self) -> &str {
        &self.package.version
    }
    fn replace(self, launch: impl FnOnce(&Path, &str) -> Result<()>) -> Result<()> {
        ensure!(
            digest(&self.temp)? == self.package.digest,
            "The verified download changed"
        );
        ensure!(
            digest(&self.current)? == self.old_digest,
            "Another version has replaced this copy"
        );
        let previous = sibling(&self.current, &format!(".previous-{}.exe", self.old_digest));
        ensure!(
            !previous.try_exists()?,
            "Another swap is awaiting confirmation"
        );
        fs::rename(&self.current, &previous).context("The installed game could not be moved")?;
        if let Err(e) = fs::rename(&self.temp, &self.current) {
            fs::rename(&previous, &self.current)
                .context("Restore the previous copy beside the game")?;
            return Err(e).context("Failed to install update");
        }
        if let Err(e) = launch(&self.current, &self.old_digest) {
            fs::rename(&self.current, &self.temp)?;
            fs::rename(&previous, &self.current)?;
            return Err(e).context("Original client restored");
        }
        Ok(())
    }
    /// Let the new program fetch the art it needs while this one still runs.
    /// It alone knows its list. A failure leaves the installed game as it was.
    pub fn prepare(&self, mut progress: impl FnMut(u64, u64)) -> Result<()> {
        use std::io::BufRead;
        let mut child = Command::new(&self.temp)
            .arg("--fetch-content")
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::piped())
            .spawn()?;
        let mut last = String::new();
        for line in std::io::BufReader::new(child.stdout.take().unwrap()).lines() {
            last = line?;
            let mut words = last.split(' ').map(str::parse::<u64>);
            if let (Some(Ok(done)), Some(Ok(total)), None) =
                (words.next(), words.next(), words.next())
            {
                progress(done, total)
            }
        }
        ensure!(child.wait()?.success(), "{last}");
        Ok(())
    }
    pub fn install(self) -> Result<()> {
        ensure!(newer(self.version()), "Downgrades are disabled");
        // Exercise the new executable, including its embedded game data, before
        // changing a single byte of the running game.
        let verify = Command::new(&self.temp)
            .arg("--verify-package")
            .arg(self.version())
            .status()?;
        ensure!(
            verify.success(),
            "New client did not pass its startup check"
        );
        self.replace(|path, hash| {
            Command::new(path).arg("--updated-from").arg(hash).spawn()?;
            Ok(())
        })
    }
}
/// This accepts a content hash and derives the old path from our own name.
/// No downloaded field or command-line argument can point at an arbitrary file.
pub fn cleanup(previous: &str) -> Result<()> {
    ensure!(valid_digest(previous), "Invalid previous package id");
    let current = std::env::current_exe()?;
    let prev = sibling(&current, &format!(".previous-{previous}.exe"));
    ensure!(
        current != prev
            && prev.symlink_metadata()?.file_type().is_file()
            && digest(&prev)? == previous,
        "Unrecognized old package"
    );
    for _ in 0..50 {
        if fs::remove_file(&prev).is_ok() {
            return Ok(());
        }
        std::thread::sleep(Duration::from_millis(200));
    }
    bail!("Old package is still in use")
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn swap_and_restore_when_process_creation_fails() -> Result<()> {
        let root = std::env::temp_dir().join(format!(
            "everchime-test-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)?
                .as_nanos()
        ));
        fs::create_dir(&root)?;
        let dest = root.join("Everchime (friends).exe");
        fs::write(&dest, b"old")?;
        let package = Package {
            version: "999.0.0".into(),
            size: 3,
            digest: format!("{:x}", Sha256::digest(b"new")),
        };
        let staged = || stage(dest.clone(), package.clone(), &b"new"[..], &mut |_, _| {});
        let item = staged()?;
        assert!(staged().is_err(), "Two parallel swaps must not proceed");
        let result = item.replace(|path, _| {
            assert_eq!(fs::read(path)?, b"new");
            bail!("launch failed")
        });
        assert!(result.is_err());
        assert_eq!(fs::read(&dest)?, b"old");
        let item = staged()?;
        fs::write(&item.temp, b"tampered")?;
        assert!(item.replace(|_, _| Ok(())).is_err());
        assert_eq!(fs::read(&dest)?, b"old");
        staged()?.replace(|path, hash| {
            assert_eq!(
                fs::read(sibling(path, &format!(".previous-{hash}.exe")))?,
                b"old"
            );
            assert_eq!(fs::read(path)?, b"new");
            Ok(())
        })?;
        fs::remove_dir_all(&root)?;
        Ok(())
    }
}

#[cfg(all(test, windows))]
#[path = "rehearsal.rs"]
mod rehearsal;
