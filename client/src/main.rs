#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]
mod actors;
mod assets;
mod audio;
mod content;
mod game;
mod interface;
mod net;
mod options;
mod platform;
mod render;
mod terrain;
mod validation;

use anyhow::{Context, bail};
use net::Endpoint;
fn main() -> anyhow::Result<()> {
    let args = std::env::args().skip(1).collect::<Vec<_>>();
    let result = start(&args);
    // A block that turned out to be damaged has just been thrown away. The
    // next process misses it and fetches it again.
    if result.is_err()
        && !args.iter().any(|a| a == "--verify-package")
        && !assets::content()?.complete()
    {
        return again(&args);
    }
    result
}
fn again(args: &[String]) -> anyhow::Result<()> {
    let mut game = std::process::Command::new(std::env::current_exe()?)
        .args(args)
        .spawn()?;
    if args.iter().any(|a| a == "--window-check") {
        anyhow::ensure!(game.wait()?.success(), "The game did not start");
    }
    Ok(())
}
/// Fetch the missing art in a window of its own, then start again. Every
/// process can only have one event loop.
fn prepare(content: everchime_update::content::Content, args: &[String]) -> anyhow::Result<()> {
    let headless = |a: &String| {
        a.starts_with("--test-")
            || matches!(a.as_str(), "--gallery" | "--audit-sound" | "--watch-parent")
    };
    if args.iter().any(headless) {
        bail!("The game's art is missing. Everchime.data belongs beside Everchime.exe")
    }
    let hidden = args.iter().any(|a| a == "--window-check");
    if platform::loader::run(content, hidden)? {
        again(args)?;
    }
    Ok(())
}
fn start(args: &[String]) -> anyhow::Result<()> {
    let flag = |name: &str| args.iter().any(|v| v == name);
    let value = |name: &str| {
        args.iter()
            .position(|v| v == name)
            .and_then(|i| args.get(i + 1))
    };
    let local = |http: u16| -> anyhow::Result<Endpoint> {
        if let Some(port) = value("--quic-port") {
            Ok(Endpoint::LocalQuic {
                port: port.parse()?,
                certificate: value("--quic-cert")
                    .context("Missing local certificate")?
                    .clone(),
            })
        } else {
            Ok(Endpoint::Local(http))
        }
    };
    if flag("--version") {
        println!("Everchime {}", net::VERSION);
        return Ok(());
    }
    if flag("--licenses") {
        println!("{}", include_str!("../assets/licenses/THIRD-PARTY.txt"));
        return Ok(());
    }
    let test = flag("--window-check") || flag("--test-realm") || flag("--test-entrance");
    if flag("--watch-parent") {
        std::thread::spawn(|| {
            let _ = std::io::copy(&mut std::io::stdin().lock(), &mut std::io::sink());
            std::process::exit(0);
        });
        if flag("--launcher-probe") && std::env::var_os("EVERCHIME_TEST_SILENT").is_some() {
            loop {
                std::thread::park()
            }
        }
    }
    let mut content = assets::content()?;
    if flag("--fetch-content") {
        // The game that is being replaced reads this. See Staged::prepare.
        let mut shown = u64::MAX;
        let result = content.fetch(&mut |done, total| {
            if done >> 18 != shown || done == total {
                shown = done >> 18;
                println!("{done} {total}");
            }
        });
        if let Err(e) = result {
            println!("{e}");
            std::process::exit(1);
        }
        return Ok(());
    }
    if flag("--verify-package")
        && value("--verify-package").map(String::as_str) != Some(net::VERSION)
    {
        bail!("Unexpected package version")
    }
    if !content.complete() {
        // Games up to 0.11.0 try the program before it has any art. The art
        // follows as soon as they start it.
        if flag("--verify-package") {
            println!("The program is sound. Its art still has to be fetched.");
            return Ok(());
        }
        return prepare(content, args);
    }
    if flag("--verify-package") {
        content.verify()?;
    }
    let assets = assets::Assets::new(content)?;
    if flag("--audit-sound") {
        return audio::audit(&assets);
    }
    let rules = content::Rules::read(&assets)?;
    let t = terrain::Terrain::load(&assets, &rules)?;
    if flag("--verify-package") {
        anyhow::ensure!(
            !t.cells.is_empty()
                && rules.classes.len() == 5
                && assets.names().filter(|n| n.starts_with("mesh/")).count() > 100,
            "Missing packaged content"
        );
        return Ok(());
    }
    if flag("--gallery") {
        return validation::gallery(&assets, &rules, &t, flag("--bench"));
    }
    if flag("--test-realm") {
        let port = value("--test-realm")
            .context("Missing test realm port")?
            .parse::<u16>()?;
        let first = local(port)?;
        let second = if flag("--mixed") {
            Endpoint::Local(port)
        } else {
            first.clone()
        };
        return validation::Fixture::new(first, second, &rules, &t)
            .check(&assets, flag("--capture"));
    }
    if flag("--test-entrance") {
        return validation::entrance(&assets, &rules, &t);
    }
    let endpoint = if flag("--local") {
        let port = value("--local")
            .context("Missing local port")?
            .parse::<u16>()?;
        if port == 0 {
            bail!("Specify a nonzero port.")
        }
        local(port)?
    } else if test {
        Endpoint::Local(1)
    } else {
        Endpoint::Public
    };
    platform::run(assets, rules, t, endpoint, flag("--window-check"))
}
