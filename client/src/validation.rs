//! Silent native integration checks. All commands go through a disposable
//! loopback server and the same client-side simulation used by the window.
use crate::{
    assets::Assets,
    render::{
        Display,
        gpu::{FORMAT, Gpu, view},
    },
};
use crate::{
    content::{Rules, Spell},
    game::{Game, Mode},
    net::Endpoint,
    terrain::Terrain,
};
use anyhow::{Context, Result, bail, ensure};
use serde_json::json;
use std::time::{Duration, Instant};
#[path = "gallery.rs"]
mod gallery;
pub use gallery::gallery;

struct CameraRig {
    gpu: Gpu,
    display: Display,
    pointer: Option<egui::Pos2>,
}
impl CameraRig {
    fn new(assets: &Assets, r: &Rules, t: &Terrain) -> Result<Self> {
        let gpu = Gpu::new(&Gpu::instance(), None)?;
        let mut display = Display::new(&gpu, assets, FORMAT, r, t)?;
        display.renderer.library.prompt = true;
        Ok(Self {
            gpu,
            display,
            pointer: None,
        })
    }
    fn capture(
        &mut self,
        g: &mut Game,
        r: &Rules,
        t: &Terrain,
        w: u32,
        h: u32,
        path: &str,
    ) -> Result<()> {
        let dst = self.gpu.target("Screenshot", w, h, FORMAT, 1);
        let frame = view(&dst);
        for _ in 0..2 {
            let mut input = egui::RawInput::default();
            if let Some(p) = self
                .pointer
                .or_else(|| g.view.aiming.is_some().then_some(egui::pos2(834., 431.)))
            {
                input.events.push(egui::Event::PointerMoved(p));
                input.focused = true
            } else {
                input.events.push(egui::Event::PointerGone);
            }
            self.display.frame(&self.gpu, &frame, w, h, input, g, r, t);
        }
        self.gpu.capture(&dst, std::path::Path::new(path))?;
        println!("Captured {path}");
        Ok(())
    }
}
pub fn entrance(assets: &Assets, r: &Rules, t: &Terrain) -> Result<()> {
    let mut rig = CameraRig::new(assets, r, t)?;
    let mut g = Game::new(Endpoint::Local(1));
    g.online = true;
    rig.capture(&mut g, r, t, 1280, 720, "tmp/login.png")?;
    g.mode = Mode::Heroes;
    rig.display.ui.entrance.name = "Aelwyn".into();
    rig.capture(&mut g, r, t, 1600, 900, "tmp/selection.png")?;
    rig.display.ui.entrance.class = 1;
    rig.display.ui.entrance.customizing = true;
    rig.capture(&mut g, r, t, 1600, 900, "tmp/customize.png")?;
    rig.display.ui.entrance.style = 1;
    rig.display.ui.entrance.class = 3;
    rig.display.ui.entrance.looks[8] = Some(crate::content::Appearance {
        cut: 12,
        marks: 6,
        hair: 5,
        skin: 3,
        iris: 2,
        ..r.styles.presets[7]
    });
    rig.capture(&mut g, r, t, 2560, 1080, "tmp/customize2.png")?;
    rig.display.ui.entrance.class = 1;
    rig.display.ui.entrance.style = 0;
    rig.display.ui.entrance.customizing = false;
    rig.capture(&mut g, r, t, 1024, 768, "tmp/selection2.png")
}

