//! Long routes use a second graph of 12 m cells. An edge exists only
//! where the detailed graph crosses that boundary. The result steers the
//! small search around sounds and ridges. Only the metre graph can put
//! steps into a player's route.
use super::{BinaryHeap, Bounds, Reverse, UNSET};

const BLOCK: usize = 12;
const PAGE: usize = 256;

#[derive(Default)]
pub(super) struct Visits {
    pages: Vec<Option<Box<[u32; PAGE]>>>,
    used: Vec<usize>,
}
impl Visits {
    pub(super) fn clear(&mut self, len: usize) {
        for i in self.used.drain(..) {
            self.pages[i] = None;
        }
        self.pages.resize_with(len.div_ceil(PAGE), || None)
    }
    pub(super) fn get(&mut self, index: u32) -> &mut u32 {
        let i = index as usize / PAGE;
        let page = self.pages[i].get_or_insert_with(|| {
            self.used.push(i);
            Box::new([UNSET; PAGE])
        });
        &mut page[index as usize % PAGE]
    }
}
#[derive(Default)]
pub(super) struct Districts {
    stride: usize,
    cols: usize,
    // Cheapest actual passage across each edge. West and north are
    // represented by the next square's east or south edge.
    gates: Vec<[u8; 2]>,
}
impl Districts {
    pub(super) fn new(bounds: Bounds, data: &[u8]) -> Self {
        let stride = bounds.stride() as usize;
        let cols = stride.div_ceil(BLOCK);
        let rows = (bounds.count() / stride).div_ceil(BLOCK);
        let mut gates = vec![[u8::MAX; 2]; cols * rows];
        for z in 0..bounds.count() / stride {
            let row = z / BLOCK * cols;
            for x in (BLOCK - 1..stride - 1).step_by(BLOCK) {
                let i = 2 * (x + z * stride);
                if data[i] & 1 != 0 {
                    let k = &mut gates[row + x / BLOCK][0];
                    *k = (*k).min(data[i + 1].max(data[i + 3]))
                }
            }
            if z % BLOCK != BLOCK - 1 || z + 1 == bounds.count() / stride {
                continue;
            }
            for x in 0..stride {
                let i = 2 * (x + z * stride);
                if data[i] & 2 != 0 {
                    let k = &mut gates[row + x / BLOCK][1];
                    *k = (*k).min(data[i + 1].max(data[i + 2 * stride + 1]))
                }
            }
        }
        Self {
            stride,
            cols,
            gates,
        }
    }
    fn block(&self, i: u32) -> usize {
        i as usize % self.stride / BLOCK + (i as usize / self.stride / BLOCK) * self.cols
    }
    fn linked(&self, i: usize, d: usize) -> Option<(usize, u32)> {
        let step = if d % 2 == 0 { 1 } else { self.cols };
        let (gate, j) = if d < 2 {
            (i, i + step)
        } else {
            (i.checked_sub(step)?, i - step)
        };
        let w = self.gates[gate][d % 2];
        (w < u8::MAX).then_some((j, u32::from(w)))
    }
}

#[derive(Default)]
pub(super) struct Estimate {
    origin: usize,
    cost: Vec<u32>,
    open: BinaryHeap<Reverse<(u32, usize)>>,
    enabled: bool,
}
impl Estimate {
    pub(super) fn reset(&mut self, d: &Districts, from: u32, to: u32) {
        let a = d.block(from);
        let b = d.block(to);
        self.enabled = (a / d.cols).abs_diff(b / d.cols) + (a % d.cols).abs_diff(b % d.cols) >= 10;
        self.open.clear();
        if !self.enabled {
            return;
        }
        self.origin = a;
        self.cost.resize(d.gates.len(), UNSET);
        self.cost.fill(UNSET);
        self.cost[b] = 0;
        self.open.push(Reverse((0, b)));
    }
    // Amortize even the coarse search. This only runs after the goal
    // changes or the player leaves the current route.
    pub(super) fn advance(&mut self, d: &Districts) -> bool {
        for _ in 0..7000 {
            let Some(Reverse((cost, i))) = self.open.pop() else {
                return true;
            };
            if cost != self.cost[i] {
                continue;
            }
            if cost > self.cost[self.origin].saturating_add(170) {
                self.open.clear();
                return true;
            }
            for dir in 0..4 {
                if let Some((j, w)) = d.linked(i, dir) {
                    let next = cost + w;
                    if next < self.cost[j] {
                        self.cost[j] = next;
                        self.open.push(Reverse((next, j)))
                    }
                }
            }
        }
        self.open.is_empty()
    }
    pub(super) fn cost(&self, d: &Districts, i: u32, direct: u32) -> u32 {
        if !self.enabled || direct < 7000 {
            return direct;
        }
        let k = d.block(i);
        if self.cost[k] == UNSET {
            return direct.max(self.cost[self.origin].min(20000) * 140);
        }
        // Blend neighbouring estimates across cell boundaries. A cell at the
        // edge of a cliff must never get the cost from the other side.
        let mut value = self.cost[k] as i32 * BLOCK as i32;
        let x = i as usize % d.stride % BLOCK;
        let z = i as usize / d.stride % BLOCK;
        for (axis, t) in [x, z].into_iter().enumerate() {
            let offset = 2 * t as i32 + 1 - BLOCK as i32;
            let dir = if offset > 0 { axis } else { axis + 2 };
            if let Some((j, _)) = d.linked(k, dir) {
                if self.cost[j] != UNSET {
                    value += (self.cost[j] as i32 - self.cost[k] as i32) * offset.abs() / 2
                }
            }
        }
        (direct + direct / 5).max(value.max(0) as u32 * 12)
    }
}
