use super::skin::*;
use crate::{
    actors::Look,
    game::{Game, Mode},
    net::VERSION,
};
use egui::{Key, TextEdit};

pub struct Entrance {
    pub username: String,
    password: String,
    register: bool,
    pub selected: Option<usize>,
    pub creating: bool,
    pub class: usize,
    pub spec: usize,
    pub style: usize,
    pub customizing: bool,
    pub full: bool,
    pub looks: [Option<crate::content::Appearance>; 10],
    pub name: String,
    pub angle: f32,
    choice: u32,
    legacy: bool,
    claim: String,
}
impl Default for Entrance {
    fn default() -> Self {
        Self {
            username: String::new(),
            password: String::new(),
            register: false,
            selected: None,
            creating: false,
            class: 0,
            spec: 0,
            style: 0,
            customizing: false,
            full: false,
            looks: [None; 10],
            name: String::new(),
            angle: -0.12,
            choice: 0,
            legacy: false,
            claim: String::new(),
        }
    }
}
fn crest(ui: &Ink, p: Pos2, k: f32) {
    let point = |x: f32, y: f32| p + v(x, y) * k;
    let shadow = rgb(0x48250b);
    let poly = |points: Vec<Pos2>, c: Color| {
        ui.p()
            .add(Shape::convex_polygon(points, c, (1.2 * k, shadow)))
    };
    for side in [-1., 1.] {
        for (i, (a, b, c)) in [(54., -23., -2.), (46., -4., 10.), (34., 11., 17.)]
            .into_iter()
            .enumerate()
        {
            let y = i as f32 * 11. - 8.;
            poly(
                vec![
                    point(10. * side, y),
                    point(a * side, b),
                    point((a - 10.) * side, c),
                    point(14. * side, y + 12.),
                ],
                GOLD,
            );
            ui.line(
                point(14. * side, y + 8.),
                point((a - 13.) * side, c - 3.),
                1.8 * k,
                BRASS,
            );
        }
        for (x, y) in [(25., -35.), (32., -21.)] {
            poly(
                vec![
                    point(9. * side, -7.),
                    point(x * side, y),
                    point(18. * side, 2.),
                ],
                RIM,
            );
        }
    }
    for sign in [-1., 1.] {
        poly(
            vec![point(-11., 0.), point(0., sign * 44.), point(11., 0.)],
            GOLD,
        );
    }
    ui.p().circle(point(0., 0.), 18.8 * k, BRASS, (k, shadow));
    ui.p()
        .circle(point(0., 0.), 16.7 * k, rgb(0x12283d), (2.3 * k, PALE));
    poly(
        vec![
            point(0., -23.),
            point(12., 0.),
            point(0., 24.),
            point(-12., 0.),
        ],
        GOLD,
    );
    let gem = vec![
        point(0., -17.),
        point(7.7, 0.),
        point(0., 18.),
        point(-7.7, 0.),
    ];
    poly(gem, rgb(0x27cefc));
    ui.p().add(Shape::convex_polygon(
        vec![point(0., -14.), point(-6.5, 0.), p],
        Color::WHITE,
        Stroke::NONE,
    ));
    ui.p().add(Shape::convex_polygon(
        vec![point(0., 15.), point(6.5, 0.), p],
        rgb(0x1265b8),
        Stroke::NONE,
    ));
}
fn brand(ui: &Ink, x: f32, y: f32, s: f32) {
    ui.rule(x - 165. * s, y, 330. * s);
    crest(ui, pt(x, y), 0.7 * s);
    let base = pt(x, y + 59. * s);
    for (offset, c) in [
        (6., SHADE),
        (4., rgb(0x633710)),
        (2., RIM),
        (0., rgb(0xffe6a3)),
    ] {
        let galley = ui.p().layout_no_wrap("EVERCHIME".into(), serif(65. * s), c);
        let min = base - galley.size() * 0.5;
        ui.p().galley(min + v(0., offset * s), galley, c);
    }
    let z = pt(x, y + 108. * s);
    for i in 0..14 {
        ui.p().add(Shape::ellipse_filled(
            z,
            v(135. + i as f32 * 4., 12. + i as f32 * 1.6) * s,
            Color::from_black_alpha(20),
        ));
    }
    ui.title(z, CENTER, "T H E   B R O K E N   C H O I R", 14.5 * s, GOLD);
}
fn edit(
    ui: &mut Ink,
    r: Rect,
    data: &mut String,
    id: &str,
    hint: &str,
    secret: bool,
    limit: usize,
    primary: bool,
) -> egui::Response {
    ui.block(r);
    ui.flat(r, alpha(rgb(0x060b15), 239));
    let edit = TextEdit::singleline(data)
        .id_salt(id)
        .frame(false)
        .char_limit(limit)
        .hint_text(hint)
        .desired_width(r.width() - 20.)
        .font(if primary { serif(20.) } else { body(19.) })
        .text_color(PALE)
        .password(secret)
        .vertical_align(egui::Align::Center)
        .horizontal_align(if primary {
            egui::Align::Center
        } else {
            egui::Align::LEFT
        });
    let res = ui.ui.put(r.shrink2(v(11., 3.)), edit);
    ui.border(r, 1.3, if res.has_focus() { GOLD } else { BRASS });
    ui.border(r.shrink(3.), 0.8, alpha(RIM, 80));
    res
}
fn status(ui: &mut Ink, g: &Game) {
    let pos = pt(41., 41.);
    let light = if g.online { GREEN } else { RED };
    for (r, c) in [
        (15., alpha(light, 13)),
        (10., alpha(light, 24)),
        (7., BRASS),
        (6., SHADE),
        (5., light),
    ] {
        ui.p().circle_filled(pos + v(0., 7.), r, c);
    }
    ui.title(
        pos + v(17., -2.),
        LEFT,
        if g.link.endpoint.local() {
            "Bellhaven Local"
        } else {
            "Bellhaven"
        },
        17.,
        GOLD,
    );
    let sub = if g.online {
        format!("{}  ·  {} playing", g.connection_name(), g.population)
    } else {
        "Connecting to realm…".to_string()
    };
    ui.label(pos + v(17., 19.), LEFT, sub, 14., WHITE);
    ui.label(
        pt(30., ui.screen.bottom() - 25.),
        LEFT,
        format!("EVERCHIME  /  {VERSION}"),
        14.,
        MUTED,
    );
}
impl Entrance {
    pub fn show(&mut self, ui: &mut Ink, g: &mut Game, quit: &mut bool) {
        let (w, h) = (ui.screen.width(), ui.screen.height());
        let (x, y) = (w * 0.5, h * 0.5 - 450.);
        let ratio = ui.art.haven.aspect_ratio();
        let width = w.max(h * ratio);
        let screen = ui.screen;
        let bg = Rect::from_center_size(
            screen.center() - v(0., (width / ratio - 900.) * 0.238),
            v(width, width / ratio),
        );
        ui.p().image(ui.art.haven.id(), bg, UV, Color::WHITE);
        let black = rgb(0x050a14);
        let transparent = Color::TRANSPARENT;
        for (r, a, b, horizontal) in [
            (
                box_at(0., 0., w, 210.),
                alpha(black, 212),
                transparent,
                false,
            ),
            (box_at(0., h - 221., w, 221.), transparent, black, false),
            (
                box_at(0., 0., w * 0.284, h),
                alpha(black, 225),
                transparent,
                true,
            ),
            (
                box_at(w * 0.676, 0., w * 0.324, h),
                transparent,
                alpha(black, 230),
                true,
            ),
        ] {
            ui.gradient(r, a, b, horizontal)
        }
        status(ui, g);
        if ui.button(
            box_at(w - 373., 28., 124., 36.),
            if g.options.mute {
                "Sound off"
            } else {
                "Sound on"
            },
            false,
            true,
        ) {
            g.options.mute = !g.options.mute;
            g.sound.push("click".into());
        }
        if ui.button(box_at(w - 109., 28., 75., 36.), "Quit", false, true) {
            *quit = true
        }
        if g.mode == Mode::Login {
            self.account(ui, g, x, y);
            return;
        }
        self.password.clear();
        brand(ui, x, y + 51., 1.);
        if ui.button(box_at(w - 238., 28., 119., 36.), "Sign out", false, true) {
            g.logout();
            return;
        }
        let some = !g.heroes.is_empty();
        if some
            && ui.button(
                box_at(36., 88., 160., 38.),
                if self.creating {
                    "My heroes"
                } else {
                    "New character"
                },
                false,
                self.creating || g.heroes.len() < 8,
            )
        {
            self.creating = !self.creating;
            self.legacy = false;
            self.angle = -0.12;
            g.error.clear()
        }
        let create = self.creating || !some;
        let left = x - 725.;
        let mut chosen = if create {
            ui.title(
                pt(left + 173., y + 245.),
                CENTER,
                "C H O O S E   A   C L A S S",
                15.,
                GOLD,
            );
            for i in 0..ui.rules.classes.len() {
                let class = &ui.rules.classes[i];
                let row = box_at(left, y + 267. + i as f32 * 78., 347., 69.);
                if self.choice_row(
                    ui,
                    row,
                    &Look::hero(i, self.style),
                    self.class == i,
                    &class.name,
                    &ui.rules.roles(i),
                    hex(&class.color),
                ) {
                    if self.class != i {
                        self.spec = 0;
                    }
                    self.class = i;
                    self.legacy = false;
                    self.angle = -0.125;
                    g.sound.push("open".into())
                }
            }
            for i in 0..2 {
                let pos = pt(x + (i as f32 - 0.5) * 156., y + 769.);
                let rect = Rect::from_center_size(pos, v(51., 51.));
                if ui.sense(rect, false).clicked() {
                    self.style = i;
                    self.angle = -0.12;
                }
                if i == self.style {
                    ui.p().circle_filled(pos, 26., alpha(GOLD, 127));
                }
                let mut sample = Look::hero(self.class, i);
                sample.appearance = self.looks[sample.class + 5 * sample.style];
                ui.portrait(
                    &sample,
                    pos,
                    19.,
                    if i == self.style { GOLD } else { BRASS },
                );
                if i != self.style {
                    ui.p().circle_filled(pos, 20., Color::from_black_alpha(92));
                }
            }
            ui.title(pt(x, y + 769.), CENTER, "Build", 15., PALE);
            Look::hero(self.class, self.style)
        } else {
            ui.title(
                pt(left + 173., y + 199.),
                CENTER,
                "Y O U R   H E R O E S",
                15.,
                GOLD,
            );
            let mut index = self.selected.unwrap_or_default().min(g.heroes.len() - 1);
            for (i, hero) in g.heroes.iter().enumerate() {
                let class = &ui.rules.classes[hero.c];
                let row = box_at(left, y + 226. + i as f32 * 74., 347., 67.);
                let path = ui.rules.path(hero.c, hero.spec);
                let sub = format!("{}  ·  {}  ·  {}", hero.level, class.name, path.role);
                if self.choice_row(
                    ui,
                    row,
                    &hero.look(),
                    i == index,
                    &hero.name,
                    &sub,
                    hex(&class.color),
                ) {
                    index = i;
                    self.angle = -0.12;
                }
            }
            self.selected = Some(index);
            g.heroes[index].look()
        };
        let class = &ui.rules.classes[chosen.class];
        let right = x + 388.;
        for i in 0..15 {
            ui.p().add(Shape::ellipse_filled(
                pt(right + 239., y + 452.),
                v(249. + i as f32 * 7., 275. + i as f32 * 10.),
                alpha(SHADE, 23),
            ));
        }
        if create {
            chosen.appearance = self.looks[chosen.class + 5 * chosen.style];
            for (i, title) in ["Class guide", "Customize"].iter().enumerate() {
                if ui.button(
                    box_at(right + 171. * i as f32, y + 151., 160., 42.),
                    title,
                    self.customizing == (i == 1),
                    true,
                ) {
                    self.customizing = i == 1;
                    self.angle = -0.12;
                    self.full = false;
                    g.sound.push("open".into());
                }
            }
        }
        let editing = create && self.customizing;
        if editing {
            let id = chosen.class + chosen.style * 5;
            let original = ui.rules.styles.presets[chosen.preset()];
            let colors = self.looks[id].get_or_insert(original);
            ui.title(pt(right, y + 235.), LEFT, "Appearance", 29., GOLD);
            ui.rule(right, y + 261., 331.);
            super::stylist::choices(ui, pt(right, y + 282.), colors, original);
            chosen.appearance = Some(*colors);
            if ui.button(
                box_at(right, y + 716., 331., 40.),
                if self.full { "Close-up" } else { "Full outfit" },
                false,
                true,
            ) {
                self.full = !self.full;
            }
        } else {
            ui.title(pt(right, y + 246.), LEFT, &class.name, 37., GOLD);
            let spec = if create {
                self.spec
            } else {
                g.heroes[self.selected.unwrap_or_default()].spec
            };
            let paths = &ui.rules.paths[chosen.class];
            let spec = spec.min(paths.len() - 1);
            let path = &paths[spec];
            ui.label(
                pt(right, y + 286.),
                LEFT,
                format!("{}   ·   {} {}", class.weapon, path.name, path.role),
                15.,
                hex(&class.color),
            );
            let end = ui.wrap(pt(right, y + 306.), 331., &class.intro, serif(15.), PALE);
            ui.rule(right, end + 11., 331.);
            let wide = (331. - 8. * (paths.len() - 1) as f32) / paths.len() as f32;
            for (i, p) in paths.iter().enumerate() {
                let r = box_at(right + i as f32 * (wide + 8.), end + 26., wide, 62.);
                let response = ui.sense(r, false);
                let tone = role_tone(&p.role);
                let lit = i == spec || create && response.hovered();
                let top = if lit { 0x32465a } else { 0x1c2430 };
                ui.gradient(r, rgb(top), rgb(0x121825), false);
                let edge = if i == spec { tone } else { BRASS };
                ui.border(r, if i == spec { 2. } else { 1. }, edge);
                let icon = Rect::from_min_size(r.min + v(6., 6.), v(24., 24.));
                ui.icon(&p.sheet, p.icon, icon, tone);
                ui.label(r.min + v(36., 18.), LEFT, &p.role, 13.5, tone);
                let name = if i == spec { GOLD } else { PALE };
                ui.title(r.min + v(wide * 0.5, 46.), CENTER, &p.name, 15., name);
                if response.clicked() && create && self.spec != i {
                    self.spec = i;
                    g.sound.push("click".into());
                }
            }
            let end = ui.wrap(pt(right, end + 99.), 331., &path.note, body(15.), PALE);
            ui.label(pt(right, end + 24.), LEFT, "STARTS WITH", 13., GOLD);
            let start = path.spells.iter();
            let start = start.filter(|s| s.level <= 1 && s.talent.is_none() && !s.hidden);
            let room = ((y + 735. - end - 40.) / 45.).floor().max(1.) as usize;
            for (i, ability) in start.take(room).enumerate() {
                let r = box_at(right, end + 40. + i as f32 * 45., 39., 39.);
                ui.spell(ability, r);
                ui.title(r.center() + v(33., 0.), LEFT, &ability.name, 16., PALE);
                let kind = if ability.passive {
                    "Always on"
                } else if ability.aim == "ground" {
                    "Area"
                } else {
                    ""
                };
                ui.label(pt(right + 327., r.center().y), RIGHT, kind, 13., GOLD);
                let row = Rect::from_min_size(r.min, v(332., 39.));
                ui.spell_tip(row, ability, path, None, format!("Level {}", ability.level));
            }
            ui.label(
                pt(right, y + 752.),
                LEFT,
                "You can change your path whenever you like.",
                14.,
                PALE,
            );
        }
        let hero = center(x, y + 445., 484., 559.);
        super::stylist::rotate(ui, hero, &mut self.angle);
        let close = editing && !self.full;
        if close {
            let id = ui.requests.close_up(&chosen, self.angle);
            super::stylist::mirror_glass(ui, hero, id);
        } else {
            for i in (0..10).rev() {
                ui.p().add(Shape::ellipse_filled(
                    pt(x, y + 688.),
                    v(81. + i as f32 * 9., 7. + i as f32 * 1.9),
                    Color::from_black_alpha(26),
                ));
            }
            let id = ui.requests.request(&chosen, Some(self.angle));
            ui.p().image(id, hero, UV, Color::WHITE);
        }
        ui.label(
            pt(x, y + 729.),
            CENTER,
            "‹      Drag to rotate      ›",
            15.,
            PALE,
        );
        let text = if create {
            let r = box_at(x - 278., y + 806., 233., 53.);
            edit(ui, r, &mut self.name, "hero", "Hero name", false, 16, true);
            let die = box_at(x - 41., r.top(), 46., r.height());
            if ui.button(die, "", false, true) {
                let names = [
                    "Aelwyn", "Calder", "Fenna", "Liora", "Thalen", "Ysra", "Odran", "Elynd",
                    "Dellwyn", "Korin", "Tessa", "Varen", "Riven", "Sorrel", "Brien", "Reva",
                ];
                self.name = names[self.choice as usize % names.len()].into();
                self.choice += 1;
            }
            let center = die.center();
            ui.border(Rect::from_center_size(center, v(19., 19.)), 1.6, GOLD);
            for d in [v(0., 0.), v(-5., -5.), v(5., -5.), v(5., 5.), v(-5., 5.)] {
                ui.p().circle_filled(center + d, 1.35, GOLD);
            }
            ui.hint(
                die,
                "Roll a name",
                "Pick another name for your character.",
                GOLD,
            );
            if ui.button(
                box_at(x + 394., y + 799., 212., 37.),
                if self.legacy {
                    "Create a new hero"
                } else {
                    "Claim an older hero"
                },
                false,
                true,
            ) {
                self.legacy = !self.legacy;
                self.claim.clear()
            }
            if self.legacy {
                edit(
                    ui,
                    box_at(x + 341., y + 842., 319., 39.),
                    &mut self.claim,
                    "claim",
                    "Original return key",
                    true,
                    128,
                    false,
                );
            }
            self.name.clone()
        } else {
            let hero = &g.heroes[self.selected.unwrap()];
            ui.title(pt(x - 139., y + 830.), CENTER, &hero.name, 28., GOLD);
            hero.name.clone()
        };
        let enter = ui.ui.input(|i| i.key_pressed(Key::Enter));
        let can = g.online && !g.busy && !text.is_empty();
        if ui.button(
            box_at(x + 17., y + 805., 263., 55.),
            if g.busy { "Entering…" } else { "ENTER WORLD" },
            true,
            can,
        ) || enter && can
        {
            g.enter(
                &text,
                &chosen,
                self.spec,
                create && !self.legacy,
                &self.claim,
            );
            self.claim.clear()
        }
        if !g.error.is_empty() {
            ui.label(pt(x, y + 881.), CENTER, &g.error, 16., RED);
        }
    }
    fn choice_row(
        &self,
        ui: &mut Ink,
        r: Rect,
        look: &Look,
        chosen: bool,
        name: &str,
        role: &str,
        c: Color,
    ) -> bool {
        let res = ui.sense(r, false);
        let high = res.hovered() || chosen;
        let accent = if chosen {
            GOLD
        } else if high {
            RIM
        } else {
            BRASS
        };
        ui.gradient(
            r,
            alpha(rgb(0x10121b), 228),
            alpha(
                if chosen { rgb(0x683416) } else { rgb(0x172134) },
                if high { 209 } else { 171 },
            ),
            true,
        );
        if high {
            ui.flat(r, alpha(GOLD, 20))
        }
        ui.border(r, 1.3, accent);
        if chosen {
            ui.border(r.shrink(3.), 1., alpha(RIM, 147));
            ui.gem(r.right_center(), 11., GOLD);
        }
        ui.portrait(
            look,
            pt(r.left() + 48., r.center().y),
            r.height() * 0.375,
            accent,
        );
        ui.title(
            r.left_center() + v(95., -10.),
            LEFT,
            name,
            23.,
            if chosen { GOLD } else { PALE },
        );
        ui.label(r.left_center() + v(95., 16.), LEFT, role, 15., c);
        res.clicked()
    }
    fn account(&mut self, ui: &mut Ink, g: &mut Game, x: f32, y: f32) {
        let cx = x + 411.;
        brand(ui, x - 264., y + 99., 1.24);
        let panel = center(cx, y + 452., 436., 505.);
        ui.panel(panel);
        ui.title(
            pt(cx, y + 257.),
            CENTER,
            if self.register {
                "Create account"
            } else {
                "Return to Bellhaven"
            },
            26.,
            GOLD,
        );
        ui.rule(cx - 171., y + 289., 342.);
        let left = cx - 175.;
        ui.label(pt(left, y + 322.), LEFT, "Account name", 16., GOLD);
        edit(
            ui,
            box_at(left, y + 342., 350., 48.),
            &mut self.username,
            "account",
            "3–24 characters",
            false,
            24,
            false,
        );
        ui.label(pt(left, y + 418.), LEFT, "Password", 16., GOLD);
        edit(
            ui,
            box_at(left, y + 438., 350., 48.),
            &mut self.password,
            "password",
            "At least 10 characters",
            true,
            128,
            false,
        );
        let can = g.online && !g.busy && g.required.is_empty();
        let enter = ui.ui.input(|i| i.key_pressed(Key::Enter));
        let title = if g.busy {
            "Connecting…"
        } else if self.register {
            "CREATE ACCOUNT"
        } else {
            "LOG IN"
        };
        if ui.button(box_at(left, y + 519., 350., 54.), title, true, can) || enter && can {
            g.login(
                &self.username,
                std::mem::take(&mut self.password),
                self.register,
            );
        }
        if ui.button(
            box_at(left, y + 588., 350., 39.),
            if self.register {
                "I have an account"
            } else {
                "Create an account"
            },
            false,
            !g.busy,
        ) {
            self.register = !self.register;
            g.error.clear();
        }
        if !g.error.is_empty() {
            ui.wrap(pt(left, y + 640.), 350., &g.error, body(15.), RED);
        } else {
            ui.label(
                pt(cx, y + 666.),
                CENTER,
                if g.link.endpoint.local() {
                    "Heroes are saved on this computer"
                } else {
                    "Heroes are saved on the realm"
                },
                15.,
                MUTED,
            );
        }
    }
}
