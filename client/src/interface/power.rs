//! What the hands are doing and what they have gathered: cast bars, the
//! resource of a path and the light that runs around a ready key.
use super::{hud::Hud, skin::*};
use crate::{
    content::{Gauge, Pool, Resource, Rules},
    game::Game,
    net::replication::Casting,
};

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
/// Height of the bar for whoever pays with Focus or Energy.
const POOL: f32 = 13.;
/// The two colours of a pool.
pub fn pool_tones(pool: Pool) -> (Color, Color) {
    match pool {
        Pool::Mana => (rgb(0x2483e3), rgb(0x123682)),
        Pool::Focus => (rgb(0xe0913f), rgb(0x74360f)),
        Pool::Energy => (rgb(0xf0d443), rgb(0x7d5f0c)),
    }
}
impl Hud {
    /// How far everything above the bars moves up to make room.
    pub fn crown(&self, ui: &Ink, g: &Game) -> f32 {
        let path = g.snapshot.me.path(ui.rules);
        let pool = if path.pool == Pool::Mana { 0. } else { POOL + 3. };
        self.bars(ui, g).deck() - pool
    }
    pub fn power(&self, ui: &mut Ink, g: &Game, deck: f32) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let path = p.path(rules);
        let x = ui.screen.center().x;
        let mut top = deck;
        if path.pool != Pool::Mana {
            // Whoever watches this bar all the time finds it above the keys.
            top -= POOL + 3.;
            let r = center(x, top + POOL * 0.5 - 1., 296., POOL);
            let (a, b) = pool_tones(path.pool);
            let text = format!("{:.0}", p.energy.floor());
            super::units::meter(ui, r, p.energy, p.max_mana, a, b, &text);
            ui.border(r.expand(1.), 1., RIM);
        }
        if let Some(resource) = &path.resource {
            let bed = self.gauge(ui, g, resource, pt(x, top - 16.));
            if ui.under(bed) {
                let list = |names: Vec<&str>| names.join(", ");
                let known = path.spells.iter().filter(|s| p.knows(s) && !s.passive);
                let build = known.clone().filter(|s| s.gain > 0.);
                let build = list(build.map(|s| s.name.as_str()).collect());
                let spend = list(known.filter(|s| s.spend > 0.).map(|s| s.name.as_str()).collect());
                let mut text = resource.note.clone();
                if !build.is_empty() {
                    text += &format!("\n\nFrom {build}.")
                }
                if !spend.is_empty() {
                    text += &format!("\n\nFor {spend}.")
                }
                let title = super::book::capital(&resource.name);
                ui.hint(bed, title, text, resource.tint.paint());
            }
        }
        if let Some(casting) = p.casting {
            let r = center(x + 15., top - 51., 296., 23.);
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
    /// What the path has gathered, in the way that path counts.
    fn gauge(&self, ui: &Ink, g: &Game, resource: &Resource, at: Pos2) -> Rect {
        let tone = resource.tint.paint();
        let amount = g.gathered(ui.rules, resource);
        let max = resource.max as f32;
        let picture = (resource.sheet.as_str(), resource.icon);
        if resource.style != Gauge::Pips {
            let r = center(at.x + 13., at.y, 262., 17.);
            let bed = Rect::from_min_max(r.min - v(33., 5.), r.max + v(7., 5.));
            ui.p().rect_filled(bed, 5., alpha(SHADE, 196));
            let heat = (amount / max).min(1.);
            let text = if resource.style == Gauge::Heat {
                // Nobody can say how full a fire is. It gets hotter.
                format!("{amount:.0} a second")
            } else {
                format!("{amount:.0} / {max:.0}")
            };
            let hot = resource.style == Gauge::Heat && amount > 0.;
            let flicker = if hot { (g.time * 9.).sin() * 0.05 } else { 0. };
            let top = tone.lerp_to_gamma(WHITE, (0.45 * heat + flicker).clamp(0., 1.));
            super::units::meter(ui, r, amount.min(max), max, top, dim(tone, 0.4), &text);
            ui.border(r.expand(1.), 1., RIM);
            let coin = pt(r.left() - 17., at.y);
            let light = if amount > 0. { Color::WHITE } else { Color::from_gray(110) };
            ui.coin(picture, coin, 13., 28, 0., light);
            ui.p().circle_stroke(coin, 13., (1.6, if amount > 0. { tone } else { BRASS }));
            return bed;
        }
        let count = amount.round() as usize;
        let n = resource.max as usize;
        // Ten small ones or a few large ones.
        let k = if n > 6 { 1. } else { 1.24 };
        let step = 26. * k + 3. * (k - 1.);
        let bed = center(at.x, at.y, step * n as f32 + 12., 28. * k);
        ui.p().rect_filled(bed, 14. * k, alpha(SHADE, 196));
        ui.p()
            .rect_stroke(bed, 14. * k, (1., alpha(BRASS, 200)), StrokeKind::Inside);
        let full = count >= n;
        for i in 0..n {
            let at = pt(at.x + (i as f32 - (n - 1) as f32 * 0.5) * step, at.y);
            if i >= count {
                ui.coin(picture, at, 9. * k, 24, 0., Color::from_gray(66));
                ui.p().circle_stroke(at, 9.5 * k, (1.2, rgb(0x343b49)));
                continue;
            }
            let beat = (g.time * 4.2 - i as f32 * 0.55).sin() * 0.5 + 0.5;
            let halo = if full { 14.5 + 2.5 * beat } else { 13. };
            for (r, a) in [(halo, 40), (halo * 0.85, 66)] {
                ui.p().circle_filled(at, r * k, alpha(tone, a));
            }
            ui.coin(picture, at, 10.5 * k, 28, 0., Color::WHITE);
            ui.p().circle_stroke(at, 10.8 * k, (1.6, tone));
        }
        bed
    }
}
