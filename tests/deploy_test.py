"""Offline installer rehearsals. Never contacts the live server."""

from contextlib import contextmanager
import hashlib
import importlib.util
import json
from io import BytesIO
from pathlib import Path
import sqlite3
import sys
import tarfile
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).parent.parent / "deploy"))
import backup
import receive


def fixture(version, extra=None):
    buf = BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as archive:
        for name in sorted(receive.REQUIRED):
            data = (version + "\n").encode() if name == "VERSION" else b"export const valid=true"
            if name in receive.GATES:
                data = (b"\x7fELF\x02\x01" + bytes(12)
                        + receive.GATES[name].to_bytes(2, "little") + bytes(44))
            info = tarfile.TarInfo(name)
            info.size = len(data)
            archive.addfile(info, BytesIO(data))
        if extra is not None:
            archive.addfile(extra)
    data = buf.getvalue()
    return hashlib.sha256(data).hexdigest(), data


def stage(downloads, version, body=None, zipped=False):
    """Store a game and its manifest the way the release workflow does."""
    files = {"Everchime.exe": body or b"MZ" + version.encode()}
    if zipped:
        files[f"Everchime-{version}.zip"] = b"PK" + version.encode()
    entries = []
    for name, data in files.items():
        digest = hashlib.sha256(data).hexdigest()
        receive.upload(downloads, version, name, digest, str(len(data)), BytesIO(data))
        entries.append({"name": name, "size": len(data), "sha256": digest})
    text = envelope(version, entries)
    receive.describe(downloads, version, hashlib.sha256(text).hexdigest(), text)
    return text


def envelope(version, entries, **changes):
    payload = {"product": "Everchime", "version": version,
               "published": "2026-12-21T10:00:00Z", "files": entries}
    payload.update(changes)
    return json.dumps({"payload": json.dumps(payload), "signature": "ab" * 64}).encode()


@contextmanager
def staging():
    with tempfile.TemporaryDirectory() as folder:
        yield Path(folder).resolve()


