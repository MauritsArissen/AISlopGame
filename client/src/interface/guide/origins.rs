//! Acquisition and use are evaluated from the live world and the same reward
//! pools as the server. A possible drop is never presented as guaranteed.
use crate::{
    content::{Quest, Rules, Site},
    net::replication::{Hero, Snapshot},
};
use glam::Vec2;

pub(super) enum Destination {
    Pin(Vec2),
    Recipe,
    Uses,
    Journal(String, usize),
    Order(String),
    Collection,
    Item(String),
    Description,
}
pub(super) struct Link {
    pub title: String,
    pub detail: String,
    pub destination: Destination,
}
impl Link {
    fn new(title: impl Into<String>, detail: impl Into<String>, destination: Destination) -> Self {
        Self {
            title: title.into(),
            detail: detail.into(),
            destination,
        }
    }
}
fn nearest<'a>(sites: impl Iterator<Item = &'a Site>, pos: Vec2) -> Option<&'a Site> {
    sites.min_by(|a, b| {
        a.pos()
            .distance_squared(pos)
            .total_cmp(&b.pos().distance_squared(pos))
    })
}
fn chain_start<'a>(r: &'a Rules, p: &Hero, mut q: &'a Quest) -> &'a Quest {
    for _ in 0..r.quests.len() {
        if p.active.contains_key(&q.id) || p.done.contains(&q.id) || q.available(p) {
            break;
        }
        let Some(previous) = q.pre.as_ref().and_then(|key| r.quests.get(key)) else {
            break;
        };
        q = previous;
    }
    q
}
fn quest_links(list: &mut Vec<Link>, r: &Rules, p: &Hero, q: &Quest, target: &str) {
    let start = chain_start(r, p, q);
    let status = if p.active.contains_key(&start.id) {
        0
    } else if start.available(p) {
        1
    } else {
        2
    };
    let text = if q.id != start.id {
        format!("Start with {}", start.title)
    } else {
        ["In your journal", "Available", "Completed"][status].to_owned()
    };
    list.push(Link::new(
        format!("{target}  ·  {}", q.title),
        text,
        Destination::Journal(start.id.clone(), status),
    ));
    if status == 1
        && let Some(n) = r.npc(&start.from)
    {
        list.push(Link::new(
            format!("Speak to {}", n.name),
            &start.chain,
            Destination::Pin(n.pos()),
        ));
    }
}
// Outside the live snapshot only direct players to places where the
// courier actually pauses. Prefer an in-sight carrier to a distant stop.
fn post<'a>(
    sites: impl Iterator<Item = &'a Site>,
    s: &Snapshot,
    origin: Vec2,
    order: bool,
    coin: u32,
) -> Option<Link> {
    let (n, at, waiting) = sites
        .flat_map(|n| {
            let live = s.post.iter().find(|(k, ..)| k == &n.id);
            let stops = n.stops.iter().map(move |&v| (n, Vec2::from(v), true));
            live.into_iter()
                .map(move |(_, x, z, ..)| (n, Vec2::new(*x, *z), false))
                .chain(stops)
        })
        .min_by(|(_, x, a), (_, y, b)| {
            a.cmp(b).then_with(|| {
                x.distance_squared(origin)
                    .total_cmp(&y.distance_squared(origin))
            })
        })?;
    let label = if order { "Post order" } else { "Buy from" };
    let status = if waiting {
        "Meet at stop"
    } else {
        "On this road"
    };
    Some(Link::new(
        format!("{label}  ·  {}", n.name),
        format!(
            "{coin} copper  ·  {status}  ·  {:.0} m",
            at.distance(origin)
        ),
        Destination::Pin(at),
    ))
}
pub(super) fn sources(r: &Rules, s: &Snapshot, origin: Vec2, id: &str) -> Vec<Link> {
    use Destination::*;
    let p = &s.me;
    let item = &r.items[id];
    let mut list = vec![];
    if let Some((trade, rank, _, amount)) = r.recipes.get(id) {
        list.push(Link::new(
            format!("Make with {trade}"),
            format!("Rank {rank}  ·  Yields {amount}"),
            Recipe,
        ));
    }
    if matches!(id, "homespun" | "shoes" | "trousers")
        || item.c.is_some_and(|c| id == format!("starter{c}"))
    {
        let who = item.c.map_or("Every new hero".to_owned(), |c| {
            format!("Every new {}", r.classes[c].name)
        });
        list.push(Link::new("Starting equipment", who, Description))
    }
    if let Some(g) = r.guilds.iter().find(|g| g.find == id) {
        list.push(Link::new(
            format!("Work with {}", r.items[&g.tool].name),
            format!("{}  ·  Perfect result or 3 jobs", g.trade),
            Item(g.tool.clone()),
        ));
    }
    if let Some(g) = r.guilds.iter().find(|g| g.friend == id) {
        list.push(Link::new(
            format!("Deliver {}", r.items[&g.product].name),
            format!("{}  ·  First commission", g.trade),
            Order(g.product.clone()),
        ));
    }
    if let Some(b) = r.barding.iter().find(|b| b.id == id) {
        list.push(Link::new(
            format!("Collect {} guild seals", b.seals),
            "Each different order earns one seal",
            Collection,
        ));
    }
    let kind = if id == "amber" { "ore" } else { id };
    if let Some(trade) = r.trades.get(kind) {
        let closest = r
            .nodes
            .iter()
            .enumerate()
            .filter(|(_, n)| {
                if id == "amber" {
                    n.trade == "Mining"
                } else {
                    n.kind == id
                }
            })
            .min_by(|(i, a), (j, b)| {
                s.depleted
                    .contains(i)
                    .cmp(&s.depleted.contains(j))
                    .then_with(|| {
                        a.approach()
                            .distance_squared(origin)
                            .total_cmp(&b.approach().distance_squared(origin))
                    })
            });
        if let Some((idx, n)) = closest {
            let award = if id == "amber" {
                "Bonus every third rank"
            } else {
                &r.items[&n.kind].name
            };
            let regrowing = if s.depleted.contains(&idx) {
                "  ·  Regrowing"
            } else {
                ""
            };
            list.push(Link::new(
                format!("{trade}  ·  {award}"),
                format!(
                    "Nearest site  ·  {:.0} m{regrowing}",
                    n.approach().distance(origin)
                ),
                Pin(n.approach()),
            ));
        }
    }
    if let Some(n) = nearest(
        r.npcs.iter().filter(|n| n.shop.iter().any(|k| k == id)),
        origin,
    ) {
        list.push(Link::new(
            format!("Buy from {}", n.name),
            format!(
                "{} copper  ·  {:.0} m",
                item.price,
                n.pos().distance(origin)
            ),
            Pin(n.pos()),
        ));
    }
    if let Some(shop) = post(
        r.couriers.iter().filter(|n| n.shop.iter().any(|k| k == id)),
        s,
        origin,
        false,
        item.price,
    ) {
        list.push(shop)
    }
    for (stock, label) in [
        (&r.guaranteed_drops, "Always carried"),
        (&r.chance_drops, "Chance to drop"),
    ] {
        if let Some(n) = nearest(
            r.camps
                .iter()
                .filter(|n| stock[&n.species].iter().any(|k| k == id)),
            origin,
        ) {
            let beast = &r.beasts[&n.species];
            let class = item
                .c
                .map_or("".to_owned(), |c| format!("  ·  {}", r.classes[c].name));
            list.push(Link::new(
                &beast.0,
                format!(
                    "{label}  ·  Level {}{class}  ·  {:.0} m",
                    beast.2,
                    n.pos().distance(origin)
                ),
                Pin(n.pos()),
            ));
        }
    }
    // The wardens and their company live below, so the way there is the door.
    let mut below: Vec<&str> = vec![];
    for n in r.vault.wardens.iter().chain(&r.vault.packs) {
        let kind = n.kind.as_str();
        let label = if r.guaranteed_drops[kind].iter().any(|k| k == id) {
            "Always carried"
        } else if r.chance_drops[kind].iter().any(|k| k == id) {
            "Chance to drop"
        } else {
            continue;
        };
        if below.contains(&kind) {
            continue;
        }
        below.push(kind);
        let beast = &r.beasts[kind];
        list.push(Link::new(
            &beast.0,
            format!("{label}  ·  Level {}  ·  {}", beast.2, r.vault.name),
            Pin(r.vault.door),
        ));
        if below.len() == 3 {
            break;
        }
    }
    if let Some(kind) = r.quest_drops.get(id)
        && let Some(n) = nearest(r.camps.iter().filter(|n| n.species == *kind), origin)
    {
        list.push(Link::new(
            format!("Loot {}", r.beasts[kind].0),
            "Requires the active quest",
            Pin(n.pos()),
        ));
    }
    if let Some(search) = r.searches.get(id)
        && let Some(n) = r.site(&search.site)
    {
        let note = search.requires.as_ref().map_or_else(
            || "Requires the active quest".into(),
            |key| format!("Bring {}", r.items[key].name),
        );
        list.push(Link::new(format!("Search {}", n.name), note, Pin(n.pos())));
        if let Some(key) = &search.requires {
            list.push(Link::new(
                format!("Find {}", r.items[key].name),
                "Quest key",
                Item(key.clone()),
            ));
        }
    }
    for q in r.quests.values() {
        if item.quest
            && q.objectives
                .iter()
                .any(|(o, key, _)| matches!(o.as_str(), "collect" | "search") && key == id)
        {
            quest_links(&mut list, r, p, q, "Quest");
        }
        if q.gift(item.c.unwrap_or(p.c)) == id {
            quest_links(&mut list, r, p, q, "Reward");
        }
    }
    list
}

