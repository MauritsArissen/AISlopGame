//! The art of the game travels apart from the program, in blocks that are
//! named by their contents. The program carries the list of blocks it needs.
//! Its own signature therefore covers every byte of art as well. A block that
//! is already on this computer is never fetched again, whichever version
//! brought it. tools/art/blocks.mjs writes what this module reads.
use super::*;
use anyhow::Context;
use std::{
    collections::HashMap,
    fs::{self, File},
    path::{Path, PathBuf},
    time::SystemTime,
};

const MAGIC: &[u8; 4] = b"EC05";
/// The art beside the game, as in an extracted ZIP or a local build.
pub const FILE: &str = "Everchime.data";
/// One request to the server. A lost connection repeats at most this much.
const STRETCH: u64 = 24 << 20;
const ATTEMPTS: u32 = 5;
const PAUSE: u64 = if cfg!(test) { 1 } else { 400 };
/// Blocks nobody has used for this long make room.
const LEASE: Duration = Duration::from_secs(14 * 24 * 3600);

#[derive(Clone, Debug)]
pub struct Block {
    pub digest: String,
    pub size: u64,
    /// Expanded size, or zero for pictures and recordings kept as they are.
    pub raw: usize,
    /// First byte in a file that holds every block in order.
    start: u64,
}
#[derive(Clone, Debug)]
pub struct Index {
    pub blocks: Vec<Block>,
    pub entries: HashMap<String, [usize; 3]>,
}
#[derive(Deserialize)]
struct Listing {
    blocks: Vec<(String, u64, usize)>,
    entries: HashMap<String, [usize; 3]>,
}
impl Index {
    /// Reads the head of a data file. Anything behind it is ignored.
    pub fn parse(head: &[u8]) -> Result<Self> {
        ensure!(
            head.len() >= 8 && &head[..4] == MAGIC,
            "Unsupported art file"
        );
        let len = u32::from_le_bytes(head[4..8].try_into()?) as usize;
        let text = head.get(8..8 + len).context("The list of art is cut off")?;
        let Listing { blocks, entries } = serde_json::from_slice(text)?;
        let mut start = 8 + len as u64;
        let blocks: Vec<_> = blocks
            .into_iter()
            .map(|(digest, size, raw)| {
                ensure!(
                    valid_digest(&digest) && (1..=1 << 30).contains(&size) && raw <= 1 << 30,
                    "Invalid block in the list of art"
                );
                let block = Block {
                    digest,
                    size,
                    raw,
                    start,
                };
                start += size;
                Ok(block)
            })
            .collect::<Result<_>>()?;
        for &[block, at, len] in entries.values() {
            let b = blocks.get(block).context("Art outside every block")?;
            let room = if b.raw == 0 { b.size as usize } else { b.raw };
            ensure!(
                at.checked_add(len).is_some_and(|end| end <= room),
                "Art outside its block"
            );
        }
        Ok(Self { blocks, entries })
    }
    pub fn read(file: &mut File) -> Result<Self> {
        let mut head = vec![0; 8];
        file.read_exact(&mut head)?;
        ensure!(&head[..4] == MAGIC, "Unsupported art file");
        let len = u32::from_le_bytes(head[4..8].try_into()?);
        ensure!(len < 64 << 20, "Unsupported art file");
        file.take(len as u64).read_to_end(&mut head)?;
        Self::parse(&head)
    }
}

/// Where this computer keeps the blocks of an installed game.
pub fn store() -> Option<PathBuf> {
    if let Some(path) = std::env::var_os("EVERCHIME_CONTENT") {
        return Some(path.into());
    }
    std::env::var_os("LOCALAPPDATA")
        .or_else(|| std::env::var_os("XDG_DATA_HOME"))
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|v| PathBuf::from(v).join(".local/share")))
        .map(|root| root.join("Everchime").join("content"))
}
fn name(b: &Block) -> String {
    format!("{}.block", b.digest)
}

