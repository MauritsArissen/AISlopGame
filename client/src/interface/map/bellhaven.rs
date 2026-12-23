//! Bellhaven's street guide. All pins refer to live site records. The
//! map origin, building directions and thresholds match the walking chart.
use super::{Game, Hud, Quest, Rules, arrow, pin, trail_dots};
use crate::{content::Site, interface::skin::*};
use glam::Vec2 as Ground;

pub(super) fn coordinates(p: Ground) -> Ground {
    p / 224. + Ground::splat(0.5)
}

pub(super) fn venue(r: &Rules, room: usize) -> Option<&str> {
    r.venues
        .get(room.checked_sub(1)?)
        .map(String::as_str)
        .filter(|s| !s.is_empty())
}

pub(super) fn neighborhood(p: Ground) -> Option<&'static str> {
    if p.length_squared() > 71. * 71. || p.x < -39. {
        return None;
    }
    Some(match (p.x, p.y) {
        (x, z) if z < -34. && x > 22. => "Printer’s Hill",
        (_, z) if z < -34. => "Wolf Gate",
        (x, z) if z > 35. && x > 0. => "Miller’s Common",
        (_, z) if z > 35. => "The Low Orchard",
        (x, _) if x > 33. => "Copper Row",
        (x, _) if x < -21. => "The Old Quay",
        (_, z) if z < -21. => "Bell Rise",
        (x, z) if z > 4. && x > 4. => "Tinkers’ Crescent",
        (_, z) if z > 17. => "Penny Well",
        _ => "Bellhaven",
    })
}

fn directory<'a>(rules: &'a Rules, tab: usize, class: usize) -> Vec<(&'a Site, &'a str)> {
    let own = rules.npcs.iter().find(|n| n.trainer == Some(class));
    let mut list = Vec::new();
    if tab == 1 {
        let mut schools = rules
            .npcs
            .iter()
            .filter(|n| n.trainer.is_some())
            .collect::<Vec<_>>();
        schools.sort_by_key(|n| (n.trainer != Some(class), n.trainer));
        for n in schools {
            list.push((n, n.role.strip_suffix(" trainer").unwrap_or(&n.role)));
        }
    } else {
        let sites: &[(&str, &str)] = if tab == 2 {
            &[
                ("tor", "Smithing"),
                ("ama", "Alchemy"),
                ("hester", "Tailoring"),
                ("pim", "Cooking"),
                ("beauregard", "Jewelcrafting"),
                ("edwin", "Woodworking"),
                ("laurel", "Leatherworking"),
                ("wren", "Craft supplies"),
            ]
        } else {
            if let Some(n) = own {
                list.push((n, "Your class trainer"));
            }
            &[
                ("min", "Inn & hearthstone"),
                ("ness", "Supplies & bags"),
                ("mira", "Maps & charts"),
                ("sol", "Stables"),
                ("tor", "Arms & armour"),
                ("orrin", "Bell keeper"),
                ("ida", "Hunt captain"),
                ("hollis", "Notices & books"),
                ("lark", "River warden"),
            ]
        };
        for &(id, desc) in sites {
            if let Some(n) = rules.npc(id) {
                list.push((n, desc));
            }
        }
    }
    list
}

fn address<'a>(r: &'a Rules, n: &Site) -> &'a str {
    venue(r, n.room).unwrap_or(match n.id.as_str() {
        "orrin" => "Bell Square",
        "ida" => "Wolf Gate",
        "ness" => "Reed Provisions",
        "mira" => "The Gilt Map",
        "wren" => "Little Colours",
        "lark" => "West Ferry",
        _ => "Bellhaven",
    })
}

