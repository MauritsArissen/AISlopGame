//! Browse the actual item catalogue, including unowned items, without
//! changing the bag, the selected target or a character's equipment.
mod origins;
mod preview;
use super::{
    controller::Panel,
    equipment::{bonus, item_kind, price, usable},
    hud::Hud,
    skin::*,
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
const PAGE: usize = 54;
const ROWS: usize = 4;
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
    group_page: usize,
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
        self.group_page = 0;
    }
    pub(super) fn jump(&mut self, id: String) {
        self.reset();
        self.selected = id;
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
    fn filters(&mut self, ui: &mut Ink, r: Rect) -> bool {
        let a = r.min;
        let search = box_at(a.x + 215., a.y + 14., 351., 39.);
        ui.flat(search, alpha(SHADE, 180));
        let edit = TextEdit::singleline(&mut self.search)
            .id_salt("item_search")
            .frame(false)
            .char_limit(45)
            .hint_text("Search name, trade, slot or effect")
            .desired_width(search.width() - 20.)
            .font(body(16.))
            .text_color(PALE)
            .vertical_align(egui::Align::Center);
        let text = ui.ui.put(search.shrink2(v(10., 4.)), edit);
        self.focused = text.has_focus();
        ui.border(search, 1.3, if self.focused { GOLD } else { BRASS });
        let mut changed = text.changed();
        let widgets = [
            ("My class", self.class),
            ("Owned", self.mine),
            ("Reset", false),
        ];
        for (i, (s, on)) in widgets.into_iter().enumerate() {
            if ui.button(
                box_at(a.x + 578. + 119. * i as f32, a.y + 15., 112., 37.),
                s,
                on,
                true,
            ) {
                match i {
                    0 => self.class = !self.class,
                    1 => self.mine = !self.mine,
                    _ => self.reset(),
                }
                changed = true;
            }
        }
        let back = box_at(a.x + 965., a.y + 15., 108., 37.);
        if ui.button(back, "Back", false, !self.previous.is_empty())
            && let Some(last) = self.previous.pop()
        {
            self.jump(last);
            return false;
        }
        for (i, label) in GROUPS.iter().enumerate() {
            if ui.button(
                box_at(a.x + 24. + 124. * i as f32, a.y + 78., 119., 39.),
                label,
                i == self.group,
                true,
            ) {
                self.group = i;
                changed = true
            }
        }
        let mut x = a.x + 25.;
        for (i, title) in std::iter::once("Any")
            .chain(ui.rules.qualities.iter().map(String::as_str))
            .enumerate()
        {
            let width = [55., 59., 89., 112., 60., 60., 109.][i];
            let rect = box_at(x, a.y + 135., width, 32.);
            let res = ui.sense(rect, false);
            if res.clicked() {
                self.quality = i;
                changed = true
            }
            let color = if i == 0 {
                GOLD
            } else {
                hex(&ui.rules.colors[i - 1])
            };
            if i == self.quality || res.hovered() {
                ui.flat(rect, alpha(color, 28));
            }
            if i == self.quality {
                ui.border(rect, 1., color)
            }
            ui.label(rect.center(), CENTER, title, 14., color);
            x += width + 2.;
        }
        changed
    }
}
fn page(ui: &mut Ink, area: Rect, i: &mut usize, n: usize) {
    let pages = n.max(1);
    *i = (*i).min(pages - 1);
    let left = box_at(area.left(), area.top(), 47., area.height());
    let right = left.translate(v(area.width() - 47., 0.));
    if ui.button(left, "‹", false, *i > 0) {
        *i -= 1
    }
    if ui.button(right, "›", false, *i + 1 < pages) {
        *i += 1
    }
    ui.label(
        area.center(),
        CENTER,
        format!("{} / {pages}", *i + 1),
        15.,
        GOLD,
    );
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
    pub(super) fn item_guide(&mut self, ui: &mut Ink, g: &mut Game, frame: Rect) {
        let a = frame.min;
        let r = ui.rules;
        let p = &g.snapshot.me;
        let state = &mut self.guide;
        state.initialize(r);
        let filters_changed = state.filters(ui, frame);
        let items = state.list(r, p);
        if filters_changed {
            state.selected.clear();
            state.group_page = 0;
            state.offset = 0;
            state.tab = 0
        }
        let idx = items
            .iter()
            .position(|(id, _)| **id == state.selected)
            .unwrap_or_default();
        state.group_page = idx / PAGE;
        let old = state.group_page;
        let wheel = ui.ui.input(|i| i.raw_scroll_delta.y);
        let grid = box_at(a.x + 21., a.y + 178., 560., 425.);
        if ui.under(grid) && wheel != 0. {
            if wheel > 0. {
                state.group_page = state.group_page.saturating_sub(1)
            } else {
                state.group_page += 1
            }
        }
        page(
            ui,
            box_at(a.x + 384., a.y + 618., 192., 38.),
            &mut state.group_page,
            items.len().div_ceil(PAGE),
        );
        let start = PAGE * state.group_page;
        if let Some((id, _)) = items.get(if old == state.group_page { idx } else { start }) {
            state.change(id)
        }
        let mut hover = None;
        for (i, (id, it)) in items.iter().skip(start).take(PAGE).enumerate() {
            let x = a.x + 26. + (i % 9) as f32 * 62.;
            let y = a.y + 188. + (i / 9) as f32 * 68.;
            let rect = box_at(x, y, 54., 54.);
            let action = ui.sense(rect.expand(2.), false);
            if action.clicked() || action.secondary_clicked() {
                state.change(id);
                if action.secondary_clicked() && !it.slot.is_empty() {
                    state.tab = 2
                }
            }
            let selected = state.selected == **id;
            let color = hex(&r.colors[it.q]);
            if selected {
                ui.gradient(rect.expand(5.), alpha(GOLD, 97), alpha(BRASS, 45), false);
                ui.border(rect.expand(4.), 1.8, GOLD)
            } else if action.hovered() {
                ui.border(rect.expand(4.), 1.3, PALE)
            }
            ui.item(it, rect);
            if owned(p, r, id) {
                let at = rect.right_bottom() - v(3., 3.);
                ui.p().circle_filled(at, 5.3, SHADE);
                ui.gem(at, 4.2, GREEN);
            }
            if action.hovered() {
                hover = Some((it, rect, color))
            }
        }
        if let Some((it, rect, color)) = hover {
            let sub = if it.slot.is_empty() {
                item_kind(it).to_owned()
            } else {
                format!("{}  ·  Right-click to try on", item_kind(it))
            };
            ui.hint(rect.expand(2.), &it.name, sub, color);
        }
        ui.line(a + v(598., 133.), a + v(598., 652.), 1.1, alpha(RIM, 86));
        ui.rule(a.x + 25., a.y + 601., 550.);
        ui.gem(a + v(30., 636.), 4.9, GREEN);
        let count = items.iter().filter(|(id, _)| owned(p, r, id)).count();
        ui.label(
            a + v(45., 636.),
            LEFT,
            format!(
                "{count} owned     ·     Showing {} / {}",
                items.len(),
                r.items.len()
            ),
            15.,
            MUTED,
        );
        let Some((id, it)) = items.iter().find(|(id, _)| **id == state.selected).copied() else {
            state.selected.clear();
            ui.title(a + v(298., 328.), CENTER, "No matching items", 22., GOLD);
            ui.label(
                a + v(298., 369.),
                CENTER,
                "Try another term or clear your filters.",
                16.,
                MUTED,
            );
            if ui.button(
                box_at(a.x + 222., a.y + 414., 151., 37.),
                "Clear filters",
                false,
                true,
            ) {
                state.reset()
            }
            return;
        };
        let at = a + v(623., 137.);
        let col = hex(&r.colors[it.q]);
        let icon = Rect::from_min_size(at, v(99., 99.));
        ui.item(it, icon);
        let y = ui.wrap(at + v(121., 0.), 394., &it.name, serif(22.), col);
        let class =
            it.c.map_or_else(String::new, |c| format!("  ·  {}", r.classes[c].name));
        let level = if it.level > 1 {
            format!("  ·  Level {}", it.level)
        } else {
            String::new()
        };
        ui.label(
            pt(at.x + 121., y + 17.),
            LEFT,
            format!("{}  ·  {}{class}{level}", r.qualities[it.q], item_kind(it)),
            15.,
            PALE,
        );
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
        ui.label(
            pt(at.x + 121., y + 43.),
            LEFT,
            tagline,
            15.,
            if own { GREEN } else { GOLD },
        );
        if !it.note.is_empty() {
            ui.wrap(at + v(0., 111.), 510., &it.note, body(15.), PALE);
        } else {
            let text = if !it.slot.is_empty() {
                "Right-click a piece of equipment in the guide to preview it."
            } else if it.material {
                "Carried in the reagent roll. Choose Uses to browse recipes."
            } else if it.junk {
                "Sell to a merchant for copper."
            } else {
                "Select a source below to find this item."
            };
            ui.wrap(at + v(0., 116.), 510., text, body(15.), MUTED);
        }
        let wearable = !it.slot.is_empty();
        if state.tab > 1 && !wearable {
            state.tab = 0
        }
        for (i, label) in ["Sources", "Uses", "Try on"].iter().enumerate() {
            if ui.button(
                box_at(at.x + i as f32 * 173., a.y + 314., 164., 36.),
                label,
                state.tab == i,
                wearable || i != 2,
            ) {
                state.tab = i;
                state.offset = 0;
            }
        }
        if state.tab == 2 {
            preview::preview(
                ui,
                p,
                id,
                it,
                a + v(623., 365.),
                &mut self.turn,
                &mut state.entire,
            );
            return;
        }
        let links = if state.tab == 0 {
            origins::sources(r, &g.snapshot, g.driver.pos, id)
        } else {
            origins::uses(r, &g.snapshot, g.driver.pos, id)
        };
        let pages = links.len().div_ceil(ROWS);
        if pages > 1 {
            page(
                ui,
                box_at(at.x + 315., a.y + 618., 192., 38.),
                &mut state.offset,
                pages,
            )
        } else {
            state.offset = 0
        }
        let skip = state.offset * ROWS;
        let bag = p.count(id);
        let bank = p.bank.get(id).copied().unwrap_or_default();
        let note = if it.sheet == "company" {
            if own {
                "Collected".into()
            } else {
                "Not yet collected".into()
            }
        } else if it.quest {
            "Tracked in the quest journal".into()
        } else if p.tools.values().any(|k| k == id) {
            "Kept in your toolkit".into()
        } else {
            let status = if p.gear.values().any(|k| k == id) {
                "Equipped    ·    "
            } else {
                ""
            };
            format!("{status}Bags  {bag}    ·    Vault  {bank}")
        };
        ui.label(
            a + v(623., 636.),
            LEFT,
            note,
            15.,
            if own { GREEN } else { MUTED },
        );
        for (i, link) in links.into_iter().skip(skip).take(ROWS).enumerate() {
            if link_row(ui, at + v(0., 228. + i as f32 * 60.), &link) {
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

fn link_row(ui: &mut Ink, at: Pos2, link: &Link) -> bool {
    let r = Rect::from_min_size(at, v(509., 54.));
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
    ui.gradient(
        r,
        if high { alpha(RIM, 80) } else { rgb(0x243043) },
        alpha(rgb(0x171c2a), 85),
        true,
    );
    ui.border(r, 1., if high { RIM } else { alpha(RIM, 60) });
    let width = link.title.chars().count();
    ui.title(
        at + v(13., 16.),
        LEFT,
        &link.title,
        if width > 42 { 14. } else { 16. },
        if high { GOLD } else { PALE },
    );
    ui.label(at + v(13., 37.), LEFT, &link.detail, 14., MUTED);
    ui.label(r.right_center() - v(12., 0.), RIGHT, action, 14., GOLD);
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
