//! Everything a hero owns, laid out for a game master.
use super::{
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, Sign, inside},
};
use crate::game::Game;

const PITCH: f32 = 45.;
const COLUMNS: usize = 12;

enum Row {
    Head(String),
    Goods(Vec<(String, u32)>),
}
impl Hud {
    pub(super) fn dossier(&mut self, ui: &mut Ink, g: &mut Game) {
        let base = layout::side(ui.screen, COLUMNS as f32 * PITCH + 50., 610.);
        let title = g.dossier.as_ref().map_or("", |d| d.name.as_str()).to_owned();
        let sign = Emblem::Sign(Sign::Bag);
        let Some(r) = self.shell(ui, g, Panel::Dossier, base, &title, sign) else {
            return;
        };
        let Some(d) = &g.dossier else { return };
        let rules = ui.rules;
        let room = inside(r);
        let class = &rules.classes[d.c.min(rules.classes.len() - 1)];
        let state = if d.online { "online" } else { "offline" };
        let line = format!(
            "Level {} {}  ·  Account {}  ·  {state}",
            d.level, class.name, d.account
        );
        ui.label(room.min + v(2., 4.), LEFT, line, 14., hex(&class.color));
        ui.coins(pt(room.right() - 2., room.top() + 4.), d.coins, 15., WHITE);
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
        let list = Rect::from_min_max(room.min + v(0., 22.), room.max);
        let shown = (list.height() / PITCH) as usize;
        let track = box_at(list.right() - 7., list.top(), 6., list.height());
        ui.scroll(list, track, "dossier", &mut self.offset, shown, rows.len());
        for (i, row) in rows.iter().skip(self.offset).take(shown).enumerate() {
            let y = list.top() + i as f32 * PITCH;
            match row {
                Row::Head(name) => {
                    let wide = list.width() - 16.;
                    ui.section(pt(list.left() + 2., y + 28.), wide, name);
                }
                Row::Goods(goods) => {
                    for (j, (id, n)) in goods.iter().enumerate() {
                        let x = list.left() + j as f32 * PITCH;
                        let slot = box_at(x, y + 1., PITCH - 4., PITCH - 4.);
                        let Some(item) = rules.items.get(id) else {
                            ui.socket(slot);
                            continue;
                        };
                        ui.socket(slot);
                        ui.item_for(item, slot.shrink(2.), d.c);
                        if *n > 1 {
                            let at = slot.max - v(4.5, 9.);
                            ui.edged(at, RIGHT, n.to_string(), serif(13.), WHITE);
                        }
                        self.item_tip(ui, slot, item)
                    }
                }
            }
        }
    }
}
