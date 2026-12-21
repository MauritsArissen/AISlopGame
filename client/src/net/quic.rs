use super::Endpoint;
use anyhow::{Result, bail, ensure};
use everchime_wire::{self as wire, client::Connected};
use quinn::{Connection, RecvStream, SendStream};
use serde_json::Value;
use std::{sync::mpsc::SyncSender, time::Duration};
use tokio::{sync::mpsc::Receiver, time::timeout};

pub struct Session(Connected);
pub async fn connect(destination: &Endpoint) -> Result<Session> {
    Ok(Session(match destination {
        Endpoint::Public => wire::client::public().await?,
        Endpoint::LocalQuic { port, certificate } => {
            wire::client::local(*port, certificate).await?
        }
        _ => bail!("Expected a QUIC destination"),
    }))
}
impl Session {
    pub async fn run(self, commands: Receiver<Value>, events: &SyncSender<Value>) -> Result<()> {
        let Connected {
            endpoint,
            conn,
            writer,
            reader,
            greeting,
        } = self.0;
        events.try_send(greeting)?;
        let result = tokio::select! {
            r=send_input(&conn,writer,commands)=>r,
            r=read_game(reader,events)=>r,
            r=read_positions(&conn,events)=>r,
        };
        conn.close(0u32.into(), b"left");
        drop(conn);
        let _ = timeout(Duration::from_millis(150), endpoint.wait_idle()).await;
        result
    }
}
async fn send_input(
    conn: &Connection,
    mut stream: SendStream,
    mut commands: Receiver<Value>,
) -> Result<()> {
    while let Some(cmd) = commands.recv().await {
        if cmd["t"] == "move"
            && cmd["jump"] != true
            && !(cmd["x"].as_f64() == Some(0.) && cmd["z"].as_f64() == Some(0.))
        {
            conn.send_datagram(wire::motion::encode(&cmd)?.into())?;
        } else {
            wire::send(&mut stream, &serde_json::to_vec(&cmd)?, wire::COMMAND_LIMIT).await?;
        }
    }
    Ok(())
}
async fn read_game(mut stream: RecvStream, events: &SyncSender<Value>) -> Result<()> {
    loop {
        let data = wire::receive(&mut stream, wire::STATE_LIMIT).await?;
        events.try_send(serde_json::from_slice(&data)?)?;
    }
}
async fn read_positions(conn: &Connection, events: &SyncSender<Value>) -> Result<()> {
    loop {
        let packet = conn.read_datagram().await?;
        ensure!(packet.len() <= wire::MOTION_LIMIT);
        let frame = wire::motion::decode(&packet)?;
        events.try_send(frame)?;
    }
}
