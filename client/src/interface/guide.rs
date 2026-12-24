//! Browse the actual item catalogue, including unowned items, without
//! changing the bag, the selected target or a character's equipment.
mod origins;
mod preview;
use super::{
    controller::Panel,
    equipment::{bonus, item_kind, price, usable},
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, Sign, inside},
};
use crate::{
    content::{Item, Rules},
    game::Game,
    net::replication::Hero,
};
use egui::TextEdit;
use origins::{Destination, Link};

const GROUPS: [&str; 9] = [
    "All items",
    "Weapons",
    "Equipment",
    "Supplies",
    "Materials",
    "Guilds",
    "Quests",
    "Collection",
    "Junk",
];
const COLUMNS: usize = 9;
/// From one thing in the grid to the next.
const CELL: f32 = 56.;
/// Height of one source or use.
const LINK: f32 = 50.;
const SHEETS: [&str; 14] = [
    "harvest",
    "workbench",
    "provisions",
    "guilds",
    "armory",
    "vestments",
    "heirlooms",
    "company",
    "stories",
    "passes",
    "supplies",
    "outfit",
    "items",
    "castoffs",
];

fn group(it: &Item) -> usize {
    if it.quest {
        6
    } else if it.junk {
        8
    } else if it.sheet == "company" {
        7
    } else if !it.tool.is_empty() || !it.commission.is_empty() {
        5
    } else if it.slot == "weapon" {
        1
    } else if !it.slot.is_empty() {
        2
    } else if usable(it) {
        3
    } else {
        4
    }
}
fn owned(p: &Hero, r: &Rules, id: &str) -> bool {
    if p.count(id) > 0
        || p.bank.get(id).copied().unwrap_or_default() > 0
        || p.gear.values().any(|k| k == id)
        || p.tools.values().any(|k| k == id)
    {
        return true;
    }
    if r.items[id].mount && p.horse {
        return true;
    }
    if let Some(g) = r.guilds.iter().find(|g| g.friend == id) {
        return p.deliveries.contains_key(&g.product);
    }
    if let Some(b) = r.barding.iter().find(|b| b.id == id) {
        return p.deliveries.len() >= b.seals;
    }
    false
}
struct Entry {
    id: String,
    tags: String,
    group: usize,
}
#[derive(Default)]
pub(super) struct Guide {
    entries: Vec<Entry>,
    pub(super) selected: String,
    pub(super) search: String,
    pub(super) group: usize,
    pub(super) tab: usize,
    pub(super) entire: bool,
    quality: usize,
    mine: bool,
    class: bool,
    offset: usize,
    /// The first row of the grid that shows.
    row: usize,
    /// The grid still has to turn to the chosen item.
    seek: bool,
    pub(super) focused: bool,
    previous: Vec<String>,
}
fn normalize(input: &str) -> String {
    input
        .to_lowercase()
        .replace(['’', '\''], "")
        .replace(['-', '·', '‐'], " ")
}
impl Guide {
    fn initialize(&mut self, r: &Rules) {
        if !self.entries.is_empty() {
            return;
        }
        for (id, it) in &r.items {
            let q = &r.qualities[it.q];
            let group = group(it);
            let class = it.c.map_or("", |c| r.classes[c].name.as_str());
            let trade = r
                .recipes
                .get(id)
                .map(|row| row.0.as_str())
                .or_else(|| r.trades.get(id).map(String::as_str))
                .unwrap_or_default();
            let tags = normalize(&format!(
                "{} {} {q} {class} {trade} {} {} {} {} {} {}",
                it.name,
                item_kind(it),
                it.tool,
                it.set,
                GROUPS[group],
                bonus(it),
                it.note,
                it.slot
            ));
            self.entries.push(Entry {
                id: id.clone(),
                tags,
                group,
            });
        }
        self.entries.sort_by_key(|e| {
            let it = &r.items[&e.id];
            let sheet = if it.sheet.is_empty() {
                "items"
            } else {
                &it.sheet
            };
            (
                SHEETS
                    .iter()
                    .position(|k| *k == sheet)
                    .unwrap_or(SHEETS.len()),
                it.icon,
            )
        });
    }
    fn list<'a>(&self, r: &'a Rules, p: &Hero) -> Vec<(&'a String, &'a Item)> {
        let text = normalize(&self.search);
        let words: Vec<_> = text.split_whitespace().collect();
        self.entries
            .iter()
            .filter(|e| self.group == 0 || self.group == e.group)
            .filter(|e| words.iter().all(|word| e.tags.contains(word)))
            .filter_map(|e| r.items.get_key_value(&e.id))
            .filter(|(_, it)| self.quality == 0 || it.q + 1 == self.quality)
            .filter(|(_, it)| !self.class || it.c.is_none_or(|c| c == p.c))
            .filter(|(id, _)| !self.mine || owned(p, r, id))
            .collect()
    }
    fn reset(&mut self) {
        self.search.clear();
        self.group = 0;
        self.quality = 0;
        self.mine = false;
        self.class = false;
        self.offset = 0;
        self.row = 0;
    }
    pub(super) fn jump(&mut self, id: String) {
        self.reset();
        self.selected = id;
        self.seek = true;
        self.tab = 0;
        self.entire = false;
    }
    fn change(&mut self, id: &str) {
        if self.selected != id {
            self.selected = id.into();
            self.entire = false;
            self.offset = 0;
        }
    }
    /// What narrows the list down. True when it changed.
    fn filters(&mut self, ui: &mut Ink, room: Rect) -> bool {
        let y = room.top() - 3.;
        let search = box_at(room.left(), y, 290., 34.);
        ui.p()
            .rect(search, 5., rgb(0x080b12), (1.2, BRASS), StrokeKind::Inside);
        let edit = TextEdit::singleline(&mut self.search)
            .id_salt("item_search")
            .frame(false)
            .char_limit(45)
            .hint_text("Search name, trade, slot or effect")
            .desired_width(search.width() - 24.)
            .font(body(14.5))
            .text_color(PALE)
            .vertical_align(egui::Align::Center);
        let text = ui.ui.put(search.shrink2(v(12., 4.)), edit);
        ui.block(search);
        self.focused = text.has_focus();
        if self.focused {
            ui.border(search, 1.6, GOLD);
        }
        let mut changed = text.changed();
        let mid = search.center().y;
        if ui.tick(pt(search.right() + 16., mid), "For my class", self.class) {
            self.class = !self.class;
            changed = true;
        }
        if ui.tick(pt(search.right() + 146., mid), "Owned", self.mine) {
            self.mine = !self.mine;
            changed = true;
        }
        let mut x = search.right() + 246.;
        let names = std::iter::once("Any").chain(ui.rules.qualities.iter().map(String::as_str));
        for (i, title) in names.enumerate() {
            let width = ui.width(title, body(13.5)) + 16.;
            let chip = box_at(x, mid - 13., width, 26.);
            x += width + 1.;
            let res = ui.sense(chip, false);
            if res.clicked() {
                self.quality = i;
                changed = true
            }
            let c = match i {
                0 => PALE,
                _ => hex(&ui.rules.colors[i - 1]),
            };
            let on = i == self.quality;
            if on || res.hovered() {
                let fill = alpha(c, if on { 44 } else { 20 });
                ui.p().rect_filled(chip, 5., fill);
            }
            if on {
                ui.border(chip, 1.2, c)
            }
            ui.label(chip.center(), CENTER, title, 13.5, c);
        }
        let back = box_at(room.right() - 76., y + 1., 76., 32.);
        if !self.previous.is_empty() && ui.button(back, "Back", false, true) {
            if let Some(last) = self.previous.pop() {
                self.jump(last);
            }
            return false;
        }
        changed
    }
}

