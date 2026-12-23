//! Everything a hero owns, laid out for a game master.
use super::{controller::Panel, hud::Hud, layout, skin::*};
use crate::game::Game;

const PITCH: f32 = 45.;
const COLUMNS: usize = 12;
const ROWS: usize = 11;

enum Row {
    Head(String),
    Goods(Vec<(String, u32)>),
}
impl Hud {
    pub(super) fn dossier(&mut self, ui: &mut Ink, g: &mut Game) {
        let base = layout::side(ui.screen, COLUMNS as f32 * PITCH + 46., 632.);
        let r = layout::window(ui, &mut g.options, Panel::Dossier, base);
        ui.panel(r);
        if self.close_button(ui, g, r) {
            return;
        }
        let Some(d) = &g.dossier else { return };
        let rules = ui.rules;
        let class = &rules.classes[d.c.min(rules.classes.len() - 1)];
        ui.title(r.min + v(26., 30.), LEFT, &d.name, 23., GOLD);
        let state = if d.online { "online" } else { "offline" };
        ui.label(
            r.min + v(26., 53.),
            LEFT,
            format!(
                "Level {} {}  ·  Account {}  ·  {state}",
                d.level, class.name, d.account
            ),
            15.,
            hex(&class.color),
        );
        let coin = pt(r.right() - 78., r.top() + 32.);
        ui.p()
            .circle(coin, 6.4, rgb(0xb96a36), (1.4, rgb(0x4a230e)));
        ui.title(coin - v(13., 0.), RIGHT, d.coins.to_string(), 17., WHITE);
        ui.rule(r.left() + 14., r.top() + 70., r.width() - 28.);
        let worn: Vec<_> = rules
            .slots
            .iter()
            .filter_map(|slot| d.gear.get(slot).map(|id| (id.clone(), 1)))
            .collect();
        let sorted = |bag: &std::collections::BTreeMap<String, u32>, material: bool| {
            let mut all: Vec<_> = bag
                .iter()
                .filter(|(id, _)| rules.items.get(*id).is_none_or(|it| it.material) == material)
                .map(|(id, n)| (id.clone(), *n))
                .collect();
            all.sort_by_key(|(id, _)| {
                rules
                    .items
                    .get(id)
                    .map(|it| (it.slot.is_empty(), it.name.clone()))
            });
            all
        };
        let pack = sorted(&d.inventory, false);
        let title = match d.capacity {
            0 => format!("Bags  ·  {}", pack.len()),
            room => format!("Bags  ·  {} of {room}", pack.len()),
        };
        let mut vault = sorted(&d.bank, false);
        vault.extend(sorted(&d.bank, true));
        let mut rows = vec![];
        for (name, goods) in [
            ("Worn".into(), worn),
            (title, pack),
            ("Materials".into(), sorted(&d.inventory, true)),
            ("Vault".into(), vault),
        ] {
            if goods.is_empty() {
                rows.push(Row::Head(format!("{name}  ·  Empty")));
                continue;
            }
            rows.push(Row::Head(name));
            rows.extend(goods.chunks(COLUMNS).map(|c| Row::Goods(c.to_vec())));
        }
        if ui.under(r) {
            let wheel = ui.ui.input(|i| i.raw_scroll_delta.y);
            if wheel < 0. {
                self.offset += 1
            } else if wheel > 0. {
                self.offset = self.offset.saturating_sub(1)
            }
        }
        self.offset = self.offset.min(rows.len().saturating_sub(ROWS));
        for (i, row) in rows.iter().skip(self.offset).take(ROWS).enumerate() {
            let y = r.top() + 84. + i as f32 * PITCH;
            match row {
                Row::Head(name) => {
                    ui.title(pt(r.left() + 25., y + 27.), LEFT, name, 16., PALE);
                    ui.line(
                        pt(r.left() + 24., y + 41.),
                        pt(r.right() - 24., y + 41.),
                        1.,
                        alpha(BRASS, 120),
                    );
                }
                Row::Goods(goods) => {
                    for (j, (id, n)) in goods.iter().enumerate() {
                        let slot = box_at(
                            r.left() + 24. + j as f32 * PITCH,
                            y + 1.,
                            PITCH - 4.,
                            PITCH - 4.,
                        );
                        ui.gradient(slot, rgb(0x080c14), rgb(0x141a25), false);
                        ui.border(slot, 1., rgb(0x4d3d30));
                        let Some(item) = rules.items.get(id) else {
                            continue;
                        };
                        ui.item_for(item, slot.shrink(1.5), d.c);
                        if *n > 1 {
                            let at = slot.max - v(4., 9.);
                            ui.title(at, RIGHT, n.to_string(), 14., WHITE);
                        }
                        self.item_tip(ui, slot, item)
                    }
                }
            }
        }
        if rows.len() > ROWS {
            ui.label(
                r.center_bottom() - v(0., 19.),
                CENTER,
                "Scroll for more",
                14.,
                MUTED,
            );
        }
    }
}