fn badge(ui: &Ink, p: Pos2, i: usize, highlight: bool, selected: bool) {
    let edge = if selected {
        AQUA
    } else if highlight {
        GOLD
    } else {
        rgb(0xd7b171)
    };
    let face = if selected {
        rgb(0x144155)
    } else if highlight {
        rgb(0x804124)
    } else {
        rgb(0x261d1e)
    };
    ui.p().circle(p, 12., face, (2.3, SHADE));
    ui.p().circle_stroke(p, 11., (1.7, edge));
    ui.title(
        p,
        CENTER,
        format!("{}", i + 1),
        15.,
        if highlight || selected { WHITE } else { PALE },
    );
}
fn label(ui: &Ink, p: Pos2, name: &str) {
    let width = 9.8 * name.chars().count() as f32 + 21.;
    let rim = center(p.x, p.y, width, 24.);
    ui.p().rect_filled(rim, 5., alpha(rgb(0x38241b), 210));
    ui.p()
        .rect_stroke(rim, 5., (1., alpha(GOLD, 172)), StrokeKind::Inside);
    ui.title(p, CENTER, name, 15., PALE);
}

impl Hud {
    pub(super) fn bellhaven(&mut self, ui: &mut Ink, g: &mut Game, area: Rect) {
        let r = ui.rules;
        let width = (area.height() * 1.19).min(area.width() - 298.);
        let map = Rect::from_min_size(area.min, v(width, area.height()));
        let margin = area.height() / 154.;
        let mid = glam::vec2(1., 2.);
        let pos = |x: Ground| map.center() + v(x.x - mid.x, x.y - mid.y) * margin;
        let uv = coordinates(mid);
        let texture = Rect::from_center_size(pt(uv.x, uv.y), map.size() / (224. * margin));
        ui.p().image(ui.art.bellhaven.id(), map, texture, WHITE);
        ui.border(map.expand(3.), 2., RIM);
        let pressed = ui.sense(map, false);
        let inner = map.shrink(13.);
        let x = map.right() + 22.;
        let width = area.right() - x;
        let base = area.top();
        let lower = area.bottom();
        ui.title(
            pt(x + width / 2., base + 16.),
            CENTER,
            "Town directory",
            21.,
            GOLD,
        );
        let size = (width - 12.) / 3.;
        for (i, s) in ["Services", "Schools", "Trades"].into_iter().enumerate() {
            if ui.button(
                box_at(x + (size + 6.) * i as f32, base + 39., size, 32.),
                s,
                self.town_tab == i,
                true,
            ) {
                self.town_tab = i;
            }
        }
        let entries = directory(r, self.town_tab, g.snapshot.me.c);
        let stride = ((area.height() - 143.) / entries.len() as f32).min(76.);
        let cursor = ui.pointer.filter(|at| map.contains(*at));
        let closest = cursor
            .and_then(|m| {
                entries
                    .iter()
                    .enumerate()
                    .map(|(i, (n, _))| (i, m.distance_sq(pos(n.pos()))))
                    .filter(|(_, d)| *d < 17. * 17.)
                    .min_by(|a, b| a.1.total_cmp(&b.1))
            })
            .map(|(i, _)| i);
        if let Some(m) = cursor.filter(|_| pressed.clicked()) {
            let shift = (m - map.center()) / margin;
            g.view.pin = Some(
                closest
                    .map(|i| entries[i].0.pos())
                    .unwrap_or(mid + glam::vec2(shift.x, shift.y)),
            );
        }
        if pressed.secondary_clicked() {
            g.view.pin = None;
        }
        let mut hover = None;
        for (i, (n, desc)) in entries.iter().enumerate() {
            let row = box_at(x, base + 85. + i as f32 * stride, width, stride - 3.);
            let touch = ui.sense(row, false);
            let over = touch.hovered() || Some(i) == closest;
            if over {
                hover = Some(i);
            }
            if touch.clicked() {
                g.view.pin = Some(n.pos());
            }
            let selected = g.view.pin.is_some_and(|p| p.distance(n.pos()) < 0.7);
            let ink = if selected {
                rgb(0x1d4855)
            } else if over {
                rgb(0x4c3726)
            } else if i % 2 == 0 {
                rgb(0x1a2129)
            } else {
                rgb(0x131b23)
            };
            ui.p().rect_filled(row, 4., ink);
            let anchor = row.left_center();
            badge(ui, anchor + v(21., 0.), i, over, selected);
            let tone = if selected {
                AQUA
            } else if over {
                GOLD
            } else {
                PALE
            };
            ui.title(anchor + v(44., -stride * 0.171), LEFT, *desc, 17., tone);
            let line = if self.town_tab == 1 {
                format!("{} · {}", n.name, address(r, n))
            } else {
                address(r, n).into()
            };
            ui.label(anchor + v(44., stride * 0.205), LEFT, line, 14., MUTED);
            if let Some(mark) = Quest::mark(&g.snapshot.me, r, &n.id) {
                ui.title(
                    row.right_center() - v(18., stride * 0.171),
                    RIGHT,
                    mark,
                    17.,
                    GOLD,
                );
            }
            if over {
                ui.hint(
                    row,
                    &n.name,
                    format!("{} · {}\nClick to mark the route", n.role, address(r, n)),
                    tone,
                )
            }
        }
        if let Some(i) = closest {
            let n = entries[i].0;
            let at = pos(n.pos());
            ui.hint(
                center(at.x, at.y, 36., 36.),
                &n.name,
                format!("{} · {}", n.role, address(r, n)),
                GOLD,
            );
        }
        // The small road plaques spare the shop fronts. All of the
        // directory's numbered badges point to the occupant, not a wall.
        for (x, z, text) in [
            (-23., -68., "Wolf Gate"),
            (-65., -9., "West Ferry"),
            (10., -26., "Bell Rise"),
            (67., -24., "Copper Row"),
            (-44., 67., "Low Orchard"),
            (45., 68., "Miller’s Common"),
        ] {
            let at = pos(glam::vec2(x, z));
            if map.shrink2(v(77., 14.)).contains(at) {
                label(ui, at, text);
            }
        }
        let compass = pt(map.right() - 34., map.top() + 31.);
        ui.p().circle(compass, 18., alpha(SHADE, 209), (1.6, GOLD));
        ui.title(compass, CENTER, "N", 19., GOLD);
        trail_dots(
            ui,
            self.trail.points(),
            if g.view.pin.is_some() { AQUA } else { GOLD },
            pos,
            |p| inner.contains(p),
        );
        if let Some(to) = g.view.pin.map(pos).filter(|v| inner.contains(*v)) {
            pin(ui, to, AQUA);
        }
        for (i, (n, _)) in entries.iter().enumerate() {
            let p = pos(n.pos());
            let selected = g.view.pin.is_some_and(|q| q.distance(n.pos()) < 0.7);
            if inner.contains(p) {
                badge(ui, p, i, Some(i) == hover, selected);
            }
        }
        if let Some(w) = r.waystones.iter().find(|n| n.id == "way_haven") {
            let at = pos(w.pos());
            ui.gem(at, 8.5, AQUA);
            ui.hint(
                center(at.x, at.y, 17., 17.),
                "Waystone",
                "Fast travel to discovered towns",
                AQUA,
            );
        }
        let player = pos(g.driver.pos);
        if inner.contains(player) {
            arrow(
                ui,
                player,
                v(g.driver.angle.sin(), g.driver.angle.cos()),
                11.,
                Color::WHITE,
            );
        }
        let footer = box_at(x, lower - 42., width, 34.);
        if let Some(to) = g.view.pin {
            let clear = box_at(footer.right() - 99., footer.top(), 99., footer.height());
            if ui.button(clear, "Clear pin", false, true) {
                g.view.pin = None;
            }
            ui.label(
                footer.left_center() + v(5., 0.),
                LEFT,
                format!("{:.0} m to pin", to.distance(g.driver.pos)),
                16.,
                AQUA,
            );
        } else {
            ui.label(
                footer.center(),
                CENTER,
                "Select a number to pin a route",
                15.,
                MUTED,
            );
        }
        ui.label(
            area.center_bottom() + v(0., 29.),
            CENTER,
            "Doorways face the pale notches   ·   Click to pin   ·   Right-click to clear",
            16.,
            PALE,
        );
    }
}
