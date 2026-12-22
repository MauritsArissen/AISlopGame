# Everchime

Everchime is a native 3D multiplayer RPG for Windows x64, with a separate Linux or Windows realm. Four classes each have ten abilities, a branching talent tree and a saved action bar. Form a party of up to five, follow 55 quests, practice six professions and explore 14 regions connecting 13 settlements.

![Bellhaven market](snapshots/0.4.0/harbor.png)

## Play

- **[Download the online game](https://mmorpg.mauritsa.nl/)** after the host publishes a release. Save the EXE in a writable folder and run it. This is a one-time download. The game checks `server.mauritsa.nl` for newer versions and updates itself when the realm requires a newer build.
- **Download the full ZIP** from the version list on [the download page](https://mmorpg.mauritsa.nl/) to play locally. Extract it and double-click **Play Everchime.bat**. It owns a private server and a client. Close the game or its launcher to stop the session. Local accounts stay on that PC.
- [Controls and getting started](docs/PLAY.md) · [0.4.0 illustrated guide](docs/0.4.0.md) · [Screenshots](snapshots/0.4.0/) · [Releasing](docs/RELEASING.md)

## On the road in 0.4.0

New heroes know two spells. Find your class trainer with **K** for two free lessons, including your first ground spell. Loot sparkling enemies with **F**. Each nearby party member has a personal share.

Travel west to Pennywick to investigate a disputed election or head southeast to the Rookery and apply for a job already held by a crab. Seven postal merchants travel the roads. Watch for an envelope on the minimap.

[![Taking the road through the highlands](snapshots/0.4.0/highpass.png)](snapshots/0.4.0/highpass.png)

## Build from source

On Windows install Git, Node.js 24.16.0, Rust stable with the x64 MSVC target and the Visual Studio C++ build tools. A modern Vulkan or DirectX 12 driver is required for rendering. There are no npm dependencies.

```powershell
npm start
```

This builds and starts the game, realm and Rust gateway together. `npm run ship` releases a new version, as [the release guide](docs/RELEASING.md) describes. Local sessions use QUIC on loopback with a temporary pinned certificate. The standalone online client tries `server.mauritsa.nl` on **UDP 8788** first. If that path is unavailable, the client tries `wss://server.mauritsa.nl/play`. Account progress and gameplay rules are shared by both routes. The Rust release executable embeds all art, game data and music. The offline authoring tools run during compilation.

For a separate development server run `npm run server` after building. It starts a private QUIC gateway and a loopback WebSocket endpoint. The launcher handles certificate pinning when starting the local game. Use the systemd service for the public realm.

To exercise both network routes at once, use `node tools/native-test.mjs --mixed` after setting `EVERCHIME_EXE` as below. The private test realm only listens on this PC.

The Windows x64 Cargo configuration links the Visual C++ runtime into the game, including builds made by GitHub Actions. If you have an earlier local ZIP and Windows reports a missing `VCRUNTIME140.dll`, use the portable build or install the [Microsoft x64 Visual C++ Redistributable](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist?view=msvc-170).

## Verify and publish

```powershell
npm test
$env:EVERCHIME_EXE = "target/release/Everchime.exe"
node tools/native-test.mjs --jitter
node tools/check-version.mjs v0.4.0
node tools/release.mjs --built
node tools/verify-release.mjs
node tools/publish.mjs --check
```

The packager preserves every existing version under `releases/`. Use an empty output directory on a fresh checkout for a repeat build of the same version. The tests use disposable local worlds with no audio device. A push to `main` with a version that has no tag yet runs [the release workflow](.github/workflows/release.yml). It builds a Windows executable, a private-play ZIP, a Linux server archive and checksums. Nothing is published on GitHub. The production step signs a release manifest, sends the game and the realm to the VPS through a restricted SSH receiver and verifies the downloads and a QUIC connection from outside the VPS. `https://server.mauritsa.nl/releases/versions.json` lists the latest version and its history. For production, use the Actions server archive with both Linux gateway binaries. The local `Everchime-realm-source` archive contains only the JavaScript realm and its data definitions.

See [the architecture guide](docs/ARCHITECTURE.md), [the VPS guide](deploy/README.md), [art sources](docs/ART.md), [audio credits](docs/AUDIO.md) and [third-party notices](client/assets/licenses/THIRD-PARTY.txt).

## Verification

For build verification, run `cargo test --release --workspace --locked` with the pinned Node version available on PATH. The UI test launches a disposable memory-only server. After packaging, `cargo test --release --locked -p everchime-update --lib -- install::rehearsal --ignored --nocapture` uses the full standalone client to rehearse replacing a running process in a temporary directory.
