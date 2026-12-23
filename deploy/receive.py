#!/usr/bin/python3 -I
"""Fixed OpenSSH command for the unprivileged Everchime release account.

A release arrives as three or four commands. Each `upload` streams one
player download into the public tree. `manifest` adds the signed description
of those files. `publish` installs the realm and, once it is healthy, makes
that manifest the latest. Players never see a version the realm does not run.
"""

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
DOWNLOADS = Path("/opt/Everchime/downloads")
NODE = "/opt/Everchime/node/bin/node"
PUBLIC = "https://server.mauritsa.nl/releases"
PART = r"(?:0|[1-9][0-9]{0,7})"
VERSION = rf"{PART}\.{PART}\.{PART}"
COMMAND = re.compile(rf"publish ({VERSION}) ([0-9a-f]{{64}})")
UPLOAD = re.compile(rf"upload ({VERSION}) (Everchime\.exe|Everchime-{VERSION}\.zip) ([0-9a-f]{{64}}) ([1-9][0-9]{{0,9}})")
MANIFEST = re.compile(rf"manifest ({VERSION}) ([0-9a-f]{{64}})")
SOURCE = re.compile(r"(server|shared)/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.mjs")
GATES = {"bin/everchime-gate-x64": 62, "bin/everchime-gate-arm64": 183}
REQUIRED = {"VERSION", "server/index.mjs", "server/transport/gateway.mjs",
            "shared/classes.mjs", "shared/world.mjs", "shared/spellbook.mjs",
            "server/simulation/movement.mjs", "server/simulation/arts.mjs", *GATES}
MAX_INPUT = 16 * 1024 * 1024
MAX_OUTPUT = 48 * 1024 * 1024
MAX_DOWNLOAD = 2 * 1024 * 1024 * 1024
MAX_MANIFEST = 64 * 1024
CLIENT = "Everchime.exe"
KEEP = 5
GRACE = 24 * 3600
RESERVE = 1024 * 1024 * 1024


def number(version):
    return tuple(map(int, version.split(".")))


def note(*words):
    """Report to the SSH session and leave one line in the server journal."""
    line = " ".join(map(str, words))
    print(line)
    try:
        import syslog
        syslog.openlog("everchime-receive")
        syslog.syslog(line)
    except (ImportError, OSError):
        pass


def allowed(version, name):
    return name in (CLIENT, f"Everchime-{version}.zip")


def file_digest(path):
    hasher = hashlib.sha256()
    with path.open("rb") as source:
        while chunk := source.read(1 << 20):
            hasher.update(chunk)
    return hasher.hexdigest()


def write_atomic(path, data):
    """Readers see the old or the new file in full, including after a crash."""
    handle, temp = tempfile.mkstemp(prefix=".write-", dir=path.parent)
    try:
        with os.fdopen(handle, "wb") as out:
            out.write(data)
            out.flush()
            os.fsync(out.fileno())
        os.chmod(temp, 0o644)
        os.replace(temp, path)
    except BaseException:
        Path(temp).unlink(missing_ok=True)
        raise


def upload(downloads, version, name, digest, size, source):
    """Stream one download to disk. A published file never changes."""
    size = int(size)
    if not allowed(version, name) or size > MAX_DOWNLOAD:
        raise ValueError("Unexpected download name or size")
    folder = downloads / ("v" + version)
    dest = folder / name
    if dest.exists():
        if dest.is_symlink() or dest.stat().st_size != size or file_digest(dest) != digest:
            raise ValueError("A different file already uses this version")
        note("Everchime", version, name, "is already stored")
        return
    if shutil.disk_usage(downloads).free < size + RESERVE:
        raise ValueError("Not enough free disk space for this download")
    handle, temp = tempfile.mkstemp(prefix=".upload-", dir=downloads)
    try:
        hasher = hashlib.sha256()
        total = 0
        with os.fdopen(handle, "wb") as out:
            while total <= size:
                chunk = source.read(min(1 << 20, size + 1 - total))
                if not chunk:
                    break
                total += len(chunk)
                hasher.update(chunk)
                out.write(chunk)
            out.flush()
            os.fsync(out.fileno())
        if total != size or hasher.hexdigest() != digest:
            raise ValueError("Invalid download length or digest")
        os.chmod(temp, 0o644)
        folder.mkdir(mode=0o755, exist_ok=True)
        os.replace(temp, dest)
    except BaseException:
        Path(temp).unlink(missing_ok=True)
        raise
    note("Stored Everchime", version, name, size, "bytes")


def release_of(text, version, folder):
    """Check a manifest against the stored files. The signature is the game's
    to verify. Its private key and the checks that matter stay off this host."""
    envelope = json.loads(text)
    if (not isinstance(envelope, dict) or set(envelope) != {"payload", "signature"}
            or not isinstance(envelope["payload"], str)
            or not isinstance(envelope["signature"], str)
            or not re.fullmatch(r"[0-9a-f]{128}", envelope["signature"])):
        raise ValueError("Not a signed release manifest")
    release = json.loads(envelope["payload"])
    if (not isinstance(release, dict) or release.get("product") != "Everchime"
            or release.get("version") != version
            or not isinstance(release.get("published"), str)
            or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z", release["published"])
            or not isinstance(release.get("files"), list) or not 1 <= len(release["files"]) <= 2):
        raise ValueError("Manifest does not describe this version")
    names = set()
    for entry in release["files"]:
        if not isinstance(entry, dict) or set(entry) != {"name", "size", "sha256"}:
            raise ValueError("Unexpected manifest entry")
        name, size, digest = entry["name"], entry["size"], entry["sha256"]
        if (not isinstance(name, str) or not allowed(version, name) or name in names
                or type(size) is not int or not isinstance(digest, str)):
            raise ValueError("Unexpected manifest entry")
        names.add(name)
        path = folder / name
        if (path.is_symlink() or not path.is_file() or path.stat().st_size != size
                or file_digest(path) != digest):
            raise ValueError("Upload " + name + " before its manifest")
    if CLIENT not in names:
        raise ValueError("The manifest needs the game")
    return release


