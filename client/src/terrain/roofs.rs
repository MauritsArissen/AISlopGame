//! The realm bakes roof courses in the building’s own coordinate frame. Interpolate the same
//! grid above a room without replacing its interior floor or pathfinding.
use super::*;
use serde::Deserialize;

#[derive(Clone, Deserialize)]
pub struct Roof {
    axis: Vec2,
    room: usize,
    x: f32,
    z: f32,
    a: f32,
    b: f32,
    n: usize,
    m: usize,
    bottom: f32,
    levels: Vec<i32>,
}
#[derive(Clone, Copy)]
pub struct Cover {
    pub room: usize,
    pub top: f32,
    pub bottom: f32,
}
#[derive(Default)]
pub(super) struct Covers {
    shapes: Vec<Roof>,
    grid: HashMap<(i32, i32), Vec<usize>>,
}
impl Covers {
    pub(super) fn new(shapes: &[Roof]) -> Self {
        let mut out = Self {
            shapes: shapes.to_vec(),
            ..Default::default()
        };
        for (index, r) in shapes.iter().enumerate() {
            let center = vec2(r.x, r.z);
            let half = projected(vec2(r.a, r.b), r.axis);
            let a = ((center - half) / 8.).floor().as_ivec2();
            let b = ((center + half) / 8.).floor().as_ivec2();
            for x in a.x..=b.x {
                for z in a.y..=b.y {
                    out.grid.entry((x, z)).or_default().push(index);
                }
            }
        }
        out
    }
}
impl Terrain {
    pub fn roof(&self, p: Vec2) -> Option<Cover> {
        let key = (p / 8.).floor().as_ivec2();
        let mut result: Option<Cover> = None;
        for &idx in self.covers.grid.get(&(key.x, key.y))? {
            let r = &self.covers.shapes[idx];
            let uv = r.axis.rotate(p - vec2(r.x, r.z)) / vec2(r.a, r.b);
            if uv.abs().max_element() > 1. {
                continue;
            }
            let point = (uv + Vec2::ONE) * 0.5 * vec2(r.n as f32, r.m as f32);
            let i = (point.x as usize).min(r.n - 1);
            let j = (point.y as usize).min(r.m - 1);
            let s = point.x - i as f32;
            let t = point.y - j as f32;
            let k = j * (r.n + 1) + i;
            let row = |i: usize| r.levels[i] as f32 * (1. - s) + r.levels[i + 1] as f32 * s;
            let top = (row(k) * (1. - t) + row(k + r.n + 1) * t) * 0.001;
            if result.is_none_or(|a| top > a.top) {
                result = Some(Cover {
                    room: r.room,
                    top,
                    bottom: r.bottom,
                });
            }
        }
        result
    }
    pub fn interior(&self, p: Vec2, y: f32) -> usize {
        let id = self.room(p);
        if id != 0 && y < self.ceiling(id) {
            id
        } else {
            0
        }
    }
    pub fn roof_blocks(&self, p: Vec2, y: f32, inside: usize) -> bool {
        self.roof(p)
            .is_some_and(|r| r.room != inside && y >= r.bottom - 0.03 && y <= r.top + 0.03)
    }
}
