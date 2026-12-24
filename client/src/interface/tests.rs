//! Run the real UI and server without an OS window or audio device.
use super::{Desktop, Panel};
use crate::{
    assets::Assets,
    content::Rules,
    game::{Game, Mode},
    net::Endpoint,
    render::camera::Camera,
    terrain::Terrain,
};
use bytemuck::Zeroable;
use egui::{Event, Key, Modifiers, PointerButton, RawInput, pos2};
use serde_json::json;
use std::io::{BufRead, BufReader};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

/// The canvas of a display of 1600 by 900.
const SCREEN: egui::Rect = egui::Rect {
    min: pos2(0., 0.),
    max: pos2(1600., 900.),
};

struct Server(Child);
impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.0.stdin.take();
        if self.0.try_wait().ok().flatten().is_none() {
            let _ = self.0.kill();
        }
        let _ = self.0.wait();
    }
}

struct Play {
    clock: f64,
    ui: Desktop,
    game: Game,
    r: Rules,
    t: Terrain,
    port: u16,
    peer: Option<Game>,
    _server: Server,
}
impl Play {
    fn start() -> Self {
        Self::launch(false)
    }
    /// A realm in which everyone may use the commands of a game master.
    fn launch(everyone: bool) -> Self {
        let mut server=Server(Command::new("node")
            .current_dir(concat!(env!("CARGO_MANIFEST_DIR"),"/.."))
            .env("EVERCHIME_STAFF", if everyone { "everyone" } else { "" })
            .args(["--input-type=module","-e",
              "import {createInterface} from 'node:readline';import {startServer} from './server/index.mjs';import {Realm} from './server/simulation/realm.mjs';let realm;const cast=Realm.prototype.broadcast;Realm.prototype.broadcast=function(...a){realm=this;return cast.apply(this,a)};const s=startServer({host:'127.0.0.1',port:0,database:':memory:'});createInterface({input:process.stdin}).on('line',line=>{const {name,...patch}=JSON.parse(line);Object.assign([...realm.players.values()].find(p=>p.name===name),patch)}).on('close',s.stop)"])
            .stdin(Stdio::piped()).stdout(Stdio::piped()).spawn().expect("Launch a test realm"));
        let mut hello = String::new();
        BufReader::new(server.0.stdout.take().unwrap())
            .read_line(&mut hello)
            .unwrap();
        let port = hello
            .rsplit(':')
            .next()
            .unwrap()
            .trim()
            .parse::<u16>()
            .unwrap();
        let assets = Assets::bundled().unwrap();
        let rules = Rules::read(&assets).unwrap();
        let t = Terrain::load(&assets, &rules).unwrap();
        let game = Game::new(Endpoint::Local(port));
        let ui = Desktop::new(&assets).unwrap();
        Self {
            clock: 0.,
            ui,
            game,
            r: rules,
            t,
            port,
            peer: None,
            _server: server,
        }
    }
    fn frame(&mut self, events: Vec<Event>) {
        self.game.update(1. / 60., &self.r, &self.t);
        if let Some(peer) = &mut self.peer {
            peer.update(1. / 60., &self.r, &self.t);
        }
        self.clock += 1. / 60.;
        let input = RawInput {
            events,
            focused: true,
            time: Some(self.clock),
            ..Default::default()
        };
        super::skin::SEEN.take();
        let mut camera = Camera::zeroed();
        let pos = self.game.driver.pos;
        let floor = self.t.sample(pos, true);
        camera.eye = glam::vec4(pos.x, floor + 5., pos.y + 5., 1.);
        camera.forward = glam::vec4(0., -0.5, -1., 1.);
        camera.right = glam::Vec4::X;
        camera.up = glam::Vec4::Y;
        let _ = self.ui.draw(
            input,
            1600,
            900,
            &mut self.game,
            &self.r,
            &self.t,
            Some(camera),
        );
    }
    fn until(&mut self, f: impl Fn(&Game) -> bool) {
        let start = Instant::now();
        while !f(&self.game) {
            assert!(
                start.elapsed() < Duration::from_secs(8),
                "timeout in {:?}, {} {:?}",
                self.game.mode,
                self.game.error,
                self.game.notices.back()
            );
            self.frame(vec![]);
            std::thread::sleep(Duration::from_millis(9));
        }
        self.frame(vec![]);
    }
    fn wait_peer(&mut self, f: impl Fn(&Game) -> bool) {
        let start = Instant::now();
        while !f(self.peer.as_ref().unwrap()) {
            let peer = self.peer.as_ref().unwrap();
            assert!(
                start.elapsed() < Duration::from_secs(8),
                "timeout waiting for peer in {:?}, {} {:?}",
                peer.mode,
                peer.error,
                peer.notices.back()
            );
            self.frame(vec![]);
            std::thread::sleep(Duration::from_millis(9));
        }
        self.frame(vec![]);
    }
    /// Where a caption or an item was drawn last, on top of the others.
    fn spot(&mut self, name: &str) -> (f32, f32) {
        self.frame(vec![]);
        super::skin::SEEN.with_borrow(|seen| {
            let place = seen.iter().rev().find(|(text, _)| text == name);
            let c = place
                .unwrap_or_else(|| {
                    let all: Vec<_> = seen.iter().map(|(text, _)| text).collect();
                    panic!("{name} is not on the screen: {all:?}")
                })
                .1
                .center();
            (c.x, c.y)
        })
    }
    fn tap(&mut self, name: &str) {
        let (x, y) = self.spot(name);
        self.click(x, y)
    }
    /// The first of several captions that say the same: the leftmost column, the top.
    fn first(&mut self, name: &str) {
        self.frame(vec![]);
        let at = super::skin::SEEN.with_borrow(|seen| {
            let all = seen.iter().filter(|(text, _)| text == name);
            let first = all.map(|(_, r)| r.center());
            first.min_by_key(|c| (c.x as i32 / 40, c.y as i32))
        });
        let at = at.unwrap_or_else(|| panic!("no entry {name}"));
        self.click(at.x, at.y)
    }
    /// The control with this name that stands on the line of a caption.
    fn beside(&mut self, caption: &str, name: &str) -> (f32, f32) {
        let (x, y) = self.spot(caption);
        super::skin::SEEN.with_borrow(|seen| {
            let all = seen.iter().filter(|(text, _)| text == name);
            let near = all.map(|(_, r)| r.center());
            let near = near.filter(|p| p.x > x && (p.y - y).abs() < 26.);
            let first = near.min_by(|a, b| a.x.total_cmp(&b.x));
            let p = first.unwrap_or_else(|| panic!("no {name} beside {caption}"));
            (p.x, p.y)
        })
    }
    /// The middle of the frame of the hero, the target or the first companion.
    fn portrait(&self, i: usize) -> (f32, f32) {
        let r = super::layout::frames(SCREEN, &self.game.options)[i];
        (r.left() + 120., r.top() + 26.)
    }
    /// The middle of a key.
    fn key(&self, slot: usize) -> (f32, f32) {
        let c = super::bindings::Bars::of(SCREEN, &self.game, &self.r, false).key(slot).center();
        (c.x, c.y)
    }
    fn item(&mut self, id: &str) -> (f32, f32) {
        let name = format!("item {}", self.r.items[id].name);
        self.spot(&name)
    }
    /// Change a hero in the realm itself.
    fn grant(&mut self, patch: serde_json::Value) {
        use std::io::Write;
        let pipe = self._server.0.stdin.as_mut().unwrap();
        writeln!(pipe, "{patch}").unwrap();
    }
    fn text(&mut self, text: &str) {
        self.frame(vec![Event::Text(text.into())]);
    }
    fn click(&mut self, x: f32, y: f32) {
        self.pointer(x, y, PointerButton::Primary)
    }
    fn pointer(&mut self, x: f32, y: f32, button: PointerButton) {
        let pos = pos2(x, y);
        self.frame(vec![Event::PointerMoved(pos)]);
        for pressed in [true, false] {
            self.frame(vec![Event::PointerButton {
                pos,
                button,
                pressed,
                modifiers: Modifiers::default(),
            }]);
        }
        self.frame(vec![]);
    }
    fn drag(&mut self, from: (f32, f32), to: (f32, f32)) {
        self.slide(from, to, true)
    }
    fn slide(&mut self, from: (f32, f32), to: (f32, f32), binding: bool) {
        let a = pos2(from.0, from.1);
        let b = pos2(to.0, to.1);
        let button = |pos, pressed| Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::default(),
        };
        self.frame(vec![Event::PointerMoved(a)]);
        self.frame(vec![button(a, true)]);
        self.frame(vec![Event::PointerMoved(a.lerp(b, 0.3))]);
        self.frame(vec![Event::PointerMoved(b)]);
        assert_eq!(self.ui.hud.drag_binding.is_some(), binding);
        assert!(!self.ui.hud.drag_world);
        self.frame(vec![button(b, false)]);
        assert!(self.ui.hud.drag_binding.is_none());
        self.frame(vec![]);
    }
    // Drive the real WASD bindings along the route drawn on the map.
    fn follow(&mut self, to: glam::Vec2) {
        let path = crate::terrain::trails::Trail::walk(&self.t.trails, self.game.driver.pos, to);
        assert!(path.last().is_some_and(|p| p.distance(to) < 1.1));
        // Look north, so that every key runs along one axis of the map.
        self.game.driver.face = std::f32::consts::PI;
        self.game.view.yaw = 0.;
        let keys = [Key::W, Key::D, Key::S, Key::A];
        let mut held = [false; 4];
        let mut index = 0;
        for _ in 0..path.len() * 34 + 60 {
            let at = self.game.driver.pos;
            while path.get(index).is_some_and(|p| p.distance(at) < 0.17) {
                index += 1;
            }
            let delta = path.get(index).copied().unwrap_or(at) - at;
            let unit = delta.normalize_or_zero();
            let desired = [unit.y < -0.37, unit.x > 0.37, unit.y > 0.37, unit.x < -0.37];
            let mut events = vec![];
            for (i, key) in keys.into_iter().enumerate() {
                if held[i] != desired[i] {
                    held[i] = desired[i];
                    events.push(Event::Key {
                        key,
                        physical_key: Some(key),
                        pressed: held[i],
                        repeat: false,
                        modifiers: Modifiers::default(),
                    });
                }
            }
            self.frame(events);
            std::thread::sleep(Duration::from_millis(16));
            if index == path.len() {
                break;
            }
        }
        assert_eq!(
            index,
            path.len(),
            "Stuck at {:?} on walk to {to:?}",
            self.game.driver.pos
        );
        self.until(|g| {
            g.snapshot.me.dx == 0. && g.snapshot.me.dz == 0. && g.snapshot.me.seq == g.driver.seq
        });
        assert!(self.game.snapshot.me.pos().distance(to) < 1.4);
    }
    fn walk(&mut self, key: Key, arrived: impl Fn(&Game) -> bool) {
        let input = |pressed| Event::Key {
            key,
            physical_key: Some(key),
            pressed,
            repeat: false,
            modifiers: Modifiers::default(),
        };
        self.frame(vec![input(true)]);
        for _ in 0..360 {
            if arrived(&self.game) {
                break;
            }
            self.frame(vec![]);
            std::thread::sleep(Duration::from_millis(17));
        }
        self.frame(vec![input(false)]);
        self.until(|g| {
            g.snapshot.me.dx == 0. && g.snapshot.me.dz == 0. && g.snapshot.me.seq == g.driver.seq
        });
        assert!(arrived(&self.game));
    }
    fn press(&mut self, key: Key) {
        for pressed in [true, false] {
            self.frame(vec![Event::Key {
                key,
                physical_key: Some(key),
                pressed,
                repeat: false,
                modifiers: Modifiers::default(),
            }]);
        }
    }
}


