pub mod actions;
pub mod actors;
pub mod chat;
pub mod clock;
mod company;
mod cues;
mod effect;
pub mod journal;
pub mod movement;
pub mod perils;
mod playback;
pub mod regard;
pub mod staff;

use self::{
    actors::{Actor, Actors, Role},
    movement::{Controls, Driver},
    regard::Regard,
};
use crate::{
    content::Rules,
    net::{
        Endpoint, Link, VERSION,
        replication::{HeroSummary, Snapshot, n, s},
    },
    terrain::Terrain,
};
pub use cues::WARDENS;
use glam::{Vec2, vec2};
use serde_json::{Value, json};
use std::collections::VecDeque;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Mode {
    Login,
    Heroes,
    World,
}
pub struct View {
    pub yaw: f32,
    /// A mouse button holds the camera where the player put it.
    pub held: bool,
    pub pitch: f32,
    pub distance: f32,
    pub target: Option<String>,
    pub auto: bool,
    pub aiming: Option<usize>,
    pub reticle: Option<actions::Reticle>,
    pub focus: String,
    pub pin: Option<Vec2>,
}
impl Default for View {
    fn default() -> Self {
        Self {
            yaw: 0.,
            held: false,
            pitch: 0.244,
            distance: 7.08,
            target: None,
            auto: false,
            aiming: None,
            reticle: None,
            focus: String::new(),
            pin: None,
        }
    }
}
pub struct Effect {
    pub data: Value,
    pub age: f32,
    pub from: Vec2,
    pub to: Vec2,
    origin: Option<glam::Vec3>,
    /// The way a blade was going when it landed. Zero without a blade.
    pub edge: glam::Vec3,
    pub delay: f32,
    /// Phase of the gesture when this effect began.
    held: f32,
    /// It reaches a player instead of a foe.
    pub friendly: bool,
}
pub struct Game {
    pub options: crate::options::Options,
    pub fps: f32,
    pub mode: Mode,
    pub online: bool,
    pub busy: bool,
    pub population: u32,
    pub ping: f32,
    pub transport: String,
    pub motion_samples: u64,
    pub error: String,
    pub required: String,
    pub user: String,
    pub heroes: Vec<HeroSummary>,
    pub link: Link,
    token: String,
    last_hero: String,
    retry: f32,
    resuming: bool,
    next_ping: f32,
    pub time: f32,
    pub clock: clock::Clock,
    pub elapsed: f32,
    pub snapshot: Snapshot,
    pub actors: Actors,
    pub driver: Driver,
    pub view: View,
    pub controls: Controls,
    next_cast: f32,
    recovering: f32,
    pub gcd_span: f32,
    queued: Option<actions::PendingCast>,
    pub notices: VecDeque<chat::Line>,
    pub last_whisper: Option<String>,
    pub pickups: Vec<(String, u32, f32)>,
    pub toast: Option<(String, String, f32)>,
    pub invitation: Option<(String, String, f32)>,
    /// Only a game master has this.
    pub staff: Option<staff::Staff>,
    pub dossier: Option<staff::Dossier>,
    /// Why the realm sent this hero away.
    farewell: String,
    pub bubbles: Vec<(String, String, f32)>,
    pub effects: Vec<Effect>,
    pub sound: Vec<String>,
}
impl Game {
    pub fn new(server: Endpoint) -> Self {
        Self {
            options: Default::default(),
            fps: 0.,
            mode: Mode::Login,
            online: false,
            busy: false,
            population: 0,
            ping: 0.,
            transport: String::new(),
            motion_samples: 0,
            error: String::new(),
            required: String::new(),
            user: String::new(),
            heroes: vec![],
            link: Link::start(server),
            token: String::new(),
            last_hero: String::new(),
            retry: 0.,
            resuming: false,
            next_ping: 0.,
            time: 0.,
            clock: Default::default(),
            elapsed: 0.,
            snapshot: Snapshot::default(),
            actors: Actors::default(),
            driver: Driver::default(),
            view: View::default(),
            controls: Controls::default(),
            next_cast: 0.,
            recovering: 0.,
            gcd_span: 1.,
            queued: None,
            notices: VecDeque::new(),
            last_whisper: None,
            pickups: Vec::new(),
            toast: None,
            invitation: None,
            staff: None,
            dossier: None,
            farewell: String::new(),
            bubbles: vec![],
            effects: vec![],
            sound: vec![],
        }
    }
    pub fn connection_name(&self) -> &str {
        match self.transport.as_str() {
            "QUIC" => "QUIC",
            "WebSocket" if self.link.endpoint.local() => "Local",
            "WebSocket" => "WSS",
            _ => "Online",
        }
    }
    pub fn login(&mut self, username: &str, password: String, create: bool) {
        if self.busy || !self.online {
            return;
        }
        self.error.clear();
        self.busy = true;
        self.send(json!({"t":if create{"register"}else{"login"},"v":VERSION,"username":username.trim(),"password":password}));
    }
    pub fn enter(
        &mut self,
        name: &str,
        look: &crate::actors::Look,
        spec: usize,
        create: bool,
        key: &str,
    ) {
        if self.busy || !self.online {
            return;
        }
        self.error.clear();
        self.busy = true;
        self.send(json!({"t":"enter","v":VERSION,"name":name.trim(),"c":look.class,"style":look.style,"spec":spec,"appearance":look.appearance,"create":create,"key":key}));
    }
    pub fn send(&self, m: Value) {
        let _ = self.link.send(m);
    }
    pub fn logout(&mut self) {
        let options = self.options;
        *self = Self::new(self.link.endpoint.clone());
        self.options = options;
    }
    pub fn reconnect(&mut self) {
        self.link = Link::start(self.link.endpoint.clone());
        self.error.clear();
        self.retry = 0.;
        self.online = false;
        self.busy = false;
    }
    fn update_required(&mut self, version: &str) {
        self.required = version.into();
        // After a rolled-back deployment the realm can be the older side.
        self.error = if everchime_update::newer(version) {
            format!("Update to Everchime {version} to enter this realm.")
        } else {
            format!("The realm is still on Everchime {version}. Waiting for it to finish updating…")
        };
        self.retry = 0.;
        self.token.clear();
        self.online = false;
        self.busy = false;
        self.mode = Mode::Login;
    }
    pub(crate) fn message(&mut self, m: Value, r: &Rules, t: &Terrain) -> anyhow::Result<()> {
        match s(&m["t"]) {
            "hello" => {
                self.transport = s(&m["transport"]).to_owned();
                let version = s(&m["v"]);
                if version != VERSION {
                    self.update_required(version);
                    return Ok(());
                }
                self.online = true;
                if let Some(utc) = m["utc"].as_f64() {
                    self.clock.set(utc)
                }
                self.error = std::mem::take(&mut self.farewell);
                self.population = n(&m["online"]) as u32;
                if !self.token.is_empty() {
                    self.busy = true;
                    self.resuming = true;
                    self.send(json!({"t":"resume","token":self.token,"v":VERSION}));
                }
            }
            "roster" => {
                if !self.resuming {
                    self.last_whisper = None;
                    self.notices.clear();
                    self.bubbles.clear();
                    self.toast = None;
                    self.last_hero.clear();
                }
                self.token = s(&m["token"]).to_string();
                self.user = s(&m["username"]).to_owned();
                self.heroes = serde_json::from_value(m["heroes"].clone())?;
                self.busy = false;
                self.mode = Mode::Heroes;
                if self.resuming && !self.last_hero.is_empty() {
                    self.enter(&self.last_hero.clone(), &Default::default(), 0, false, "");
                }
                self.resuming = false;
            }
            "entered" => {
                self.last_hero = s(&m["name"]).to_string();
                self.snapshot = Snapshot::default();
                self.actors = Actors::default();
                self.driver = Driver::default();
                self.effects.clear();
                self.pickups.clear();
                self.cancel_cast();
                self.view.target = None;
                self.view.auto = false;
                self.next_ping = 0.;
                self.elapsed = 0.;
                self.invitation = None;
                self.dossier = None;
                self.staff = serde_json::from_value(m["staff"].clone()).ok();
                if self.staff.is_some() {
                    self.log(
                        "quest",
                        "You are a game master here. Type / for your commands.",
                    )
                }
            }
            "dossier" => self.dossier = Some(serde_json::from_value(m)?),
            "removed" => {
                self.farewell = s(&m["reason"]).into();
                self.token.clear();
                self.last_hero.clear();
                self.mode = Mode::Login;
            }
            "state" | "delta" => {
                let inventory = (!self.snapshot.me.id.is_empty()
                    && m["me"]["inventory"].is_object())
                .then(|| self.snapshot.me.inventory.clone());
                let journal = (!self.snapshot.me.id.is_empty() && m["me"]["active"].is_object())
                    .then(|| self.snapshot.me.active.clone());
                self.snapshot.apply(&m, r)?;
                let below = self.snapshot.me.delve.as_ref();
                t.vault.close(below.map_or(0, |d| d.gates));
                let mut delay = 0.;
                if let Some(before) = journal {
                    for (id, progress) in &self.snapshot.me.active {
                        let (Some(q), Some(old)) = (r.quests.get(id), before.get(id)) else {
                            continue;
                        };
                        for (((kind, item, _), &now), &then) in
                            q.objectives.iter().zip(progress).zip(old)
                        {
                            if matches!(kind.as_str(), "collect" | "search") && now > then {
                                self.pickups
                                    .push((item.clone(), now - then, self.time + delay));
                                delay += 0.12;
                            }
                        }
                    }
                }
                if let Some(before) = inventory {
                    for (id, &count) in &self.snapshot.me.inventory {
                        let amount =
                            count.saturating_sub(before.get(id).copied().unwrap_or_default());
                        if amount > 0 {
                            self.pickups.push((id.clone(), amount, self.time + delay));
                            delay += 0.12;
                        }
                    }
                }
                self.actors.sync(&self.snapshot, r, t);
                self.driver.sync(
                    movement::Sample::from_hero(&self.snapshot.me, self.snapshot.time),
                    t,
                );
                self.elapsed = 0.;
                // Remember how long this recovery is, to draw its clock hand.
                let gcd = self.snapshot.me.gcd;
                if gcd > self.recovering + 0.01 {
                    self.gcd_span = gcd
                }
                self.recovering = gcd;
                if self.mode != Mode::World {
                    self.mode = Mode::World;
                    if self.snapshot.me.level == 1
                        && self
                            .driver
                            .pos
                            .distance_squared(glam::Vec2::from(r.arrival))
                            < 0.1
                    {
                        // Frame the keeper, the market and the bell on first arrival.
                        self.view.pitch = 0.094;
                        self.view.distance = 8.25;
                    }
                    self.busy = false;
                    self.error.clear();
                    self.log(
                        "quest",
                        &format!("Welcome to Everchime, {}.", self.snapshot.me.name),
                    );
                    self.log(
                        "info",
                        "W S to run and back up   ·   A D to strafe   ·   Hold the right mouse button to steer   ·   F to interact",
                    );
                    if self.snapshot.me.level == 1
                        && let Some(n) = r
                            .npcs
                            .iter()
                            .find(|n| n.trainer == Some(self.snapshot.me.c))
                    {
                        self.log(
                            "quest",
                            &format!("P opens your spellbook. {} in Bellhaven teaches the rest.", n.name),
                        );
                    }
                    if !self.snapshot.me.gear.contains_key("weapon") {
                        self.log("info", "Press B, then right-click your weapon to equip.");
                    }
                    self.log("info", "O to meet players   ·   Esc for controls");
                }
                if self
                    .view
                    .target
                    .as_ref()
                    .is_some_and(|id| !self.actors.all.contains_key(id))
                {
                    self.select(None)
                }
                if !self.snapshot.me.alive() {
                    self.cancel_cast();
                    self.view.auto = false;
                }
                self.population = self.snapshot.users.len() as u32;
            }
            "motion" if self.mode == Mode::World => {
                self.motion_samples += 1;
                self.driver.sync(serde_json::from_value(m)?, t);
            }
            "pong" => {
                self.ping = ((self.time - n(&m["at"])) * 1000.).max(0.);
            }
            "offline" | "shutdown" => {
                self.online = false;
                self.cancel_cast();
                self.view.auto = false;
                self.busy = false;
                self.controls = Controls::default();
                let required = s(&m["required"]);
                if !required.is_empty() {
                    self.update_required(required)
                }
                if self.required.is_empty() {
                    self.error = if self.mode == Mode::World {
                        "Connection interrupted. Rejoining…".into()
                    } else {
                        "Realm offline. Reconnecting…".into()
                    };
                    if !self.farewell.is_empty() {
                        self.error.clone_from(&self.farewell)
                    }
                    self.retry = self.time + 3.5;
                }
            }
            "rejected" => {
                self.busy = false;
                self.error = s(&m["reason"]).into();
                if m["code"] == "version" {
                    self.update_required(s(&m["required"]))
                }
                if self.resuming {
                    self.token.clear();
                    self.last_hero.clear();
                    self.mode = Mode::Login;
                    self.resuming = false
                }
            }
            "chat" => self.receive_chat(&m),
            "notice" => {
                let (kind, text) = (s(&m["kind"]), s(&m["text"]));
                if kind != "error" {
                    self.log(kind, text)
                }
                if !matches!(kind, "loot" | "emote") {
                    self.notify(kind, text)
                }
                self.sound.push(m["sound"].as_str().unwrap_or(kind).into());
            }
            "invite" => {
                self.sound.push("invite".into());
                self.invitation =
                    Some((s(&m["from"]).into(), s(&m["name"]).into(), self.time + 30.));
            }
            "fx" => {
                let kind = s(&m["type"]);
                let mut from = vec2(n(&m["x"]), n(&m["z"]));
                let mut held = 0.;
                if let Some(a) = self.actors.all.get_mut(s(&m["a"])) {
                    let ability = r
                        .ability(n(&m["k"]) as usize)
                        .filter(|_| matches!(kind, "cast" | "begin"));
                    if matches!(kind, "cast" | "begin" | "hurt" | "slam") || m["helper"].is_string()
                    {
                        let delta = from - a.pos;
                        let aimed = ability.is_some() && delta.length_squared() > 0.001;
                        match ability {
                            Some(spell) => {
                                held = a.perform(spell, kind == "begin");
                                if kind == "begin" {
                                    held = a.brace
                                }
                            }
                            None => {
                                a.motion.cast = 1.;
                                a.motion.spell = 0;
                                a.motion.gesture = 0
                            }
                        }
                        a.motion.bearing = aimed.then(|| delta.x.atan2(delta.y));
                        a.motion.elevation = if aimed {
                            let height = t.sample(from, true) + n(&m["targetLift"]) + 1.03
                                - a.location().y
                                - 1.5;
                            height.atan2(delta.length()).clamp(-0.49, 0.49)
                        } else {
                            0.
                        };
                    }
                    from = a.pos;
                }
                if m["from"].is_object() {
                    from = vec2(n(&m["from"]["x"]), n(&m["from"]["z"]))
                }
                let delay = self.effect_delay(&m, r);
                if matches!(kind, "cast" | "begin") {
                    // The wind-up of a slow spell ends when the spell leaves.
                    self.effects
                        .retain(|fx| s(&fx.data["type"]) != "begin" || fx.data["a"] != m["a"]);
                }
                if let Some(b) = self.actors.all.get_mut(s(&m["b"])) {
                    if matches!(kind, "hit" | "heal" | "hurt") {
                        b.impact = delay;
                    }
                    if kind == "death" {
                        b.collapse = delay;
                    }
                    if kind == "hit" || kind == "hurt" {
                        b.flash = 0.2
                    } else if kind == "heal" {
                        b.flash = 0.12
                    }
                }
                let to = vec2(n(&m["x"]), n(&m["z"]));
                let role = self.actors.all.get(s(&m["b"])).map(|b| b.role);
                let friendly = role == Some(actors::Role::Player);
                if self.effects.len() < 512 {
                    self.effects.push(Effect {
                        data: m,
                        age: 0.,
                        from,
                        to,
                        origin: None,
                        edge: glam::Vec3::ZERO,
                        delay,
                        held,
                        friendly,
                    })
                }
            }
            _ => {}
        }
        Ok(())
    }

