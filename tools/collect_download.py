"""Moves an image just downloaded from Google Flow into the project's art/downloads/.

Flow's own download button ("Download > 1K original size") gives the full-quality file,
but the browser saves it in the Windows Downloads folder. This script picks ONLY the
newest image file there that is younger than --max-age seconds, and moves it to
art/downloads/<name><ext> without overwriting anything.

The built-in browser sometimes leaves a finished download under a temporary name
(<uuid>.tmp). A recent .tmp is accepted only if it is a complete image (Pillow can read it)
and its size has stopped changing; the extension comes from the real image format.
Non-image files in Downloads are never read beyond that check, moved or deleted.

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
TEMP_EXTS = {".tmp", ".crdownload"}
EXT_BY_FORMAT = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
PROJECT = Path(__file__).resolve().parent.parent
OUT_DIR = PROJECT / "art" / "downloads"


def image_ext(path: Path) -> str | None:
    """Extension for a complete image file, or None if it is not one (yet)."""
    try:
        from PIL import Image

        with Image.open(path) as im:
            fmt = im.format
            im.load()  # fails on a truncated file
        return EXT_BY_FORMAT.get(fmt or "")
    except Exception:
        return None


def is_stable(path: Path) -> bool:
    """True when the file size does not change for one second (download finished)."""
    size = path.stat().st_size
    time.sleep(1)
    return size > 0 and path.stat().st_size == size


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
    recent = sorted(
        (
            p for p in args.downloads.iterdir()
            if p.is_file()
            and p.suffix.lower() in IMAGE_EXTS | TEMP_EXTS
            and now - p.stat().st_mtime <= args.max_age
        ),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    src, ext = None, None
    for p in recent:
        if p.suffix.lower() in TEMP_EXTS and not is_stable(p):
            continue  # still downloading
        ext = image_ext(p)
        if ext:
            src = p
            break
    if not src or not ext:
        print(f"no complete image downloaded in the last {args.max_age} s", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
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
