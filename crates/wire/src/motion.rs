//! Datagram codecs shared with server/transport/motion.mjs. Network byte
//! order throughout. Input history uses implied contiguous sequence numbers.
//! Stops and jump edges still use the reliable command stream.
use anyhow::{Context, Result, ensure};
use serde_json::{Value, json};
pub const MAX_INPUT: usize = 47;
pub const SAMPLE: usize = 40;

fn axis(v: &Value) -> Result<i16> {
    let d = v.as_f64().context("Missing direction")?;
    ensure!((-1.001..=1.001).contains(&d));
    Ok((d.clamp(-1., 1.) * 32767.).round() as i16)
}
pub fn encode(v: &Value) -> Result<Vec<u8>> {
    let steps = v["steps"].as_array().context("Missing steps")?;
    ensure!((1..=5).contains(&steps.len()));
    let seq = u32::try_from(v["seq"].as_u64().context("Missing sequence")?)?;
    let warp = u32::try_from(v["warp"].as_u64().context("Missing warp")?)?;
    let angle = v["angle"].as_f64().context("Missing angle")? as f32;
    ensure!(angle.is_finite() && seq >= steps.len() as u32);
    let mut buf = Vec::with_capacity(MAX_INPUT);
    buf.push(steps.len() as u8);
    buf.extend(seq.to_be_bytes());
    buf.extend(warp.to_be_bytes());
    buf.extend(axis(&v["x"])?.to_be_bytes());
    buf.extend(axis(&v["z"])?.to_be_bytes());
    buf.extend(angle.to_be_bytes());
    for (i, s) in steps.iter().enumerate() {
        ensure!(
            s[0].as_u64() == Some(seq as u64 + 1 + i as u64 - steps.len() as u64),
            "Non-contiguous movement"
        );
        let dt = s[1].as_f64().context("Missing step interval")?;
        ensure!((0.0..=0.151).contains(&dt));
        let takeoff = s[4].as_bool().context("Missing jump")?;
        let bits = (dt * 100_000.).round() as u16 | ((takeoff as u16) << 15);
        buf.extend(bits.to_be_bytes());
        buf.extend(axis(&s[2])?.to_be_bytes());
        buf.extend(axis(&s[3])?.to_be_bytes());
    }
    Ok(buf)
}

pub fn decode(bytes: &[u8]) -> Result<Value> {
    ensure!(bytes.len() == SAMPLE, "Invalid movement sample");
    let word = |i: usize| u32::from_be_bytes(bytes[i..i + 4].try_into().unwrap());
    let float = |i| f32::from_bits(word(i));
    let axis = |i: usize| i16::from_be_bytes(bytes[i..i + 2].try_into().unwrap()) as f32 / 32767.;
    ensure!((12..36).step_by(4).all(|i| float(i).is_finite()));
    Ok(
        json!({"t":"motion","time":word(0) as f64/20.,"seq":word(4),"warp":word(8),
        "x":float(12),"z":float(16),"angle":float(20),"lift":float(24),"vy":float(28),"jump":float(32),
        "dx":axis(36),"dz":axis(38)}),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn javascript_interop_vectors() {
        let input = json!({"seq":6,"warp":3,"x":1,"z":0,"angle":1.5,"steps":[[5,0.05,0,-1,true],[6,0.02,1,0,false]]});
        let data = encode(&input).unwrap();
        assert_eq!(
            data,
            [
                2, 0, 0, 0, 6, 0, 0, 0, 3, 127, 255, 0, 0, 63, 192, 0, 0, 147, 136, 0, 0, 128, 1,
                7, 208, 127, 255, 0, 0
            ]
        );
        let sample = [
            0, 0, 0, 40, 0, 0, 0, 6, 0, 0, 0, 3, 63, 128, 0, 0, 192, 0, 0, 0, 63, 192, 0, 0, 63,
            128, 0, 0, 192, 64, 0, 0, 63, 0, 0, 0, 127, 255, 128, 1,
        ];
        let value = decode(&sample).unwrap();
        assert_eq!(value["seq"], 6);
        for (k, v) in [
            ("time", 2.),
            ("x", 1.),
            ("z", -2.),
            ("lift", 1.),
            ("vy", -3.),
            ("jump", 0.5),
            ("dx", 1.),
            ("dz", -1.),
        ] {
            assert_eq!(value[k].as_f64(), Some(v))
        }
        assert!(decode(&sample[..39]).is_err());
        let mut bad = sample;
        bad[12..16].copy_from_slice(&f32::NAN.to_be_bytes());
        assert!(decode(&bad).is_err());
        let mut bad = input;
        bad["steps"][0][0] = json!(2);
        assert!(encode(&bad).is_err());
    }
}