impl Hud {
    pub(crate) fn view_guide(
        &mut self,
        id: &str,
        term: &str,
        category: usize,
        tab: usize,
        set: bool,
    ) {
        self.guide.jump(id.into());
        self.guide.group = category;
        self.guide.search = term.into();
        self.guide.tab = tab;
        self.guide.entire = set;
    }
    pub(super) fn item_guide(&mut self, ui: &mut Ink, g: &mut Game) {
        let base = layout::middle(ui.screen, 1130., 602.);
        let sign = Emblem::Sign(Sign::Lexicon);
        let Some(frame) = self.shell(ui, g, Panel::Guide, base, "Item guide", sign) else {
            return;
        };
        let r = ui.rules;
        let p = &g.snapshot.me;
        let state = &mut self.guide;
        state.initialize(r);
        let room = inside(frame);
        let mut changed = state.filters(ui, room);
        if let Some(group) = ui.tabs(frame, &GROUPS, state.group) {
            state.group = group;
            changed = true;
        }
        let items = state.list(r, p);
        if changed {
            state.selected.clear();
            state.row = 0;
            state.offset = 0;
            state.tab = 0
        }
        let grid = Rect::from_min_max(
            room.min + v(0., 44.),
            pt(room.left() + COLUMNS as f32 * CELL + 14., room.bottom() - 24.),
        );
        let shown = (grid.height() / CELL) as usize;
        let chosen = items.iter().position(|(id, _)| **id == state.selected);
        if chosen.is_none()
            && let Some((id, _)) = items.first()
        {
            state.change(id);
        }
        if std::mem::take(&mut state.seek)
            && let Some(at) = chosen
            && !(state.row..state.row + shown).contains(&(at / COLUMNS))
        {
            state.row = (at / COLUMNS).saturating_sub(shown / 2);
        }
        let track = box_at(grid.right() - 9., grid.top() + 2., 6., shown as f32 * CELL - 8.);
        let rows = items.len().div_ceil(COLUMNS);
        ui.scroll(grid, track, "guide", &mut state.row, shown, rows);
        let part = items.iter().skip(state.row * COLUMNS).take(shown * COLUMNS);
        for (i, (id, it)) in part.enumerate() {
            let at = v((i % COLUMNS) as f32, (i / COLUMNS) as f32) * CELL;
            let cell = Rect::from_min_size(grid.min + at, v(CELL - 5., CELL - 5.));
            let action = ui.sense(cell.expand(2.), false);
            if action.clicked() || action.secondary_clicked() {
                state.change(id);
                if action.secondary_clicked() && !it.slot.is_empty() {
                    state.tab = 2
                }
            }
            ui.cell(cell, it, 1);
            if owned(p, r, id) {
                let at = cell.right_bottom() - v(7., 7.);
                ui.p().circle_filled(at, 5.6, SHADE);
                ui.gem(at, 4.2, GREEN);
            }
            if state.selected == **id {
                ui.border(cell.expand(2.), 2., GOLD)
            } else if action.hovered() {
                ui.border(cell.expand(1.5), 1.4, PALE)
            }
            if action.hovered() {
                let mut sub = item_kind(it).to_owned();
                if !it.slot.is_empty() {
                    sub.push_str("  ·  Right-click to try on");
                }
                ui.hint(cell.expand(2.), &it.name, sub, hex(&r.colors[it.q]));
            }
        }
        let count = items.iter().filter(|(id, _)| owned(p, r, id)).count();
        let foot = room.left_bottom() + v(8., -4.);
        ui.gem(foot, 4.6, GREEN);
        let text = format!("{count} owned  ·  {} of {} things", items.len(), r.items.len());
        ui.label(foot + v(14., 0.), LEFT, text, 13.5, MUTED);
        let right = Rect::from_min_max(pt(grid.right() + 14., grid.top()), room.max);
        let found = items.iter().find(|(id, _)| **id == state.selected);
        let Some((id, it)) = found.copied() else {
            state.selected.clear();
            let mid = pt(room.center().x, room.center().y - 30.);
            ui.title(mid, CENTER, "Nothing like that here", 20., GOLD);
            let text = "Try another word, another tab, or start over.";
            ui.label(mid + v(0., 30.), CENTER, text, 15., MUTED);
            if ui.button(center(mid.x, mid.y + 70., 150., 35.), "Start over", false, true) {
                state.reset()
            }
            return;
        };
        let icon = Rect::from_min_size(right.min, v(68., 68.));
        ui.cell(icon, it, 1);
        let left = icon.right() + 14.;
        let width = right.right() - left;
        let col = hex(&r.colors[it.q]);
        let size = ui.fit(&it.name, 20., width);
        ui.title(pt(left, icon.top() + 11.), LEFT, &it.name, size, col);
        let mut line = format!("{}  ·  {}", r.qualities[it.q], item_kind(it));
        if let Some(c) = it.c {
            line.push_str(&format!("  ·  {}", r.classes[c].name));
        }
        if it.level > 1 {
            line.push_str(&format!("  ·  Level {}", it.level));
        }
        ui.label(pt(left, icon.top() + 35.), LEFT, line, 14., PALE);
        let stats = bonus(it);
        let own = owned(p, r, id);
        let tagline = if !stats.is_empty() {
            stats
        } else if it.price > 0 {
            format!("Sells for {} copper", price(it, false))
        } else if own {
            "Collected".into()
        } else if it.quest {
            "Personal find".into()
        } else {
            "Collection reward".into()
        };
        let c = if own { GREEN } else { GOLD };
        let wide = ui.width(&tagline, body(14.)).max(1.);
        let size = 14. * (width / wide).clamp(0.78, 1.);
        ui.label(pt(left, icon.top() + 56.), LEFT, tagline, size, c);
        let (text, c) = if !it.note.is_empty() {
            (it.note.as_str(), PALE)
        } else if !it.slot.is_empty() {
            ("Right-click a piece of equipment in the guide to try it on.", MUTED)
        } else if it.material {
            ("Carried in the reagent roll. Choose Uses to browse recipes.", MUTED)
        } else if it.junk {
            ("Sell it to a merchant for copper.", MUTED)
        } else {
            ("Choose a source below to find it.", MUTED)
        };
        let at = pt(right.left() + 2., icon.bottom() + 9.);
        let y = ui.wrap(at, right.width() - 4., text, body(14.), c) + 10.;
        let wearable = !it.slot.is_empty();
        if state.tab > 1 && !wearable {
            state.tab = 0
        }
        let names: &[&str] = if wearable {
            &["Sources", "Uses", "Try on"]
        } else {
            &["Sources", "Uses"]
        };
        let wide = (right.width() - 8. * (names.len() - 1) as f32) / names.len() as f32;
        for (i, label) in names.iter().enumerate() {
            let button = box_at(right.left() + i as f32 * (wide + 8.), y, wide, 32.);
            if ui.button(button, label, state.tab == i, true) {
                state.tab = i;
                state.offset = 0;
            }
        }
        let below = Rect::from_min_max(pt(right.left(), y + 42.), right.max);
        if state.tab == 2 {
            preview::preview(ui, p, id, it, below, &mut self.turn, &mut state.entire);
            return;
        }
        let links = if state.tab == 0 {
            origins::sources(r, &g.snapshot, g.driver.pos, id)
        } else {
            origins::uses(r, &g.snapshot, g.driver.pos, id)
        };
        let bag = p.count(id);
        let bank = p.bank.get(id).copied().unwrap_or_default();
        let note = if it.sheet == "company" {
            if own { "Collected" } else { "Not yet collected" }.to_owned()
        } else if it.quest {
            "Tracked in the quest journal".into()
        } else if p.tools.values().any(|k| k == id) {
            "Kept in your toolkit".into()
        } else if p.gear.values().any(|k| k == id) {
            format!("You wear it  ·  {bag} in your bags  ·  {bank} in the vault")
        } else {
            format!("{bag} in your bags  ·  {bank} in the vault")
        };
        let c = if own { GREEN } else { MUTED };
        ui.label(right.left_bottom() + v(2., -4.), LEFT, note, 13.5, c);
        let list = Rect::from_min_max(below.min, below.max - v(0., 20.));
        let shown = ((list.height() + 5.) / LINK) as usize;
        let track = box_at(list.right() - 8., list.top() + 2., 6., shown as f32 * LINK - 9.);
        let all = links.len();
        ui.scroll(list, track, "links", &mut state.offset, shown, all);
        let wide = list.width() - if all > shown { 14. } else { 0. };
        for (i, link) in links.into_iter().skip(state.offset).take(shown).enumerate() {
            let row = box_at(list.left(), list.top() + i as f32 * LINK, wide, LINK - 5.);
            if link_row(ui, row, &link) {
                self.follow_item(g, r, id, link.destination);
                return;
            }
        }
    }
    fn follow_item(&mut self, g: &mut Game, r: &Rules, id: &str, link: Destination) {
        use Destination::*;
        match link {
            Pin(at) => self.point_to(g, at),
            Recipe => {
                self.open(g, Panel::Trades);
                self.show_recipe(r, id)
            }
            Uses => {
                self.open(g, Panel::Trades);
                self.info = id.to_owned()
            }
            Order(product) => {
                self.open(g, Panel::Guild);
                self.page = 0;
                self.info = product
            }
            Collection => {
                self.open(g, Panel::Guild);
                self.page = 1
            }
            Journal(q, tab) => {
                self.open(g, Panel::Journal);
                self.page = tab;
                self.info = q;
            }
            Item(key) => {
                if self.guide.previous.len() > 31 {
                    self.guide.previous.remove(0);
                }
                self.guide.previous.push(id.to_owned());
                self.guide.jump(key);
            }
            Description => {}
        }
    }
}

