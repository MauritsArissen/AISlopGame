#!/usr/bin/python3 -I
"""Run by systemd as the game user after clean shutdown, before startup."""

from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
import os
import sqlite3

def save(path, keep=14):
    if not path.is_file() or path.stat().st_size == 0:
        return
    backups = path.parent / "backups"
    backups.mkdir(mode=0o700, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    name = backups / ("start-" + stamp + ".sqlite")
    pending = name.with_suffix(".pending")
    try:
        with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)) as src:
            with closing(sqlite3.connect(pending)) as dest:
                src.backup(dest)
                if dest.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                    raise RuntimeError("Database backup failed verification")
        pending.replace(name)
    finally:
        pending.unlink(missing_ok=True)
    for old in sorted(backups.glob("start-????????T????????????Z.sqlite"))[:-keep]:
        old.unlink()


if __name__ == "__main__":
    os.umask(0o077)
    save(Path(os.environ["DATABASE"]))