#[derive(Clone, Copy, PartialEq, Debug)]
enum Spot {
    Beside(u64),
    Stored,
    Missing,
}
/// Every block of one version and the place where it was found.
pub struct Content {
    pub index: Index,
    beside: Option<File>,
    store: Option<PathBuf>,
    spots: Vec<Spot>,
}
impl Content {
    /// A data file beside the game may belong to an older version. The blocks
    /// the two have in common are read from there.
    pub fn locate(index: Index, beside: &Path, store: Option<PathBuf>) -> Self {
        let mut near = HashMap::new();
        let beside = File::open(beside).ok().and_then(|mut file| {
            let size = file.metadata().ok()?.len();
            for b in Index::read(&mut file).ok()?.blocks {
                if b.start + b.size <= size {
                    near.insert(b.digest, (b.start, b.size));
                }
            }
            Some(file)
        });
        let spots = index
            .blocks
            .iter()
            .map(|b| match near.get(&b.digest) {
                Some(&(start, size)) if size == b.size => Spot::Beside(start),
                _ if store.as_ref().is_some_and(|dir| held(dir, b)) => Spot::Stored,
                _ => Spot::Missing,
            })
            .collect();
        Self {
            index,
            beside,
            store,
            spots,
        }
    }
    pub fn complete(&self) -> bool {
        !self.spots.contains(&Spot::Missing)
    }
    /// The compressed bytes of a block, straight from the disk. A stored one
    /// that has been damaged is thrown away, so the next start replaces it.
    pub fn read(&self, block: usize) -> Result<Vec<u8>> {
        let b = &self.index.blocks[block];
        let mut data = vec![0; b.size as usize];
        match (self.spots[block], &self.beside, &self.store) {
            (Spot::Beside(start), Some(file), _) => read_at(file, &mut data, start)?,
            (Spot::Stored, _, Some(dir)) => {
                let path = dir.join(name(b));
                File::open(&path)?.read_exact(&mut data)?;
                if format!("{:x}", Sha256::digest(&data)) != b.digest {
                    let _ = fs::remove_file(path);
                    bail!("Part of the game was damaged. Start Everchime again to repair it.")
                }
            }
            _ => bail!("Part of the art is missing"),
        }
        Ok(data)
    }
    /// Reads everything once and compares it with the list.
    pub fn verify(&self) -> Result<()> {
        for (i, b) in self.index.blocks.iter().enumerate() {
            ensure!(
                format!("{:x}", Sha256::digest(self.read(i)?)) == b.digest,
                "A block of art is damaged"
            );
        }
        Ok(())
    }
    /// Download what is missing. `progress` hears bytes done and bytes in all.
    pub fn fetch(&mut self, progress: &mut impl FnMut(u64, u64)) -> Result<()> {
        let agent = remote::downloads();
        let url = archive_url(CURRENT);
        let lead = lead(CURRENT);
        self.fetch_from(progress, |start, len| {
            remote::stretch(&agent, &url, lead + start, len)
        })
    }
    fn fetch_from<R: Read>(
        &mut self,
        progress: &mut impl FnMut(u64, u64),
        open: impl Fn(u64, u64) -> Result<R>,
    ) -> Result<()> {
        let dir = self
            .store
            .clone()
            .context("There is no folder to keep the game's art in")?;
        fs::create_dir_all(&dir)
            .with_context(|| format!("Cannot make the folder {}", dir.display()))?;
        let missing = |spots: &[Spot]| -> Vec<usize> {
            (0..spots.len())
                .filter(|&i| spots[i] == Spot::Missing)
                .collect()
        };
        let total: u64 = missing(&self.spots)
            .iter()
            .map(|&i| self.index.blocks[i].size)
            .sum();
        let mut done = 0;
        let mut failures = 0;
        progress(0, total);
        while let Some(run) = first_run(&self.index.blocks, &missing(&self.spots)) {
            let start = self.index.blocks[run[0]].start;
            let len = run.iter().map(|&i| self.index.blocks[i].size).sum();
            let before = done;
            let result = open(start, len).and_then(|mut source| {
                for &i in &run {
                    let b = &self.index.blocks[i];
                    let at = done;
                    save(&dir, b, &mut source, |n| progress(at + n, total))?;
                    self.spots[i] = Spot::Stored;
                    done += b.size;
                }
                Ok(())
            });
            match result {
                Ok(()) => failures = 0,
                Err(e) => {
                    // Whatever arrived is kept. Give up when nothing does.
                    failures = if done > before { 1 } else { failures + 1 };
                    if failures >= ATTEMPTS {
                        return Err(e);
                    }
                    progress(done, total);
                    std::thread::sleep(Duration::from_millis(PAUSE << failures.min(4)));
                }
            }
        }
        progress(total, total);
        Ok(())
    }
    /// Keep the blocks of this version and let go of those no version on this
    /// computer has used for two weeks.
    pub fn tidy(&self) {
        let Some(dir) = &self.store else { return };
        let now = SystemTime::now();
        let ours: std::collections::HashSet<_> = self.index.blocks.iter().map(name).collect();
        for entry in fs::read_dir(dir).into_iter().flatten().flatten() {
            let file = entry.file_name().to_string_lossy().into_owned();
            let path = entry.path();
            if ours.contains(&file) {
                let _ = File::options()
                    .append(true)
                    .open(path)
                    .and_then(|f| f.set_modified(now));
                continue;
            }
            // Only touch files with a name that this module gives.
            let known = file.split_once('.').is_some_and(|(id, rest)| {
                valid_digest(id) && (rest == "block" || rest.starts_with("part"))
            });
            let idle = entry
                .metadata()
                .and_then(|m| m.modified())
                .is_ok_and(|t| now.duration_since(t).is_ok_and(|d| d > LEASE));
            if known && idle {
                let _ = fs::remove_file(path);
            }
        }
    }
}
fn held(dir: &Path, b: &Block) -> bool {
    fs::metadata(dir.join(name(b))).is_ok_and(|m| m.is_file() && m.len() == b.size)
}
/// The next blocks that lie side by side on the server.
fn first_run(blocks: &[Block], missing: &[usize]) -> Option<Vec<usize>> {
    let mut run = vec![*missing.first()?];
    let mut size = blocks[run[0]].size;
    for &i in &missing[1..] {
        size += blocks[i].size;
        if i != run[run.len() - 1] + 1 || size > STRETCH {
            break;
        }
        run.push(i);
    }
    Some(run)
}
/// Nothing gets its final name before its contents have been checked.
fn save(dir: &Path, b: &Block, src: &mut impl Read, mut progress: impl FnMut(u64)) -> Result<()> {
    let mut data = vec![0; b.size as usize];
    let mut n = 0;
    while n < data.len() {
        let end = data.len().min(n + (1 << 18));
        let read = src.read(&mut data[n..end])?;
        ensure!(read > 0, "The connection was lost");
        n += read;
        progress(n as u64);
    }
    ensure!(
        format!("{:x}", Sha256::digest(&data)) == b.digest,
        "A damaged block of art arrived"
    );
    let temp = dir.join(format!("{}.part{}", b.digest, std::process::id()));
    let target = dir.join(name(b));
    let result = fs::write(&temp, &data).and_then(|()| fs::rename(&temp, &target));
    if let Err(e) = result {
        let _ = fs::remove_file(&temp);
        // Another copy of the game may have been faster.
        ensure!(held(dir, b), "Cannot save the game's art. {e}");
    }
    Ok(())
}
#[cfg(windows)]
fn read_at(file: &File, data: &mut [u8], mut start: u64) -> Result<()> {
    use std::os::windows::fs::FileExt;
    let mut n = 0;
    while n < data.len() {
        let read = file.seek_read(&mut data[n..], start)?;
        ensure!(read > 0, "The art file is cut off");
        n += read;
        start += read as u64;
    }
    Ok(())
}
#[cfg(unix)]
fn read_at(file: &File, data: &mut [u8], start: u64) -> Result<()> {
    use std::os::unix::fs::FileExt;
    Ok(file.read_exact_at(data, start)?)
}

