"""Offline installer rehearsals. Never contacts the live server or GitHub."""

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
        for bad in ["", "push", valid + ";", "publish v0.2.0 " + digest,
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
        with staging() as root:
            def control(action):
                marker = root / "next-version"
                version = marker.read_text().strip() if marker.exists() else None
                calls.append((action, version))
            # Windows without developer mode cannot create symlinks. The Linux
            # job exercises the real replace and readlink in addition to this.
            links = {}
            def swap(path, name):
                links[path / "current"] = name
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
                receive.activate(root, "0.2.0", *first)
                receive.activate(root, "0.2.0", *first)
                self.assertEqual(calls, [("stop", "0.2.0"), ("start", None)])
                receive.activate(root, "0.2.1", *fixture("0.2.1"))
                with self.assertRaises(ValueError):
                    receive.activate(root, "0.2.0", *first)
                with self.assertRaises(RuntimeError):
                    receive.activate(root, "0.2.2", *fixture("0.2.2"))
                self.assertEqual(calls[-4:], [("stop", "0.2.2"), ("start", None),
                                               ("stop", None), ("start", None)])
                self.assertEqual(receive.os.readlink(root / "current"), "v0.2.1")
                self.assertFalse((root / "next-version").exists())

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

