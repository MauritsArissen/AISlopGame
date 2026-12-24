use super::CameraRig;
use crate::{
    assets::Assets,
    content::Rules,
    game::Game,
    interface::Panel,
    net::{Endpoint, replication::s},
    render::gpu::{FORMAT, Stopwatch, view},
    terrain::Terrain,
};
use anyhow::{Result, ensure};
use serde_json::Value;

pub fn gallery(assets: &Assets, r: &Rules, t: &Terrain, bench: bool) -> Result<()> {
    let mut rig = CameraRig::new(assets, r, t)?;
    let scenes: Vec<Value> = serde_json::from_slice(&std::fs::read("tmp/scenes.json")?)?;
    let panel = |label: &str| match label {
        "Inspect" => Panel::Inspect,
        "Book" => Panel::Book,
        "Journal" => Panel::Journal,
        "Talk" => Panel::Talk,
        "Vault" => Panel::Vault,
        "Shop" => Panel::Shop,
        "Map" => Panel::Map,
        "Trades" => Panel::Trades,
        "Guild" => Panel::Guild,
        "Guide" => Panel::Guide,
        "Mirror" => Panel::Mirror,
        "Menu" => Panel::Menu,
        "Bags" => Panel::Bags,
        "Hero" => Panel::Hero,
        "Social" => Panel::Social,
        "Paths" => Panel::Paths,
        _ => Panel::None,
    };
    for record in scenes {
        let id = s(&record["name"]);
        ensure!(id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'));
        let v = &record["settings"];
        let num = |key: &str, f: f32| v[key].as_f64().map(|n| n as f32).unwrap_or(f);
        let mut g = Game::new(Endpoint::Local(1));
        g.online = true;
        g.message(record["first"].clone(), r, t)?;
        g.options.quality = (num("quality", 2.) as usize).min(3);
        g.time = num("pose", 1.3);
        g.clock.hold(v["noon"].as_f64().unwrap_or(0.));
        g.view.yaw = num("yaw", 0.);
        g.view.distance = num("distance", g.view.distance);
        g.view.pitch = num("pitch", g.view.pitch);
        g.view.target = record["target"].as_str().map(String::from);
        let age = num("age", 0.);
        for event in record["effects"].as_array().unwrap() {
            g.message(event.clone(), r, t)?;
        }
        g.message(record["last"].clone(), r, t)?;
        if g.snapshot.me.gather.is_some() {
            g.elapsed = age
        }
        for e in &mut g.effects {
            e.age = age
        }
        for _ in 0..12 {
            g.actors.tick(&g.snapshot, &g.driver, t, age / 12.)
        }
        // Weapons are out or on the back, never halfway.
        for actor in g.actors.all.values_mut() {
            if actor.role == crate::game::actors::Role::Player {
                actor.motion.fighting |= v["drawn"] == true;
                let busy = actor.motion.fighting || actor.motion.cast > 0.;
                actor.motion.sheathed = f32::from(!busy);
            }
        }
        if v["phase"].is_number()
            && let Some(actor) = g.actors.all.get_mut(&g.snapshot.me.id)
        {
            actor.motion.phase = num("phase", 0.);
            actor.motion.speed = num("run", 0.);
            actor.motion.slow = num("slow", 0.);
            actor.motion.back = num("back", 0.);
            actor.motion.twist = -num("lean", 0.);
            actor.angle += num("lean", 0.);
            actor.motion.jump = num("air", 0.);
            let air = actor.motion.jump;
            actor.lift = (air * (7.8 - 10.4 * air)).max(0.);
        }
        if v["study"].is_object() {
            let study = &v["study"];
            let f = |k: &str| study[k].as_f64().unwrap_or_default() as f32;
            // A resident stands in for the hero, out in the open.
            let folk = r.npcs.iter().chain(&r.couriers).chain(&r.walkers);
            if let Some(site) = folk.into_iter().find(|n| n.id == s(&study["npc"])) {
                let id = g.snapshot.me.id.clone();
                g.actors.all.retain(|key, _| *key == id);
                let sitter = g.actors.all.get_mut(&id).unwrap();
                sitter.look = Some(crate::actors::Look::npc(site));
                sitter.role = crate::game::actors::Role::Npc;
                sitter.motion.span = 1.075;
                sitter.motion.fighting = false;
                sitter.angle = f("angle");
            } else if r.fauna.contains_key(s(&study["stock"])) {
                // So does a sheep.
                let id = g.snapshot.me.id.clone();
                g.actors.all.retain(|key, _| *key == id);
                let sitter = g.actors.all.get_mut(&id).unwrap();
                sitter.look = Some(crate::actors::Look::creature(s(&study["stock"])));
                sitter.role = crate::game::actors::Role::Npc;
                sitter.angle = f("angle");
                sitter.motion = crate::actors::pose::Motion {
                    t: f("t") + 1.3,
                    speed: f("run"),
                    slow: 1.,
                    phase: f("phase"),
                    feed: f("feed"),
                    rest: f("rest"),
                    pace: crate::actors::pace(r.family(s(&study["stock"]))),
                    ..Default::default()
                };
            } else if let Some(target) = &g.view.target {
                g.actors.all.retain(|id, _| id == target);
                let mob = g.actors.all.get_mut(target).unwrap();
                mob.motion.speed = f("run");
                mob.motion.phase = f("phase");
                mob.motion.haste = mob.motion.leap(f("pursuit"));
                mob.motion.cast = f("cast");
                mob.motion.windup = f("warning");
                mob.angle = f("angle");
                if let Some(deed) = crate::actors::wardens::Deed::named(s(&study["deed"])) {
                    let act = &mut mob.motion.act;
                    act.begin(deed, f("lands").max(0.3));
                    act.advance(f("since"), true);
                    act.alert = 1.;
                    act.fall = f("fall");
                    mob.motion.t += f("since");
                }
                // Look at the face of a giant instead of its knees.
                g.driver.lift = f("raise");
            }
        }
        g.cast_origins(r, age);
        let hud = &mut rig.display.ui.hud;
        *hud = Default::default();
        hud.open(&mut g, panel(s(&v["panel"])));
        hud.hidden = v["hidden"] == true;
        hud.page = num("page", 0.) as usize;
        hud.sell = v["sell"] == true;
        hud.reflection = serde_json::from_value(v["reflection"].clone()).ok();
        hud.offset = num("offset", 0.) as usize;
        hud.fork = v["fork"].as_u64().map(|id| id as usize);
        if hud.panel == Panel::Map {
            hud.town_map = v["town"].as_bool().unwrap_or(false);
            hud.town_tab = num("directory", 0.) as usize;
            hud.zoom = num("zoom", 1.);
            hud.map_center = glam::vec2(num("mapx", 0.), num("mapz", 0.));
        }
        if let Some(pin) = v["pin"].as_array() {
            g.view.pin = Some(glam::vec2(
                pin[0].as_f64().unwrap() as f32,
                pin[1].as_f64().unwrap() as f32,
            ));
        }
        if v["pin"].is_array() || hud.panel == Panel::Map {
            for _ in 0..250 {
                hud.update_trail(&g, r, t);
            }
        }
        g.view.aiming = v["aim"].as_u64().map(|id| id as usize);
        hud.npc = s(&v["npc"]).to_owned();
        hud.item = s(&v["item"]).to_owned();
        hud.view_guide(
            s(&v["item"]),
            s(&v["term"]),
            num("group", 0.) as usize,
            num("tab", 0.) as usize,
            v["set"] == true,
        );
        if hud.panel == Panel::Hero || v["trying"] == true {
            hud.preview = hud.item.clone();
        }
        hud.bag |= v["bag"] == true;
        hud.bag_tab = num("pocket", 0.) as usize;
        hud.info = s(&v["info"]).to_owned();
        if v["station"].is_string() {
            hud.npc = s(&v["station"]).to_owned();
        }
        // The same scene on another display: 1366x768, or 3840x2160@150 for a
        // larger interface on it.
        let shape = std::env::var("EVERCHIME_GALLERY_DISPLAY").unwrap_or_default();
        let (shape, size) = shape.split_once('@').unwrap_or((&shape, "100"));
        g.options.ui_size = size.parse().unwrap_or(100);
        let (w, h) = shape
            .split_once('x')
            .and_then(|(w, h)| Some((w.parse().ok()?, h.parse().ok()?)))
            .unwrap_or((num("width", 1600.) as u32, num("height", 900.) as u32));
        if let Some(target) = &g.view.target {
            if v["menu"].as_bool() == Some(true) {
                hud.unit_menu = Some((target.clone(), egui::pos2(544., 71.)))
            }
            hud.inspect = target.clone();
        }
        hud.editing = v["editing"].as_bool() == Some(true);
        if v["entering"] == true {
            let zone = t.at(g.driver.pos).zone();
            let note = format!("Level {}", r.grades[zone]);
            hud.place = Some((r.zones[zone].0.clone(), note));
            hud.arrived = g.time - 1.5;
        }
        if let Some(name) = v["invited"].as_str() {
            g.invitation = Some((String::new(), name.into(), g.time + 20.));
        }
        if v["pickup"].is_string() {
            g.pickups
                .push((s(&v["pickup"]).to_owned(), 1, g.time - 0.31));
        }
        if let Some(lines) = v["messages"].as_array() {
            for m in lines {
                g.message(m.clone(), r, t)?;
            }
        }
        g.staff = serde_json::from_value(v["staff"].clone()).ok();
        if g.dossier.is_some() {
            rig.display.ui.hud.panel = Panel::Dossier;
            rig.display.ui.hud.dossier_seen = true;
        }
        if let Some(line) = v["line"].as_str() {
            let hud = &mut rig.display.ui.hud;
            hud.chat = line.into();
            hud.chatting = true;
            hud.focus_chat = true;
        }
        rig.pointer = v["cursor"].as_array().and_then(|v| {
            Some(egui::pos2(
                v.first()?.as_f64()? as f32,
                v.get(1)?.as_f64()? as f32,
            ))
        });
        if let Some(class) = v["creation"].as_u64() {
            g.mode = crate::game::Mode::Heroes;
            let ui = &mut rig.display.ui.entrance;
            *ui = Default::default();
            ui.creating = true;
            ui.class = class as usize;
            ui.spec = num("spec", 0.) as usize;
            ui.style = num("style", 0.) as usize;
            ui.customizing = v["customizing"] == true;
            ui.looks[ui.class + ui.style * 5] = serde_json::from_value(v["design"].clone()).ok();
        }
        rig.capture(&mut g, r, t, w, h, &format!("tmp/gallery/{id}.png"))?;
        if bench {
            for quality in [3, 2, 1, 0] {
                g.options.quality = quality;
                let dst = rig.gpu.target("Benchmark", 1920, 1080, FORMAT, 1);
                let frame = view(&dst);
                let mut samples = Vec::new();
                let mut start = std::time::Instant::now();
                for i in 0..131 {
                    if i == 11 {
                        rig.gpu.d.poll(wgpu::PollType::wait_indefinitely())?;
                        start = std::time::Instant::now();
                    }
                    let a = std::time::Instant::now();
                    g.time += 1. / 100.;
                    g.actors.tick(&g.snapshot, &g.driver, t, 0.01);
                    rig.display.frame(
                        &rig.gpu,
                        &frame,
                        1920,
                        1080,
                        egui::RawInput::default(),
                        &mut g,
                        r,
                        t,
                    );
                    if i >= 11 {
                        samples.push(a.elapsed().as_secs_f32() * 1000.)
                    }
                }
                rig.gpu.d.poll(wgpu::PollType::wait_indefinitely())?;
                let fps = 120. / start.elapsed().as_secs_f32();
                // The card alone, one finished frame at a time.
                let mut card = Vec::new();
                if let Some(watch) = Stopwatch::new(&rig.gpu) {
                    for _ in 0..40 {
                        g.time += 1. / 100.;
                        card.push(watch.time(&rig.gpu, || {
                            rig.display.frame(
                                &rig.gpu,
                                &frame,
                                1920,
                                1080,
                                egui::RawInput::default(),
                                &mut g,
                                r,
                                t,
                            );
                        })?);
                    }
                    card.sort_by(f32::total_cmp);
                }
                samples.sort_by(f32::total_cmp);
                println!(
                    "{} 1080p quality {}   {:.1} fps   {:.2} ms median   {:.2} ms p95   {:.2} ms card",
                    id,
                    quality,
                    fps,
                    samples[60],
                    samples[114],
                    card.get(20).copied().unwrap_or(f32::NAN)
                );
            }
        }
    }
    Ok(())
}