fn archive_url(v: &str) -> String {
    format!("{}/v{v}/{PRODUCT}-{v}.zip", remote::downloads_root())
}
/// The data file is the first one in the ZIP and is stored uncompressed, so
/// it begins right behind its own name. tools/release.mjs packs it that way.
fn lead(v: &str) -> u64 {
    30 + format!("{v}/client/{FILE}").len() as u64
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    fn sample(parts: &[&[u8]]) -> Vec<u8> {
        let blocks: Vec<_> = parts
            .iter()
            .map(|p| (format!("{:x}", Sha256::digest(p)), p.len(), 0))
            .collect();
        let entries: HashMap<_, _> = parts
            .iter()
            .enumerate()
            .map(|(i, p)| (format!("art/{i}"), [i, 0, p.len()]))
            .collect();
        let text = serde_json::json!({"blocks":blocks,"entries":entries}).to_string();
        let mut file = MAGIC.to_vec();
        file.extend((text.len() as u32).to_le_bytes());
        file.extend(text.bytes());
        parts.iter().for_each(|p| file.extend(*p));
        file
    }
    fn folder(label: &str) -> PathBuf {
        let stamp = SystemTime::now()
            .duration_since(SystemTime::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!(
            "everchime-content-{label}-{}-{stamp}",
            std::process::id()
        ));
        fs::create_dir(&dir).unwrap();
        dir
    }

    #[test]
    fn an_update_fetches_only_what_changed() -> Result<()> {
        let root = folder("update");
        let beside = root.join(FILE);
        let store = root.join("content");
        let old = sample(&[b"grass", b"stone", b"water"]);
        let new = sample(&[b"grass", b"marble", b"water", b"clouds"]);
        fs::write(&beside, &old)?;
        let mut c = Content::locate(Index::parse(&new)?, &beside, Some(store.clone()));
        assert!(!c.complete());
        assert!(c.read(1).is_err());
        let asked = RefCell::new(vec![]);
        let mut seen = (0, 0);
        c.fetch_from(&mut |a, b| seen = (a, b), |start, len| {
            asked.borrow_mut().push(len);
            Ok(&new[start as usize..(start + len) as usize])
        })?;
        assert_eq!(seen, (12, 12));
        assert_eq!(*asked.borrow(), [6, 6]);
        assert!(c.complete());
        c.verify()?;
        assert_eq!(c.read(0)?, b"grass");
        assert_eq!(c.read(3)?, b"clouds");
        // The next start finds everything without the network.
        let c = Content::locate(Index::parse(&new)?, &beside, Some(store.clone()));
        assert!(c.complete());
        // Without the old file only the downloaded blocks remain.
        let c = Content::locate(Index::parse(&new)?, &root.join("none"), Some(store));
        assert_eq!(
            c.spots,
            [Spot::Missing, Spot::Stored, Spot::Missing, Spot::Stored]
        );
        drop(c);
        fs::remove_dir_all(root)?;
        Ok(())
    }

    #[test]
    fn a_lost_connection_continues_and_damage_is_refused() -> Result<()> {
        let root = folder("lost");
        let file = sample(&[b"one", b"two", b"three"]);
        let mut c = Content::locate(Index::parse(&file)?, &root, Some(root.join("a")));
        let calls = RefCell::new(0);
        c.fetch_from(&mut |_, _| {}, |start, len| {
            *calls.borrow_mut() += 1;
            // The first answer stops halfway through the second block.
            let end = if *calls.borrow() == 1 {
                start + 4
            } else {
                start + len
            };
            Ok(&file[start as usize..end as usize])
        })?;
        assert_eq!(*calls.borrow(), 2);
        c.verify()?;
        let mut bad = file.clone();
        *bad.last_mut().unwrap() ^= 1;
        let dir = root.join("b");
        let mut c = Content::locate(Index::parse(&file)?, &root, Some(dir.clone()));
        let result = c.fetch_from(&mut |_, _| {}, |start, len| {
            Ok(&bad[start as usize..(start + len) as usize])
        });
        assert!(result.is_err() && !c.complete());
        assert_eq!(fs::read_dir(&dir)?.count(), 2, "Only the sound blocks stay");
        // Damage on the disk is noticed, and the next start repairs it.
        let find = || Content::locate(Index::parse(&file).unwrap(), &root, Some(dir.clone()));
        let mut c = find();
        c.fetch_from(&mut |_, _| {}, |start, len| {
            Ok(&file[start as usize..(start + len) as usize])
        })?;
        fs::write(dir.join(name(&c.index.blocks[1])), b"tvo")?;
        assert!(find().complete() && c.read(1).is_err());
        assert!(!find().complete());
        fs::remove_dir_all(root)?;
        Ok(())
    }

    #[test]
    fn unused_blocks_leave_after_two_weeks_and_strangers_stay() -> Result<()> {
        let root = folder("tidy");
        let file = sample(&[b"kept"]);
        let c = Content::locate(Index::parse(&file)?, &root, Some(root.clone()));
        let long_ago = SystemTime::now() - LEASE * 2;
        let old = format!("{}.block", "a".repeat(64));
        let recent = format!("{}.block", "b".repeat(64));
        let ours = name(&c.index.blocks[0]);
        for (file, when) in [
            (old.as_str(), long_ago),
            (&recent, SystemTime::now()),
            (&ours, long_ago),
            ("holiday.block", long_ago),
        ] {
            File::create(root.join(file))?.set_modified(when)?;
        }
        c.tidy();
        for (file, stays) in [(&old, false), (&recent, true), (&ours, true)] {
            assert_eq!(root.join(file).exists(), stays, "{file}");
        }
        assert!(root.join("holiday.block").exists());
        assert!(fs::metadata(root.join(&ours))?.modified()? > long_ago + LEASE);
        fs::remove_dir_all(root)?;
        Ok(())
    }

    #[test]
    fn a_list_cannot_point_outside_its_blocks() {
        let make = |blocks: serde_json::Value, entries: serde_json::Value| {
            let text = serde_json::json!({"blocks":blocks,"entries":entries}).to_string();
            let mut v = MAGIC.to_vec();
            v.extend((text.len() as u32).to_le_bytes());
            v.extend(text.bytes());
            Index::parse(&v)
        };
        let id = "c".repeat(64);
        use serde_json::json;
        assert!(make(json!([[id, 5, 0]]), json!({"a":[0, 1, 4]})).is_ok());
        assert!(make(json!([[id, 5, 9]]), json!({"a":[0, 1, 8]})).is_ok());
        for (blocks, entries) in [
            (json!([[id, 5, 0]]), json!({"a":[0, 2, 4]})),
            (json!([[id, 5, 0]]), json!({"a":[1, 0, 1]})),
            (json!([[id, 5, 0]]), json!({"a":[0, usize::MAX, 2]})),
            (json!([[id, 0, 0]]), json!({})),
            (json!([["../up", 5, 0]]), json!({})),
        ] {
            assert!(make(blocks, entries).is_err());
        }
        assert!(Index::parse(b"EC04....").is_err());
    }

    #[test]
    fn stretches_are_neighbours_of_a_modest_size() {
        let b = |size| Block {
            digest: String::new(),
            size,
            raw: 0,
            start: 0,
        };
        let blocks = [b(5), b(5), b(5), b(STRETCH), b(STRETCH * 2)];
        assert_eq!(first_run(&blocks, &[0, 1, 3]), Some(vec![0, 1]));
        assert_eq!(first_run(&blocks, &[2, 3, 4]), Some(vec![2]));
        assert_eq!(first_run(&blocks, &[4]), Some(vec![4]));
        assert_eq!(first_run(&blocks, &[]), None);
    }
}