    pub fn update(&mut self, dt: f32, r: &Rules, t: &Terrain) {
        self.time += dt;
        for fx in &mut self.effects {
            fx.age += dt
        }
        // A broken cast takes its gathering light with it.
        let casting = |id: &str| self.actors.all.get(id).is_some_and(|a| a.casting.is_some());
        self.effects.retain(|fx| {
            fx.age - fx.delay < 1.6
                && (s(&fx.data["type"]) != "begin"
                    || fx.age < fx.delay && (fx.age < 0.3 || casting(s(&fx.data["a"]))))
        });
        self.bubbles.retain(|v| v.2 > self.time);
        if self.invitation.as_ref().is_some_and(|v| v.2 < self.time) {
            self.invitation = None
        }
        if self.toast.as_ref().is_some_and(|v| v.2 < self.time) {
            self.toast = None
        }
        if self.retry > 0. && self.time >= self.retry {
            self.reconnect()
        }
        for _ in 0..256 {
            let Some(m) = self.link.poll() else { break };
            if let Err(e) = self.message(m, r, t) {
                self.error = format!("Invalid realm response. {e:#}");
                self.mode = Mode::Login;
                self.busy = false;
                self.online = false;
                break;
            }
        }
        if self.mode != Mode::World || !self.online {
            return;
        }
        if self.time >= self.next_ping {
            self.next_ping = self.time + 3.;
            self.send(json!({"t":"ping","at":self.time}));
        }
        self.elapsed += dt;
        let step = dt.min(0.09);
        // The camera starts behind the hero and turns along with the keys.
        // On the move it swings back there by itself, never against a hand
        // on the mouse and never while the hero stands still.
        let behind = self.driver.face + std::f32::consts::PI;
        if std::mem::take(&mut self.driver.fresh) {
            self.view.yaw = behind;
        } else if !self.view.held {
            self.view.yaw += self.controls.turn * step;
            if self.controls.axis != Vec2::ZERO {
                self.view.yaw =
                    movement::mix_angle(self.view.yaw, behind, 1. - (-step * 3.1).exp());
            }
        }
        if let Some(cmd) =
            self.driver
                .step(self.controls, self.view.yaw, step, &self.snapshot.me, t)
        {
            self.send(cmd)
        }
        self.controls.jump = false;
        self.pickups
            .retain(|(_, _, start)| self.time - start < 0.92);
        self.actors.tick(&self.snapshot, &self.driver, t, step);
        self.cast_origins(r, dt);
        if self.view.auto
            && !self
                .selected()
                .is_some_and(|a| a.role == Role::Foe && a.active())
        {
            self.view.auto = false
        }
        self.ready_cast(r);
        if let Some(slot) = self
            .controls
            .repeat
            .or(self.view.auto.then(|| self.snapshot.me.basic(r)))
            .filter(|_| self.view.aiming.is_none() && self.queued.is_none())
        {
            if self.may_repeat(r, slot) {
                self.spell(r, slot, true)
            }
        }
    }
    // Continue the realm's own count between its updates. Casts, hazards and
    // wandering herds run on it. The sky and the clocks follow `clock`.
    pub fn realm_seconds(&self) -> f64 {
        self.snapshot.seconds + self.elapsed.clamp(0., 0.15) as f64
    }
    pub fn notify(&mut self, kind: &str, text: &str) {
        let stay = match kind {
            "announce" => 9.,
            "warden" => 4.6,
            _ => 2.55,
        };
        self.toast = Some((kind.into(), text.into(), self.time + stay));
    }
    pub fn selected(&self) -> Option<&Actor> {
        self.actors.all.get(self.view.target.as_ref()?)
    }
    pub fn near(&self) -> Option<&Actor> {
        if let Some(a) = self.selected()
            && a.reachable
            && a.can_interact(self.snapshot.me.combat > 0.)
            && a.pos.distance(self.driver.pos) <= 4.75
        {
            return Some(a);
        }
        self.actors.all.get(self.actors.near.as_ref()?)
    }
    pub fn select(&mut self, id: Option<String>) {
        if self.view.target != id {
            self.queued = None;
            self.view.auto = false
        }
        self.view.target = id;
    }
    /// The next enemy. Whatever is after us or would be comes first, and
    /// creatures that mean no harm come last.
    pub fn tab(&mut self, reverse: bool, rules: &Rules) {
        let p = self.driver.pos;
        let mut foes: Vec<_> = self
            .actors
            .all
            .values()
            .filter(|a| a.role == Role::Foe && a.hp > 0. && a.pos.distance_squared(p) < 31. * 31.)
            .collect();
        let calm = |a: &Actor| self.regard(a, rules) != Regard::Hostile;
        foes.sort_by(|a, b| {
            let near = a.pos.distance_squared(p);
            let far = b.pos.distance_squared(p);
            calm(a).cmp(&calm(b)).then(near.total_cmp(&far))
        });
        if reverse {
            foes.reverse()
        }
        if foes.is_empty() {
            return self.select(None);
        }
        let i = foes
            .iter()
            .position(|a| Some(&a.id) == self.view.target.as_ref())
            .map(|i| (i + 1) % foes.len())
            .unwrap_or_default();
        self.select(Some(foes[i].id.clone()))
    }
}
