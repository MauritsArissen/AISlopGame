# Hosting Everchime

The primary endpoint is **QUIC over UDP 8788** on `server.mauritsa.nl`.
The native client verifies the certificate and negotiates ALPN `everchime/1`.
nginx also terminates TLS for `wss://server.mauritsa.nl/play`, an automatic
fallback for networks that block UDP and the upgrade path for old clients.
A private Node listener on TCP 8787 serves that endpoint and `/health`.
No HTTP requests carry game actions on the primary route.
`mmorpg.mauritsa.nl` points visitors to the current Windows download.
The Node service uses the built-in SQLite and Argon2 modules. There is no
package installation on each deploy. Keep production credentials and all
data outside the checkout. The first run uses an empty database.

## One-time setup on the VPS

Start from an audited copy of this folder on a systemd Linux server.
The commands below assume a Debian-like host, root access, OpenSSH,
sudo, Python 3.10+ with sqlite3 and Node 24.16.0 or a patched compatible
24.x installed at `/usr/bin/node`. Check paths and existing accounts first.
For a dedicated Node installation adjust both the service and receive.py.
Use a trusted package source. Keep SSH access open while checking changes.

```sh
/usr/bin/node -e "require('node:sqlite'); if (typeof require('node:crypto').argon2 !== 'function') process.exit(1)"
/usr/bin/python3 -I -c "import sqlite3, fcntl, sys; assert sys.version_info >= (3,10)"
command -v systemctl sudo visudo
getent passwd everchime || useradd --system --user-group --home-dir /opt/Everchime/data --no-create-home --shell /usr/sbin/nologin everchime
getent passwd everchime-deploy || useradd --system --user-group --home-dir /opt/Everchime/deployer --no-create-home --shell /bin/sh everchime-deploy
install -d -o root -g root -m 755 /opt/Everchime /opt/Everchime/bin /opt/Everchime/deployer
install -d -o root -g root -m 755 /opt/Everchime/deployer/.ssh
install -d -o everchime -g everchime -m 700 /opt/Everchime/data
install -d -o everchime-deploy -g everchime-deploy -m 755 /opt/Everchime/releases
install -o root -g root -m 755 receive.py backup.py /opt/Everchime/bin/
install -o root -g root -m 644 everchime.service /etc/systemd/system/
systemd-analyze verify /etc/systemd/system/everchime.service
systemctl daemon-reload
systemctl enable everchime.service
```

OpenSSH needs a usable shell to run the fixed command. Disable password
authentication for the deploy user. Put one line in
`/opt/Everchime/deployer/.ssh/authorized_keys` with the dedicated **public**
key in place of the sample. Set root ownership and mode 0644 on that file.
Keep the deploy home and key file unwritable by the account.

```text
restrict,command="/opt/Everchime/bin/receive.py" ssh-ed25519 REPLACE_WITH_PUBLIC_KEY everchime_actions
```

Use `visudo -f /etc/sudoers.d/everchime-deploy` and check with
`visudo -c`. Keep mode 0440. Grant exactly these service controls.

```text
everchime-deploy ALL=(root) NOPASSWD: /usr/bin/systemctl stop everchime.service, /usr/bin/systemctl start everchime.service
```

Check `sudo -l -U everchime-deploy`. The receiver accepts only
`publish X.Y.Z SHA256` with the gzipped server archive on stdin.
Anyone with this key can deploy code that runs with the game account's
access to player data. Protect the GitHub production environment and tags,
rotate keys if compromised and keep a separate trusted off-host backup.

Use an administrative console to obtain the VPS's **host public** key.
For port 22, replace the first field below with the same direct SSH host
used by Actions. For a different port use `[your-host]:2222`.

