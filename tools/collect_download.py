"""Moves an image just downloaded from Google Flow into the project's art/downloads/.

Flow's own download button ("Download > 1K original size") gives the full-quality file,
but the browser saves it in the Windows Downloads folder. This script picks ONLY the
newest image file there (jpg/jpeg/png/webp) that is younger than --max-age seconds,
and moves it to art/downloads/<name><ext> without overwriting anything.
No other file in Downloads is ever read, moved or deleted.

Usage:
    python -I tools/collect_download.py building-hut-chief
    python -I tools/collect_download.py unit-villager-male --max-age 300
"""

import argparse
import shutil
import sys
import time
from pathlib import Path

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
PROJECT = Path(__file__).resolve().parent.parent
OUT_DIR = PROJECT / "art" / "downloads"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("name", help="target file name without extension, e.g. building-hut-chief")
    parser.add_argument("--max-age", type=int, default=120, help="seconds since the download (default 120)")
    parser.add_argument("--downloads", type=Path, default=Path.home() / "Downloads")
    args = parser.parse_args()

    if not args.name.replace("-", "").replace("_", "").isalnum():
        print("bad name: letters, digits, - and _ only", file=sys.stderr)
        return 2

    now = time.time()
    candidates = [
        p for p in args.downloads.iterdir()
        if p.is_file() and p.suffix.lower() in IMAGE_EXTS and now - p.stat().st_mtime <= args.max_age
    ]
    if not candidates:
        print(f"no image downloaded in the last {args.max_age} s", file=sys.stderr)
        return 1
    src = max(candidates, key=lambda p: p.stat().st_mtime)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ext = ".jpg" if src.suffix.lower() == ".jpeg" else src.suffix.lower()
    dst = OUT_DIR / f"{args.name}{ext}"
    i = 1
    while dst.exists():
        dst = OUT_DIR / f"{args.name}-{i}{ext}"
        i += 1
    shutil.move(str(src), dst)
    print(f"{src.name} -> {dst.relative_to(PROJECT).as_posix()} ({dst.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