pub struct Fixture<'a> {
    pub a: Game,
    pub b: Game,
    rules: &'a Rules,
    terrain: &'a Terrain,
    at: Instant,
}
impl<'a> Fixture<'a> {
    pub fn check(&mut self, assets: &Assets, images: bool) -> Result<()> {
        let mut rig = if images {
            Some(CameraRig::new(assets, self.rules, self.terrain)?)
        } else {
            None
        };
        self.login()?;
        self.group()?;
        self.loadout()?;
        if let Some(rig) = &mut rig {
            rig.capture(
                &mut self.a,
                self.rules,
                self.terrain,
                1600,
                900,
                "tmp/town.png",
            )?;
            let print = rig.display.photo(&rig.gpu, "tmp/photos".into())?;
            self.a.select(Some(self.b.snapshot.me.id.clone()));
            rig.capture(
                &mut self.a,
                self.rules,
                self.terrain,
                1280,
                720,
                "tmp/party.png",
            )?;
            let path = print
                .join()
                .map_err(|_| anyhow::anyhow!("Photo failed"))??;
            let image = image::open(&path)?;
            ensure!(image.width() == 1600 && image.height() == 900);
            ensure!(image.to_rgba8().pixels().all(|p| p[3] == 255));
            println!("Captured clean world to {}", path.display());
            rig.capture(
                &mut self.a,
                self.rules,
                self.terrain,
                2560,
                1080,
                "tmp/wide-hud.png",
            )?;
            let print = rig.display.photo(&rig.gpu, "tmp/photos".into())?;
            let wide = print
                .join()
                .map_err(|_| anyhow::anyhow!("Wide photo failed"))??;
            let image = image::open(&wide)?;
            ensure!(image.width() == 2560 && image.height() == 1080 && wide != path);
            // Health and chat are drawn after the world is resolved.
            let ui = image::open("tmp/wide-hud.png")?.to_rgba8();
            let clean = image.to_rgba8();
            let mut changed = 0;
            for (p, q) in clean.pixels().zip(ui.pixels()) {
                if p.0[..3] != q.0[..3] {
                    changed += 1
                }
            }
            ensure!(
                changed > 1000 && changed < clean.len() / 8,
                "Unexpected difference between photo and screen ({changed} pixels)"
            );
            println!("Captured ultrawide world to {}", wide.display());
            let hud = &mut rig.display.ui.hud;
            hud.open(&mut self.a, crate::interface::Panel::Hero);
            hud.open(&mut self.a, crate::interface::Panel::Bags);
            hud.preview = "linen".into();
            rig.capture(
                &mut self.a,
                self.rules,
                self.terrain,
                1600,
                900,
                "tmp/bags.png",
            )?;
            rig.display
                .ui
                .hud
                .open(&mut self.a, crate::interface::Panel::None);
        }
        self.quest(&mut rig)?;
        self.fight()?;
        self.reconnect()
    }
    pub fn new(first: Endpoint, second: Endpoint, rules: &'a Rules, terrain: &'a Terrain) -> Self {
        Self {
            a: Game::new(first),
            b: Game::new(second),
            rules,
            terrain,
            at: Instant::now(),
        }
    }
    pub fn wait(
        &mut self,
        label: &str,
        mut condition: impl FnMut(&mut Game, &mut Game) -> bool,
    ) -> Result<()> {
        let start = Instant::now();
        loop {
            let now = Instant::now();
            let dt = (now - self.at).as_secs_f32();
            self.at = now;
            self.a.update(dt, self.rules, self.terrain);
            self.b.update(dt, self.rules, self.terrain);
            if condition(&mut self.a, &mut self.b) {
                return Ok(());
            }
            if start.elapsed().as_secs() > 14 {
                bail!(
                    "{label} timed out. First player {:?} {} at {:?}, second player {:?} {} at {:?}. Events {:?}",
                    self.a.mode,
                    self.a.error,
                    self.a.driver.pos,
                    self.b.mode,
                    self.b.error,
                    self.b.driver.pos,
                    self.a.notices.back()
                );
            }
            std::thread::sleep(Duration::from_millis(8));
        }
    }
    pub fn login(&mut self) -> Result<()> {
        self.wait("Connect", |a, b| a.online && b.online)?;
        self.a.login("AelwynTest", "local-example-one".into(), true);
        self.b.login("LioraTest", "local-example-two".into(), true);
        self.wait("Account creation", |a, b| {
            a.mode == Mode::Heroes && b.mode == Mode::Heroes
        })?;
        self.a
            .enter("Aelwyn", &crate::actors::Look::hero(0, 0), 0, true, "");
        self.b
            .enter("Liora", &crate::actors::Look::hero(1, 0), 0, true, "");
        self.wait("World entry", |a, b| {
            a.mode == Mode::World && b.mode == Mode::World && a.population == 2 && b.population == 2
        })?;
        println!(
            "Native clients entered Bellhaven on {} and {}.",
            self.a.transport, self.b.transport
        );
        for game in [&self.a, &self.b] {
            let expected = match game.link.endpoint {
                Endpoint::LocalQuic { .. } => "QUIC",
                Endpoint::Local(_) => "WebSocket",
                Endpoint::Public => bail!("Tests require a temporary private realm"),
            };
            ensure!(game.transport == expected);
            for name in ["wax", "lash"] {
                let Some(n) = game.actors.all.get(name) else {
                    bail!("Missing courier {name}")
                };
                ensure!(n.role == crate::game::actors::Role::Npc);
                ensure!(game.snapshot.post.iter().any(|(id, ..)| id == name));
            }
        }
        Ok(())
    }
    pub fn group(&mut self) -> Result<()> {
        self.a
            .send(json!({"t":"invite","id":self.b.snapshot.me.id}));
        self.wait("Invite", |_, b| b.invitation.is_some())?;
        self.b.send(json!({"t":"join","id":self.a.snapshot.me.id}));
        self.wait("Party", |a, b| {
            a.snapshot.party.len() == 2 && b.snapshot.party.len() == 2
        })?;
        self.a.chat("/p North road together?", "world");
        self.wait("Party chat", |_, b| {
            b.notices
                .iter()
                .any(|e| e.text.contains("North road together"))
        })?;
        self.b.chat("/w Aelwyn Meet me at the gate", "world");
        self.wait("Incoming whisper", |a, b| {
            a.last_whisper.as_deref() == Some("Liora")
                && b.notices
                    .iter()
                    .any(|e| e.outgoing && e.contact.as_deref() == Some("Aelwyn"))
        })?;
        self.b.controls.axis.x = -1.;
        self.wait("Strafe", |_, b| b.driver.pos.x < -1.12)?;
        let predicted = self.b.driver.pos;
        self.b.controls.axis.x = 0.;
        self.wait("Stop strafe", |_, b| {
            b.snapshot.me.dx == 0. && b.snapshot.me.seq == b.driver.seq
        })?;
        ensure!(
            predicted.distance(self.b.snapshot.me.pos()) < 0.08,
            "Unexpected correction after stop: {}m",
            predicted.distance(self.b.snapshot.me.pos())
        );
        println!(
            "Stop correction measured {:.3} m.",
            predicted.distance(self.b.snapshot.me.pos())
        );
        self.b.controls.jump = true;
        self.wait("Jump height", |a, b| {
            b.driver.lift > 0.8
                && b.snapshot.me.lift > 0.9
                && a.snapshot
                    .users
                    .get(&b.snapshot.me.id)
                    .is_some_and(|p| p.lift > 0.9)
        })?;
        self.wait("Landing", |_, b| {
            b.driver.lift == 0. && b.snapshot.me.lift == 0.
        })?;
        println!("Server, jumping player and party observer agreed on the jump and landing.");
        if self.b.transport == "QUIC" {
            ensure!(self.b.motion_samples > 0, "No motion datagrams");
        }
        self.a.chat("/r On my way", "world");
        self.wait("Whisper reply", |_, b| {
            b.last_whisper.as_deref() == Some("Aelwyn")
                && b.notices
                    .iter()
                    .any(|e| e.kind == "whisper" && e.text == "On my way")
        })?;
        println!("Two-player party, private whisper and reply, and server movement confirmed.");
        Ok(())
    }
    // Follow the same walk mesh as the player's gold trail. Keep sending
    // real movement packets, including at the turns and as we cross a
    // threshold. Check the last server acknowledgement before talking.
    fn walk_to(&mut self, label: &str, goals: [Option<glam::Vec2>; 2]) -> Result<()> {
        let starts = [self.a.driver.pos, self.b.driver.pos];
        let mut walks = [Vec::new(), Vec::new()];
        for (i, goal) in goals.iter().enumerate() {
            if let Some(to) = goal {
                let mut path =
                    crate::terrain::trails::Trail::walk(&self.terrain.trails, starts[i], *to);
                ensure!(
                    path.last().is_some_and(|p| p.distance(*to) < 1.25),
                    "{label}: no walking route from {:?} to {to:?}",
                    starts[i]
                );
                path.reverse();
                walks[i] = path;
            }
        }
        self.wait(label, |a, b| {
            let mut arrived = true;
            for (g, walk) in [a, b].into_iter().zip(&mut walks) {
                while walk
                    .last()
                    .is_some_and(|p| p.distance_squared(g.driver.pos) < 0.18 * 0.18)
                {
                    walk.pop();
                }
                if let Some(p) = walk.last() {
                    let d = (*p - g.driver.pos).normalize_or_zero();
                    g.driver.face = d.x.atan2(d.y);
                    g.controls.axis = glam::Vec2::Y;
                    arrived = false;
                } else {
                    g.controls.axis = glam::Vec2::ZERO;
                    let me = &g.snapshot.me;
                    arrived &= me.dx == 0. && me.dz == 0. && me.seq == g.driver.seq;
                }
            }
            arrived
        })
    }