def describe(downloads, version, digest, data):
    if len(data) > MAX_MANIFEST or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Invalid manifest length or digest")
    folder = downloads / ("v" + version)
    dest = folder / "manifest.json"
    if dest.exists():
        if dest.is_symlink() or dest.read_bytes() != data:
            raise ValueError("A different manifest already uses this version")
        note("Everchime", version, "manifest is already stored")
        return
    release_of(data.decode("utf-8"), version, folder)
    write_atomic(dest, data)
    note("Stored Everchime", version, "manifest")


def staged(downloads, version):
    """The exact bytes and content of a complete, stored player release."""
    folder = downloads / ("v" + version)
    path = folder / "manifest.json"
    if path.is_symlink() or not path.is_file():
        raise ValueError("Upload the game and its manifest before publishing the realm")
    data = path.read_bytes()
    return data, release_of(data.decode("utf-8"), version, folder)


def versions(folder):
    found = []
    for path in folder.iterdir():
        if path.is_dir() and not path.is_symlink() and re.fullmatch("v" + VERSION, path.name):
            found.append(path.name[1:])
    return sorted(found, key=number, reverse=True)


def announce(downloads, version):
    """Make a stored release the latest. The signed manifest is copied byte
    for byte. versions.json is an unsigned summary for people and pages."""
    data, _ = staged(downloads, version)
    history = []
    for name in versions(downloads):
        if number(name) > number(version):
            continue
        try:
            _, release = staged(downloads, name)
        except (OSError, ValueError):
            continue
        history.append({"version": name, "published": release["published"], "files": [
            dict(entry, url=f"{PUBLIC}/v{name}/{entry['name']}") for entry in release["files"]]})
    summary = {"product": "Everchime", "latest": version,
               "published": history[0]["published"], "download": f"{PUBLIC}/v{version}/{CLIENT}",
               "manifest": f"{PUBLIC}/manifest.json", "versions": history}
    swap(downloads, "v" + version, "latest")
    write_atomic(downloads / "manifest.json", data)
    write_atomic(downloads / "versions.json", (json.dumps(summary, indent=1) + "\n").encode())


def prune(folder, protect, now=None):
    """Keep the newest few versions, anything protected and anything recent
    enough that a download or a rollback may still need it."""
    now = time.time() if now is None else now
    kept = versions(folder)
    for name in kept[KEEP:]:
        path = folder / ("v" + name)
        if "v" + name in protect or now - path.stat().st_mtime < GRACE:
            continue
        shutil.rmtree(path)
        note("Removed old", folder.name, "v" + name)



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
        subprocess.run([NODE, "--check", str(source)], check=True,
                       env={"PATH": "/usr/bin:/bin"}, timeout=15)


def control(action):
    subprocess.run(["/usr/bin/sudo", "-n", "/usr/bin/systemctl", action, "everchime.service"],
                   check=True, timeout=60)


def matches_realm(result, version):
    # A rollback to a pre-QUIC release must still be able to confirm the
    # original health response. New releases always need a live UDP listener.
    if not isinstance(result, dict) or result.get("version") != version:
        return False
    legacy = number(version) < (0, 3, 0)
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


def swap(root, name, link="current"):
    temp = root / ".switching"
    temp.unlink(missing_ok=True)
    temp.symlink_to(name, target_is_directory=True)
    os.replace(temp, root / link)


def activate(root, version, digest, data, downloads):
    current = root / "current"
    previous = os.readlink(current) if current.is_symlink() else None
    if previous:
        if not re.fullmatch("v" + VERSION, previous):
            raise ValueError("Invalid current release link")
        if number(previous[1:]) > number(version):
            raise ValueError("Refusing to downgrade the running realm")
    # Stop nothing until the players can fetch the game this realm requires.
    staged(downloads, version)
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
                # Also repairs a run that ended between the health check and
                # the manifest update.
                announce(downloads, version)
                note("Everchime", version, "is already healthy")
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
            note("Restored server code", previous)
        else:
            current.unlink(missing_ok=True)
        raise
    announce(downloads, version)
    note("Everchime", version, "is healthy and published")
    for folder in (root, downloads):
        try:
            prune(folder, {dest.name, previous})
        except OSError as problem:
            note("Could not prune", folder.name, problem)


def main():
    import fcntl
    command = os.environ.get("SSH_ORIGINAL_COMMAND", "")
    os.umask(0o022)
    with (ROOT / ".publish.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        source = sys.stdin.buffer
        try:
            if match := UPLOAD.fullmatch(command):
                upload(DOWNLOADS, *match.groups(), source)
            elif match := MANIFEST.fullmatch(command):
                describe(DOWNLOADS, *match.groups(), source.read(MAX_MANIFEST + 1))
            elif match := COMMAND.fullmatch(command):
                activate(ROOT, *match.groups(), source.read(MAX_INPUT + 1), DOWNLOADS)
            else:
                raise SystemExit("Expected upload, manifest or publish with a stable version and SHA-256")
        except Exception as problem:
            note("Refused", command.split(" ")[0], type(problem).__name__, problem)
            raise


if __name__ == "__main__":
    main()
