use anyhow::{Context, Result, ensure};
use everchime_wire as wire;
use quinn::{Endpoint, ServerConfig, crypto::rustls::QuicServerConfig};
use rustls::pki_types::{CertificateDer, PrivateKeyDer, PrivatePkcs8KeyDer, pem::PemObject};
use serde_json::json;
use std::{env, net::SocketAddr, path::PathBuf, sync::Arc};

pub fn endpoint() -> Result<(Endpoint, Vec<u8>)> {
    let local = env::args().nth(1).as_deref() == Some("--local");
    let (bind, chain, key, pin) = if local {
        let cert = rcgen::generate_simple_self_signed(vec!["localhost".to_owned()])?;
        let der = CertificateDer::from(cert.cert);
        let pin = der
            .as_ref()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();
        let key = PrivatePkcs8KeyDer::from(cert.signing_key.serialize_der());
        (
            "127.0.0.1:0".parse()?,
            vec![der],
            PrivateKeyDer::from(key),
            pin,
        )
    } else {
        let addr = env::var("EVERCHIME_QUIC_BIND")
            .unwrap_or_else(|_| "0.0.0.0:8788".into())
            .parse::<SocketAddr>()?;
        let dir = PathBuf::from(
            env::var_os("CREDENTIALS_DIRECTORY").context("Missing TLS credential directory")?,
        );
        let certs = CertificateDer::pem_file_iter(dir.join("fullchain.pem"))?
            .collect::<Result<Vec<_>, _>>()?;
        let key = PrivateKeyDer::from_pem_file(dir.join("privkey.pem"))?;
        ensure!(!certs.is_empty(), "Missing TLS certificate chain");
        (addr, certs, key, String::new())
    };
    let mut tls = rustls::ServerConfig::builder()
        .with_no_client_auth()
        .with_single_cert(chain, key)?;
    tls.alpn_protocols = vec![wire::ALPN.to_vec()];
    let mut cfg = ServerConfig::with_crypto(Arc::new(QuicServerConfig::try_from(tls)?));
    cfg.transport_config(Arc::new(wire::transport()));
    let endpoint = Endpoint::server(cfg, bind)?;
    let ready =
        json!({"version":env!("CARGO_PKG_VERSION"),"port":endpoint.local_addr()?.port(),"pin":pin});
    Ok((endpoint, serde_json::to_vec(&ready)?))
}
