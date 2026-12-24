//! Native controls shared by hero creation and the dressing mirrors at inns.
use super::{
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, Sign, inside},
};
use crate::{content::Appearance, game::Game};
use serde_json::json;

fn style_row(ui: &mut Ink, r: Rect, label: &str, options: &[String], i: &mut usize) {
    ui.label(r.left_center(), LEFT, label, 14.5, GOLD);
    let wide = (r.width() - 100.).min(236.);
    let field = Rect::from_min_max(pt(r.right() - wide, r.top()), r.max).shrink2(v(0., 3.));
    ui.p()
        .rect(field, 5., rgb(0x080b12), (1., BRASS), StrokeKind::Inside);
    for ahead in [false, true] {
        let x = if ahead { field.right() - 15. } else { field.left() + 15. };
        if ui.turner(pt(x, field.center().y), ahead, true) {
            let step = if ahead { 1 } else { options.len() - 1 };
            *i = (*i + step) % options.len()
        }
    }
    let label = field.shrink2(v(31., 0.));
    let action = ui.sense(label, false);
    if action.clicked() {
        *i = (*i + 1) % options.len()
    }
    if action.secondary_clicked() {
        *i = (*i + options.len() - 1) % options.len()
    }
    let c = if action.hovered() { GOLD } else { PALE };
    let size = ui.fit(&options[*i], 15., label.width());
    ui.title(label.center(), CENTER, &options[*i], size, c);
}
fn palette(ui: &mut Ink, r: Rect, label: &str, range: &[(String, u32)], choice: &mut usize) {
    let step = r.width() / range.len() as f32;
    let mut name = &range[*choice].0;
    let y = r.top() + 36.;
    let size = (step * 0.42).min(11.5);
    for (i, (title, rgb24)) in range.iter().enumerate() {
        let at = pt(r.left() + step * (i as f32 + 0.5), y);
        let swatch = Rect::from_center_size(at, v(step, 28.));
        let res = ui.sense(swatch, false);
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push((format!("{label} {i}"), swatch)));
        if res.clicked() {
            *choice = i
        }
        let (on, over) = (i == *choice, res.hovered());
        if over {
            name = title
        }
        let size = if on || over { size + 1. } else { size - 1. };
        ui.p().circle_filled(at, size + 2., SHADE);
        ui.p().circle_filled(at, size, rgb(*rgb24));
        let (width, ring) = match (on, over) {
            (true, _) => (2.4, GOLD),
            (_, true) => (1.2, PALE),
            _ => (1., rgb(0x6a5144)),
        };
        ui.p().circle_stroke(at, size + 0.5, (width, ring));
    }
    ui.label(r.min + v(0., 11.), LEFT, label, 14.5, GOLD);
    ui.label(pt(r.right(), r.top() + 11.), RIGHT, name, 14., PALE);
}

/// Everything about a face, in as much height as there is. Returns what lies
/// below the last button.
pub(super) fn choices(ui: &mut Ink, room: Rect, a: &mut Appearance, initial: Appearance) -> f32 {
    let s = &ui.rules.styles;
    let k = (room.height() / 366.).clamp(0.82, 1.12);
    let mut y = room.top();
    let mut next = |high: f32| {
        let r = box_at(room.left(), y, room.width(), high * k);
        y += high * k;
        r
    };
    style_row(ui, next(40.), "Hairstyle", &s.cuts, &mut a.cut);
    style_row(ui, next(40.), "Facial hair", &s.beards, &mut a.beard);
    style_row(ui, next(40.), "Details", &s.marks, &mut a.marks);
    next(10.);
    palette(ui, next(64.), "Complexion", &s.skin, &mut a.skin);
    palette(ui, next(64.), "Hair colour", &s.hair, &mut a.hair);
    palette(ui, next(64.), "Eyes", &s.iris, &mut a.iris);
    let foot = next(40.);
    let half = (foot.width() - 8.) * 0.5;
    let button = box_at(foot.left(), foot.top() + 2., half, 34.);
    if ui.button(button, "Shuffle", false, true) {
        let mut seed = ui.ui.input(|i| i.time.to_bits());
        let mut pick = |count: usize| {
            seed ^= seed << 13;
            seed ^= seed >> 7;
            seed ^= seed << 17;
            seed as usize % count
        };
        a.cut = pick(s.cuts.len());
        a.beard = if initial.beard == 0 && pick(5) != 0 {
            0
        } else {
            pick(s.beards.len())
        };
        a.marks = pick(s.marks.len());
        a.hair = pick(s.hair.len());
        a.skin = pick(s.skin.len());
        a.iris = pick(s.iris.len());
    }
    let back = button.translate(v(half + 8., 0.));
    if ui.button(back, "Reset", false, initial != *a) {
        *a = initial
    }
    foot.bottom()
}

pub(super) fn rotate(ui: &mut Ink, rect: Rect, angle: &mut f32) {
    let action = ui.sense(rect, true);
    if action.dragged() {
        *angle += action.drag_motion().x * 0.012
    }
    if action.double_clicked() {
        *angle = -0.12
    }
}

