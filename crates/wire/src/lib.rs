//! Wire protocol shared by the client and the UDP gateway.
//! Reliable packets have a network-order u32 length prefix. A datagram
//! carries exactly one disposable, independently decodable movement sample.
pub mod client;
pub mod motion;
use anyhow::{Result, ensure};
use std::time::Duration;
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};

pub const ALPN: &[u8] = b"everchime/1";
pub const PREFACE: &[u8; 4] = b"ECQ1";
pub const COMMAND_LIMIT: usize = 4096;
pub const STATE_LIMIT: usize = 2 * 1024 * 1024;
pub const MOTION_LIMIT: usize = 1100;

pub fn transport() -> quinn::TransportConfig {
    let mut t = quinn::TransportConfig::default();
    t.max_concurrent_bidi_streams(1u8.into())
        .max_concurrent_uni_streams(0u8.into())
        .keep_alive_interval(Some(Duration::from_secs(8)))
        .max_idle_timeout(Some(Duration::from_secs(35).try_into().unwrap()))
        .stream_receive_window((256u32 * 1024).into())
        .receive_window((512u32 * 1024).into())
        .send_window(512 * 1024)
        .datagram_receive_buffer_size(Some(32 * 1024))
        .datagram_send_buffer_size(8 * 1024);
    t
}

pub async fn receive(reader: &mut (impl AsyncRead + Unpin), limit: usize) -> Result<Vec<u8>> {
    let n = reader.read_u32().await? as usize;
    ensure!((1..=limit).contains(&n), "Bad game message length");
    let mut payload = vec![0; n];
    reader.read_exact(&mut payload).await?;
    Ok(payload)
}

pub async fn send(
    writer: &mut (impl AsyncWrite + Unpin),
    packet: &[u8],
    limit: usize,
) -> Result<()> {
    ensure!(
        (1..=limit).contains(&packet.len()),
        "Packet exceeds wire limit"
    );
    writer.write_u32(packet.len() as u32).await?;
    writer.write_all(packet).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn framing_round_trip_and_bounds() {
        tokio::runtime::Builder::new_current_thread()
            .build()
            .unwrap()
            .block_on(async {
                let mut buf = Vec::new();
                for text in ["hello", "two"] {
                    send(&mut buf, text.as_bytes(), 5).await.unwrap();
                }
                assert!(send(&mut buf, b"beyond", 5).await.is_err());
                let mut stream = &buf[..];
                assert_eq!(receive(&mut stream, 5).await.unwrap(), b"hello");
                assert_eq!(receive(&mut stream, 3).await.unwrap(), b"two");
                for bad in [&[0, 0, 0, 0][..], &[0, 0, 0, 2, 1], &[255, 255, 255, 255]] {
                    assert!(receive(&mut &bad[..], 8).await.is_err());
                }
            });
    }
}
