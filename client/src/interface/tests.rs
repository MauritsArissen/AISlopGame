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
use std::io::{BufRead, BufReader};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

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
    _server: Server,
}
impl Play {
    fn start() -> Self {
        let mut server=Server(Command::new("node")
            .current_dir(concat!(env!("CARGO_MANIFEST_DIR"),"/.."))
            .args(["--input-type=module","-e",
              "import {startServer} from './server/index.mjs';const s=startServer({host:'127.0.0.1',port:0,database:':memory:'});process.stdin.on('end',s.stop).resume()"])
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
            _server: server,
        }
    }
    fn frame(&mut self, events: Vec<Event>) {
        self.game.update(1. / 60., &self.r, &self.t);
        self.clock += 1. / 60.;
        let input = RawInput {
            events,
            focused: true,
            time: Some(self.clock),
            ..Default::default()
        };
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
        assert!(self.ui.hud.drag_binding.is_some());
        assert!(!self.ui.hud.drag_world);
        self.frame(vec![button(b, false)]);
        assert!(self.ui.hud.drag_binding.is_none());
        self.frame(vec![]);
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
    p.click(1180., 605.);
    p.click(1125., 368.);
    p.text("LocalTester");
    assert_eq!(p.ui.entrance.username, "LocalTester");
    p.click(1150., 463.);
    p.text("local-fixture-123");
    p.click(1177., 542.);
    p.until(|g| g.mode == Mode::Heroes);
    p.click(249., 413.);
    p.click(878., 769.);
    p.click(648., 831.);
    p.text("Ivory");
    assert_eq!(p.ui.entrance.name, "Ivory");
    p.click(933., 834.);
    p.until(|g| g.mode == Mode::World);
    assert_eq!(p.game.snapshot.me.name, "Ivory");
    assert_eq!(p.game.snapshot.me.c, 1);
    assert_eq!(p.game.snapshot.me.style, 1);
    p.press(Key::Num1);
    p.press(Key::T);
    assert_eq!(p.game.view.target, None);
    assert!(!p.game.view.auto);
    p.press(Key::K);
    assert_eq!(p.ui.hud.panel, Panel::Book);
    p.drag((280., 663.), (977., 820.));
    p.until(|g| g.snapshot.me.bar[8] == "s:7");
    p.press(Key::N);
    assert_eq!(p.ui.hud.page, 1);
    p.press(Key::Escape);
    p.drag((977., 820.), (795., 820.));
    p.until(|g| g.snapshot.me.bar[5] == "s:7" && g.snapshot.me.bar[8] == "s:4");
    p.pointer(795., 820., PointerButton::Secondary);
    p.until(|g| g.snapshot.me.bar[5].is_empty());
    p.press(Key::B);
    assert_eq!(p.ui.hud.panel, Panel::Bags);
    p.drag((1048., 297.), (795., 820.));
    p.until(|g| g.snapshot.me.bar[5] == "i:bread");
    assert_eq!(p.game.snapshot.me.count("bread"), 2);
    p.click(910., 292.);
    assert_eq!(p.ui.hud.preview, "linen");
    assert_eq!(p.game.snapshot.me.gear["shirt"], "homespun");
    assert!(!p.game.snapshot.me.gear.contains_key("weapon"));
    p.pointer(910., 292., PointerButton::Secondary);
    p.until(|g| {
        g.snapshot
            .me
            .gear
            .get("shirt")
            .is_some_and(|s| s == "linen")
    });
    p.press(Key::Escape);
    assert_eq!(p.ui.hud.panel, Panel::None);
    p.press(Key::F1);
    let me = p.game.view.target.clone();
    p.press(Key::Num4);
    assert_eq!(p.game.view.aiming, Some(6));
    p.pointer(800., 450., PointerButton::Secondary);
    assert!(p.game.view.aiming.is_none());
    assert_eq!(p.game.view.target, me);
    p.press(Key::Num4);
    p.press(Key::Escape);
    assert_eq!(p.game.view.target, me);
    assert!(p.game.view.aiming.is_none());
    p.press(Key::Num4);
    assert!(p.game.view.reticle.is_some_and(|q| q.valid));
    p.click(800., 450.);
    p.until(|g| g.snapshot.me.cd[6] > 0.);
    assert_eq!(p.game.view.target, me);
    assert!(p.game.view.aiming.is_none());
    p.until(|g| g.snapshot.me.gcd <= 0.);
    // Exact recovery boundaries are simulated on the local copy. The final
    // action still has to be processed by the real authoritative realm.
    p.game.elapsed = 0.;
    p.game.snapshot.me.gcd = 0.28;
    p.game.spell(&p.r, 2, false);
    assert_eq!(p.game.queued_spell(), None);
    p.game.snapshot.me.gcd = 0.14;
    p.game.spell(&p.r, 2, false);
    assert_eq!(p.game.queued_spell(), Some(2));
    p.game.select(None);
    assert_eq!(p.game.queued_spell(), None);
    p.game.select(me.clone());
    p.game.spell(&p.r, 2, false);
    assert_eq!(p.game.queued_spell(), Some(2));
    p.game.snapshot.me.gcd = 0.;
    p.until(|g| g.snapshot.me.cd[2] > 0.);
    assert_eq!(p.game.queued_spell(), None);
    p.press(Key::Enter);
    p.text("Hi Bellhaven");
    p.press(Key::Enter);
    p.until(|g| g.notices.iter().any(|(_, s)| s.contains("Hi Bellhaven")));
    p.press(Key::M);
    assert_eq!(p.ui.hud.panel, Panel::Map);
    p.click(901., 424.);
    assert!(p.game.view.pin.is_some());
    p.pointer(901., 424., PointerButton::Secondary);
    assert!(p.game.view.pin.is_none());
    p.press(Key::Escape);
    assert_eq!(p.ui.hud.panel, Panel::None);
    assert_eq!(p.game.view.target, me);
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
        p.ui.hud.orbit(&mut p.game, 23., 12.);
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
    p.click(681., 719.);
    p.until(|g| g.mode == Mode::Login && g.online);
}
