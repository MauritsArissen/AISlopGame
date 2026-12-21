//! Child process framing. u32 length, u8 kind, u32 session id, payload.
//! The fixed-size channel bounds isolate the game loop from slow peers.
use anyhow::{Result, bail, ensure};
use std::io::{self, Read, Write};
use tokio::sync::mpsc::{self, Receiver, Sender};

#[derive(PartialEq, Eq, Clone, Copy, Debug)]
#[repr(u8)]
pub enum Kind {
    Ready = 0,
    Open = 1,
    Message = 2,
    Motion = 3,
    Close = 4,
}
#[derive(Debug)]
pub struct Frame {
    pub id: u32,
    pub kind: Kind,
    pub data: Vec<u8>,
}
impl Frame {
    pub fn new(id: u32, kind: Kind, data: Vec<u8>) -> Self {
        Self { id, kind, data }
    }
    fn write(&self, w: &mut impl Write) -> io::Result<()> {
        let mut buf = Vec::with_capacity(self.data.len() + 9);
        buf.extend_from_slice(&((self.data.len() + 5) as u32).to_be_bytes());
        buf.push(self.kind as u8);
        buf.extend_from_slice(&self.id.to_be_bytes());
        buf.extend_from_slice(&self.data);
        w.write_all(&buf)
    }
    fn read(r: &mut impl Read) -> Result<Self> {
        let mut buf = [0; 9];
        r.read_exact(&mut buf)?;
        let len = u32::from_be_bytes(buf[..4].try_into()?) as usize;
        ensure!(
            (5..=everchime_wire::STATE_LIMIT + 5).contains(&len),
            "Invalid pipe frame"
        );
        let kind = match buf[4] {
            2 => Kind::Message,
            3 => Kind::Motion,
            4 => Kind::Close,
            _ => bail!("Unknown packet"),
        };
        let id = u32::from_be_bytes(buf[5..].try_into()?);
        let mut data = vec![0; len - 5];
        r.read_exact(&mut data)?;
        Ok(Self::new(id, kind, data))
    }
}
pub fn pipes() -> (Sender<Frame>, Receiver<Frame>) {
    let (out, mut output) = mpsc::channel::<Frame>(512);
    let (input, incoming) = mpsc::channel::<Frame>(512);
    std::thread::spawn(move || {
        let mut reader = io::stdin().lock();
        while let Ok(packet) = Frame::read(&mut reader) {
            if input.blocking_send(packet).is_err() {
                break;
            }
        }
    });
    std::thread::spawn(move || {
        let mut writer = io::stdout().lock();
        while let Some(frame) = output.blocking_recv() {
            if frame
                .write(&mut writer)
                .and_then(|_| writer.flush())
                .is_err()
            {
                break;
            }
        }
    });
    (out, incoming)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn short_reads_and_bad_headers() {
        let mut buf = Vec::new();
        let data = vec![42; 90_000];
        Frame::new(41, Kind::Message, data.clone())
            .write(&mut buf)
            .unwrap();
        assert_eq!(Frame::read(&mut &buf[..]).unwrap().data, data);
        assert!(Frame::read(&mut &buf[..83]).is_err());
        assert!(Frame::read(&mut &[255; 9][..]).is_err());
    }
}
