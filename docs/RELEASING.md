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
`deploy/receive.py`. It refuses downloads above 384 MiB, and so does every
installed game.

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
