//! TLS 1.3 game gateway. Node owns the lifetime of this process and attaches
//! two private OS pipes. No second TCP listener or trusted client headers.
mod bridge;
mod session;
mod tls;

use anyhow::Result;
use bridge::{Frame, Kind};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{Semaphore, mpsc};
use tokio::time::{Duration, timeout};

fn main() -> Result<()> {
    if std::env::args().nth(1).as_deref() == Some("--version") {
        println!("{}", env!("CARGO_PKG_VERSION"));
        return Ok(());
    }
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?;
    match std::env::args().nth(1).as_deref() {
        Some("--check") => runtime.block_on(async {
            use everchime_wire::client::{public, verify};
            verify(public().await?).await
        }),
        None | Some("--local") => runtime.block_on(serve()),
        _ => anyhow::bail!("Use --local, --check, --version, or no arguments to start the service"),
    }
}

async fn serve() -> Result<()> {
    let (endpoint, ready) = tls::endpoint()?;
    let (to_game, mut from_game) = bridge::pipes();
    to_game.send(Frame::new(0, Kind::Ready, ready)).await?;
    let mut peers = HashMap::<u32, mpsc::Sender<Frame>>::new();
    let (left, mut cleanup) = mpsc::channel::<u32>(256);
    let mut serial = 0u32;
    let permits = Arc::new(Semaphore::new(256));
    loop {
        tokio::select! {
            Some(id)=cleanup.recv()=>{
                peers.remove(&id);
                to_game.send(Frame::new(id,Kind::Close,vec![])).await?;
            }
            packet=from_game.recv()=>{
                let Some(frame)=packet else {break};
                let id=frame.id;
                if let Some(tx)=peers.get(&id){
                    let closing=frame.kind==Kind::Close;
                    let discardable=frame.kind==Kind::Motion;
                    if (tx.try_send(frame).is_err()&&!discardable)||closing {peers.remove(&id);}
                }
            }
            incoming=endpoint.accept()=>{
                let Some(conn)=incoming else {break};
                if !conn.remote_address_validated()&&conn.may_retry(){let _=conn.retry();continue}
                let Ok(permit)=permits.clone().try_acquire_owned() else {conn.refuse();continue};
                serial=serial.wrapping_add(1).max(1);
                let id=serial;
                let (tx,rx)=mpsc::channel(48);
                peers.insert(id,tx);
                let to_game=to_game.clone();
                let left=left.clone();
                tokio::spawn(async move {
                    let _permit=permit;
                    let _=session::serve(conn,id,rx,&to_game).await;
                    let _=left.send(id).await;
                });
            }
        }
    }
    // Drain queued version notices and FINs on a normal realm shutdown.
    drop(peers);
    let _ = timeout(Duration::from_millis(1400), endpoint.wait_idle()).await;
    endpoint.close(0u32.into(), b"realm offline");
    Ok(())
}
