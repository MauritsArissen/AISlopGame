//! The old encrypted WebSocket endpoint stays available for UDP-blocked networks.
use super::{Duration, Result, SyncSender, Value};
use anyhow::{Context, bail};
use std::{
    io::ErrorKind,
    net::{TcpStream, ToSocketAddrs},
    time::Instant,
};
use tokio::sync::mpsc::{Receiver, error::TryRecvError};
use tungstenite::{
    client::IntoClientRequest,
    protocol::{Message, WebSocketConfig},
};

pub(super) fn run(
    url: &str,
    mut commands: Receiver<Value>,
    events: &SyncSender<Value>,
) -> Result<()> {
    let req = url.into_client_request()?;
    let uri = req.uri();
    let host = uri.host().context("No server host")?;
    let port = uri.port_u16().unwrap_or(443);
    let mut tcp = None;
    for addr in (host, port).to_socket_addrs()?.take(4) {
        if let Ok(stream) = TcpStream::connect_timeout(&addr, Duration::from_secs(5)) {
            tcp = Some(stream);
            break;
        }
    }
    let tcp = tcp.context("Realm unavailable")?;
    tcp.set_nodelay(true)?;
    tcp.set_read_timeout(Some(Duration::from_secs(7)))?;
    tcp.set_write_timeout(Some(Duration::from_secs(7)))?;
    let socket = tcp.try_clone()?;
    let config = WebSocketConfig::default()
        .max_message_size(Some(2 * 1024 * 1024))
        .max_frame_size(Some(2 * 1024 * 1024));
    let (mut ws, _) = tungstenite::client_tls_with_config(req, tcp, Some(config), None)
        .map_err(|e| anyhow::anyhow!("WebSocket connection failed. {e}"))?;
    socket.set_read_timeout(Some(Duration::from_millis(6)))?;
    let mut last = Instant::now();
    loop {
        loop {
            match commands.try_recv() {
                Ok(m) => ws.send(Message::Text(m.to_string().into()))?,
                Err(TryRecvError::Empty) => break,
                Err(TryRecvError::Disconnected) => {
                    let _ = ws.close(None);
                    return Ok(());
                }
            }
        }
        match ws.read() {
            Ok(Message::Text(text)) => {
                last = Instant::now();
                if events.send(serde_json::from_str(&text)?).is_err() {
                    return Ok(());
                }
            }
            Ok(Message::Ping(_)) => {
                last = Instant::now();
                ws.flush()?
            }
            Ok(Message::Close(_)) => return Ok(()),
            Err(tungstenite::Error::Io(e))
                if matches!(e.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => {}
            Err(e) => return Err(e.into()),
            _ => {}
        }
        if last.elapsed().as_secs() > 35 {
            bail!("Server timeout")
        }
    }
}
