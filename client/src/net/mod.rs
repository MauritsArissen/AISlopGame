//! One network worker per game. QUIC gets first refusal. We try encrypted
//! WebSockets only before the game sends credentials or resumes a session.
mod quic;
pub mod replication;
mod websocket;

use anyhow::Result;
use serde_json::{Value, json};
use std::{
    sync::mpsc::{self, Receiver, SyncSender, TryRecvError},
    time::Duration,
};
use tokio::sync::mpsc as async_queue;
pub const VERSION: &str = env!("CARGO_PKG_VERSION");
pub const ONLINE: &str = "wss://server.mauritsa.nl/play";
#[derive(Clone, Debug)]
pub enum Endpoint {
    Public,
    Local(u16),
    LocalQuic { port: u16, certificate: String },
}
impl Endpoint {
    pub fn local(&self) -> bool {
        !matches!(self, Self::Public)
    }
    fn worker(
        &self,
        commands: async_queue::Receiver<Value>,
        events: &SyncSender<Value>,
    ) -> Result<()> {
        if let Self::Local(port) = self {
            return websocket::run(&format!("ws://127.0.0.1:{port}/play"), commands, events);
        }
        let runtime = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()?;
        match runtime.block_on(quic::connect(self)) {
            Ok(session) => runtime.block_on(session.run(commands, events)),
            Err(_) if matches!(self, Self::Public) => websocket::run(ONLINE, commands, events),
            Err(err) => Err(err),
        }
    }
}
pub struct Link {
    pub endpoint: Endpoint,
    tx: async_queue::Sender<Value>,
    rx: Receiver<Value>,
    closed: bool,
}
impl Link {
    pub fn start(endpoint: Endpoint) -> Self {
        let (tx, commands) = async_queue::channel(256);
        let (events, rx) = mpsc::sync_channel(1024);
        let target = endpoint.clone();
        std::thread::spawn(move || {
            let result = target.worker(commands, &events);
            let reason = result.err().map(|e| e.to_string()).unwrap_or_default();
            let _ = events.send(json!({"t":"offline","reason":reason}));
        });
        Self {
            endpoint,
            tx,
            rx,
            closed: false,
        }
    }
    pub fn send(&self, m: Value) -> bool {
        self.tx.try_send(m).is_ok()
    }
    pub fn poll(&mut self) -> Option<Value> {
        match self.rx.try_recv() {
            Ok(m) => {
                if m["t"] == "offline" {
                    self.closed = true
                };
                Some(m)
            }
            Err(TryRecvError::Disconnected) if !self.closed => {
                self.closed = true;
                Some(json!({"t":"offline"}))
            }
            _ => None,
        }
    }
}
