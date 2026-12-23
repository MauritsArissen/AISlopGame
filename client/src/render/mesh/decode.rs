//! Exact inverse of tools/art/render/packing.mjs. Byte lanes on disk hold the
//! grid steps between vertices and add up to the interleaved Float32 GPU
//! layout. The indices remain 16-bit all the way to the GPU for short meshes.
use anyhow::{Result, ensure};
use wgpu::IndexFormat;

pub(super) struct Geometry {
    pub vertices: Vec<u8>,
    pub indices: Vec<u8>,
    pub format: IndexFormat,
    pub count: u32,
}

/// Steps per unit for every rounded attribute. All are powers of two, so the
/// division is exact. The ids and bone weights after them keep their own bits.
const GRAIN: [f32; 11] = [
    16384., 16384., 16384., 512., 512., 512., 4096., 4096., 1024., 1024., 1024.,
];

fn vertices(bytes: &[u8]) -> Vec<u8> {
    const WIDTH: usize = super::STRIDE * 4;
    let count = bytes.len() / WIDTH;
    let mut dst = vec![0; bytes.len()];
    let mut last = [0_i32; super::STRIDE];
    // Work a small group of vertices at once. The writes then stay in
    // cache even on the largest buildings.
    for (group, chunk) in dst.chunks_mut(128 * WIDTH).enumerate() {
        let start = 128 * group;
        let n = chunk.len() / WIDTH;
        for (byte, lane) in bytes.chunks_exact(count).enumerate() {
            for (row, value) in chunk.chunks_exact_mut(WIDTH).zip(&lane[start..start + n]) {
                row[byte] = *value;
            }
        }
        for row in chunk.chunks_exact_mut(WIDTH) {
            for (k, (cell, at)) in row.chunks_exact_mut(4).zip(&mut last).enumerate() {
                let step = u32::from_le_bytes([cell[0], cell[1], cell[2], cell[3]]);
                *at = at.wrapping_add((step >> 1) as i32 ^ -((step & 1) as i32));
                cell.copy_from_slice(&match GRAIN.get(k) {
                    Some(grain) => (*at as f32 / grain).to_le_bytes(),
                    None => at.to_le_bytes(),
                });
            }
        }
    }
    dst
}

fn indices<const BYTES: usize>(data: &[u8], limit: usize) -> Result<Vec<u8>> {
    let count = data.len() / BYTES;
    let mut indices = vec![0; data.len()];
    let mut last = 0u32;
    for (i, dst) in indices.chunks_exact_mut(BYTES).enumerate() {
        let mut delta = 0_u32;
        for b in 0..BYTES {
            delta |= (data[b * count + i] as u32) << (b * 8);
        }
        let mask = if BYTES == 2 { 0xffff } else { u32::MAX };
        last = last.wrapping_add(delta) & mask;
        ensure!((last as usize) < limit, "Invalid triangle index");
        dst.copy_from_slice(&last.to_le_bytes()[..BYTES]);
    }
    Ok(indices)
}

pub(super) fn unpack(data: &[u8]) -> Result<Geometry> {
    const WIDTH: usize = super::STRIDE * 4;
    ensure!(data.len() > 4, "Missing mesh header");
    let len = u32::from_le_bytes(data[..4].try_into()?) as usize;
    ensure!(
        len >= 3 * WIDTH && len.is_multiple_of(WIDTH) && len < data.len() - 4,
        "Invalid vertex data"
    );
    let (verts, triangles) = data[4..].split_at(len);
    let limit = len / WIDTH;
    let narrow = limit <= 65536;
    let size = if narrow { 2 } else { 4 };
    ensure!(
        triangles.len().is_multiple_of(3 * size),
        "Incomplete triangle"
    );
    let indices = if narrow {
        indices::<2>(triangles, limit)
    } else {
        indices::<4>(triangles, limit)
    }?;
    Ok(Geometry {
        vertices: vertices(verts),
        indices,
        format: if narrow {
            IndexFormat::Uint16
        } else {
            IndexFormat::Uint32
        },
        count: (triangles.len() / size).try_into()?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Attribute `k` of vertex `row`, on the grid and on both sides of zero.
    fn sample(row: usize, k: usize) -> [u8; 4] {
        let n = (row * 2_654_435 + k * 977) as i32 % 9_000_000;
        let n = if (row + k).is_multiple_of(2) { n } else { -n };
        match GRAIN.get(k) {
            Some(grain) => (n as f32 / grain).to_le_bytes(),
            None => (row as u32)
                .wrapping_mul(0x9e37_79b9)
                .rotate_left(k as u32)
                .to_le_bytes(),
        }
    }

    #[test]
    fn both_index_sizes_preserve_negative_deltas_and_vertex_bits() -> Result<()> {
        for count in [3_usize, 129, 65536, 65537] {
            let last = (count - 1) as u32;
            let order = [0, last, 1, 1, last, 0];
            let width = if count > 65536 { 4 } else { 2 };
            let len = count * 56;
            let mut lanes = vec![0; len];
            for k in 0..14 {
                let mut last = 0_i32;
                for row in 0..count {
                    let bits = sample(row, k);
                    let at = match GRAIN.get(k) {
                        Some(grain) => (f32::from_le_bytes(bits) * grain) as i32,
                        None => i32::from_le_bytes(bits),
                    };
                    let step = at.wrapping_sub(last);
                    last = at;
                    for (b, value) in ((step << 1) ^ (step >> 31))
                        .to_le_bytes()
                        .iter()
                        .enumerate()
                    {
                        lanes[(k * 4 + b) * count + row] = *value;
                    }
                }
            }
            let mut data = (len as u32).to_le_bytes().to_vec();
            data.extend(lanes);
            for b in 0..width {
                let mut prev = 0;
                for v in order {
                    data.push(v.wrapping_sub(prev).to_le_bytes()[b]);
                    prev = v;
                }
            }
            let g = unpack(&data)?;
            assert_eq!(g.count, 6);
            for (row, v) in g.vertices.chunks_exact(56).enumerate() {
                for (k, cell) in v.chunks_exact(4).enumerate() {
                    assert_eq!(cell, sample(row, k), "vertex {row} attribute {k}")
                }
            }
            for (dst, id) in g.indices.chunks_exact(width).zip(order) {
                assert_eq!(dst, &id.to_le_bytes()[..width]);
            }
            data.pop();
            assert!(unpack(&data).is_err());
        }
        Ok(())
    }
}