fn link_row(ui: &mut Ink, r: Rect, link: &Link) -> bool {
    let action = match link.destination {
        Destination::Description => "",
        Destination::Pin(_) => "Map",
        Destination::Journal(..) => "Journal",
        Destination::Recipe | Destination::Uses => "Craft",
        Destination::Order(_) | Destination::Collection => "Guild",
        Destination::Item(_) => "View",
    };
    let res = (!action.is_empty()).then(|| ui.sense(r, false));
    let high = res.as_ref().is_some_and(|a| a.hovered());
    ui.card(r, false, high);
    let free = r.width() - 90.;
    let c = if high { GOLD } else { PALE };
    let size = ui.fit(&link.title, 15., free);
    ui.title(r.min + v(14., 14.), LEFT, &link.title, size, c);
    let wide = ui.width(&link.detail, body(13.)).max(1.);
    let size = 13. * (free / wide).clamp(0.78, 1.);
    ui.label(r.min + v(14., 31.), LEFT, &link.detail, size, MUTED);
    ui.title(r.right_center() - v(14., 0.), RIGHT, action, 14., GOLD);
    res.is_some_and(|a| a.clicked())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn previews_include_every_set_threshold() {
        let r = Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        for (set, bonuses) in &r.bonuses {
            let mut pieces = crate::content::Gear::default();
            let mut total = [0; 6];
            for (id, it) in r.items.iter().filter(|(_, it)| &it.set == set) {
                pieces.insert(it.slot.clone(), id.clone());
                for (i, n) in [
                    it.hp,
                    it.strength,
                    it.armor,
                    it.slots,
                    it.agility,
                    it.intellect,
                ]
                .into_iter()
                .enumerate()
                {
                    total[i] += n;
                }
                let mut expected = total;
                for i in 0..pieces.len() / 2 {
                    expected[i] += bonuses[i];
                    if i == 1 {
                        expected[5] += bonuses[i];
                    }
                }
                assert_eq!(r.outfit(&pieces), expected);
            }
            assert_eq!(pieces.len(), 6);
        }
    }

    #[test]
    fn guide_pins_the_courier_when_nearby_or_the_closest_scheduled_stop() {
        let r = Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        for n in &r.couriers {
            let mut s = crate::net::replication::Snapshot::default();
            let at = glam::Vec2::from(*n.stops.last().expect("needs a waiting stop"));
            let trace = |s: &crate::net::replication::Snapshot| {
                let options = origins::uses(&r, s, at, &n.order);
                let found = options.iter().find(|l| l.title.contains(&n.name)).unwrap();
                let Destination::Pin(v) = found.destination else {
                    panic!("Not a map destination")
                };
                v
            };
            assert_eq!(trace(&s), at);
            let live = at + glam::vec2(8., 3.);
            s.post.push((n.id.clone(), live.x, live.y, 0., true));
            assert_eq!(trace(&s), live);
            let links = origins::sources(&r, &s, at, &n.shop[0]);
            assert!(links.iter().any(|l| l.title.contains(&n.name)
                && matches!(l.destination,Destination::Pin(v) if v==live)));
        }
    }

    #[test]
    fn every_item_can_be_found_and_has_a_use() {
        let r = Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        let mut guide = Guide::default();
        guide.initialize(&r);
        let state = crate::net::replication::Snapshot::default();
        assert_eq!(guide.list(&r, &state.me).len(), r.items.len());
        for (id, it) in &r.items {
            guide.search = it.name.clone();
            assert!(
                guide.list(&r, &state.me).iter().any(|(key, _)| *key == id),
                "Search missed {id}"
            );
            let links = origins::sources(&r, &state, glam::Vec2::ZERO, id);
            assert!(!links.is_empty(), "No way to obtain {id}");
            assert!(
                !origins::uses(&r, &state, glam::Vec2::ZERO, id).is_empty(),
                "No use for {id}"
            );
        }
    }
}
