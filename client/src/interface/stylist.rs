//! Native controls shared by hero creation and the dressing mirrors at inns.
use super::{controller::Panel, hud::Hud, skin::*};
use crate::{content::Appearance, game::Game};
use serde_json::json;

fn style_row(ui: &mut Ink, pos: Pos2, label: &str, options: &[String], i: &mut usize) {
    ui.label(pos, LEFT, label, 15., GOLD);
    let at = pos + v(221., 0.);
    let r = center(at.x, at.y, 220., 40.);
    ui.gradient(
        r,
        alpha(rgb(0x12141f), 231),
        alpha(rgb(0x282933), 205),
        false,
    );
    ui.border(r, 1., BRASS);
    for side in [-1, 1] {
        let p = at + v(side as f32 * 91., 0.);
        let button = center(p.x, p.y, 38., 38.);
        let response = ui.sense(button, false);
        if response.hovered() {
            ui.flat(button, alpha(RIM, 42));
        }
        let color = if response.is_pointer_button_down_on() {
            WHITE
        } else {
            GOLD
        };
        ui.line(
            p + v(-side as f32 * 3., -7.),
            p + v(side as f32 * 3., 0.),
            2.3,
            color,
        );
        ui.line(
            p + v(-side as f32 * 3., 7.),
            p + v(side as f32 * 3., 0.),
            2.3,
            color,
        );
        if response.clicked() {
            *i = (*i as i32 + side).rem_euclid(options.len() as i32) as usize
        }
    }
    let label = center(at.x, at.y, 140., 38.);
    let action = ui.sense(label, false);
    if action.clicked() {
        *i = (*i + 1) % options.len()
    }
    if action.secondary_clicked() {
        *i = (*i + options.len() - 1) % options.len()
    }
    ui.title(
        at,
        CENTER,
        &options[*i],
        16.,
        if action.hovered() { GOLD } else { PALE },
    );
}
fn palette(ui: &mut Ink, pos: Pos2, label: &str, range: &[(String, u32)], choice: &mut usize) {
    let step = 334. / range.len() as f32;
    let mut name = &range[*choice].0;
    for (i, (title, rgb24)) in range.iter().enumerate() {
        let at = pos + v(step * (i as f32 + 0.5) - 1.5, 31.);
        let r = center(at.x, at.y, step - 1., 30.);
        let res = ui.sense(r, false);
        if res.clicked() {
            *choice = i
        }
        let over = res.hovered();
        if over {
            name = title
        }
        let color = rgb(*rgb24);
        let ring = if i == *choice {
            GOLD
        } else if over {
            PALE
        } else {
            rgb(0x6a5144)
        };
        let rad = if i == *choice || over { 11.3 } else { 10. };
        ui.p().circle_filled(at, rad + 1.9, SHADE);
        ui.p().circle_filled(at, rad - 0.8, color);
        ui.p()
            .circle_stroke(at, rad, (if i == *choice { 2.3 } else { 1. }, ring));
        if i == *choice {
            ui.p().circle_filled(at, 3.8, alpha(SHADE, 200));
            ui.p().circle_filled(at, 2.4, GOLD);
        }
    }
    ui.label(pos, LEFT, label, 15., GOLD);
    ui.label(pos + v(331., 0.), RIGHT, name, 15., PALE);
}

pub(super) fn choices(ui: &mut Ink, origin: Pos2, a: &mut Appearance, initial: Appearance) {
    let s = &ui.rules.styles;
    style_row(ui, origin + v(0., 20.), "Hairstyle", &s.cuts, &mut a.cut);
    style_row(
        ui,
        origin + v(0., 70.),
        "Facial hair",
        &s.beards,
        &mut a.beard,
    );
    style_row(ui, origin + v(0., 120.), "Details", &s.marks, &mut a.marks);
    ui.rule(origin.x, origin.y + 159., 331.);
    palette(ui, origin + v(0., 182.), "Complexion", &s.skin, &mut a.skin);
    palette(
        ui,
        origin + v(0., 253.),
        "Hair colour",
        &s.hair,
        &mut a.hair,
    );
    palette(ui, origin + v(0., 324.), "Eyes", &s.iris, &mut a.iris);
    if ui.button(
        Rect::from_min_size(origin + v(0., 386.), v(161., 36.)),
        "Shuffle",
        false,
        true,
    ) {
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
    if ui.button(
        Rect::from_min_size(origin + v(170., 386.), v(161., 36.)),
        "Reset",
        false,
        initial != *a,
    ) {
        *a = initial
    }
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
    pub fn mirror(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let me = &g.snapshot.me;
        let styles = &ui.rules.styles;
        let old = me
            .appearance
            .unwrap_or(styles.presets[me.look().identity()]);
        let next = self.reflection.get_or_insert(old);
        let p = r.min;
        let right = p + v(425., 91.);
        choices(ui, right, next, old);
        let changed = *next != old;
        let mut look = me.look();
        look.appearance = Some(Appearance {
            hide: true,
            ..*next
        });
        let image = Rect::from_min_size(p + v(26., 91.), v(357., 412.));
        ui.gradient(image, rgb(0x303b4f), rgb(0x10121c), false);
        for i in 0..10 {
            ui.p().add(Shape::ellipse_filled(
                image.center() - v(0., 24.),
                v(103. + i as f32 * 6., 113. + i as f32 * 7.),
                alpha(rgb(0xc49359), 11),
            ));
        }
        rotate(ui, image, &mut self.turn);
        let tex = if self.page == 0 {
            ui.requests.close_up(&look, self.turn)
        } else {
            ui.requests.request(&look, Some(self.turn))
        };
        if self.page == 0 {
            mirror_glass(ui, image, tex)
        } else {
            ui.p().image(tex, image, UV, Color::WHITE);
            ui.border(image, 1.4, BRASS);
        }
        ui.label(
            image.center_bottom() + v(0., 22.),
            CENTER,
            "‹   Drag to rotate   ›",
            15.,
            MUTED,
        );
        if ui.button(
            box_at(p.x + 26., p.y + 555., 145., 38.),
            if self.page == 0 {
                "Full outfit"
            } else {
                "Close-up"
            },
            false,
            true,
        ) {
            self.page = 1 - self.page;
        }
        if ui.button(
            box_at(p.x + 181., p.y + 555., 202., 38.),
            "Back to conversation",
            false,
            true,
        ) {
            self.open(g, Panel::Talk);
            return;
        }
        ui.label(
            p + v(425., 538.),
            LEFT,
            format!("Purse   ·   {} copper", me.coins),
            15.,
            if me.coins >= styles.fee { GOLD } else { RED },
        );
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
            format!("Apply   ·   {} copper", styles.fee)
        };
        if ui.button(box_at(right.x, p.y + 555., 331., 38.), &label, true, ready) {
            g.send(json!({"t":"mirror","npc":self.npc,"appearance":self.reflection}));
            self.open(g, Panel::Talk)
        }
    }
}
