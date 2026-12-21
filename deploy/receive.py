#!/usr/bin/python3 -I
"""Fixed OpenSSH command for the unprivileged Everchime release account."""

import gzip
import hashlib
from io import BytesIO
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request

ROOT = Path("/opt/Everchime/releases")
PART = r"(?:0|[1-9][0-9]{0,7})"
VERSION = rf"{PART}\.{PART}\.{PART}"
COMMAND = re.compile(rf"publish ({VERSION}) ([0-9a-f]{{64}})")
SOURCE = re.compile(r"(server|shared)/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.mjs")
GATES = {"bin/everchime-gate-x64": 62, "bin/everchime-gate-arm64": 183}
REQUIRED = {"VERSION", "server/index.mjs", "server/transport/gateway.mjs",
            "shared/classes.mjs", "shared/world.mjs", "shared/spellbook.mjs",
            "server/simulation/movement.mjs", "server/simulation/arts.mjs", *GATES}
MAX_INPUT = 16 * 1024 * 1024
MAX_OUTPUT = 48 * 1024 * 1024


def unpack(data, version, digest, target):
    if len(data) > MAX_INPUT or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Invalid archive length or digest")
    with gzip.GzipFile(fileobj=BytesIO(data)) as compressed:
        raw = compressed.read(MAX_OUTPUT + 1)
    if len(raw) > MAX_OUTPUT:
        raise ValueError("Archive is too large")
    seen = set()
    with tarfile.open(fileobj=BytesIO(raw), mode="r:") as archive:
        for entry in archive:
            name = entry.name
            if len(seen) >= 1024 or name in seen or len(name) > 160:
                raise ValueError("Invalid or duplicate archive entry")
            seen.add(name)
            if entry.isdir() and re.fullmatch(r"(bin|(server|shared)(/[A-Za-z0-9_-]+)*)/?", name):
                continue
            if (not entry.isfile() or entry.issparse() or entry.size < 0
                    or entry.size > (12 if name in GATES else 4) * 1024 * 1024
                    or (name not in GATES and name not in ("VERSION", "THIRD-PARTY.txt") and not SOURCE.fullmatch(name))):
                raise ValueError("Unexpected archive entry")
            path = target / name
            path.parent.mkdir(parents=True, exist_ok=True)
            with archive.extractfile(entry) as src, path.open("xb") as dest:
                shutil.copyfileobj(src, dest)
            if name in GATES:
                # Check the package layout without executing release code
                # under the account that can control the systemd service.
                with path.open("rb") as binary:
                    hdr = binary.read(64)
                if (len(hdr) != 64 or hdr[:6] != b"\x7fELF\x02\x01"
                        or int.from_bytes(hdr[18:20], "little") != GATES[name]):
                    raise ValueError("Wrong Linux gateway architecture")
                path.chmod(0o755)
    if not REQUIRED.issubset(seen) or (target / "VERSION").read_text().strip() != version:
        raise ValueError("Incomplete or mismatched release")
    (target / ".sha256").write_text(digest + "\n")


def validate(target):
    # Run only Node's parser here. The runtime has its own user and environment.
    for source in sorted(target.rglob("*.mjs")):
        subprocess.run(["/usr/bin/node", "--check", str(source)], check=True,
                       env={"PATH": "/usr/bin:/bin"}, timeout=15)


def control(action):
    subprocess.run(["/usr/bin/sudo", "-n", "/usr/bin/systemctl", action, "everchime.service"],
                   check=True, timeout=60)


def matches_realm(result, version):
    # A rollback to a pre-QUIC release must still be able to confirm the
    # original health response. New releases always need a live UDP listener.
    if not isinstance(result, dict) or result.get("version") != version:
        return False
    legacy = tuple(map(int, version.split("."))) < (0, 3, 0)
    return legacy or result.get("quic") == 8788


def healthy(version):
    for _ in range(35):
        try:
            with urllib.request.urlopen("http://127.0.0.1:8787/health", timeout=1) as resp:
                result = json.load(resp)
                if resp.status == 200 and matches_realm(result, version):
                    return True
        except (OSError, ValueError, KeyError):
            pass
        time.sleep(0.5)
    return False


def swap(root, name):
    link = root / ".switching"
    link.unlink(missing_ok=True)
    link.symlink_to(name, target_is_directory=True)
    os.replace(link, root / "current")


def activate(root, version, digest, data):
    current = root / "current"
    previous = os.readlink(current) if current.is_symlink() else None
    if previous:
        if not re.fullmatch("v" + VERSION, previous):
            raise ValueError("Invalid current release link")
        if tuple(map(int, previous[1:].split("."))) > tuple(map(int, version.split("."))):
            raise ValueError("Refusing to downgrade the running realm")
    dest = root / ("v" + version)
    with tempfile.TemporaryDirectory(prefix=".staging-", dir=root) as staging:
        candidate = Path(staging) / "server-package"
        candidate.mkdir(mode=0o755)
        unpack(data, version, digest, candidate)
        validate(candidate)
        if dest.exists():
            if dest.is_symlink() or (dest / ".sha256").read_text().strip() != digest:
                raise ValueError("A different release already uses this version")
            if previous == dest.name and healthy(version):
                print("Everchime", version, "is already healthy")
                return
        else:
            os.rename(candidate, dest)
    marker = root / "next-version"
    try:
        marker.write_text(version + "\n")
        control("stop")
    finally:
        marker.unlink(missing_ok=True)
    try:
        swap(root, dest.name)
        control("start")
        if not healthy(version):
            raise RuntimeError("The new realm failed its health check")
    except Exception:
        control("stop")
        if previous:
            swap(root, previous)
            control("start")
            if not healthy(previous[1:]):
                raise RuntimeError("Previous realm also failed its health check. Inspect journald.")
            print("Restored server code", previous, file=sys.stderr)
        else:
            current.unlink(missing_ok=True)
        raise
    print("Everchime", version, "is healthy")


def main():
    import fcntl
    match = COMMAND.fullmatch(os.environ.get("SSH_ORIGINAL_COMMAND", ""))
    if not match:
        raise SystemExit("Expected a stable version and SHA-256")
    os.umask(0o022)
    with (ROOT / ".publish.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        activate(ROOT, *match.groups(), sys.stdin.buffer.read(MAX_INPUT + 1))


if __name__ == "__main__":
    main()

