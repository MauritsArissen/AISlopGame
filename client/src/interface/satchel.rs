//! The bag is a small window in a corner of the screen. It floats over the
//! world, moves by its title bar and stays open next to a merchant, a vault
//! or the character sheet. Right-click does what the moment asks for.
use super::{controller::Panel, equipment::*, hud::Hud, layout, skin::*};
use crate::game::Game;
use serde_json::json;

const PITCH: f32 = 43.;
const HEAD: f32 = 46.;
/// Rows of materials on view before the wheel takes over.
const ROWS: usize = 6;

/// What a right-click on this item means here and now.
#[derive(Clone, Copy, PartialEq)]
enum Deed {
    Sell,
    Order,
    Store,
    Use,
    Commission,
    Recipes,
    Nothing,
}
impl Hud {
    pub fn show_bag(&mut self, g: &mut Game, open: bool) {
        self.lent = false;
        if self.bag != open {
            self.bag = open;
            g.sound.push(if open { "bag" } else { "close" }.into());
        }
    }
    pub(super) fn satchel(&mut self, ui: &mut Ink, g: &mut Game) {
        self.eyeing.clear();
        if !self.bag {
            return;
        }
        let r = ui.rules;
        let p = &g.snapshot.me;
        let mut goods: Vec<_> = p
            .inventory
            .iter()
            .map(|(id, n)| (id.as_str(), *n, &r.items[id]))
            .collect();
        goods.sort_by_key(|(id, _, it)| (it.junk, !usable(it), it.slot.is_empty(), *id));
        let (roll, pack): (Vec<_>, Vec<_>) = goods.into_iter().partition(|(_, _, it)| it.material);
        let count = [pack.len(), roll.len()];
        let columns = if p.capacity > 24 { 8 } else { 6 };
        let materials = self.bag_tab == 1;
        let (shown, cells) = if materials {
            (&roll, roll.len().max(1))
        } else {
            (&pack, p.capacity.max(pack.len()))
        };
        let lines = cells.div_ceil(columns);
        let rows = lines.min(ROWS);
        let size = v(
            columns as f32 * PITCH + 21.,
            HEAD + 39. + rows as f32 * PITCH + 38.,
        );
        let base = Rect::from_min_size(ui.screen.max - v(24., 88.) - size, size);
        let area = layout::pane(ui, &mut g.options, layout::BAG, base, size.x);
        ui.panel(area);
        let a = area.min;
        let pouch = p.gear.get("bag").and_then(|id| r.items.get(id));
        let badge = box_at(a.x + 11., a.y + 9., 29., 29.);
        ui.item(pouch.unwrap_or(&r.items["satchel"]), badge);
        ui.border(badge, 1., BRASS);
        ui.title(
            a + v(49., 23.),
            LEFT,
            pouch.map_or("Backpack", |it| it.name.as_str()),
            16.,
            GOLD,
        );
        if ui.button(
            box_at(area.right() - 36., a.y + 11., 25., 25.),
            "×",
            false,
            true,
        ) {
            self.show_bag(g, false);
            return;
        }
        let half = (area.width() - 25.) * 0.5;
        for (i, label) in [
            format!("Pack  {} / {}", count[0], p.capacity),
            format!("Materials  {}", count[1]),
        ]
        .iter()
        .enumerate()
        {
            let tab = box_at(a.x + 10. + i as f32 * (half + 5.), a.y + HEAD, half, 28.);
            if ui.button(tab, label, self.bag_tab == i, true) {
                self.bag_tab = i;
                self.bag_row = 0;
            }
            if i == 1 {
                ui.hint(
                    tab,
                    "Reagent roll",
                    "Materials stack in their own pockets and never take up bag slots.",
                    AQUA,
                );
            }
        }
        if ui.under(area) {
            let wheel = ui.ui.input(|i| i.raw_scroll_delta.y);
            if wheel < 0. {
                self.bag_row += 1
            } else if wheel > 0. {
                self.bag_row = self.bag_row.saturating_sub(1)
            }
        }
        self.bag_row = self.bag_row.min(lines - rows);
        let top = a.y + HEAD + 38.;
        let shop = self.panel == Panel::Shop;
        let vault = self.panel == Panel::Vault;
        let order = r
            .npc(&self.npc)
            .filter(|_| shop)
            .map_or("", |n| n.order.as_str());
        let mut chosen = None;
        let mut fitted = None;
        for cell in 0..rows * columns {
            let index = cell + self.bag_row * columns;
            let slot = box_at(
                a.x + 12. + (cell % columns) as f32 * PITCH,
                top + (cell / columns) as f32 * PITCH,
                PITCH - 4.,
                PITCH - 4.,
            );
            if index >= cells && !materials {
                continue;
            }
            ui.gradient(slot, rgb(0x080c14), rgb(0x141a25), false);
            ui.border(slot, 1., rgb(0x4d3d30));
            let Some(&(id, n, item)) = shown.get(index) else {
                continue;
            };
            let deed = if vault {
                Deed::Store
            } else if shop && order == id {
                Deed::Order
            } else if shop && (item.price > 0 || item.junk) {
                Deed::Sell
            } else if !item.commission.is_empty() {
                Deed::Commission
            } else if item.material {
                Deed::Recipes
            } else if usable(item) {
                Deed::Use
            } else {
                Deed::Nothing
            };
            let bindable = usable(item);
            let res = ui.sense(slot, bindable);
            if bindable && res.drag_started_by(egui::PointerButton::Primary) {
                self.drag_binding = Some(super::bindings::Drag::item(id));
            }
            ui.item(item, slot.shrink(1.5));
            let fits = item.level <= p.level && compatible(item, p);
            if !fits {
                ui.flat(slot.shrink(1.5), alpha(rgb(0xd0202a), 78));
            }
            let quality = hex(&r.colors[item.q]);
            if item.q > 0 && !item.junk {
                ui.border(slot, 1.6, alpha(quality, 205));
            }
            if item.junk {
                let coin = slot.left_top() + v(7., 7.);
                ui.p()
                    .circle(coin, 4.6, rgb(0xe8b13c), (1.2, rgb(0x5b3808)));
            }
            if n > 1 {
                let text = n.to_string();
                ui.title(slot.max - v(4., 9.), RIGHT, text, 14., WHITE);
            }
            if deed == Deed::Order {
                ui.border(slot.expand(1.), 2.2, GREEN);
            }
            let wearable = !item.slot.is_empty() && compatible(item, p);
            if res.hovered() {
                self.eyeing = id.into();
                ui.border(slot.expand(1.), 2., GOLD);
                let deed = match deed {
                    Deed::Sell => format!("Right-click to sell for {} copper", price(item, false)),
                    Deed::Order => {
                        format!("Right-click to fill the order for {}", price(item, true))
                    }
                    Deed::Store => "Right-click to store".into(),
                    Deed::Commission => "Right-click to read the guild order".into(),
                    Deed::Recipes => "Right-click for recipes".into(),
                    Deed::Use if !fits => String::new(),
                    Deed::Use if !item.slot.is_empty() => "Right-click to equip".into(),
                    Deed::Use => "Right-click to use  ·  Drag to your action bar".into(),
                    Deed::Nothing => String::new(),
                };
                let foot = if wearable && deed.is_empty() {
                    "Click to try on".into()
                } else if wearable {
                    format!("{deed}  ·  Click to try on")
                } else {
                    deed
                };
                ui.tip = Some(
                    Tip::new(&item.name, info(r, item, order == id, Some(p)), quality).foot(foot),
                );
            }
            if res.clicked() && wearable {
                fitted = Some(id.to_owned());
            }
            if res.secondary_clicked() {
                chosen = Some((id.to_owned(), deed));
            }
        }
        if lines > rows {
            // A slim marker shows where the wheel has brought the roll.
            let track = box_at(area.right() - 8., top, 3., rows as f32 * PITCH - 4.);
            ui.flat(track, Color::from_black_alpha(140));
            let step = track.height() / lines as f32;
            ui.flat(
                box_at(
                    track.left(),
                    track.top() + step * self.bag_row as f32,
                    3.,
                    step * rows as f32,
                ),
                RIM,
            );
        }
        if materials && roll.is_empty() {
            ui.label(
                pt(area.center().x, top + PITCH * 0.5 - 2.),
                CENTER,
                "No materials yet",
                15.,
                MUTED,
            );
        }
        let floor = area.bottom() - 20.;
        let coin = pt(area.right() - 19., floor);
        ui.p()
            .circle(coin, 6.4, rgb(0xb96a36), (1.4, rgb(0x4a230e)));
        ui.p().circle_filled(coin - v(1.6, 1.8), 2.3, rgb(0xf0b484));
        ui.title(coin - v(12., 0.), RIGHT, p.coins.to_string(), 16., WHITE);
        let junk = pack
            .iter()
            .filter(|(_, _, it)| it.junk)
            .map(|(id, n, it)| u64::from(*n) * u64::from(price(it, order == *id)))
            .sum::<u64>();
        if shop && junk > 0 {
            let sale = box_at(a.x + 11., floor - 14., 148., 28.);
            if ui.button(sale, &format!("Sell junk  ·  {junk}"), true, true) {
                g.send(json!({"t":"sellJunk","npc":self.npc}));
            }
            ui.hint(
                sale,
                "Sell all vendor junk",
                "Keeps every usable item, quest find and crafting material.",
                GOLD,
            );
        } else if shop || vault {
            ui.label(
                pt(a.x + 14., floor),
                LEFT,
                if shop {
                    "Right-click sells"
                } else {
                    "Right-click stores"
                },
                14.,
                MUTED,
            );
        }
        if let Some(id) = fitted {
            self.try_on(g, &id);
        }
        let Some((id, deed)) = chosen else { return };
        let command = match deed {
            Deed::Sell | Deed::Order => "sell",
            Deed::Store => "deposit",
            Deed::Use => "use",
            Deed::Commission => {
                self.open(g, Panel::Guild);
                self.page = 0;
                self.info = id;
                return;
            }
            Deed::Recipes => {
                self.open(g, Panel::Trades);
                self.info = id;
                return;
            }
            Deed::Nothing => return,
        };
        if deed == Deed::Use {
            self.preview.clear();
        }
        g.send(json!({"t":command,"id":id,"npc":self.npc}));
    }
    /// Look at a piece of gear on your own shoulders. A second click on the
    /// same piece takes it off again.
    pub(super) fn try_on(&mut self, g: &mut Game, id: &str) {
        if self.preview == id {
            self.preview.clear();
            return;
        }
        if !matches!(self.panel, Panel::Hero | Panel::Shop | Panel::Vault) {
            self.open(g, Panel::Hero);
        }
        self.selected_slot.clear();
        self.preview = id.into();
    }
}