    fn loadout(&mut self) -> Result<()> {
        for hero in [&self.a.snapshot.me, &self.b.snapshot.me] {
            // A new hero knows the first lesson of every path of the class,
            // and has the ones of the chosen path on the bar.
            let paths = &self.rules.paths[hero.c];
            let first = |s: &&Spell| s.level <= 1 && s.talent.is_none();
            let mut known: Vec<_> = paths
                .iter()
                .flat_map(|path| path.spells.iter().filter(first).map(|s| s.id))
                .collect();
            known.sort_unstable();
            known.dedup();
            let own = paths[hero.spec].spells.iter().filter(first);
            let ready = own.filter(|s| !s.passive && !s.hidden).all(|s| {
                let key = format!("s:{}", s.id);
                hero.bar.contains(&key)
            });
            ensure!(
                hero.learned == known
                    && ready
                    && hero.bar.iter().all(|key| {
                        let id = key.strip_prefix("s:").and_then(|id| id.parse().ok());
                        key.is_empty() || id.is_some_and(|id| known.contains(&id))
                    }),
                "Unexpected starter spells: {:?} on {:?}",
                hero.learned,
                hero.bar
            );
            ensure!(
                hero.gear.len() == 3
                    && hero.gear["shirt"] == "homespun"
                    && hero.gear["pants"] == "trousers"
                    && hero.gear["feet"] == "shoes",
                "Wrong starter clothing"
            );
            ensure!(
                hero.count(&format!("starter{}", hero.c)) == 1,
                "Missing starter weapon"
            );
        }
        // The first lesson that costs anything comes at the second level.
        for (game, name) in [(&mut self.a, "Aelwyn"), (&mut self.b, "Liora")] {
            game.send(json!({"t":"staff","text":format!("/level {name} 2")}));
        }
        self.wait("Second level", |a, b| {
            a.snapshot.me.level == 2 && b.snapshot.me.level == 2
        })?;
        self.b.send(json!({"t":"bind","slot":5,"action":"i:bread"}));
        self.b
            .send(json!({"t":"bind","slot":6,"action":"i:starter1"}));
        self.wait("Bind item", |_, b| {
            b.snapshot.me.bar[5] == "i:bread" && b.snapshot.me.bar[6] == "i:starter1"
        })?;
        self.b.hotkey(self.rules, 6);
        self.wait("Equip and replicate weapon", |a, b| {
            let equipped =
                |gear: &crate::content::Gear| gear.get("weapon").is_some_and(|id| id == "starter1");
            equipped(&b.snapshot.me.gear)
                && a.snapshot
                    .users
                    .get(&b.snapshot.me.id)
                    .is_some_and(|hero| equipped(&hero.gear))
        })?;
        self.walk_to(
            "Enter the House of Hours",
            [None, Some(self.rules.npc("sable").unwrap().pos())],
        )?;
        ensure!(
            self.terrain.room(self.b.driver.pos) != 0,
            "Sable's class was outside"
        );
        // A new lesson takes its own seat on the bar, and can be moved.
        let step = self.lesson(1, "blinkstep")?;
        let key = format!("s:{step}");
        self.b.send(json!({"t":"learn","npc":"sable","id":step}));
        self.wait("Learn Blinkstep", |_, b| {
            b.snapshot.me.learned.contains(&step) && b.snapshot.me.bar.contains(&key)
        })?;
        self.b.send(json!({"t":"bind","slot":3,"action":key}));
        self.wait("Bind Blinkstep", |_, b| b.snapshot.me.bar[3] == key)?;
        ensure!(
            self.b.snapshot.me.bound_spell(self.rules, 3) == Some(step),
            "The bar lost its spell"
        );
        println!("Starting clothes, item binding, equipped weapon and class training passed.");
        Ok(())
    }
    /// The number of an ability on the path that a hero of this class starts.
    fn lesson(&self, c: usize, key: &str) -> Result<usize> {
        let spells = &self.rules.paths[c][0].spells;
        let found = spells.iter().find(|s| s.key == key);
        Ok(found.with_context(|| format!("No ability {key}"))?.id)
    }
    fn quest(&mut self, rig: &mut Option<CameraRig>) -> Result<()> {
        self.walk_to(
            "Move to Orrin",
            [Some(self.rules.npc("orrin").unwrap().pos()), None],
        )?;
        self.wait("Orrin proximity", |a, _| {
            a.near().is_some_and(|n| n.id == "orrin")
        })?;
        if let Some(rig) = rig {
            rig.display.ui.hud.interact(&mut self.a, None);
            rig.capture(
                &mut self.a,
                self.rules,
                self.terrain,
                1280,
                720,
                "tmp/orrin.png",
            )?;
            rig.display
                .ui
                .hud
                .open(&mut self.a, crate::interface::Panel::None);
        }
        self.a.send(json!({"t":"talk","npc":"orrin"}));
        self.a.send(json!({"t":"accept","npc":"orrin","id":"toll"}));
        self.wait("Accept", |a, _| a.snapshot.me.active.contains_key("toll"))?;
        let auden = self.rules.npc("auden").unwrap().pos();
        let ida = self.rules.npc("ida").unwrap().pos();
        self.walk_to(
            "Enter Sunwatch Hall and meet the hunt captain",
            [Some(auden), Some(ida)],
        )?;
        ensure!(
            self.terrain.room(self.a.driver.pos) != 0,
            "Auden's class was outside"
        );
        let chain = self.lesson(0, "chainofoaths")?;
        let key = format!("s:{chain}");
        self.a.send(json!({"t":"learn","npc":"auden","id":chain}));
        self.a.send(json!({"t":"bind","slot":2,"action":key}));
        self.wait("Train and bind Chain of Oaths", |a, _| {
            a.snapshot.me.bar[2] == key
        })?;
        self.walk_to("Leave Sunwatch Hall", [Some(ida), None])?;
        self.a.send(json!({"t":"talk","npc":"ida"}));
        self.a.send(json!({"t":"turnin","npc":"ida","id":"toll"}));
        self.a.send(json!({"t":"accept","npc":"ida","id":"wood"}));
        self.a.send(json!({"t":"use","id":"grips"}));

        self.wait("Quest reward", |a, _| {
            a.snapshot.me.gear.contains_key("hands") && a.snapshot.me.active.contains_key("wood")
        })?;
        println!("Quest chain and equipping a reward passed.");
        Ok(())
    }
    // The test camera faces north. Walk the two clients independently since
    // the wolf can die on either side of the road, or well outside loot range.
    fn approach_target(&mut self, label: &str, distance: f32) -> Result<()> {
        self.wait(label, |a, b| {
            let mut arrived = true;
            for g in [a, b] {
                let Some(target) = g.selected() else {
                    return false;
                };
                let delta = target.pos - g.driver.pos;
                if delta.length() > distance {
                    g.driver.face = delta.x.atan2(delta.y);
                    g.controls.axis = glam::Vec2::Y;
                    arrived = false;
                } else {
                    g.controls.axis = glam::Vec2::ZERO;
                    let me = &g.snapshot.me;
                    arrived &= me.dx == 0. && me.dz == 0. && g.driver.seq == me.seq;
                }
            }
            arrived
        })
    }
    pub fn fight(&mut self) -> Result<()> {
        self.walk_to(
            "Through the Wolf Gate",
            [Some(glam::vec2(4., -76.)), Some(glam::vec2(5., -76.))],
        )?;
        self.a.tab(false, self.rules);
        self.b.select(self.a.view.target.clone());
        self.approach_target("Approach the wolf for Chain of Oaths", 12.)?;
        // A slow spell shows the same bar to the caster and to the party.
        self.b.hotkey(self.rules, 0);
        self.wait("Shared cast bar", |a, b| {
            let own = b.snapshot.me.casting.map(|c| c.0);
            let seen = a.snapshot.users.get(&b.snapshot.me.id);
            own.is_some() && seen.and_then(|p| p.casting).map(|c| c.0) == own
        })?;
        self.a.hotkey(self.rules, 2);
        self.a.controls.repeat = Some(0);
        self.b.controls.repeat = Some(0);
        self.wait("Shared kill", |a, b| {
            a.snapshot.me.kills >= 1 && b.snapshot.me.kills >= 1
        })?;
        self.a.controls.repeat = None;
        self.b.controls.repeat = None;
        ensure!(self.a.snapshot.me.active["wood"][0] >= 1);
        self.approach_target("Walk to the fallen wolf", 3.2)?;
        let id = self.a.view.target.clone().expect("target");
        let mut hud = crate::interface::hud::Hud::default();
        for (index, player) in [&mut self.a, &mut self.b].into_iter().enumerate() {
            ensure!(
                player.snapshot.me.loot.contains_key(&id),
                "No personal loot"
            );
            ensure!(player.snapshot.me.count("fang") == 0, "Automatic looting");
            let by_key = index == 0;
            hud.interact(player, (!by_key).then(|| id.clone()));
        }
        self.wait("Collect each share", |a, b| {
            a.snapshot.me.count("fang") > 0 && b.snapshot.me.count("fang") > 0
        })?;
        ensure!(self.a.pickups.iter().any(|(id, _, _)| id == "fang"));
        println!("Training, combat, party credit and independent corpse looting passed.");
        Ok(())
    }
    pub fn reconnect(&mut self) -> Result<()> {
        self.b.reconnect();
        self.wait("Reconnect", |a, b| {
            a.snapshot.party.is_empty()
                && b.online
                && b.mode == Mode::World
                && !b.busy
                && b.snapshot.party.is_empty()
                && b.snapshot.me.kills >= 1
        })?;
        let step = self.lesson(1, "blinkstep")?;
        ensure!(
            self.b.snapshot.me.bar[5] == "i:bread"
                && self.b.snapshot.me.bar[6] == "i:starter1"
                && self.b.snapshot.me.bar[3] == format!("s:{step}")
                && self.b.snapshot.me.learned.contains(&step)
                && self.b.snapshot.me.gear["weapon"] == "starter1",
            "Missing loadout after reconnect"
        );
        println!("Authenticated reconnect, saved shortcuts, gear and group cleanup passed.");
        Ok(())
    }
}
