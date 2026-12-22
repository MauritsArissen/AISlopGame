//! The chart only advises the traveler. The server still handles movement.
//! A bounded amount of A* runs on each frame while a route is pending.
use crate::{assets::Assets, content::Bounds};
mod guides;
use anyhow::{Result, ensure};
use glam::{Vec2, vec2};
use guides::{Districts, Estimate, Visits};
use std::cmp::Reverse;
use std::collections::BinaryHeap;

#[derive(Default)]
pub struct Chart {
    bounds: Bounds,
    districts: Districts,
    side: i32,
    data: Vec<u8>,
}
impl Chart {
    pub fn load(a: &Assets, bounds: Bounds) -> Result<Self> {
        let data = a.get("trails")?.into_owned();
        let side = bounds.stride();
        ensure!(data.len() == 2 * bounds.count(), "Route grid size mismatch");
        let districts = Districts::new(bounds, &data);
        Ok(Self {
            bounds,
            side,
            data,
            districts,
        })
    }
    fn point(&self, id: u32) -> Vec2 {
        let i = id as i32;
        vec2(
            (i % self.side + self.bounds.west) as f32,
            (i / self.side + self.bounds.north) as f32,
        )
    }
    fn steps(&self) -> [i32; 8] {
        let s = self.side;
        [1, s, -1, -s, s + 1, s - 1, -s - 1, 1 - s]
    }
    fn nearest(&self, wanted: Vec2, arrival: bool) -> Option<u32> {
        // Approach fishing pools from a dry bank when possible.
        let (x, z) = (wanted.x.round() as i32, wanted.y.round() as i32);
        let mut best = None;
        let mut score = f32::INFINITY;
        for v in (z - 5).max(self.bounds.north)..=(z + 5).min(self.bounds.south) {
            for u in (x - 5).max(self.bounds.west)..=(x + 5).min(self.bounds.east) {
                let i = (u - self.bounds.west + (v - self.bounds.north) * self.side) as u32;
                let weight = self.data[i as usize * 2 + 1];
                if weight == 0 {
                    continue;
                }
                let dist = wanted.distance_squared(vec2(u as f32, v as f32));
                if dist > 4.61 * 4.61 {
                    continue;
                }
                let penalty = if arrival && weight > 30 { 24. } else { 0. };
                if dist + penalty < score {
                    score = dist + penalty;
                    best = Some(i)
                }
            }
        }
        best
    }
    fn heuristic(&self, i: u32, goal: u32) -> u32 {
        let s = self.side as u32;
        let x = (i % s).abs_diff(goal % s);
        let z = (i / s).abs_diff(goal / s);
        // Prefer continuing towards the destination on equally good paths.
        // Each orthogonal edge costs at least 100, a diagonal at least 140.
        100 * x.max(z) + 40 * x.min(z)
    }
}

#[derive(Default)]
pub struct Trail {
    goal: Option<Vec2>,
    origin: Vec2,
    finish: u32,
    open: BinaryHeap<Reverse<(u32, u32, u32)>>,
    // The top byte records the incoming direction. Pages are materialized
    // only along the part of the continent being searched.
    visited: Visits,
    estimate: Estimate,
    path: Vec<Vec2>,
    passed: usize,
}
const UNSET: u32 = u32::MAX;
const COST: u32 = 0x00ff_ffff;
const BUDGET: usize = 2100;
impl Trail {
    /// Resolve a short walk synchronously for the loopback play-through.
    /// The HUD uses the same search incrementally across render frames.
    pub(crate) fn walk(chart: &Chart, from: Vec2, to: Vec2) -> Vec<Vec2> {
        let mut trail = Self::default();
        trail.reset(chart, from, Some(to));
        for _ in 0..64 {
            if trail.open.is_empty() {
                break;
            }
            trail.search(chart)
        }
        trail.path
    }