// Clip the same live render to a gilt glass. The reference rectangle is
// the full camera image, so cutting it to an oval never stretches the face.
pub(super) fn mirror_glass(ui: &Ink, r: Rect, tex: TextureId) {
    use egui::epaint::Vertex;
    let at = r.center();
    let radius = r.size() * 0.43;
    let point = |u: f32, k: f32| Vec2::angled(u * std::f32::consts::TAU) * radius * k;
    for (delta, c) in [
        (12., alpha(SHADE, 119)),
        (9., rgb(0x301e18)),
        (7., RIM),
        (5.5, rgb(0x683824)),
        (2.6, SHADE),
    ] {
        ui.p()
            .add(Shape::ellipse_filled(at, radius + Vec2::splat(delta), c));
    }
    let mut glass = Mesh::default();
    let mut face = Mesh::with_texture(tex);
    glass.colored_vertex(at - v(0., radius.y * 0.24), rgb(0x936b47));
    face.vertices.push(Vertex {
        pos: at,
        uv: pt(0.5, 0.5),
        color: Color::WHITE,
    });
    for i in 0..=96 {
        let d = point(i as f32 / 96., 1.);
        glass.colored_vertex(
            at + d,
            Color::from_rgb(
                (31.0 - 8.0 * d.y / radius.y) as u8,
                (36.0 - 16.0 * d.y / radius.y) as u8,
                (53.0 - 18.0 * d.y / radius.y) as u8,
            ),
        );
        face.vertices.push(Vertex {
            pos: at + d,
            uv: pt(0.5, 0.5) + d / r.size(),
            color: Color::WHITE,
        });
        if i > 0 {
            glass.add_triangle(0, i, i + 1);
            face.add_triangle(0, i, i + 1);
        }
    }
    ui.p().add(glass);
    ui.p().add(face);
    ui.p().add(Shape::ellipse_stroke(at, radius, (1.8, GOLD)));
    for i in 0..4 {
        let angle = i as f32 * 0.25;
        for side in [-1., 1.] {
            let fan = (0..=16)
                .map(|j| {
                    let t = j as f32 / 16.;
                    at + point(
                        angle + side * t * 0.081,
                        1. + (9. + (1. - t).powi(2) * 13.) / radius.x,
                    )
                })
                .collect::<Vec<_>>();
            ui.p().add(Shape::line(fan.clone(), (4., rgb(0x461e10))));
            ui.p().add(Shape::line(fan, (1.7, GOLD)));
            ui.gem(
                at + point(angle + side * 0.043, 1. + 12. / radius.x),
                4.4,
                RIM,
            );
        }
        let centre = at + point(angle, 1. + 6. / radius.x);
        ui.gem(centre, 15., RIM);
        ui.gem(centre, 10., GOLD);
        ui.gem(centre, 7.3, rgb(0x2d95a6));
    }
}
impl Hud {
    pub fn mirror(&mut self, ui: &mut Ink, g: &mut Game) {
        let base = layout::side(ui.screen, 780., 560.);
        let sign = Emblem::Sign(Sign::Hero);
        let Some(r) = self.shell(ui, g, Panel::Mirror, base, "The inn mirror", sign) else {
            return;
        };
        if ui.tabs(r, &["Mirror", "Talk"], 0).is_some() {
            self.open(g, Panel::Talk);
            return;
        }
        let me = &g.snapshot.me;
        let styles = &ui.rules.styles;
        let old = me.appearance.unwrap_or(styles.presets[me.look().preset()]);
        let next = self.reflection.get_or_insert(old);
        let room = inside(r);
        let image = Rect::from_min_max(room.min, pt(room.left() + 368., room.bottom() - 42.));
        let right = Rect::from_min_max(pt(image.right() + 22., room.top()), room.max);
        choices(ui, Rect::from_min_max(right.min, right.max - v(0., 72.)), next, old);
        let changed = *next != old;
        let mut look = me.look();
        look.appearance = Some(Appearance {
            hide: true,
            ..*next
        });
        ui.niche(image);
        rotate(ui, image, &mut self.turn);
        // The figure keeps its shape, whatever room there is.
        let high = image.height().min(image.width() / 0.866);
        let figure = Rect::from_center_size(image.center(), v(high * 0.866, high));
        if self.page == 0 {
            let tex = ui.requests.close_up(&look, self.turn);
            mirror_glass(ui, figure, tex)
        } else {
            let tex = ui.requests.request(&look, Some(self.turn));
            ui.p().image(tex, figure, UV, Color::WHITE);
        }
        let foot = pt(image.left() + 2., room.bottom() - 16.);
        ui.label(foot, LEFT, "Drag to turn", 13.5, MUTED);
        let label = if self.page == 0 { "Full outfit" } else { "Close-up" };
        let button = box_at(image.right() - 132., room.bottom() - 34., 132., 34.);
        if ui.button(button, label, false, true) {
            self.page = 1 - self.page;
        }
        let purse = pt(right.right() - 2., room.bottom() - 52.);
        let c = if me.coins >= styles.fee { WHITE } else { RED };
        let left = ui.coins(purse, me.coins, 15., c);
        ui.label(pt(left - 8., purse.y), RIGHT, "You have", 14., MUTED);
        let ready = changed
            && me.coins >= styles.fee
            && me.combat <= 0.
            && me.gather.is_none()
            && !me.mounted;
        let label = if me.mounted {
            "Dismount to apply".into()
        } else if me.combat > 0. || me.gather.is_some() {
            "Finish what you’re doing".into()
        } else {
            format!("Apply  ·  {} copper", styles.fee)
        };
        let apply = box_at(right.left(), room.bottom() - 34., right.width(), 34.);
        if ui.button(apply, &label, true, ready) {
            g.send(json!({"t":"mirror","npc":self.npc,"appearance":self.reflection}));
            self.open(g, Panel::Talk)
        }
    }
}