#[test]
fn first_session_through_native_interface() {
    let mut p = Play::start();
    p.until(|g| g.online);
    p.tap("Create an account");
    let (x, y) = p.spot("Account name");
    p.click(x, y + 34.);
    p.text("LocalTester");
    assert_eq!(p.ui.entrance.username, "LocalTester");
    let (x, y) = p.spot("Password");
    p.click(x, y + 34.);
    p.text("local-fixture-123");
    p.tap("Create account");
    p.until(|g| g.mode == Mode::Heroes);
    p.tap("Weaver");
    p.tap("Cinderheart");
    assert_eq!(p.ui.entrance.spec, 1);
    p.tap("build 1");
    p.tap("Customize");
    assert!(p.ui.entrance.customizing);
    let next = p.beside("Hairstyle", "›");
    p.click(next.0, next.1);
    p.tap("Hair colour 0");
    p.tap("Eyes 10");
    p.tap("Full outfit");
    assert!(p.ui.entrance.full);
    let design = p.ui.entrance.looks[1 + 5].unwrap();
    assert_eq!((design.cut, design.hair, design.iris), (6, 0, 10));
    let (x, y) = p.spot("Enter world");
    p.click(x - 300., y);
    p.text("Ivory");
    assert_eq!(p.ui.entrance.name, "Ivory");
    p.tap("Enter world");
    p.until(|g| g.mode == Mode::World);
    assert_eq!(p.game.snapshot.me.name, "Ivory");
    assert_eq!(p.game.snapshot.me.spec, 1);
    assert_eq!(p.game.snapshot.me.path(&p.r).name, "Cinderheart");
    assert_eq!(p.game.snapshot.me.c, 1);
    assert_eq!(p.game.snapshot.me.style, 1);
    assert_eq!(p.game.snapshot.me.look().appearance, Some(design));
    p.press(Key::F10);
    assert!(p.ui.hud.hidden);
    p.press(Key::F12);
    assert!(std::mem::take(&mut p.ui.hud.photograph));
    assert!(p.ui.hud.hidden);
    p.press(Key::Escape);
    assert!(!p.ui.hud.hidden);
    assert_eq!(p.ui.hud.panel, Panel::None);
    p.press(Key::F10);
    p.press(Key::I);
    assert_eq!(p.ui.hud.panel, Panel::Guide);
    assert!(!p.ui.hud.hidden);
    let (x, y) = p.spot("For my class");
    p.click(x - 200., y);
    p.text("Order of the Rose");
    assert_eq!(p.ui.hud.guide.selected, "rosenchest");
    p.press(Key::B);
    assert_eq!(p.ui.hud.panel, Panel::Guide);
    assert!(!p.ui.hud.bag);
    p.tap("Try on");
    assert_eq!(p.ui.hud.guide.tab, 2);
    p.tap("Show the entire set");
    assert!(p.ui.hud.guide.entire);
    assert!(!p.game.snapshot.me.gear.contains_key("chest"));
    p.tap("Sources");
    p.tap("Craft");
    assert_eq!(p.ui.hud.panel, Panel::Trades);
    assert_eq!(p.ui.hud.item, "rosenchest");
    p.press(Key::Escape);
    p.press(Key::Num1);
    p.press(Key::T);
    assert_eq!(p.game.view.target, None);
    assert!(!p.game.view.auto);
    p.press(Key::P);
    assert_eq!(p.ui.hud.panel, Panel::Book);
    assert_eq!(p.game.snapshot.me.learned, [0, 12, 13]);
    let bar = &p.game.snapshot.me.bar;
    assert_eq!((bar.len(), &bar[0], &bar[1], &bar[10]), (48, &"s:12".into(), &"s:13".into(), &"s:0".into()));
    assert_eq!(bar.iter().filter(|key| !key.is_empty()).count(), 3);
    p.tap("Pyre");
    assert_eq!(p.game.view.pin, Some(p.r.npc("sable").unwrap().pos()));
    assert_eq!(p.ui.hud.panel, Panel::None);
    p.follow(p.r.npc("sable").unwrap().pos());
    assert_eq!(p.t.room(p.game.driver.pos), p.r.npc("sable").unwrap().room);
    p.press(Key::F);
    assert_eq!(p.ui.hud.npc, "sable");
    // Nothing is for sale at level one. At level five seven lessons are.
    p.grant(json!({"name":"Ivory","level":5,"coins":200}));
    p.until(|g| g.snapshot.me.level == 5 && g.snapshot.me.coins == 200);
    p.tap("Learn");
    p.until(|g| g.snapshot.me.learned.len() == 4);
    assert_eq!(p.game.snapshot.me.coins, 180);
    p.tap("Learn all  ·  84 copper");
    p.until(|g| g.snapshot.me.learned.len() == 10);
    assert_eq!(p.game.snapshot.me.coins, 96);
    // Every lesson took the key its path has in mind for it.
    let bar = &p.game.snapshot.me.bar;
    assert_eq!((&bar[2], &bar[5], &bar[14]), (&"s:14".into(), &"s:16".into(), &"s:4".into()));
    p.press(Key::P);
    let from = p.spot("Scorched Earth");
    let to = p.key(7);
    p.drag(from, to);
    p.until(|g| g.snapshot.me.bar[7] == "s:16");
    let from = p.spot("Pyre");
    let to = p.key(20);
    p.drag(from, to);
    p.until(|g| g.snapshot.me.bar[20] == "s:14");
    p.press(Key::N);
    assert_eq!(p.ui.hud.page, 1);
    p.tap("Riftbreaker");
    p.until(|g| g.snapshot.me.spec == 0);
    assert_eq!(p.game.snapshot.me.path(&p.r).name, "Riftbreaker");
    assert_ne!(p.game.snapshot.me.bar[7], "s:16");
    // Each path finds its own bars back.
    p.tap("Cinderheart");
    p.until(|g| g.snapshot.me.spec == 1);
    assert_eq!(p.game.snapshot.me.bar[7], "s:16");
    p.press(Key::Escape);
    let (from, to) = (p.key(7), p.key(9));
    p.drag(from, to);
    p.until(|g| g.snapshot.me.bar[9] == "s:16" && g.snapshot.me.bar[7].is_empty());
    p.pointer(to.0, to.1, PointerButton::Secondary);
    p.until(|g| g.snapshot.me.bar[9].is_empty());
    p.press(Key::B);
    // The bag floats in its corner. No window opens and the hero walks on.
    assert!(p.ui.hud.bag);
    assert_eq!(p.ui.hud.panel, Panel::None);
    let from = p.item("bread");
    let to = p.key(9);
    p.drag(from, to);
    p.until(|g| g.snapshot.me.bar[9] == "i:bread");
    assert_eq!(p.game.snapshot.me.count("bread"), 2);
    let linen = p.item("linen");
    p.click(linen.0, linen.1);
    assert_eq!(p.ui.hud.panel, Panel::Hero);
    assert_eq!(p.ui.hud.preview, "linen");
    assert_eq!(p.game.snapshot.me.gear["shirt"], "homespun");
    assert!(!p.game.snapshot.me.gear.contains_key("weapon"));
    p.pointer(linen.0, linen.1, PointerButton::Secondary);
    p.until(|g| {
        g.snapshot
            .me
            .gear
            .get("shirt")
            .is_some_and(|s| s == "linen")
    });
    p.press(Key::Escape);
    assert_eq!(p.ui.hud.panel, Panel::None);
    assert!(!p.ui.hud.bag);
    // Walk into the Tin Cup through the real door, sign the guest book,
    // find the inn on the bar and return after walking out.
    p.follow(p.r.npc("min").unwrap().pos());
    p.press(Key::F);
    assert_eq!(p.ui.hud.npc, "min");
    p.tap("Set home");
    p.until(|g| g.snapshot.me.lodging == "min");
    p.tap("Inn mirror");
    assert_eq!(p.ui.hud.panel, Panel::Mirror);
    p.press(Key::Escape);
    let stone = p.key(crate::game::actions::HEARTH);
    p.pointer(stone.0, stone.1, PointerButton::Secondary);
    assert_eq!(p.game.view.pin, Some(p.r.npc("min").unwrap().pos()));
    p.follow(glam::vec2(-3., 3.));
    p.press(Key::H);
    p.until(|g| g.snapshot.me.home > 0. && g.driver.pos.x < -11.);
    p.follow(glam::vec2(0., -7.81));
    p.press(Key::F1);
    let me = p.game.view.target.clone();
    p.press(Key::Num6);
    assert_eq!(p.game.view.aiming, Some(16));
    p.pointer(800., 450., PointerButton::Secondary);
    assert!(p.game.view.aiming.is_none());
    assert_eq!(p.game.view.target, me);
    p.press(Key::Num6);
    p.press(Key::Escape);
    assert_eq!(p.game.view.target, me);
    assert!(p.game.view.aiming.is_none());
    p.press(Key::Num6);
    assert!(p.game.view.reticle.is_some_and(|q| q.valid));
    p.click(800., 450.);
    p.until(|g| g.snapshot.me.cd[16] > 0.);
    assert_eq!(p.game.view.target, me);
    assert!(p.game.view.aiming.is_none());
    p.until(|g| g.snapshot.me.gcd <= 0.);
    // Exact recovery boundaries are simulated on the local copy. The final
    // action still has to be processed by the real authoritative realm.
    p.game.elapsed = 0.;
    p.game.snapshot.me.gcd = 0.28;
    p.game.spell(&p.r, 4, false);
    assert_eq!(p.game.queued_spell(), None);
    p.game.snapshot.me.gcd = 0.14;
    p.game.spell(&p.r, 4, false);
    assert_eq!(p.game.queued_spell(), Some(4));
    p.game.select(None);
    assert_eq!(p.game.queued_spell(), None);
    p.game.select(me.clone());
    p.game.spell(&p.r, 4, false);
    assert_eq!(p.game.queued_spell(), Some(4));
    p.game.snapshot.me.gcd = 0.;
    p.until(|g| g.snapshot.me.cd[4] > 0.);
    assert_eq!(p.game.queued_spell(), None);
    p.press(Key::Enter);
    p.text("Hi Bellhaven");
    p.press(Key::Enter);
    p.until(|g| {
        g.notices
            .iter()
            .any(|row| row.text.contains("Hi Bellhaven"))
    });
    p.press(Key::M);
    assert_eq!(p.ui.hud.panel, Panel::Map);
    assert!(p.game.options.show_trail);
    assert!(p.ui.hud.town_map);
    p.tap("Schools");
    assert_eq!(p.ui.hud.town_tab, 1);
    p.tap("Weaver");
    assert_eq!(p.game.view.pin, Some(p.r.npc("sable").unwrap().pos()));
    p.tap("Show the way");
    assert!(!p.game.options.show_trail);
    assert!(p.ui.hud.trail.points().is_empty());
    p.tap("Show the way");
    assert!(p.game.options.show_trail);
    p.click(701., 424.);
    assert!(p.game.view.pin.is_some());
    p.pointer(701., 424., PointerButton::Secondary);
    assert!(p.game.view.pin.is_none());
    p.tap("The Chimevale");
    assert!(!p.ui.hud.town_map);
    p.press(Key::Escape);
    assert_eq!(p.ui.hud.panel, Panel::None);
    assert_eq!(p.game.view.target, me);
    p.press(Key::K);
    assert_eq!(p.ui.hud.panel, Panel::Trades);
    assert_eq!(p.ui.hud.item, "rosenchest");
    // Back to the first recipe of the trade.
    p.first("Smithing");
    assert_eq!(p.ui.hud.info, "Smithing");
    assert_eq!(p.ui.hud.offset, 0);
    // The pin consumes bronze. Its ingredient points back to the first
    // smithing recipe, which in turn points to a real seam on the map.
    p.tap("part ingot");
    assert_eq!(p.ui.hud.item, "ingot");
    p.tap("part ore");
    assert_eq!(p.ui.hud.panel, Panel::Map);
    let seam = p.game.view.pin.unwrap();
    assert!(p.r.nodes.iter().any(|n| n.kind == "ore" && n.pos() == seam));
    assert_eq!(p.ui.hud.zoom, 3.2);
    p.press(Key::Escape);
    // Follow a complete guild route from the trades header to a product,
    // a locked reward, the matching tool recipe and its buyer.
    p.press(Key::K);
    p.tap("Guild orders");
    assert_eq!(p.ui.hud.panel, Panel::Guild);
    assert_eq!(p.ui.hud.info, "weathercock");
    p.tap("Collection");
    assert_eq!(p.ui.hud.page, 1);
    let locked = p.r.guilds.iter().find(|o| o.product == "musicbox");
    let trade = locked.unwrap().trade.clone();
    p.tap(&trade);
    assert_eq!(p.ui.hud.page, 0);
    assert_eq!(p.ui.hud.info, "musicbox");
    p.first("View recipe");
    assert_eq!(p.ui.hud.panel, Panel::Trades);
    assert_eq!(p.ui.hud.item, "bobber");
    assert_eq!(p.ui.hud.info, "Woodworking");
    p.press(Key::U);
    assert_eq!(p.ui.hud.info, "musicbox");
    p.tap("Locate buyer");
    assert_eq!(p.ui.hud.panel, Panel::Map);
    assert_eq!(p.game.view.pin.unwrap(), p.r.npc("nettle").unwrap().pos());
    p.game.view.pin = None;
    p.press(Key::Escape);
    // Relative look should neither clear the target nor fire a click, even
    // when the OS cursor did not travel at all while grabbed.
    for button in [PointerButton::Primary, PointerButton::Secondary] {
        let pos = pos2(716., 480.);
        p.frame(vec![
            Event::PointerMoved(pos),
            Event::PointerButton {
                pos,
                button,
                pressed: true,
                modifiers: Modifiers::default(),
            },
        ]);
        assert!(p.ui.hud.drag_world);
        let before = p.game.view.yaw;
        let facing = p.game.driver.face;
        p.ui.hud.orbit(&mut p.game, 23., 12.);
        // The right button steers the hero, the left one looks around.
        p.frame(vec![]);
        let steered = button == PointerButton::Secondary;
        assert_eq!(p.game.controls.steer, steered);
        p.frame(vec![]);
        assert_eq!(p.game.driver.face != facing, steered);
        p.frame(vec![Event::PointerButton {
            pos,
            button,
            pressed: false,
            modifiers: Modifiers::default(),
        }]);
        assert_ne!(before, p.game.view.yaw);
        assert_eq!(p.game.view.target, me);
        assert!(!p.ui.hud.drag_world);
    }
    p.press(Key::Escape);
    assert!(p.game.view.target.is_none());
    p.press(Key::Escape);
    assert_eq!(p.ui.hud.panel, Panel::Menu);
    p.tap("Sign out");
    p.until(|g| g.mode == Mode::Login && g.online);
}

