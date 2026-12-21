//! Shared by the game and the deployment check. A successful socket bind
//! alone does not establish that a player can reach a versioned realm.
use crate::{self as wire, ALPN, COMMAND_LIMIT, MOTION_LIMIT, PREFACE};
use anyhow::{Context, Result, bail, ensure};
use quinn::{ClientConfig, Connection, RecvStream, SendStream, crypto::rustls::QuicClientConfig};
use rustls::{RootCertStore, pki_types::CertificateDer};
use serde_json::Value;
use std::{net::SocketAddr, sync::Arc, time::Duration};
use tokio::{task::JoinSet, time::timeout};

pub const HOST: &str = "server.mauritsa.nl";
pub const PORT: u16 = 8788;
pub struct Connected {
    pub endpoint: quinn::Endpoint,
    pub conn: Connection,
    pub writer: SendStream,
    pub reader: RecvStream,
    pub greeting: Value,
}
pub async fn public() -> Result<Connected> {
    timeout(Duration::from_millis(2400), async {
        let mut addresses = tokio::net::lookup_host((HOST, PORT))
            .await?
            .collect::<Vec<_>>();
        addresses.sort_by_key(|addr| addr.is_ipv6());
        addresses.dedup();
        let mut roots = RootCertStore::empty();
        roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
        let client = configure(roots)?;
        let mut attempts = JoinSet::new();
        // Prefer IPv4 for the sample VPS service. Stagger other records
        // without letting one unreachable address stall the entire login.
        for (i, remote) in addresses.into_iter().take(6).enumerate() {
            let cfg = client.clone();
            attempts.spawn(async move {
                if i > 0 {
                    tokio::time::sleep(Duration::from_millis(i as u64 * 180)).await
                }
                dial(cfg, remote, HOST).await
            });
        }
        let mut error = None;
        while let Some(attempt) = attempts.join_next().await {
            match attempt? {
                Ok(live) => return Ok(live),
                Err(e) => error = Some(e),
            }
        }
        if let Some(e) = error {
            return Err(e);
        }
        bail!("No realm address")
    })
    .await
    .context("Public QUIC realm timed out")?
}
pub async fn local(port: u16, certificate: &str) -> Result<Connected> {
    ensure!(
        port > 0
            && certificate.len().is_multiple_of(2)
            && (256..=4096).contains(&certificate.len())
            && certificate.is_ascii(),
        "Invalid local certificate"
    );
    let der = (0..certificate.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&certificate[i..i + 2], 16))
        .collect::<Result<Vec<_>, _>>()?;
    let mut roots = RootCertStore::empty();
    roots.add(CertificateDer::from(der))?;
    let remote = SocketAddr::from(([127, 0, 0, 1], port));
    timeout(
        Duration::from_secs(6),
        dial(configure(roots)?, remote, "localhost"),
    )
    .await
    .context("Local QUIC realm timed out")?
}
fn configure(roots: RootCertStore) -> Result<ClientConfig> {
    let mut tls = rustls::ClientConfig::builder()
        .with_root_certificates(roots)
        .with_no_client_auth();
    tls.alpn_protocols = vec![ALPN.to_vec()];
    let mut cfg = ClientConfig::new(Arc::new(QuicClientConfig::try_from(tls)?));
    cfg.transport_config(Arc::new(wire::transport()));
    Ok(cfg)
}
async fn dial(cfg: ClientConfig, remote: SocketAddr, host: &str) -> Result<Connected> {
    let bind = if remote.is_ipv4() {
        "0.0.0.0:0"
    } else {
        "[::]:0"
    };
    let mut endpoint = quinn::Endpoint::client(bind.parse()?)?;
    endpoint.set_default_client_config(cfg);
    let conn = endpoint.connect(remote, host)?.await?;
    ensure!(
        conn.max_datagram_size().is_some_and(|s| s >= MOTION_LIMIT),
        "Missing movement channel"
    );
    let (mut writer, mut reader) = conn.open_bi().await?;
    writer.write_all(PREFACE).await?;
    let greeting: Value =
        serde_json::from_slice(&wire::receive(&mut reader, COMMAND_LIMIT).await?)?;
    ensure!(
        greeting["t"] == "hello" && greeting["transport"] == "QUIC",
        "Missing game greeting"
    );
    Ok(Connected {
        endpoint,
        conn,
        writer,
        reader,
        greeting,
    })
}

pub async fn verify(live: Connected) -> Result<()> {
    let version = live.greeting["v"].as_str().context("Missing version")?;
    ensure!(
        version == env!("CARGO_PKG_VERSION"),
        "Unexpected realm version {version}"
    );
    live.conn.close(0u32.into(), b"deployment check");
    let _ = timeout(Duration::from_millis(300), live.endpoint.wait_idle()).await;
    println!(
        "Verified Everchime {version} over QUIC/TLS at {}",
        live.conn.remote_address()
    );
    Ok(())
}
