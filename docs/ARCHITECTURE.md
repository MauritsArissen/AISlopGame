# Everchime architecture

## Processes and data ownership

| Component | Responsibility |
| --- | --- |
| `client/src/platform` | Native window, focus, input translation, timing and presentation |
| `client/src/net` | QUIC worker, WebSocket fallback, bounded channels and ordered state replication |
| `client/src/game` | Input prediction, interpolation, targets, journal and cached state |
| `client/src/render` | GPU device, render passes, shadows, terrain, animated effects and interface painter |
| `client/src/actors` | Rig poses, equipment meshes and appearance shared across the world and portraits |
| `client/src/interface` | Account screens, HUD, map, bags, merchants, quests, social panels and update progress |
| `client/src/audio` | Vorbis bank, spatial cues, transitions and stereo mixing |
| `crates/wire` | ALPN, connection setup, packet limits and binary motion format |
| `crates/gateway` | Rust QUIC listener, certificate management, connection lifecycle and public reachability check |
| `crates/update` | Version comparison, signed release manifest lookup, verified staging and process replacement |
| `server/index.mjs` | Simulation clock, session setup, gateway lifecycle, private health and optional WebSocket listener |
| `server/simulation` | Authoritative movement, combat, professions, items, waystones, quests and parties |
| `server/storage` | SQLite accounts, ownership, characters and reconnect grants |
| `server/transport` | Account protocol, gateway pipe, movement datagrams, WebSocket framing and per-player changes |
| `shared` | Versioned definitions of the world, classes, items, story and replication fields |
| `tools/art` and `tools/audio` | Art compilation and development-only sound authoring |
| `deploy` | nginx sample, systemd unit, SSH installer and SQLite startup backup |

The realm owns inventory, money, stats, focus costs, timers and position. The client sends intent and predicts movement locally. The launcher owns the game and realm. The realm owns the gateway. Each child watches its parent’s pipe so closing the launcher also ends the private session.

## Game transport

