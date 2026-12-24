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
/// The painted name of the game, `wide` points across.
fn brand(ui: &Ink, at: Pos2, wide: f32) {
    let shape = ui.art.kit.logo.size_vec2();
    let r = Rect::from_center_size(at, v(wide, wide * shape.y / shape.x));
    ui.stamp(&ui.art.kit.logo, r, Color::WHITE);
}
/// Where the name of the game stands on the first page, and the window next
/// to it. News about updates hangs below the name.
pub(super) fn wings(screen: Rect) -> (f32, f32) {
    let (mid, w) = (screen.center().x, screen.width());
    (mid - (w * 0.18).min(300.), mid + (w * 0.25).min(420.))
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
    ui.p()
        .rect(r, 5., alpha(rgb(0x060b15), 240), (1.3, BRASS), StrokeKind::Inside);
    let edit = TextEdit::singleline(data)
        .id_salt(id)
        .frame(false)
        .char_limit(limit)
        .hint_text(hint)
        .desired_width(r.width() - 26.)
        .font(if primary { serif(19.) } else { body(16.) })
        .text_color(PALE)
        .password(secret)
        .vertical_align(egui::Align::Center)
        .horizontal_align(if primary {
            egui::Align::Center
        } else {
            egui::Align::LEFT
        });
    let res = ui.ui.put(r.shrink2(v(13., 3.)), edit);
    if res.has_focus() {
        ui.border(r, 1.8, GOLD);
    }
    res
}
fn status(ui: &mut Ink, g: &Game) {
    let pos = pt(34., 34.);
    let light = if g.online { GREEN } else { RED };
    ui.p().circle(pos + v(0., 1.), 6.5, light, (2., BRASS));
    let name = if g.link.endpoint.local() {
        "Bellhaven Local"
    } else {
        "Bellhaven"
    };
    ui.edged(pos + v(17., -7.), LEFT, name, serif(16.), GOLD);
    let sub = if g.online {
        format!("{}  ·  {} playing", g.connection_name(), g.population)
    } else {
        "Connecting to the realm…".to_string()
    };
    ui.edged(pos + v(17., 12.), LEFT, sub, body(13.5), WHITE);
    let foot = pt(26., ui.screen.bottom() - 20.);
    ui.edged(foot, LEFT, format!("Everchime {VERSION}"), body(13.), MUTED);
}
/// How the pages before the world divide the screen.
struct Stage {
    left: Rect,
    right: Rect,
    /// The room a hero stands in, between the columns.
    hero: Rect,
    /// The middle of the lowest row of buttons.
    foot: Pos2,
    logo: (Pos2, f32),
}
impl Stage {
    fn new(screen: Rect) -> Self {
        let (w, h) = (screen.width(), screen.height());
        let mid = screen.center().x;
        let reach = (w * 0.5 - 26.).min(780.);
        let (top, bottom) = (74., (h - 74.).min(74. + 640.));
        let wide = (w * 0.235).clamp(272., 330.);
        let left = Rect::from_min_max(pt(mid - reach, top), pt(mid - reach + wide, bottom));
        let wide = (w * 0.27).clamp(330., 390.);
        let right = Rect::from_min_max(pt(mid + reach - wide, top), pt(mid + reach, bottom));
        let x = (left.right() + right.left()) * 0.5;
        let room = right.left() - left.right() - 30.;
        let name = (h * 0.42).min(room).min(430.);
        let high = name * 0.44;
        let foot = pt(x, h - 62.);
        let hero = Rect::from_min_max(
            pt(left.right() + 12., 14. + high),
            pt(right.left() - 12., foot.y - 46.),
        );
        Self {
            left,
            right,
            hero,
            foot,
            logo: (pt(x, 12. + high * 0.5), name),
        }
    }
}
impl Entrance {
    pub fn show(&mut self, ui: &mut Ink, g: &mut Game, quit: &mut bool) {
        let (w, h) = (ui.screen.width(), ui.screen.height());
        let ratio = ui.art.haven.aspect_ratio();
        let width = w.max(h * ratio);
        let screen = ui.screen;
        let bg = Rect::from_center_size(
            screen.center() - v(0., (width / ratio - h) * 0.238),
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
        if ui.button(box_at(w - 104., 20., 78., 33.), "Quit", false, true) {
            *quit = true
        }
        let label = if g.options.mute { "Sound off" } else { "Sound on" };
        if ui.button(box_at(w - 220., 20., 108., 33.), label, false, true) {
            g.options.mute = !g.options.mute;
            g.sound.push("click".into());
        }
        if g.mode == Mode::Login {
            self.account(ui, g);
            return;
        }
        self.password.clear();
        if ui.button(box_at(w - 336., 20., 108., 33.), "Sign out", false, true) {
            g.logout();
            return;
        }
        let stage = Stage::new(screen);
        brand(ui, stage.logo.0, stage.logo.1);
        let create = self.creating || g.heroes.is_empty();
        let mut chosen = if create {
            self.classes(ui, g, stage.left)
        } else {
            self.heroes(ui, g, stage.left)
        };
        if create {
            chosen.appearance = self.looks[chosen.class + 5 * chosen.style];
        }
        let editing = create && self.customizing;
        let page = stage.right;
        ui.panel(page);
        if create
            && let Some(tab) = ui.tabs(
                page,
                &["Class guide", "Customize"],
                usize::from(self.customizing),
            )
        {
            self.customizing = tab == 1;
            self.angle = -0.12;
            self.full = false;
            g.sound.push("open".into());
        }
        let inner = page.shrink2(v(22., 20.));
        if editing {
            let id = chosen.class + chosen.style * 5;
            let original = ui.rules.styles.presets[chosen.preset()];
            let colors = self.looks[id].get_or_insert(original);
            ui.title(inner.min + v(0., 10.), LEFT, "Appearance", 23., GOLD);
            ui.rule(inner.left(), inner.top() + 32., inner.width());
            let room = Rect::from_min_max(inner.min + v(0., 44.), inner.max - v(0., 44.));
            super::stylist::choices(ui, room, colors, original);
            chosen.appearance = Some(*colors);
            let button = box_at(inner.left(), inner.bottom() - 34., inner.width(), 34.);
            let label = if self.full { "Close-up" } else { "Full outfit" };
            if ui.button(button, label, false, true) {
                self.full = !self.full;
            }
        } else {
            let spec = if create {
                self.spec
            } else {
                g.heroes[self.selected.unwrap_or_default()].spec
            };
            if let Some(spec) = class_page(ui, inner, chosen.class, spec, create) {
                self.spec = spec;
                g.sound.push("click".into());
            }
        }
        // The hero, as large as the room between the columns allows.
        let room = stage.hero;
        let high = room.height().min(room.width() / 0.866).min(700.);
        let hero = Rect::from_center_size(room.center(), v(high * 0.866, high));
        super::stylist::rotate(ui, hero, &mut self.angle);
        if editing && !self.full {
            let id = ui.requests.close_up(&chosen, self.angle);
            super::stylist::mirror_glass(ui, hero, id);
        } else {
            let k = high / 559.;
            let feet = pt(hero.center().x, hero.top() + high * 0.935);
            for i in (0..10).rev() {
                let size = v(81. + i as f32 * 9., 7. + i as f32 * 1.9) * k;
                let shade = Color::from_black_alpha(26);
                ui.p().add(Shape::ellipse_filled(feet, size, shade));
            }
            let id = ui.requests.request(&chosen, Some(self.angle));
            ui.p().image(id, hero, UV, Color::WHITE);
        }
        let foot = stage.foot;
        let row = |x: f32, w: f32| center(foot.x + x, foot.y, w, 50.);
        let text = if create {
            let field = row(-126., 226.);
            edit(ui, field, &mut self.name, "hero", "Name your hero", false, 16, true);
            let die = row(16., 46.);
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
            ui.hint(die, "Roll a name", "Pick another name for your hero.", GOLD);
            if self.legacy {
                let field = box_at(stage.left.left(), stage.left.bottom() - 78., stage.left.width(), 34.);
                edit(ui, field, &mut self.claim, "claim", "Original return key", true, 128, false);
            }
            self.name.clone()
        } else {
            let hero = &g.heroes[self.selected.unwrap()];
            let size = ui.fit(&hero.name, 27., 230.);
            ui.edged(row(-118., 0.).center(), CENTER, &hero.name, serif(size), GOLD);
            hero.name.clone()
        };
        let enter = ui.ui.input(|i| i.key_pressed(Key::Enter));
        let can = g.online && !g.busy && !text.is_empty();
        let label = if g.busy { "Entering…" } else { "Enter world" };
        if ui.button(row(146., 200.), label, true, can) || enter && can {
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
            let at = pt(foot.x, h - 17.);
            ui.edged(at, CENTER, &g.error, body(14.5), RED);
        }
    }
    /// Everybody on this account, and the way to one more.
    fn heroes(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) -> Look {
        ui.section(r.min + v(2., 8.), r.width() - 2., "Your heroes");
        let mut index = self.selected.unwrap_or_default().min(g.heroes.len() - 1);
        let room = r.height() - 26. - 46.;
        let pitch = (room / g.heroes.len() as f32).min(72.);
        for (i, hero) in g.heroes.iter().enumerate() {
            let class = &ui.rules.classes[hero.c];
            let row = box_at(r.left(), r.top() + 26. + i as f32 * pitch, r.width(), pitch - 6.);
            let path = ui.rules.path(hero.c, hero.spec);
            let sub = format!("Level {}  ·  {}  ·  {}", hero.level, class.name, path.role);
            let c = hex(&class.color);
            if choice_row(ui, row, &hero.look(), i == index, &hero.name, &sub, c) {
                index = i;
                self.angle = -0.12;
            }
        }
        self.selected = Some(index);
        let more = box_at(r.left(), r.bottom() - 34., r.width(), 34.);
        if ui.button(more, "New character", false, g.heroes.len() < 8) {
            self.creating = true;
            self.legacy = false;
            self.angle = -0.12;
            g.error.clear()
        }
        g.heroes[index].look()
    }
    /// What a new hero can be.
    fn classes(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) -> Look {
        let some = !g.heroes.is_empty();
        ui.section(r.min + v(2., 8.), r.width() - 2., "Choose a class");
        let count = ui.rules.classes.len();
        let foot = 128. + if self.legacy { 44. } else { 0. };
        let pitch = ((r.height() - 26. - foot) / count as f32).min(74.);
        for i in 0..count {
            let class = &ui.rules.classes[i];
            let row = box_at(r.left(), r.top() + 26. + i as f32 * pitch, r.width(), pitch - 6.);
            let look = Look::hero(i, self.style);
            let c = hex(&class.color);
            let roles = ui.rules.roles(i);
            if choice_row(ui, row, &look, self.class == i, &class.name, &roles, c) {
                if self.class != i {
                    self.spec = 0;
                }
                self.class = i;
                self.legacy = false;
                self.angle = -0.125;
                g.sound.push("open".into())
            }
        }
        let y = r.top() + 26. + count as f32 * pitch + 10.;
        ui.section(pt(r.left() + 2., y), r.width() - 2., "Build");
        for i in 0..2 {
            let pos = pt(r.left() + 36. + i as f32 * 66., y + 42.);
            let rect = Rect::from_center_size(pos, v(56., 56.));
            let res = ui.sense(rect, false);
            #[cfg(test)]
            SEEN.with_borrow_mut(|v| v.push((format!("build {i}"), rect)));
            if res.clicked() {
                self.style = i;
                self.angle = -0.12;
            }
            let on = i == self.style;
            let mut sample = Look::hero(self.class, i);
            sample.appearance = self.looks[sample.class + 5 * sample.style];
            ui.portrait(&sample, pos, 23., if on { GOLD } else { BRASS });
            if on {
                ui.p().circle_stroke(pos, 28., (2.4, GOLD));
            } else if !res.hovered() {
                ui.p().circle_filled(pos, 23., Color::from_black_alpha(92));
            }
        }
        let half = if some { (r.width() - 8.) * 0.5 } else { r.width() };
        let claim = box_at(r.right() - half, r.bottom() - 34., half, 34.);
        let label = if self.legacy {
            "New hero"
        } else {
            "Older hero"
        };
        if ui.button(claim, label, self.legacy, true) {
            self.legacy = !self.legacy;
            self.claim.clear()
        }
        ui.hint(
            claim,
            "Claim an older hero",
            "A hero from before there were accounts comes back with their name and their original return key.",
            GOLD,
        );
        if some {
            let back = box_at(r.left(), r.bottom() - 34., half, 34.);
            if ui.button(back, "My heroes", false, true) {
                self.creating = false;
                self.legacy = false;
                self.angle = -0.12;
                g.error.clear()
            }
        }
        Look::hero(self.class, self.style)
    }
    fn account(&mut self, ui: &mut Ink, g: &mut Game) {
        let (name, side) = wings(ui.screen);
        let mid = ui.screen.center().y;
        let wide = (ui.screen.width() * 0.44).min(640.);
        brand(ui, pt(name, mid - 70.), wide);
        let r = center(side, mid + 6., 392., 440.);
        ui.panel(r);
        let title = if self.register {
            "Create an account"
        } else {
            "Return to Bellhaven"
        };
        ui.title(pt(side, r.top() + 38.), CENTER, title, 23., GOLD);
        ui.rule(r.left() + 26., r.top() + 66., r.width() - 52.);
        let left = r.left() + 30.;
        let field = |y: f32, h: f32| box_at(left, r.top() + y, r.width() - 60., h);
        ui.label(field(92., 0.).min, LEFT, "Account name", 14.5, GOLD);
        let name = field(106., 42.);
        edit(ui, name, &mut self.username, "account", "3–24 characters", false, 24, false);
        ui.label(field(170., 0.).min, LEFT, "Password", 14.5, GOLD);
        let pass = field(184., 42.);
        let hint = "At least 10 characters";
        edit(ui, pass, &mut self.password, "password", hint, true, 128, false);
        let can = g.online && !g.busy && g.required.is_empty();
        let enter = ui.ui.input(|i| i.key_pressed(Key::Enter));
        let title = if g.busy {
            "Connecting…"
        } else if self.register {
            "Create account"
        } else {
            "Log in"
        };
        if ui.button(field(250., 50.), title, true, can) || enter && can {
            g.login(
                &self.username,
                std::mem::take(&mut self.password),
                self.register,
            );
        }
        let other = if self.register {
            "I have an account"
        } else {
            "Create an account"
        };
        if ui.button(field(310., 36.), other, false, !g.busy) {
            self.register = !self.register;
            g.error.clear();
        }
        if !g.error.is_empty() {
            let at = field(358., 0.).min;
            ui.wrap(at, r.width() - 60., &g.error, body(14.), RED);
        } else {
            let text = if g.link.endpoint.local() {
                "Your heroes are kept on this computer."
            } else {
                "Your heroes are kept on the realm."
            };
            ui.label(pt(side, r.top() + 384.), CENTER, text, 13.5, MUTED);
        }
    }
}
/// What a class is about. Returns a path that was chosen instead.
fn class_page(ui: &mut Ink, r: Rect, class: usize, spec: usize, create: bool) -> Option<usize> {
    let rules = ui.rules;
    let class_ = &rules.classes[class];
    let paths = &rules.paths[class];
    let spec = spec.min(paths.len() - 1);
    let path = &paths[spec];
    let mut chosen = None;
    let (x, wide) = (r.left(), r.width());
    ui.title(pt(x, r.top() + 12.), LEFT, &class_.name, 27., GOLD);
    let line = format!("{}  ·  {} {}", class_.weapon, path.name, path.role);
    ui.label(pt(x, r.top() + 41.), LEFT, line, 14., hex(&class_.color));
    let mut y = ui.wrap(pt(x, r.top() + 56.), wide, &class_.intro, body(14.), PALE) + 20.;
    ui.section(pt(x, y), wide, "Its paths");
    y += 16.;
    let tall = 52.;
    for (i, p) in paths.iter().enumerate() {
        let row = box_at(x, y, wide, tall - 5.);
        y += tall;
        let res = ui.sense(row, false);
        let tone = role_tone(&p.role);
        let icon = super::book::plate(ui, row, i == spec, create && res.hovered());
        ui.icon(&p.sheet, p.icon, icon, tone);
        let c = if i == spec { PALE } else { GOLD };
        super::book::caption_of(ui, row, icon, &p.name, &p.role, c, tone);
        if res.clicked() && create && spec != i {
            chosen = Some(i);
        }
    }
    y = ui.wrap(pt(x, y + 5.), wide, &path.note, body(14.), PALE) + 20.;
    let start = path.spells.iter();
    let start = start.filter(|s| s.level <= 1 && s.talent.is_none() && !s.hidden);
    let foot = r.bottom() - 22.;
    if y + 52. < foot {
        ui.section(pt(x, y), wide, "Starts with");
        y += 15.;
        // Two to a row, as many rows as there is room.
        let pitch = 42.;
        let rows = ((foot - y) / pitch) as usize;
        for (i, ability) in start.take(rows * 2).enumerate() {
            let half = (wide - 8.) * 0.5;
            let at = v((i % 2) as f32 * (half + 8.), (i / 2) as f32 * pitch);
            let row = Rect::from_min_size(pt(x, y) + at, v(half, pitch - 5.));
            let icon = box_at(row.left(), row.top(), pitch - 5., pitch - 5.);
            ui.spell(ability, icon);
            let left = icon.right() + 9.;
            let size = ui.fit(&ability.name, 14., row.right() - left);
            ui.title(pt(left, row.center().y), LEFT, &ability.name, size, PALE);
            ui.spell_tip(row, ability, path, None, format!("Level {}", ability.level));
        }
    }
    let note = "You can change your path whenever you like.";
    ui.label(r.center_bottom() - v(0., 2.), CENTER, note, 13., MUTED);
    chosen
}
/// Somebody or something to be, with a face.
fn choice_row(
    ui: &mut Ink,
    r: Rect,
    look: &Look,
    chosen: bool,
    name: &str,
    role: &str,
    c: Color,
) -> bool {
    let res = ui.sense(r, false);
    ui.card(r, chosen, res.hovered());
    let size = (r.height() * 0.5 - 8.).min(25.);
    let rim = if chosen { GOLD } else { BRASS };
    ui.portrait(look, pt(r.left() + 40., r.center().y), size, rim);
    let left = r.left() + 78.;
    let free = r.right() - left - 12.;
    let tone = if chosen { PALE } else { GOLD };
    let gap = r.height() * 0.17;
    let size = ui.fit(name, 18., free);
    ui.title(pt(left, r.center().y - gap), LEFT, name, size, tone);
    let wide = ui.width(role, body(13.5)).max(1.);
    let size = 13.5 * (free / wide).clamp(0.75, 1.);
    ui.label(pt(left, r.center().y + gap), LEFT, role, size, c);
    res.clicked()
}