#[test]
fn multiplayer_frame_actions_and_custom_layout() {
    let mut p = Play::start();
    p.until(|g| g.online);
    p.game.login("UiChecks", "local-secret-ui".into(), true);
    p.until(|g| g.mode == Mode::Heroes);
    p.game
        .enter("Marin", &crate::actors::Look::hero(0, 0), 0, true, "");
    p.until(|g| g.mode == Mode::World);
    let me = p.game.snapshot.me.id.clone();
    p.press(Key::B);
    let title = p.spot("Backpack");
    p.slide(title, (1240., 248.), false);
    assert!(p.game.options.anchors[super::layout::BAG].is_some());
    assert!(p.game.options.anchors[super::layout::GEAR].is_none());
    assert!(p.ui.hud.bag);
    p.press(Key::C);
    assert_eq!(p.ui.hud.panel, Panel::Hero);
    let (x, y) = p.spot("Marin");
    p.slide((x, y), (x + 95., y + 60.), false);
    assert!(p.game.options.anchors[super::layout::GEAR].is_some());
    p.press(Key::Escape);

    let right = PointerButton::Secondary;
    let mine = p.portrait(0);
    p.pointer(mine.0, mine.1, right);
    assert!(p.ui.hud.unit_menu.is_some());
    p.tap("Inspect gear");
    assert_eq!(p.ui.hud.panel, Panel::Inspect);
    assert_eq!(p.ui.hud.inspect, me);
    p.press(Key::Escape);
    p.pointer(mine.0, mine.1, right);
    p.tap("Move frames");
    assert!(p.ui.hud.editing);
    let frames = |g: &Game| {
        super::layout::frames(SCREEN, &g.options)
    };
    let original = frames(&p.game);
    p.slide(mine, (mine.0 + 120., mine.1 - 80.), false);
    let shifted = frames(&p.game);
    // The target goes along with the hero and the party stays where it was.
    assert_eq!(shifted[2], original[2]);
    for (a, b) in shifted.iter().zip(original).take(2) {
        assert!(
            (a.min - b.min - egui::vec2(120., -80.)).length() < 0.1,
            "Unexpected linked movement {a:?} from {b:?}"
        );
    }
    p.tap("Unlink frames");
    assert!(!p.game.options.link_frames);
    let party = p.portrait(2);
    p.slide(party, (party.0 + 316., party.1 + 40.), false);
    let moved = frames(&p.game);
    assert_eq!(moved[0..2], shifted[0..2]);
    assert!(moved[2].left() > shifted[2].left() + 300.);
    p.tap("Reset positions");
    assert_eq!(frames(&p.game), original);
    p.tap("Lock frames");
    assert!(!p.ui.hud.editing);

    p.peer = Some(Game::new(Endpoint::Local(p.port)));
    p.wait_peer(|g| g.online);
    p.peer
        .as_mut()
        .unwrap()
        .login("UiFriend", "local-secret-friend".into(), true);
    p.wait_peer(|g| g.mode == Mode::Heroes);
    p.peer
        .as_mut()
        .unwrap()
        .enter("Liora", &crate::actors::Look::hero(1, 1), 0, true, "");
    p.wait_peer(|g| g.mode == Mode::World);
    let other = p.peer.as_ref().unwrap().snapshot.me.id.clone();
    p.until(|g| g.actors.all.contains_key(&other));
    p.game.select(Some(other.clone()));
    p.frame(vec![]);
    let facing = p.portrait(1);
    p.pointer(facing.0, facing.1, right);
    p.tap("Invite to party");
    p.wait_peer(|g| g.invitation.is_some());
    p.peer.as_ref().unwrap().send(json!({"t":"join","id":me}));
    p.until(|g| g.snapshot.party.len() == 2);
    let mate = p.portrait(2);
    p.pointer(mate.0, mate.1, right);
    p.tap("Inspect gear");
    assert_eq!(p.ui.hud.panel, Panel::Inspect);
    assert_eq!(p.ui.hud.inspect, other);
    p.peer
        .as_ref()
        .unwrap()
        .send(json!({"t":"use","id":"starter1"}));
    p.until(|g| {
        g.snapshot.users[&other]
            .gear
            .get("weapon")
            .is_some_and(|id| id == "starter1")
    });
    assert_eq!(p.ui.hud.panel, Panel::Inspect);
    p.tap("Whisper");
    assert_eq!(p.ui.hud.chat, "/w Liora ");
    assert!(p.ui.hud.chatting);
    p.text("hello");
    p.press(Key::Enter);
    p.wait_peer(|g| g.last_whisper.as_deref() == Some("Marin"));
    p.peer.as_mut().unwrap().chat("/r Over here!", "world");
    p.until(|g| g.last_whisper.as_deref() == Some("Liora"));
    assert!(p.game.bubbles.is_empty());
    assert_eq!(p.game.notices.back().unwrap().text, "Over here!");
    p.tap("from Liora");
    assert!(p.ui.hud.chatting);
    assert_eq!(p.ui.hud.chat, "/w Liora ");
    p.press(Key::Escape);
    p.pointer(mate.0, mate.1, right);
    p.tap("Remove from party");
    p.until(|g| g.snapshot.party.len() < 2);
    p.press(Key::B);
    p.press(Key::Enter);
    assert!(p.ui.hud.bag && p.ui.hud.chatting);
    p.press(Key::Escape);
    assert!(p.ui.hud.bag && !p.ui.hud.chatting);
    p.press(Key::Escape);
    assert!(!p.ui.hud.bag);
    // Quest-only finds go into the journal. A repeated snapshot does not
    // play their pickup animation again or invent an inventory stack.
    for quills in [0, 1, 1] {
        p.game.message(json!({"t":"delta","time":p.game.snapshot.seconds,"me":{"active":{"petition":[quills]}}}), &p.r,&p.t).unwrap();
    }
    assert_eq!(
        p.game
            .pickups
            .iter()
            .filter(|(k, _, _)| k == "quill")
            .count(),
        1
    );
    assert_eq!(p.game.snapshot.me.count("quill"), 0);
    // Exercise the final pouch slot and the vault shrinking across both
    // of its column/page boundaries while still looking at page two.
    let stock = |r: &crate::content::Rules, n| {
        r.items
            .keys()
            .take(n)
            .map(|k| (k.clone(), 1))
            .collect::<crate::content::Bag>()
    };
    p.game.message(json!({"t":"delta","time":p.game.snapshot.seconds,"me":{"capacity":35,"inventory":stock(&p.r,35),"bank":stock(&p.r,137)}}),&p.r,&p.t).unwrap();
    p.press(Key::B);
    let names: Vec<_> = p.game.snapshot.me.inventory.keys().cloned().collect();
    for materials in [false, true] {
        p.ui.hud.bag_tab = materials.into();
        for id in &names {
            if p.r.items[id].material == materials {
                p.item(id);
            }
        }
    }
    p.press(Key::Escape);
    p.press(Key::V);
    assert!(p.ui.hud.walking);
    p.walk(Key::W, |g| g.driver.pos.y <= 11.95);
    assert!(p.game.actors.all[&me].motion.slow > 0.9);
    p.press(Key::V);
    p.follow(p.r.npc("ness").unwrap().pos());
    p.ui.hud.npc = "ness".into();
    p.ui.hud.open(&mut p.game, Panel::Vault);
    p.frame(vec![]);
    assert_eq!(p.ui.hud.panel, Panel::Vault);
    assert!(p.ui.hud.bag, "the bag opens next to the vault");
    assert_eq!(p.game.snapshot.me.bank.len(), 137);
    p.ui.hud.offset = 3;
    p.frame(vec![]);
    assert_eq!(p.ui.hud.offset, 3);
    p.game
        .message(
            json!({"t":"delta","time":p.game.snapshot.seconds,"me":{"bank":stock(&p.r,32)}}),
            &p.r,
            &p.t,
        )
        .unwrap();
    p.frame(vec![]);
    assert_eq!(p.ui.hud.offset, 0);
    let kept = p.game.snapshot.me.bank.keys().next().unwrap().clone();
    let at = p.item(&kept);
    p.click(at.0, at.1);
    assert_eq!(p.ui.hud.item, kept);
    p.press(Key::Escape);
    assert!(!p.ui.hud.bag);
    p.game.logout();
    p.until(|g| g.online && g.mode == Mode::Login);
    assert!(p.game.last_whisper.is_none() && p.game.notices.is_empty());
}
#[test]
fn a_game_master_works_from_the_chat_box() {
    let mut p = Play::launch(true);
    p.until(|g| g.online);
    p.game.login("overseer", "Bell-master-7".into(), true);
    p.until(|g| g.mode == Mode::Heroes);
    let look = crate::actors::Look::hero(4, 0);
    p.game.enter("Marshal", &look, 0, true, "");
    p.until(|g| g.mode == Mode::World);
    let stroke = |key| Event::Key {
        key,
        physical_key: Some(key),
        pressed: true,
        repeat: false,
        modifiers: Modifiers::default(),
    };
    // A slash on the seven key opens the chat and casts nothing.
    p.frame(vec![stroke(Key::Num7), Event::Text("/".into())]);
    p.frame(vec![]);
    assert!(p.ui.hud.chatting);
    assert_eq!(p.ui.hud.chat, "/");
    assert!(p.game.queued_spell().is_none());
    p.text("mon");
    p.frame(vec![stroke(Key::Tab)]);
    p.frame(vec![]);
    assert_eq!(p.ui.hud.chat, "/money ");
    assert!(p.ui.hud.chatting);
    p.text("mar");
    // Enter finishes the name first. The second one sends the line.
    p.frame(vec![stroke(Key::Enter)]);
    p.frame(vec![]);
    assert_eq!(p.ui.hud.chat, "/money Marshal ");
    p.text("777");
    p.frame(vec![stroke(Key::Enter)]);
    p.until(|g| g.snapshot.me.coins == 777);
    assert!(p.ui.hud.chat.is_empty() && !p.ui.hud.chatting);
    p.game.chat("/give me amber 3", "world");
    p.until(|g| g.snapshot.me.inventory.get("amber") == Some(&3));
    p.game.chat("/bag me", "world");
    p.until(|g| g.dossier.is_some());
    assert_eq!(p.ui.hud.panel, Panel::Dossier);
    p.item("amber");
    p.frame(vec![stroke(Key::Escape)]);
    p.frame(vec![]);
    assert!(p.game.dossier.is_none() && p.ui.hud.panel == Panel::None);
    let before = p.game.driver.pos;
    p.game.chat("/tp Salt Keep", "world");
    p.until(|g| g.driver.pos.distance(before) > 900.);
    // The movement keys follow a changed pace without being pulled back.
    p.game.chat("/speed 3", "world");
    p.until(|g| g.snapshot.me.pace == 3.);
}
