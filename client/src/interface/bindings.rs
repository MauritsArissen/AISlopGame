//! Where the keys are and how they get there. Three rows of twelve belong to
//! the player, and a fourth takes the place of the first in another shape.
use super::{hud::Hud, skin::*};
use crate::{
    content::Rules,
    game::{
        Game,
        actions::{HEARTH, REINS, SLOTS},
    },
    options::Side,
};
use serde_json::json;

pub const KEYS: [&str; SLOTS] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="];
const SIDE: f32 = 42.;
const STEP: f32 = 46.;
/// Between the rim of a bar and its keys.
const PAD: f32 = 9.;
/// The reins and the hearthstone stand a little apart.
const APART: f32 = 12.;
/// Below the keys lies the experience of the hero.
const FOOT: f32 = 25.;
/// Rows of the bar beside the screen.
const TALL: usize = 6;

pub struct Drag {
    binding: String,
    from: Option<usize>,
}
impl Drag {
    pub fn spell(i: usize) -> Self {
        Self {
            binding: format!("s:{i}"),
            from: None,
        }
    }
    pub fn item(id: &str) -> Self {
        Self {
            binding: format!("i:{id}"),
            from: None,
        }
    }
    pub fn key(i: usize, key: &str) -> Self {
        Self {
            binding: key.into(),
            from: Some(i),
        }
    }
}
/// The key that presses this place, and whether Shift goes with it.
pub fn caption(slot: usize) -> Option<(&'static str, bool)> {
    match slot {
        REINS => Some(("R", false)),
        HEARTH => Some(("H", false)),
        _ => match slot / SLOTS {
            0 | 3 => Some((KEYS[slot % SLOTS], false)),
            1 => Some((KEYS[slot % SLOTS], true)),
            _ => None,
        },
    }
}

/// The bars as they stand on the screen right now.
#[derive(Clone, Copy)]
pub struct Bars {
    pub main: Rect,
    pub side: Option<Rect>,
    second: bool,
    shifted: bool,
}
impl Bars {
    pub(super) fn of(screen: Rect, g: &Game, rules: &Rules, carrying: bool) -> Self {
        let p = &g.snapshot.me;
        let second = g.options.second_bar;
        let third = match g.options.third_bar {
            Side::Always => true,
            Side::Never => false,
            // Carrying something shows where it could go.
            Side::Used => carrying || (2 * SLOTS..3 * SLOTS).any(|i| !p.binding(i).is_empty()),
        };
        // Two rows hold the reins above the hearthstone, one row holds them
        // next to each other.
        let (cols, rows) = if second { (13., 2.) } else { (14., 1.) };
        let size = v(
            cols * STEP - 4. + APART + 2. * PAD,
            rows * STEP - 4. + 2. * PAD,
        );
        let main = Rect::from_min_size(
            pt(
                screen.center().x - size.x * 0.5,
                screen.bottom() - FOOT - size.y,
            ),
            size,
        );
        let side = third.then(|| {
            let size = v(2. * STEP - 4. + 2. * PAD, TALL as f32 * STEP - 4. + 2. * PAD);
            Rect::from_min_size(screen.right_bottom() - v(18., 108.) - size, size)
        });
        Self {
            main,
            side,
            second,
            shifted: p.shifted(rules),
        }
    }
    /// The screen height above which everything else is stacked.
    pub fn deck(&self) -> f32 {
        self.main.top()
    }
    pub fn slots(&self) -> impl Iterator<Item = usize> + use<> {
        let main = if self.shifted { 3 * SLOTS } else { 0 };
        let second = if self.second { SLOTS } else { 0 };
        let third = if self.side.is_some() { SLOTS } else { 0 };
        (main..main + SLOTS)
            .chain(SLOTS..SLOTS + second)
            .chain(2 * SLOTS..2 * SLOTS + third)
    }
    pub fn key(&self, slot: usize) -> Rect {
        let low = self.main.bottom() - PAD - SIDE;
        let left = self.main.left() + PAD;
        let end = left + 12. * STEP + APART;
        let at = match slot {
            REINS if self.second => pt(end, low - STEP),
            REINS => pt(end, low),
            HEARTH if self.second => pt(end, low),
            HEARTH => pt(end + STEP, low),
            _ => {
                let i = slot % SLOTS;
                match slot / SLOTS {
                    1 => pt(left + i as f32 * STEP, low - STEP),
                    2 => {
                        let corner = self.side.map_or(self.main.min, |r| r.min) + Vec2::splat(PAD);
                        corner + v((i % 2) as f32, (i / 2) as f32) * STEP
                    }
                    _ => pt(left + i as f32 * STEP, low),
                }
            }
        };
        Rect::from_min_size(at, Vec2::splat(SIDE))
    }
}

impl Hud {
    pub(super) fn bars(&self, ui: &Ink, g: &Game) -> Bars {
        Bars::of(ui.screen, g, ui.rules, self.drag_binding.is_some())
    }
    pub fn drop_binding(&mut self, ui: &mut Ink, g: &mut Game) {
        let Some(drag) = &self.drag_binding else {
            return;
        };
        ui.busy = true;
        ui.tip = None;
        let (held, released, cancel) = ui.ui.input(|i| {
            (
                i.pointer.primary_down(),
                i.pointer.primary_released(),
                !i.focused || i.pointer.secondary_pressed(),
            )
        });
        if !g.online || cancel || !g.snapshot.me.alive() || (!held && !released) {
            self.drag_binding = None;
            return;
        }
        ui.ui.ctx().set_cursor_icon(egui::CursorIcon::Grabbing);
        let bars = Bars::of(ui.screen, g, ui.rules, true);
        let hovered = bars.slots().find(|i| ui.under(bars.key(*i).expand(1.5)));
        for i in bars.slots() {
            let active = hovered == Some(i);
            let r = bars.key(i).expand(1.);
            ui.border(
                r,
                if active { 3. } else { 1.6 },
                if active { GREEN } else { GOLD },
            );
            if active {
                ui.flat(r, alpha(GREEN, 60))
            }
            if drag.from == Some(i) {
                ui.flat(r, Color::from_black_alpha(134))
            }
        }
        if released {
            if let Some(slot) = hovered {
                if let Some(from) = drag.from {
                    if from != slot {
                        g.send(json!({"t":"bind","slot":slot,"from":from}));
                        g.sound.push("bag".into())
                    }
                } else {
                    g.send(json!({"t":"bind","slot":slot,"action":drag.binding}));
                    g.sound.push("bag".into())
                }
            }
            self.drag_binding = None;
            return;
        }
        if let Some(mouse) = ui.pointer {
            let rect = center(mouse.x + 17., mouse.y - 18., 41., 41.);
            ui.p()
                .rect_filled(rect.expand(4.), 5., Color::from_black_alpha(185));
            if let Some(item) = drag
                .binding
                .strip_prefix("i:")
                .and_then(|id| ui.rules.items.get(id))
            {
                ui.item(item, rect)
            } else if let Some(id) = drag
                .binding
                .strip_prefix("s:")
                .and_then(|s| s.parse::<usize>().ok())
            {
                ui.spell(&g.snapshot.me.path(ui.rules).spells[id], rect)
            }
        }
    }
}
