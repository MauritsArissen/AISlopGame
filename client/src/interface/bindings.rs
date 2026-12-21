use super::{hud::Hud, skin::*};
use crate::game::Game;
use serde_json::json;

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

pub fn bar_rect(ui: &Ink) -> Rect {
    center(ui.screen.center().x, ui.screen.bottom() - 80., 699., 73.)
}
pub fn key_rect(ui: &Ink, i: usize) -> Rect {
    let bar = bar_rect(ui);
    let x = bar.left() + 12. + i as f32 * 61. + if i >= 9 { 11. } else { 0. };
    box_at(x, bar.top() + 9., 54., 54.)
}

impl Hud {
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
        let hovered = (0..9).find(|i| ui.under(key_rect(ui, *i).expand(3.)));
        for i in 0..9 {
            let active = hovered == Some(i);
            let r = key_rect(ui, i).expand(2.);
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
            let rect = center(mouse.x + 17., mouse.y - 18., 47., 47.);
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
                ui.spell(g.snapshot.me.c, id, rect)
            }
        }
    }
}
