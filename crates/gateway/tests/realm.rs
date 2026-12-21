//! Exercise the real certificate loader, service, UDP path and version kick.
//! Only a temporary localhost realm and transient in-memory accounts are used.
use anyhow::{Context, Result, bail, ensure};
use everchime_wire as wire;
use quinn::{
    ClientConfig, Connection, Endpoint, RecvStream, SendStream, crypto::rustls::QuicClientConfig,
};
use rustls::{RootCertStore, pki_types::CertificateDer};
use serde_json::{Value, json};
use std::{
    fs,
    io::{BufRead, BufReader, Write},
    net::SocketAddr,
    path::PathBuf,
    process::{Child, Command, Stdio},
    sync::Arc,
    time::{Duration, Instant},
};
use tokio::{task::JoinSet, time::timeout};
const VERSION: &str = env!("CARGO_PKG_VERSION");
struct Fixture {
    server: Child,
    dir: PathBuf,
}
impl Drop for Fixture {
    fn drop(&mut self) {
        drop(self.server.stdin.take());
        if self.server.try_wait().ok().flatten().is_none() {
            let _ = self.server.kill();
        }
        let _ = self.server.wait();
        let _ = fs::remove_file(self.dir.join("privkey.pem"));
        let _ = fs::remove_file(self.dir.join("fullchain.pem"));
        let _ = fs::remove_dir(&self.dir);
    }
}
const SCRIPT: &str = r#"
import {startServer} from './server/index.mjs'
const s=startServer({host:'127.0.0.1',port:0,database:':memory:',quic:'required',fallback:false,cap:64})
const {udp}=await s.ready
console.log('READY '+udp.port)
process.stdin.once('data',()=>{s.stop('999.0.0');process.stdin.destroy()})
process.stdin.once('end',()=>s.stop())
"#;
fn start() -> Result<(Fixture, SocketAddr, CertificateDer<'static>)> {
    let leaf = rcgen::generate_simple_self_signed(vec!["localhost".to_owned()])?;
    let dir = std::env::temp_dir().join(format!(
        "everchime-test-tls-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)?
            .as_nanos()
    ));
    fs::create_dir(&dir)?;
    fs::write(dir.join("fullchain.pem"), leaf.cert.pem())?;
    fs::write(dir.join("privkey.pem"), leaf.signing_key.serialize_pem())?;
    let mut node = Command::new("node");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        node.creation_flags(0x08000000);
    }
    let server = node
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .env("EVERCHIME_GATE", env!("CARGO_BIN_EXE_everchime-gate"))
        .env("EVERCHIME_QUIC_BIND", "127.0.0.1:0")
        .env("CREDENTIALS_DIRECTORY", &dir)
        .env_remove("NEXT_VERSION_FILE")
        .args(["--input-type=module", "-e", SCRIPT])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()?;
    let mut f = Fixture { server, dir };
    for line in BufReader::new(f.server.stdout.take().unwrap()).lines() {
        if let Some(port) = line?.strip_prefix("READY ") {
            return Ok((
                f,
                SocketAddr::from(([127, 0, 0, 1], port.parse()?)),
                CertificateDer::from(leaf.cert),
            ));
        }
    }
    bail!("Realm stopped before QUIC startup")
}
struct Peer {
    conn: Connection,
    tx: SendStream,
    rx: RecvStream,
}
impl Peer {
    async fn connect(ep: Endpoint, addr: SocketAddr) -> Result<Self> {
        let conn = ep.connect(addr, "localhost")?.await?;
        let (mut tx, rx) = conn.open_bi().await?;
        tx.write_all(wire::PREFACE).await?;
        let mut p = Self { conn, tx, rx };
        let hello = p.until("hello").await?;
        ensure!(hello["v"] == VERSION && hello["transport"] == "QUIC");
        Ok(p)
    }
    async fn write(&mut self, v: Value) -> Result<()> {
        wire::send(&mut self.tx, &serde_json::to_vec(&v)?, wire::COMMAND_LIMIT).await
    }
    async fn until(&mut self, expected: &str) -> Result<Value> {
        loop {
            let frame: Value =
                serde_json::from_slice(&wire::receive(&mut self.rx, wire::STATE_LIMIT).await?)?;
            if frame["t"] == expected {
                return Ok(frame);
            }
            ensure!(
                frame["t"] != "rejected",
                "Rejected while waiting for {expected}"
            );
        }
    }
    async fn login(mut self, i: usize) -> Result<Self> {
        let name = format!("Pilot{i}");
        self.write(
            json!({"t":"register","v":VERSION,"username":name,"password":"temporary-password"}),
        )
        .await?;
        self.until("roster").await?;
        self.write(json!({"t":"enter","v":VERSION,"name":name,"create":true,"c":i%4,"style":0}))
            .await?;
        self.until("entered").await?;
        let state = self.until("state").await?;
        ensure!(state["me"]["name"] == name);
        Ok(self)
    }
    async fn exercise(mut self, index: usize, steps: usize) -> Result<(Self, Vec<u128>)> {
        let mut latency = vec![];
        let mut ack = 0;
        for i in 1..=steps {
            let angle = (index as f64) * 1.3 + (i as f64) * 0.13;
            let steps = ((i.saturating_sub(4)).max(1)..=i)
                .map(|seq| {
                    let a = (index as f64) * 1.3 + (seq as f64) * 0.13;
                    json!([seq, 0.05, a.sin(), a.cos(), false])
                })
                .collect::<Vec<_>>();
            let m = json!({"t":"move","x":angle.sin(),"z":angle.cos(),"angle":angle,"seq":i,"warp":0,"steps":steps});
            let datagram = wire::motion::encode(&m)?;
            ensure!(datagram.len() <= wire::motion::MAX_INPUT);
            self.conn.send_datagram(datagram.into())?;
            if i % 10 == 1 {
                let sent = Instant::now();
                self.write(json!({"t":"ping","at":i})).await?;
                ensure!(self.until("pong").await?["at"] == i);
                latency.push(sent.elapsed().as_micros());
            }
            let frame: Value = wire::motion::decode(&self.conn.read_datagram().await?)?;
            ensure!(frame["t"] == "motion");
            ack = ack.max(frame["seq"].as_u64().unwrap_or_default());
        }
        ensure!(ack > 0, "Input was never acknowledged");
        self.write(json!({"t":"move","x":0,"z":0,"seq":steps+1,"angle":0,"warp":0,"steps":[[steps+1,0,0,0,false]]})).await?;
        // Simulate an older datagram arriving behind the reliable stop.
        self.conn.send_datagram(wire::motion::encode(&json!({"t":"move","x":1,"z":0,"angle":0,"seq":steps,"warp":0,"steps":[[steps,0.05,1,0,false]]}))?.into())?;
        for _ in 0..50 {
            let f: Value = wire::motion::decode(&self.conn.read_datagram().await?)?;
            if f["seq"] == steps + 1 {
                ensure!(f["dx"] == 0.0 && f["dz"] == 0.0);
                return Ok((self, latency));
            }
        }
        bail!("Missing reliable stop")
    }
}
async fn scenario(count: usize, steps: usize) -> Result<()> {
    let (mut f, addr, cert) = start()?;
    let local_pin = cert
        .as_ref()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>();
    wire::client::verify(wire::client::local(addr.port(), &local_pin).await?).await?;
    let mut roots = RootCertStore::empty();
    roots.add(cert)?;
    let mut tls = rustls::ClientConfig::builder()
        .with_root_certificates(roots)
        .with_no_client_auth();
    tls.alpn_protocols = vec![wire::ALPN.to_vec()];
    let mut config = ClientConfig::new(Arc::new(QuicClientConfig::try_from(tls)?));
    config.transport_config(Arc::new(wire::transport()));
    let mut ep = Endpoint::client("127.0.0.1:0".parse()?)?;
    ep.set_default_client_config(config);
    ensure!(ep.connect(addr, "wrong.invalid")?.await.is_err());
    let mut old = Peer::connect(ep.clone(), addr).await?;
    old.write(json!({"t":"login","v":"0.0.1"})).await?;
    ensure!(old.until("rejected").await?["required"] == VERSION);
    drop(old);
    let mut join = JoinSet::new();
    for i in 0..count {
        let local = ep.clone();
        join.spawn(async move { Peer::connect(local, addr).await?.login(i).await });
    }
    let mut peers = vec![];
    while let Some(result) = join.join_next().await {
        peers.push(result??)
    }
    let start = Instant::now();
    let mut live = JoinSet::new();
    for (i, p) in peers.drain(..).enumerate() {
        live.spawn(p.exercise(i, steps));
    }
    let mut times = vec![];
    while let Some(result) = live.join_next().await {
        let (p, latency) = result??;
        peers.push(p);
        times.extend(latency);
    }
    times.sort_unstable();
    println!(
        "{count} QUIC players, {} movement frames in {:.2}s, reliable ping p95 {:.2}ms",
        count * steps,
        start.elapsed().as_secs_f32(),
        times[times.len() * 95 / 100] as f64 / 1000.
    );
    f.server.stdin.as_mut().unwrap().write_all(b"upgrade\n")?;
    for p in &mut peers {
        ensure!(p.until("shutdown").await?["required"] == "999.0.0");
    }
    println!("All {count} clients got the upgrade notice");
    Ok(())
}
#[test]
fn game_over_quic() -> Result<()> {
    let setting = |k: &str, n: usize| {
        std::env::var(k)
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(n)
    };
    let count = setting("EVERCHIME_TEST_PLAYERS", 2).clamp(1, 64);
    let steps = setting("EVERCHIME_TEST_STEPS", 14).clamp(14, 1500);
    tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?
        .block_on(async {
            timeout(
                Duration::from_secs(30 + steps as u64 / 10),
                scenario(count, steps),
            )
            .await
            .context("QUIC simulation timed out")?
        })
}