```sh
awk '{print "your-host", $1, $2}' /etc/ssh/ssh_host_ed25519_key.pub
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

## QUIC and certificates

Use an x86-64 or ARM64 Linux VPS with systemd supporting `LoadCredential=`.
Use the server tar published by Actions. It contains two statically linked
Rust gateway builds. Node starts the matching one and connects through
private pipes. Stopping the service drains version notifications before
the gateway exits. The separate Windows testing ZIP includes its own
Windows build and uses temporary localhost certificates.

- Point a DNS-only A record for `server.mauritsa.nl` directly at the VPS.
  Permit inbound **UDP 8788** in both firewalls. Keep TCP 8787 private.
  The default QUIC bind is IPv4. For dual-stack use `[::]:8788` only if
  the OS permits IPv4-mapped addresses and verify both address families.
- Install a dedicated trusted chain for this hostname. Adapt the two
  `LoadCredential=` source paths in the service before enabling it.
  The child reads the two PEM files from systemd's credential directory.
  Keep TLS private keys out of deployment bundles, the repository, and
  the deploy user's home. Restrict publish access as the release runs
  with the game account's access to both data and this certificate.
- The server's TLS credentials are loaded at process startup. Use a
  certificate deploy hook for this hostname to run
  `systemctl try-restart everchime.service` after renewal, along with
  the normal nginx reload. A restart briefly disconnects active players.
- Confirm `ss -lunp` shows the gateway after the first deployment.
  The health endpoint only confirms a successful local bind. Check the
  connection indicator from a machine on another network for **QUIC**.
  After the SSH install, the workflow runs the release gateway with
  `--check` from GitHub's runner. It checks DNS, TLS, the UDP connection,
  game protocol and greeting version without an account or WSS fallback.
  On Windows the same check is `bin\everchime-gate.exe --check` from an
  unpacked version folder. A failed external check leaves the installed
  realm running for troubleshooting. Fix routing or TLS, then run the
  workflow from main to check the latest release again.
  **WSS** indicates that the client used the fallback. To enforce a QUIC-only
  game after older clients have upgraded, use `EVERCHIME_FALLBACK=0`.
  Clients behind UDP-blocking networks will then be unable to connect.
- On an existing installation, upgrade the root-owned receiver and service
  from this version, run `systemctl daemon-reload` and check paths before the
  first QUIC deployment. Do not restart an old game with the new service
  until the matching server package is ready.

## nginx

Set the DNS records and obtain valid certificates using the existing
nginx/certificate setup. Back up any existing site definitions before
merging `everchime.conf` into the nginx http context. Confirm certificate
paths and add IPv6 listeners if AAAA records exist. Ensure `nginx -t`
succeeds before `systemctl reload nginx`. nginx stays on TCP 80/443. The QUIC UDP port bypasses nginx. Keep SSH administrative access as configured. Keep the game
port 8787 on loopback. The server trusts the IP header overwritten by this
local proxy for account throttling. Configure trusted upstream proxies at
nginx if the site sits behind another reverse proxy.

## Activation and recovery

Set the secrets and repository variable in [todo.txt](../todo.txt).
After the initial release, use the manual workflow on main to retry the
latest published build. The deployment checks matching public asset
digests, uploads the server and switches `releases/current` between
versioned directories. `next-version` tells the old process which clients
must update before it closes their connection. The service saves its
players on SIGTERM and takes a verified SQLite snapshot before starting.
It retains the 14 latest startup backups in `data/backups`. Use regular
database-aware backups in addition to those startup snapshots.

```sh
systemctl status everchime.service
journalctl -u everchime.service -n 100 --no-pager
readlink /opt/Everchime/releases/current
ss -lunp | grep 8788
curl -fsS http://127.0.0.1:8787/health
curl -fsS https://server.mauritsa.nl/health
curl -I https://mmorpg.mauritsa.nl/
```

Until first deploy the service has no current release. Expect a proxy
error on health until it starts. A failed local health check restores the
previous code link and attempts to restart it. Data stays in place. Plan
backwards-compatible database migrations. For a schema problem, stop the
service, preserve the current database including WAL/SHM files in a
separate recovery directory and check a known good backup before a manual
restore with game-user ownership and mode 0600. Reverting data can lose
recent progress. Ship a higher patch tag to restore compatibility for
clients that already updated. Review old inactive releases periodically.
Systemd, SSH, nginx, backup and receiver changes require separate review
by the VPS administrator.