    pub fn points(&self) -> &[Vec2] {
        &self.path[self.passed..]
    }
    fn reset(&mut self, chart: &Chart, from: Vec2, goal: Option<Vec2>) {
        self.origin = from;
        self.goal = goal;
        self.path.clear();
        self.passed = 0;
        self.open.clear();
        let Some(to) = goal else { return };
        let (Some(a), Some(b)) = (chart.nearest(from, false), chart.nearest(to, true)) else {
            return;
        };
        self.visited.clear(chart.data.len() / 2);
        self.estimate.reset(&chart.districts, a, b);
        self.finish = b;
        *self.visited.get(a) = 0;
        self.open.push(Reverse((0, 0, a)))
    }
    fn search(&mut self, chart: &Chart) {
        if !self.estimate.advance(&chart.districts) {
            return;
        }
        let edges = chart.steps();
        for _ in 0..BUDGET {
            let Some(Reverse((_, _, i))) = self.open.pop() else {
                return;
            };
            let cell = self.visited.get(i);
            if *cell & 0x80000000 != 0 {
                continue;
            }
            *cell |= 0x80000000;
            let cost = *cell & COST;
            if i == self.finish {
                let mut end = i;
                loop {
                    self.path.push(chart.point(end));
                    let value = *self.visited.get(end);
                    if value & COST == 0 {
                        break;
                    }
                    let dir = ((value >> 24) & 7) as usize;
                    end = (end as i32 - edges[dir]) as u32;
                }
                self.path.reverse();
                self.open.clear();
                return;
            }
            let mask = chart.data[2 * i as usize];
            for (d, offset) in edges.iter().enumerate() {
                if mask & (1 << d) == 0 {
                    continue;
                }
                let next = (i as i32 + offset) as u32;
                let weight = chart.data[next as usize * 2 + 1] as u32;
                let tentative = cost + weight * if d < 4 { 10 } else { 14 };
                let old = self.visited.get(next);
                if *old != UNSET && (*old & 0x80000000 != 0 || tentative >= (*old & COST)) {
                    continue;
                }
                *old = ((d as u32) << 24) | tentative;
                let direct = chart.heuristic(next, self.finish);
                let distance = self.estimate.cost(&chart.districts, next, direct);
                self.open
                    .push(Reverse((tentative + distance, distance, next)));
            }
        }
    }
    pub fn update(&mut self, chart: &Chart, from: Vec2, goal: Option<Vec2>) {
        let goal = goal.filter(|to| to.distance_squared(from) > 6. * 6.);
        let changed = match (goal, self.goal) {
            (None, None) => return,
            (Some(end), Some(prev)) => end.distance_squared(prev) > 4.,
            _ => true,
        };
        let mut offcourse = from.distance_squared(self.origin) > 4. * 4.;
        if !self.path.is_empty() {
            let mut d = f32::INFINITY;
            for j in self.passed..(self.passed + 15).min(self.path.len()) {
                let test = self.path[j].distance_squared(from);
                if test < d {
                    self.passed = j;
                    d = test
                }
            }
            offcourse = d > 3.1 * 3.1;
        }
        // Keep the search alive during travel. If a teleport makes the
        // origin obsolete we will reroute immediately after it finishes.
        if changed
            || offcourse && (self.open.is_empty() || self.origin.distance_squared(from) > 72. * 72.)
        {
            self.reset(chart, from, goal)
        }
        if !self.open.is_empty() {
            self.search(chart)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{content::Rules, terrain::Terrain};
    #[test]
    fn travel_sites_are_accessible_and_the_chart_uses_bridges_and_passes() {
        let a = Assets::bundled().unwrap();
        let r = Rules::read(&a).unwrap();
        let t = Terrain::load(&a, &r).unwrap();
        let chart = &t.trails;
        for s in r
            .npcs
            .iter()
            .chain(&r.waystones)
            .chain(&r.landmarks)
            .chain(&r.spawns)
            .chain(&r.camps)
            .chain(&r.nodes)
        {
            let v = chart
                .nearest(s.pos(), true)
                .unwrap_or_else(|| panic!("Missing destination {s:?}"));
            assert!(s.pos().distance(chart.point(v)) <= 4.62);
        }
        let start = vec2(0., 13.);
        let mut trail = Trail::default();
        for s in &r.waystones {
            for _ in 0..220 {
                trail.update(chart, start, Some(s.pos()));
                if trail.open.is_empty() {
                    break;
                }
            }
            let path = trail.points();
            assert!(
                path.last().is_some_and(|p| p.distance(s.pos()) < 1.),
                "Bad route to {}",
                s.id
            );
            if s.id == "way_cross" {
                assert!(path.iter().any(|&p| t.at(p).bridge()));
            }
            let mut pos = start;
            for &next in path {
                let delta = next - pos;
                t.step(&mut pos, delta, f32::NEG_INFINITY);
                assert!(
                    pos.distance(next) < 0.004,
                    "Stuck at {pos} on the way to {}",
                    s.id
                )
            }
        }
        trail.update(chart, start, None);
        assert!(trail.points().is_empty());
    }
}
