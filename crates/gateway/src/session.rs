use crate::bridge::{Frame, Kind};
use anyhow::{Result, bail, ensure};
use everchime_wire::{self as wire, COMMAND_LIMIT, MOTION_LIMIT, STATE_LIMIT};
use quinn::{Connection, RecvStream, SendStream};
use tokio::{
    sync::mpsc::{Receiver, Sender},
    time::{Duration, timeout},
};

async fn accept(incoming: quinn::Incoming) -> Result<(Connection, SendStream, RecvStream)> {
    let conn = incoming.await?;
    let (writer, mut reader) = conn.accept_bi().await?;
    let mut preface = [0; 4];
    reader.read_exact(&mut preface).await?;
    ensure!(&preface == wire::PREFACE, "Unknown protocol");
    ensure!(
        conn.max_datagram_size().is_some_and(|n| n >= MOTION_LIMIT),
        "Missing movement channel"
    );
    Ok((conn, writer, reader))
}
pub async fn serve(
    incoming: quinn::Incoming,
    id: u32,
    rx: Receiver<Frame>,
    out: &Sender<Frame>,
) -> Result<()> {
    let (conn, writer, reader) = timeout(Duration::from_secs(8), accept(incoming)).await??;
    let addr = conn.remote_address().ip().to_canonical().to_string();
    out.send(Frame::new(id, Kind::Open, addr.into_bytes()))
        .await?;
    // The stream reader stays alive across datagrams, so a partially read
    // length prefix can never be discarded by a cancelled select branch.
    tokio::select! {
        result=receive_commands(id,reader,out)=>result,
        result=receive_motion(id,&conn,out)=>result,
        result=send_replies(rx,writer,&conn)=>result,
    }
}
async fn receive_commands(id: u32, mut reader: RecvStream, out: &Sender<Frame>) -> Result<()> {
    loop {
        let packet = wire::receive(&mut reader, COMMAND_LIMIT).await?;
        out.try_send(Frame::new(id, Kind::Message, packet))
            .map_err(|_| anyhow::anyhow!("Realm busy"))?;
    }
}
async fn receive_motion(id: u32, conn: &Connection, out: &Sender<Frame>) -> Result<()> {
    loop {
        let b = conn.read_datagram().await?;
        ensure!(
            !b.is_empty() && b.len() <= wire::motion::MAX_INPUT,
            "Bad input datagram"
        );
        out.try_send(Frame::new(id, Kind::Motion, b.to_vec()))
            .map_err(|_| anyhow::anyhow!("Realm busy"))?;
    }
}
async fn send_replies(
    mut rx: Receiver<Frame>,
    mut writer: SendStream,
    conn: &Connection,
) -> Result<()> {
    while let Some(frame) = rx.recv().await {
        match frame.kind {
            Kind::Motion => {
                ensure!(frame.data.len() == wire::motion::SAMPLE);
                conn.send_datagram(frame.data.into())?;
            }
            Kind::Message => {
                timeout(
                    Duration::from_secs(5),
                    wire::send(&mut writer, &frame.data, STATE_LIMIT),
                )
                .await??
            }
            Kind::Close => break,
            _ => bail!("Invalid outbound frame"),
        }
    }
    writer.finish()?;
    let _ = timeout(Duration::from_millis(1000), writer.stopped()).await;
    Ok(())
}
