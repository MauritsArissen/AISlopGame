"""Build the tagged Linux bundle, then pass it through the VPS unpacker."""
from pathlib import Path
import hashlib
import io
import re
import sys
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "deploy"))
import receive


def assemble(version, gateways, output):
    if not re.fullmatch(receive.VERSION, version):
        raise ValueError("Expected a stable version")
    sources = {"VERSION": (version + "\n").encode()}
    for folder in ("shared", "server"):
        for p in sorted((ROOT / folder).rglob("*.mjs")):
            sources[p.relative_to(ROOT).as_posix()] = p.read_bytes()
    sources["THIRD-PARTY.txt"] = (ROOT / "client/assets/licenses/THIRD-PARTY.txt").read_bytes()
    for name in receive.GATES:
        sources[name] = (gateways / Path(name).name).read_bytes()
    data = io.BytesIO()
    with tarfile.open(fileobj=data, mode="w:gz") as archive:
        for name, blob in sources.items():
            entry = tarfile.TarInfo(name)
            entry.size = len(blob)
            entry.mode = 0o755 if name in receive.GATES else 0o644
            archive.addfile(entry, io.BytesIO(blob))
    payload = data.getvalue()
    digest = hashlib.sha256(payload).hexdigest()
    with tempfile.TemporaryDirectory() as test:
        path = Path(test)
        receive.unpack(payload, version, digest, path)
        for name, blob in sources.items():
            if (path / name).read_bytes() != blob:
                raise ValueError("Transport corrupted " + name)
    output.mkdir(parents=True, exist_ok=True)
    name = "Everchime-server-" + version + ".tar.gz"
    (output / name).write_bytes(payload)
    (output / (name + ".sha256")).write_text(digest + "  " + name + "\n", encoding="ascii")
    print("Verified", len(sources), "files in", name)


if __name__ == "__main__":
    assemble(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]))