class Deployment(unittest.TestCase):
    def test_build_linux_package(self):
        # Exercise the actual packer, with inert ELF headers in place of the
        # binaries that the two native Linux CI runners compile and run.
        project = Path(__file__).resolve().parents[1]
        spec = importlib.util.spec_from_file_location("everchime_bundle", project / "tools/bundle-server.py")
        bundle = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(bundle)
        version = json.loads((project / "package.json").read_text())["version"]
        with staging() as root:
            gates = root / "gateways"
            gates.mkdir()
            for name, machine in receive.GATES.items():
                target = gates / Path(name).name
                target.write_bytes(b"\x7fELF\x02\x01" + bytes(12)
                                   + machine.to_bytes(2, "little") + bytes(44))
            bundle.assemble(version, gates, root)
            name = f"Everchime-server-{version}.tar.gz"
            blob = (root / name).read_bytes()
            digest = hashlib.sha256(blob).hexdigest()
            self.assertEqual((root / (name + ".sha256")).read_text(), f"{digest}  {name}\n")
            with tarfile.open(fileobj=BytesIO(blob), mode="r:gz") as archive:
                included = set(archive.getnames())
                self.assertTrue(receive.REQUIRED.issubset(included))
                for path in receive.GATES:
                    self.assertEqual(archive.getmember(path).mode, 0o755)
                for folder in ["shared", "server"]:
                    for path in (project / folder).rglob("*.mjs"):
                        self.assertEqual(archive.extractfile(path.relative_to(project).as_posix()).read(), path.read_bytes())
            with self.assertRaises(ValueError):
                (gates / "everchime-gate-x64").write_bytes((gates / "everchime-gate-arm64").read_bytes())
                bundle.assemble(version, gates, root)
            self.assertEqual((root / name).read_bytes(), blob)

    def test_legacy_rollback_and_quic_health(self):
        old = {"version": "0.2.0", "online": 0}
        current = {"version": "0.3.0", "online": 1}
        self.assertTrue(receive.matches_realm(old, "0.2.0"))
        self.assertFalse(receive.matches_realm(current, "0.2.0"))
        self.assertFalse(receive.matches_realm(old, "0.3.0"))
        self.assertFalse(receive.matches_realm(current, "0.3.0"))
        self.assertFalse(receive.matches_realm(dict(current, quic=123), "0.3.0"))
        self.assertTrue(receive.matches_realm(dict(current, quic=8788), "0.3.0"))
        self.assertFalse(receive.matches_realm(dict(current, quic=8788), "0.3.1"))

    def test_command_is_restricted(self):
        digest, _ = fixture("0.2.0")
        valid = f"publish 0.2.0 {digest}"
        self.assertTrue(receive.COMMAND.fullmatch(valid))
        for bad in ["", "push", valid + ";", valid + " 5", "upload 0.2.0 " + digest, "publish v0.2.0 " + digest,
                    valid.replace("0.2.0", "00.2.0"), valid[:-1], valid + "\n"]:
            self.assertFalse(receive.COMMAND.fullmatch(bad))

    def test_tar_safety_and_version(self):
        valid = fixture("0.2.0")
        with staging() as root:
            receive.unpack(valid[1], "0.2.0", valid[0], root)
            self.assertTrue((root / "server/index.mjs").is_file())
        for path in ["../bad", "/tmp/bad", "server/../bad.mjs", "server\\bad.mjs",
                     ".env", "shared/unknown.key", "VERSION", "bin/unknown",
                     "bin/everchime-gate-x64", "server/link.mjs"]:
            info = tarfile.TarInfo(path)
            if path == "server/link.mjs":
                info.type = tarfile.SYMTYPE
                info.linkname = "/tmp"
            digest, payload = fixture("0.2.0", info)
            with self.subTest(path=path), staging() as root, self.assertRaises(ValueError):
                receive.unpack(payload, "0.2.0", digest, root)
        with staging() as root, self.assertRaises(ValueError):
            receive.unpack(valid[1], "0.2.0", "f" * 64, root)
        with staging() as root, self.assertRaises(ValueError):
            receive.unpack(valid[1], "0.2.1", valid[0], root)

    def test_staged_deploy_and_rollback(self):
        calls = []
        with staging() as base:
            root, downloads = base / "releases", base / "downloads"
            root.mkdir()
            downloads.mkdir()
            def control(action):
                marker = root / "next-version"
                version = marker.read_text().strip() if marker.exists() else None
                calls.append((action, version))
            # Windows without developer mode cannot create symlinks. The Linux
            # job exercises the real replace and readlink in addition to this.
            links = {}
            def swap(path, name, link="current"):
                links[path / link] = name
            from contextlib import ExitStack
            with ExitStack() as stack:
                if sys.platform == "win32":
                    stack.enter_context(patch.object(receive, "swap", swap))
                    stack.enter_context(patch.object(Path, "is_symlink", lambda p: p in links))
                    stack.enter_context(patch.object(receive.os, "readlink", lambda p: links[p]))
                stack.enter_context(patch.object(receive, "validate"))
                stack.enter_context(patch.object(receive, "control", control))
                stack.enter_context(patch.object(receive, "healthy", lambda v: v != "0.2.2"))
                first = fixture("0.2.0")
                with self.assertRaises(ValueError):
                    receive.activate(root, "0.2.0", *first, downloads)
                self.assertEqual(calls, [])
                sealed = stage(downloads, "0.2.0")
                self.assertFalse((downloads / "manifest.json").exists())
                receive.activate(root, "0.2.0", *first, downloads)
                self.assertEqual((downloads / "manifest.json").read_bytes(), sealed)
                (downloads / "manifest.json").unlink()
                receive.activate(root, "0.2.0", *first, downloads)
                self.assertEqual((downloads / "manifest.json").read_bytes(), sealed)
                self.assertEqual(calls, [("stop", "0.2.0"), ("start", None)])
                sealed = stage(downloads, "0.2.1", zipped=True)
                receive.activate(root, "0.2.1", *fixture("0.2.1"), downloads)
                with self.assertRaises(ValueError):
                    receive.activate(root, "0.2.0", *first, downloads)
                stage(downloads, "0.2.2")
                with self.assertRaises(RuntimeError):
                    receive.activate(root, "0.2.2", *fixture("0.2.2"), downloads)
                self.assertEqual(calls[-4:], [("stop", "0.2.2"), ("start", None),
                                               ("stop", None), ("start", None)])
                self.assertEqual(receive.os.readlink(root / "current"), "v0.2.1")
                self.assertEqual(receive.os.readlink(downloads / "latest"), "v0.2.1")
                self.assertFalse((root / "next-version").exists())
                # Players keep the manifest of the realm that is running.
                self.assertEqual((downloads / "manifest.json").read_bytes(), sealed)
                summary = json.loads((downloads / "versions.json").read_text())
                self.assertEqual(summary["latest"], "0.2.1")
                self.assertEqual(summary["download"],
                                 "https://server.mauritsa.nl/releases/v0.2.1/Everchime.exe")
                self.assertEqual([v["version"] for v in summary["versions"]], ["0.2.1", "0.2.0"])
                self.assertEqual([f["name"] for f in summary["versions"][0]["files"]],
                                 ["Everchime.exe", "Everchime-0.2.1.zip"])

    def test_download_commands_are_restricted(self):
        digest = "a" * 64
        for good in [f"upload 1.2.3 Everchime.exe {digest} 99540480",
                     f"upload 1.2.3 Everchime-1.2.3.zip {digest} 1"]:
            self.assertTrue(receive.UPLOAD.fullmatch(good))
        for bad in [f"upload 1.2.3 everchime.exe {digest} 5", f"upload 1.2.3 ../Everchime.exe {digest} 5",
                    f"upload 1.2.3 Everchime.exe {digest} 0", f"upload 1.2.3 Everchime.exe {digest} 05",
                    f"upload 1.2.3 Everchime.exe {digest} 12345678901", f"upload 1.2.3 Everchime.exe {digest}",
                    f"upload v1.2.3 Everchime.exe {digest} 5", f"upload 1.2.3 manifest.json {digest} 5",
                    f"upload 1.2.3 Everchime.exe {digest} 5\n"]:
            self.assertFalse(receive.UPLOAD.fullmatch(bad), bad)
        self.assertTrue(receive.MANIFEST.fullmatch(f"manifest 1.2.3 {digest}"))
        for bad in [f"manifest 1.2.3 {digest} 5", f"manifest 1.2 {digest}", "manifest 1.2.3 " + "A" * 64]:
            self.assertFalse(receive.MANIFEST.fullmatch(bad), bad)

    def test_streamed_upload_is_exact_and_immutable(self):
        data = b"MZ" + bytes(range(256)) * 9000
        digest = hashlib.sha256(data).hexdigest()
        with staging() as root:
            def leftovers():
                return [p.name for p in root.iterdir() if p.name.startswith(".")]
            for body, size, sha, name in [
                    (data[:-1], len(data), digest, "Everchime.exe"),
                    (data + b"!", len(data), digest, "Everchime.exe"),
                    (data, len(data), "0" * 64, "Everchime.exe"),
                    (data, len(data), digest, "Everchime-0.4.1.zip"),
                    (data, receive.MAX_DOWNLOAD + 1, digest, "Everchime.exe")]:
                with self.subTest(size=size, name=name), self.assertRaises(ValueError):
                    receive.upload(root, "0.4.0", name, sha, str(size), BytesIO(body))
                self.assertEqual(leftovers(), [])
                self.assertFalse((root / "v0.4.0" / name).exists())
            class Broken(BytesIO):
                def read(self, count=-1):
                    if self.tell() > len(data) // 2:
                        raise BrokenPipeError("connection lost")
                    return super().read(count)
            with self.assertRaises(BrokenPipeError):
                receive.upload(root, "0.4.0", "Everchime.exe", digest, str(len(data)), Broken(data))
            with patch.object(receive, "RESERVE", 1 << 60), self.assertRaises(ValueError):
                receive.upload(root, "0.4.0", "Everchime.exe", digest, str(len(data)), BytesIO(data))
            self.assertEqual(leftovers(), [])
            self.assertFalse((root / "v0.4.0").exists())
            receive.upload(root, "0.4.0", "Everchime.exe", digest, str(len(data)), BytesIO(data))
            self.assertEqual((root / "v0.4.0/Everchime.exe").read_bytes(), data)
            receive.upload(root, "0.4.0", "Everchime.exe", digest, str(len(data)), BytesIO(b""))
            other = data[::-1]
            with self.assertRaises(ValueError):
                receive.upload(root, "0.4.0", "Everchime.exe", hashlib.sha256(other).hexdigest(),
                               str(len(other)), BytesIO(other))
            self.assertEqual((root / "v0.4.0/Everchime.exe").read_bytes(), data)
            self.assertEqual(leftovers(), [])

    def test_manifest_must_match_stored_files(self):
        with staging() as root:
            data = b"MZ game"
            entry = {"name": "Everchime.exe", "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
            def send(text, version="0.4.0"):
                receive.describe(root, version, hashlib.sha256(text).hexdigest(), text)
            with self.assertRaises(ValueError):
                send(envelope("0.4.0", [entry]))
            receive.upload(root, "0.4.0", "Everchime.exe", entry["sha256"], str(len(data)), BytesIO(data))
            good = envelope("0.4.0", [entry])
            absent = {"name": "Everchime-0.4.0.zip", "size": 4, "sha256": "c" * 64}
            for bad in [envelope("0.4.1", [entry]), envelope("0.4.0", [entry], product="Other"),
                        envelope("0.4.0", [entry], published="yesterday"),
                        envelope("0.4.0", [dict(entry, size=len(data) + 1)]),
                        envelope("0.4.0", [dict(entry, sha256="b" * 64)]),
                        envelope("0.4.0", [dict(entry, url="https://example.org")]),
                        envelope("0.4.0", [entry, entry]), envelope("0.4.0", [entry, absent]),
                        envelope("0.4.0", []), good.replace(b"ab" * 64, b"AB" * 64),
                        json.dumps({"payload": json.loads(good)["payload"]}).encode(), b"[]", b"{"]:
                with self.subTest(bad=bad[:90]), self.assertRaises(ValueError):
                    send(bad)
            with self.assertRaises(ValueError):
                receive.describe(root, "0.4.0", "0" * 64, good)
            with self.assertRaises(ValueError):
                receive.staged(root, "0.4.0")
            send(good)
            send(good)
            with self.assertRaises(ValueError):
                send(envelope("0.4.0", [entry], published="2027-01-01T00:00:00Z"))
            self.assertEqual(receive.staged(root, "0.4.0")[0], good)
            # A file altered on disk no longer matches its signed description.
            (root / "v0.4.0/Everchime.exe").write_bytes(b"MZ GAME")
            with self.assertRaises(ValueError):
                receive.staged(root, "0.4.0")

    def test_old_versions_are_pruned_with_care(self):
        with staging() as root:
            names = [f"0.{minor}.0" for minor in range(1, 10)]
            for name in names:
                (root / ("v" + name)).mkdir()
                (root / ("v" + name) / "Everchime.exe").write_bytes(b"MZ")
            (root / "notes").mkdir()
            now = receive.time.time() + 2 * receive.GRACE
            receive.os.utime(root / "v0.3.0", (now, now))
            receive.prune(root, {"v0.1.0", None}, now)
            left = sorted(p.name for p in root.iterdir())
            self.assertEqual(left, ["notes", "v0.1.0", "v0.3.0", "v0.5.0", "v0.6.0",
                                    "v0.7.0", "v0.8.0", "v0.9.0"])

    def test_wal_backup_and_retention(self):
        with staging() as root:
            path = root / "realm.sqlite"
            backup.save(path)
            self.assertFalse(path.exists())
            db = sqlite3.connect(path)
            try:
                db.execute("PRAGMA journal_mode=WAL")
                db.execute("CREATE TABLE roster(name)")
                for i in range(4):
                    db.execute("INSERT INTO roster VALUES(?)", (str(i),))
                    db.commit()
                    backup.save(path, 2)
            finally:
                db.close()
            files = sorted((root / "backups").glob("*.sqlite"))
            self.assertEqual(len(files), 2)
            restored = sqlite3.connect(files[-1])
            try:
                self.assertEqual(restored.execute("SELECT COUNT(*) FROM roster").fetchone()[0], 4)
            finally:
                restored.close()


if __name__ == "__main__":
    unittest.main()

