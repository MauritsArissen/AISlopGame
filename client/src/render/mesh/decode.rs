//! Lossless inverse of tools/art/render/packing.mjs. Byte lanes on disk
//! transpose back into precisely the interleaved Float32 GPU layout. The
//! indices remain 16-bit all the way to the GPU for short local meshes.
use anyhow::{Result, ensure};
use wgpu::IndexFormat;

pub(super) struct Geometry {
    pub vertices: Vec<u8>,
    pub indices: Vec<u8>,
    pub format: IndexFormat,
    pub count: u32,
}

fn vertices(bytes: &[u8]) -> Vec<u8> {
    const WIDTH: usize = super::STRIDE * 4;
    let count = bytes.len() / WIDTH;
    let mut dst = vec![0; bytes.len()];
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
    #[test]
    fn both_index_sizes_preserve_negative_deltas_and_vertex_bits() -> Result<()> {
        for count in [3_usize, 129, 65536, 65537] {
            let last = (count - 1) as u32;
            let order = [0, last, 1, 1, last, 0];
            let width = if count > 65536 { 4 } else { 2 };
            let len = count * 56;
            let mut data = (len as u32).to_le_bytes().to_vec();
            for byte in 0..56 {
                data.extend((0..count).map(|row| (row * 17 + byte) as u8));
            }
            for b in 0..width {
                let mut prev = 0;
                for v in order {
                    data.push(v.wrapping_sub(prev).to_le_bytes()[b]);
                    prev = v;
                }
            }
            let g = unpack(&data)?;
            assert_eq!(g.count, 6);
            for (i, v) in g.vertices.chunks_exact(56).enumerate() {
                for (j, &b) in v.iter().enumerate() {
                    assert_eq!(b, (17 * i + j) as u8)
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
