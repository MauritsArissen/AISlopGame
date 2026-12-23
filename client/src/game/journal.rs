use super::Game;
use crate::{
    content::{Quest, Rules},
    net::replication::Hero,
};
use glam::Vec2;

impl Quest {
    pub fn objective_label(&self, i: usize, r: &Rules, p: &Hero) -> String {
        if self.objectives[i].0 == "teacher"
            && let Some(n) = r.npcs.iter().find(|n| n.trainer == Some(p.c))
        {
            return format!("Visit {}", n.name);
        }
        self.labels[i].clone()
    }
    pub fn ready(&self, p: &Hero) -> bool {
        p.active.get(&self.id).is_some_and(|v| {
            self.objectives
                .iter()
                .enumerate()
                .all(|(i, o)| v.get(i).is_some_and(|n| *n >= o.2))
        })
    }
    pub fn available(&self, p: &Hero) -> bool {
        !p.done.contains(&self.id)
            && !p.active.contains_key(&self.id)
            && self.pre.as_ref().is_none_or(|id| p.done.contains(id))
    }
    pub fn gift(&self, c: usize) -> String {
        if self.gift == "class" {
            format!("star{c}")
        } else {
            self.gift.clone()
        }
    }
    pub fn mark(p: &Hero, r: &Rules, npc: &str) -> Option<&'static str> {
        if r.quests.values().any(|q| q.to == npc && q.ready(p)) {
            Some("?")
        } else if r.quests.values().any(|q| q.from == npc && q.available(p)) {
            Some("!")
        } else {
            None
        }
    }
}
impl Game {
    pub fn tracked<'a>(&self, r: &'a Rules) -> Option<&'a Quest> {
        let p = &self.snapshot.me;
        if p.active.contains_key(&self.view.focus) {
            return r.quests.get(&self.view.focus);
        }
        if let Some(key) = p.active.keys().next() {
            return r.quests.get(key);
        }
        r.quests.get("toll").filter(|q| q.available(p))
    }
    pub fn goals(&self, r: &Rules, q: &Quest) -> Vec<Vec2> {
        let p = &self.snapshot.me;
        if q.ready(p) || !p.active.contains_key(&q.id) {
            let below = r.vault.contains(self.driver.pos);
            return r
                .npc(if q.ready(p) { &q.to } else { &q.from })
                .map(|n| vec![if below { r.vault.exit } else { n.pos() }])
                .unwrap_or_default();
        }
        let mut result = vec![];
        for (i, (kind, key, max)) in q.objectives.iter().enumerate() {
            if p.active[&q.id][i] >= *max {
                continue;
            }
            let mut choices = Vec::new();
            match kind.as_str() {
                "teacher" => choices.extend(
                    r.npcs
                        .iter()
                        .filter(|n| n.trainer == Some(p.c))
                        .map(|n| n.pos()),
                ),
                "talk" => choices.extend(r.npc(key).map(|n| n.pos())),
                "search" => {
                    let clue = &r.searches[key];
                    if let Some(required) = &clue.requires {
                        let found =
                            q.objectives
                                .iter()
                                .enumerate()
                                .any(|(i, (kind, item, amount))| {
                                    kind == "collect"
                                        && item == required
                                        && p.active[&q.id][i] >= *amount
                                });
                        if !found {
                            continue;
                        }
                    }
                    choices.extend(r.site(&clue.site).map(|n| n.pos()))
                }
                "visit" => choices.extend(r.site(key).map(|n| n.pos())),
                "craft" => choices.extend(
                    r.npcs
                        .iter()
                        .filter(|n| n.station == r.recipes[key].0)
                        .map(|n| n.pos()),
                ),
                "gather" => choices.extend(
                    r.nodes
                        .iter()
                        .enumerate()
                        .filter(|(i, n)| n.kind == *key && !self.snapshot.depleted.contains(i))
                        .map(|(_, n)| n.approach()),
                ),
                "kill" | "collect" => {
                    let prey = r.quest_drops.get(key).unwrap_or(key);
                    if kind == "collect" {
                        choices.extend(
                            p.loot
                                .iter()
                                .filter(|(_, body)| body.finds.contains(key))
                                .filter_map(|(id, _)| self.snapshot.foes.get(id).map(|a| a.pos)),
                        );
                    }
                    if choices.is_empty() {
                        choices.extend(
                            self.snapshot
                                .foes
                                .values()
                                .filter(|n| n.kind == *prey && n.hp > 0.)
                                .map(|n| n.pos),
                        );
                    }
                    if choices.is_empty() {
                        choices.extend(
                            r.spawns
                                .iter()
                                .filter(|n| n.species == *prey)
                                .map(|n| n.pos()),
                        )
                    }
                    if choices.is_empty() {
                        let all = r.vault.wardens.iter().chain(&r.vault.packs);
                        choices.extend(all.filter(|n| n.kind == *prey).map(|n| Vec2::new(n.x, n.z)))
                    }
                }
                _ => {}
            }
            let p = self.driver.pos;
            let below = r.vault.contains(p);
            if let Some(pt) = choices
                .into_iter()
                .min_by(|a, b| a.distance_squared(p).total_cmp(&b.distance_squared(p)))
            {
                // One door leads down, and one arch leads out again.
                result.push(match (below, r.vault.contains(pt)) {
                    (false, true) => r.vault.door,
                    (true, false) => r.vault.exit,
                    _ => pt,
                })
            }
        }
        result
    }
}