pub(super) fn uses(r: &Rules, s: &Snapshot, origin: Vec2, id: &str) -> Vec<Link> {
    let p = &s.me;
    use Destination::*;
    let item = &r.items[id];
    let mut list = vec![];
    let recipes = r
        .recipes
        .values()
        .filter(|(_, _, cost, _)| cost.contains_key(id))
        .count();
    if recipes > 0 {
        list.push(Link::new(
            format!(
                "Used in {recipes} recipe{}",
                if recipes == 1 { "" } else { "s" }
            ),
            "Open the list of crafts",
            Uses,
        ));
    }
    if let Some(g) = r
        .guilds
        .iter()
        .find(|g| g.product == id || g.tool == id || g.find == id)
    {
        list.push(Link::new(
            format!("{} order", g.trade),
            format!("Deliver {}", r.items[&g.product].name),
            Order(g.product.clone()),
        ));
    }
    if item.sheet == "company" {
        list.push(Link::new(
            "Open collection",
            "Summon a friend or change riding outfit",
            Collection,
        ));
    }
    if let Some(order) = post(
        r.couriers.iter().filter(|n| n.order == id),
        s,
        origin,
        true,
        super::price(item, true),
    ) {
        list.push(order)
    }
    for q in r.quests.values() {
        if q.objectives.iter().any(|(o, key, _)| {
            matches!(o.as_str(), "craft" | "gather" | "collect" | "search") && key == id
        }) {
            quest_links(&mut list, r, p, q, "Quest");
        }
    }
    for (key, search) in &r.searches {
        if search.requires.as_deref() == Some(id) {
            list.push(Link::new(
                format!("Unlock {}", r.items[key].name),
                "Quest find",
                Item(key.clone()),
            ));
        }
    }
    if !item.set.is_empty() {
        for (key, piece) in &r.items {
            if key != id && piece.set == item.set {
                list.push(Link::new(
                    &piece.name,
                    "Belongs to the same set",
                    Item(key.clone()),
                ));
            }
        }
    }
    if item.price > 0
        && let Some(n) = nearest(r.npcs.iter().filter(|n| !n.shop.is_empty()), origin)
    {
        let price = super::price(item, false);
        list.push(Link::new(
            format!("Sell to {}", n.name),
            format!("{price} copper  ·  Nearest vendor"),
            Pin(n.pos()),
        ));
    }
    list
}
