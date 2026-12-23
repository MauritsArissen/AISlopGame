//! What the hands are doing and what they have gathered: cast bars, the five
//! gems of the class resource and the light that runs around a ready key.
use super::{hud::Hud, skin::*};
use crate::{content::Rules, game::Game, net::replication::Casting};
use std::f32::consts::TAU;

fn dim(c: Color, k: f32) -> Color {
    Color::from_rgb(
        (c.r() as f32 * k) as u8,
        (c.g() as f32 * k) as u8,
        (c.b() as f32 * k) as u8,
    )
}
/// A bar in the light of the spell. A channel empties, a cast fills.
pub fn cast_bar(ui: &Ink, r: Rect, casting: Casting, now: f64, rules: &Rules, full: bool) {
    let Some(spell) = rules.ability(casting.0) else {
        return;
    };
    let tone = spell.tint.paint();
    let k = casting.progress(now);
    ui.flat(r.expand(1.), SHADE);
    ui.gradient(r, rgb(0x1a1f2b), rgb(0x10131c), false);
    let fill = box_at(r.left(), r.top(), r.width() * k, r.height());
    ui.gradient(fill, tone, dim(tone, 0.42), false);
    let shine = box_at(r.left(), r.top(), r.width() * k, r.height() * 0.4);
    ui.flat(shine, Color::from_white_alpha(38));
    if k > 0.01 && k < 0.995 {
        let edge = fill.right_center();
        let glow = box_at(edge.x - 13., r.top(), 13., r.height());
        ui.gradient(glow, alpha(WHITE, 0), alpha(WHITE, 150), true);
        ui.flat(box_at(edge.x - 1., r.top(), 2., r.height()), WHITE);
    }
    ui.border(r.expand(1.), 1., RIM);
    let size = (r.height() * 0.68).clamp(11., 16.);
    if full {
        let left = casting.left(now);
        ui.title(r.left_center() + v(11., 0.), LEFT, &spell.name, size, WHITE);
        let text = format!("{left:.1}");
        ui.title(r.right_center() - v(9., 0.), RIGHT, text, size, PALE);
    } else {
        ui.label(r.center(), CENTER, &spell.name, size, WHITE);
    }
}
/// Sparks chase each other around a key that wants to be pressed.
pub fn beckon(ui: &Ink, r: Rect, time: f32, c: Color) {
    let beat = 0.5 + 0.5 * (time * 6.).sin();
    for i in 0..4 {
        let grow = 1. + i as f32 * 1.7;
        let strength = (118. - i as f32 * 27.) * (0.55 + 0.45 * beat);
        ui.p().rect_stroke(
            r.expand(grow),
            4. + grow,
            (2., alpha(c, strength as u8)),
            StrokeKind::Middle,
        );
    }
    let side = r.width() + 3.;
    let at = |u: f32| {
        let u = u.rem_euclid(1.) * 4.;
        let (k, f) = (u as usize, u.fract() * side);
        let c = r.expand(1.5);
        match k {
            0 => c.left_top() + v(f, 0.),
            1 => c.right_top() + v(0., f),
            2 => c.right_bottom() - v(f, 0.),
            _ => c.left_bottom() - v(0., f),
        }
    };
    for i in 0..4 {
        for j in 0..7 {
            let u = time * 0.45 + i as f32 / 4. - j as f32 * 0.012;
            let k = 1. - j as f32 / 7.;
            let c = if j == 0 {
                WHITE
            } else {
                alpha(c, (230. * k) as u8)
            };
            ui.p().circle_filled(at(u), 2.5 * k + 0.4, c);
        }
    }
}
impl Hud {
    pub fn power(&self, ui: &mut Ink, g: &Game) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let class = &rules.classes[p.c];
        let tone = class.resource.tint.paint();
        let (x, y) = (ui.screen.center().x, ui.screen.bottom() - 124.);
        let max = class.resource.max;
        let step = 31.;
        let width = step * max as f32 + 20.;
        let bed = center(x, y, width, 25.);
        ui.p().rect_filled(bed, 12.5, alpha(SHADE, 196));
        ui.p()
            .rect_stroke(bed, 12.5, (1., alpha(BRASS, 200)), StrokeKind::Inside);
        let full = p.charge >= max;
        for i in 0..max {
            let at = pt(x + (i as f32 - (max - 1) as f32 * 0.5) * step, y);
            if i >= p.charge {
                ui.gem(at, 7.5, rgb(0x272d3a));
                continue;
            }
            let beat = (g.time * 4.2 - i as f32 * 0.55).sin() * 0.5 + 0.5;
            let halo = if full { 13. + 3. * beat } else { 12. };
            for (r, a) in [(halo, 34), (halo * 0.78, 52)] {
                ui.p().circle_filled(at, r, alpha(tone, a));
            }
            ui.gem(at, 9.5, tone);
            for j in 0..4 {
                let d = Vec2::angled(TAU * j as f32 / 4.) * (10. + 2.5 * beat);
                ui.line(at + d * 0.8, at + d * 1.15, 1., alpha(PALE, 170));
            }
        }
        if ui.under(bed) {
            let path = p.path(rules);
            let build = path.spells.iter().filter(|s| p.knows(s) && s.gain > 0);
            let spend = path.spells.iter().filter(|s| p.knows(s) && s.spend > 0);
            let list = |names: Vec<&str>| names.join(", ");
            ui.hint(
                bed,
                format!("{}  ·  {} of {max}", class.resource.name, p.charge),
                format!(
                    "Kindled by {}.\n\nSpent by {}.",
                    list(build.map(|s| s.name.as_str()).collect()),
                    list(spend.map(|s| s.name.as_str()).collect()),
                ),
                tone,
            );
        }
        if let Some(casting) = p.casting {
            let y = ui.screen.bottom() - 159.;
            let r = center(x + 15., y, 296., 23.);
            let plate = box_at(r.left() - 36., r.top() - 6., r.width() + 45., 35.);
            ui.p().rect_filled(plate, 5., alpha(SHADE, 205));
            ui.p()
                .rect_stroke(plate, 5., (1.2, BRASS), StrokeKind::Inside);
            if let Some(spell) = rules.ability(casting.0) {
                let icon = box_at(r.left() - 32., r.top() - 2., 27., 27.);
                ui.icon(&spell.sheet, spell.icon, icon, RIM);
            }
            cast_bar(ui, r, casting, g.realm_seconds(), rules, true);
        }
    }
}