The standalone client connects to `server.mauritsa.nl` over UDP 8788 using [QUIC](https://www.rfc-editor.org/rfc/rfc9000.html), with TLS certificate verification and ALPN `everchime/1`. The client and gateway use Quinn. A loopback session pins a certificate generated at launch. On Linux the gateway reads its chain and private key from systemd credentials. The gateway communicates with Node through length-prefixed pipe messages. It assigns each connection an ID and provides the peer address.

- One ordered bidirectional stream carries the greeting, login, world deltas, casts, inventory, party messages, chat and version notices. Payloads are length-prefixed JSON. Stop and jump edges also use this path.
- [QUIC datagrams](https://www.rfc-editor.org/rfc/rfc9221.html) carry running input and authoritative position samples. The input payload is 23–47 bytes with up to five recent steps. The reply is 40 bytes. The two codecs are in `crates/wire/src/motion.rs` and `server/transport/motion.mjs`. These sizes exclude network and QUIC overhead.
- A failed initial QUIC connection allows an encrypted WebSocket connection to `/play` through nginx on TCP 443. The client chooses a route before sending credentials. The same account checks, simulation and persistence apply. The private TCP listener also exposes `/health`. It can serve only health when `EVERCHIME_FALLBACK=0`. Keep the fallback enabled during upgrades from 0.2.0.

## Abilities and equipment

`shared/spellbook.mjs` defines stable spell IDs, cast requirements, icon indices, talent branches and a starter bar. Nine saved keys hold spell or item references. Mount and Hearthstone have fixed controls. The realm checks item ownership, levels, talent prerequisites, cooldowns and focus before applying an action. A direct attack requires an explicit living enemy. A ground cast sends coordinates. The realm checks range and visibility and publishes its location and lifetime to nearby players.

New heroes wear three zero-stat clothing items. Starter weapons and two upgrades live in their bags. Existing heroes keep their gear. The realm normalizes saved bars and talent ranks on login. A shortcut to an empty stack remains valid for the next refill.

## World and art

The offline compiler runs from `client/build.rs` with Node. It samples the heightfield, creates the map, writes mesh and rig data and packs assets. A release embeds the finished pack. Runtime drawing and interaction use Rust. The server and art compiler consume the same roads, bridge decks, village foundations, resource points and obstacle dimensions. The server checks terrain and obstacle prisms for line of sight. The camera can fade foreground props independently of those gameplay checks.

World geometry is partitioned into 24 metre tiles. The renderer chooses foliage detail by distance and quality. Instances reference a joint palette. The same face and slot selections feed world poses, party portraits and the rotating preview. Preview state is temporary until the realm validates an equipment change.

## Session flow

1. The server advertises its version on connection. The client must match it to register, log in, resume or enter.
2. Successful authentication returns the account roster and a short-lived reconnect token. The client holds the token in memory. A new token invalidates its predecessor.
3. Entering a hero establishes a full baseline. The server simulates at 20 Hz and sends state updates at 10 Hz. The realm builds public player changes once per broadcast. Each session encodes private and nearby state separately. The client applies ordered patches with explicit removals and a full refresh every 300 updates.
4. The realm limits movement time, applies each sequence once and sends a 20 Hz position sample to QUIC peers. The client rejects stale samples and replays inputs newer than the acknowledgement. The character and camera follow the same corrected horizontal position. A warp discards old steps. Jump velocity, height above ground and obstacle support are simulated on each side. Other actors play back timestamped snapshots with a short buffer that absorbs arrival jitter. Remote jumps use their replicated vertical velocities. A changed warp counter resets the buffer immediately.
5. The realm saves every five seconds, on disconnect and on orderly shutdown. It keeps gameplay saves and account verification data in the same SQLite database. Production data never belongs in the source tree or release archives.

Each realm has one authoritative simulation, one gateway and one SQLite writer. The default cap is 64 characters. This alpha has a shared world, with no automatic sharding, failover or password recovery service.

## Version changes

The version in Cargo.toml, Cargo.lock, package.json and `shared/classes.mjs` must match. The release workflow tags that version after delivery. Build and verification happen before publication. Separate Linux jobs test and build static x86-64 and ARM64 gateway binaries. The production job checks the Windows and server assets and signs a release manifest. It then sends the game, the manifest and the server archive through a pinned SSH connection. The receiver lists the new version as the latest only after the new realm passes its health check. A public QUIC probe checks the greeting after deployment. No private key ships in the game. The VPS changes its current link after stopping the old process and checks the new health endpoint.

Online clients use a fixed download host and asset name. `https://server.mauritsa.nl/releases/manifest.json` describes the version the realm runs and `/releases/vX.Y.Z/manifest.json` describes one exact version. An update announcement from the server may specify only a version. A manifest is an envelope with a payload string and an Ed25519 signature over those exact bytes. The payload names the version, its publication time and each file's size and SHA-256. The updater accepts the payload only under one of two public keys compiled into the game, a current key and a spare for rotation. It then verifies byte count and SHA-256, probes the staged client and relaunches. The private key exists only as a secret of the production environment. The VPS and its deploy key can withhold an update. They cannot make the updater accept a different executable. A first download in a browser has no such check, and the executable itself is unsigned. Trust for updates extends to the repository, the release workflow and the signing key. Keep access to the main branch and production restricted. `versions.json` is an unsigned summary for people and pages. A server code rollback preserves the database. Publish a higher patch to bring already-updated clients back into agreement.

## Tests

`tests/` covers server rules, full quest chains, travel geometry, multiplayer, storage and packaging. Rust tests cover movement, a live account and UI flow, package parsing, transfer integrity and recovery. The opt-in Windows rehearsal exercises replacement of a running test executable. The integration harness uses two Rust clients against an in-memory realm. Run `node tools/native-test.mjs --jitter` to add delay, loss and reordering or `--websocket` to exercise the fallback. Use `--mixed` to play one account on each route in the same party. The gateway integration test also accepts `EVERCHIME_TEST_PLAYERS` and `EVERCHIME_TEST_STEPS` for local load checks. Screenshots from that harness and from scripted encounters are stored by version in `snapshots/`.

See [the play guide](PLAY.md), [server setup](../deploy/README.md) and [release guide](RELEASING.md).

