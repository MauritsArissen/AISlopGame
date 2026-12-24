# Releasing Everchime

## Test on this PC

```powershell
npm start        # build the game, then run it against a private local realm
npm test         # Rust and Node test suites
```

`npm start` owns one console. Close the game or press Enter there to stop
both. Local accounts stay in `data/` on this PC.

## Ship a version

1. Set the same new version in `shared/classes.mjs`, `package.json` and the
   workspace `Cargo.toml`. Run `cargo check` to refresh `Cargo.lock`. A
   released version is never reused.
2. Run `npm test`.
3. Run `npm run ship`. It commits the sources and pushes `main`.
   `npm run ship:check` only reports what it would send. A plain
   `git push` of `main` does the same as shipping.

Every push to `main` runs [the release workflow](../.github/workflows/release.yml).
When the version in the sources has no `vX.Y.Z` tag yet, it builds and tests the Windows game and the Linux realm, signs a release
manifest and delivers everything to the VPS. Once the new realm is healthy,
`https://server.mauritsa.nl/releases/versions.json` lists the version,
connected players are told to update and their games fetch it themselves.
The workflow then creates the tag. A push that does not change the version
stops after a few seconds and releases nothing.

The Windows job reuses compiled dependencies from the previous release on
`main`. The first release after a Rust toolchain or dependency change
compiles everything again.

If the delivery fails, fix the cause and re-run the failed jobs of that run
in Actions within seven days. Every step can be repeated safely. If the fix
needs a new commit after the game was already uploaded, set a higher
version. A stored version never changes.

Changes to `deploy/` (receiver, service, nginx, page) are not installed by
a release. Give the VPS administrator the commit and have them installed
before shipping a version that depends on them. See
[the VPS guide](../deploy/README.md). Until then every release has to satisfy
the installed receiver. It wants each file named under `REQUIRED` in
`deploy/receive.py`. The next section
explains its limits on size.

## Room to grow

The game travels in two parts. `Everchime.exe` is the program with a list of
the art it needs. The art itself is `client/Everchime.data` inside
`Everchime-X.Y.Z.zip`, cut into some two hundred compressed blocks of related
models, pictures or recordings. Each block is named by its SHA-256 digest.

1. An installed game downloads and checks the new `Everchime.exe`.
2. That program looks for its blocks beside the game and in
   `%LOCALAPPDATA%\Everchime\content`. It downloads only those it misses,
   with HTTP range requests on the ZIP of its version.
3. When every block matches its digest, the new program replaces the old one.
   If anything fails before that, the old game stays as it was.

The signed manifest covers the program, and the program carries the digest
of every block. The server therefore cannot slip in other art either.

Games up to 0.11.0 only know the first step. They start the new program right
after replacing the old one, and it then fetches the art in a small window of
its own. A game somebody downloads for the first time does the same.

| Limit | Applies to | Set by |
|---|---|---|
| 384 MiB | `Everchime.exe`, now about 20 MiB | every installed game up to 0.11.0 |
| 384 MiB | the ZIP, now about 344 MiB | the receiver on the VPS, **until its administrator installs the current `deploy/receive.py`** |
| 2 GiB | the ZIP | the current `deploy/receive.py` |

`tools/release.mjs` prints both sizes and stops a release that is too large.
Once the receiver is installed, raise `limit` there to 2 GiB for the ZIP.
[The VPS guide](../deploy/README.md) has the command.

`EVERCHIME_SOFTWARE=1` with `WGPU_BACKEND=dx12` draws on the processor, like
the build machine. Add both in front of `Everchime.exe --window-check` when that
part of a release fails.

To see what an update costs players, compare the block lists of two builds.
A block changes when anything in it changes, so
[blocks.mjs](../tools/art/blocks.mjs) keeps relatives together and picks its
cuts by name. Adding a model does not move the others to different blocks.

## What the workflow needs

| Where on GitHub | Name | Content |
|---|---|---|
| Environment `production` | `EVERCHIME_SSH_KEY` | Private half of the dedicated deploy key |
| Environment `production` | `EVERCHIME_SIGNING_KEY` | `everchime-signing-current.pem` |
| Repository secrets | `EVERCHIME_HOST`, `EVERCHIME_PORT`, `EVERCHIME_KNOWN_HOSTS` | SSH host, port and pinned host key line of the VPS |
| Repository variable | `EVERCHIME_DEPLOY` | `true`. Without it a new version only builds and tests |

The `production` environment allows `main`. A private
repository has a monthly quota of Actions minutes and Windows minutes count
double.

## Signing keys

Every installed game accepts updates only from the two public keys in
`crates/update/src/keys.rs`. Their private halves were written once by
`node tools/signing.mjs --keygen <folder outside the project>`. The current
key is the `EVERCHIME_SIGNING_KEY` secret. Keep the spare offline. It is the
only way to replace a lost or leaked key without every player downloading
the game again. Never put either file in the repository, on the VPS or in a
chat.
