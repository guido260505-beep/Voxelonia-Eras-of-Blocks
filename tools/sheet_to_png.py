"""Cuts out a sheet generated with Flow (solid green background) and splits it into transparent PNGs.

Usage:
    python tools/sheet_to_png.py art/sheets/unit-spearman-red.jpg \
        src/assets/units/spearman-red front,side,back,shield,spear

Parts are found from left to right by looking for empty columns between one element
and the next; names are assigned in the same order. If two parts are very close together,
`--gap=3` accepts narrower empty gaps (default 12 pixels).
"""

import sys
from pathlib import Path

from PIL import Image

# Color distance from the background (read from the image borders).
HARD_KEY = 42   # below this distance: fully transparent
SOFT_KEY = 72   # between HARD and SOFT: semi-transparent edge
ERODE = 1          # outer pixel rings dropped (pure green blend)
DESPILL_RINGS = 3  # further rings where the green spill is clamped
MIN_GAP = 12    # minimum empty columns between two parts
MIN_PART_WIDTH = 8


def background_color(img: Image.Image) -> tuple[int, int, int]:
    """Median of the pixels on the image border: the solid green of the background."""
    px = img.load()
    w, h = img.size
    border = [px[x, y] for x in range(0, w, 4) for y in (0, 1, h - 2, h - 1)]
    border += [px[x, y] for y in range(0, h, 4) for x in (0, 1, w - 2, w - 1)]
    return tuple(sorted(c[i] for c in border)[len(border) // 2] for i in range(3))


def key_out_green(img: Image.Image) -> Image.Image:
    """Makes the background transparent. Uses the distance from the exact background color,
    so greenish colors of the subject (bronze patina, leaves) are kept.

    The anti-aliased (and JPEG-smeared) border of the subject is a blend with the green:
    measured on the Flow sheets, the first 2 pixels inside the key are almost all green-tinted
    and the 3rd about half. So the outermost pixel ring is dropped (ERODE) and the green spill
    is removed in the next DESPILL_RINGS rings (green clamped to max(red, blue)). Deeper
    inside, the subject's own greens are untouched.
    """
    import numpy as np

    img = img.convert("RGBA")
    br, bg, bb = background_color(img)
    a = np.asarray(img).astype(np.float32)
    rgb = a[..., :3]
    dist = np.sqrt(((rgb - np.array([br, bg, bb], np.float32)) ** 2).sum(-1))
    alpha = np.clip((dist - HARD_KEY) / (SOFT_KEY - HARD_KEY), 0, 1) * 255
    opaque = alpha > 128

    def grow(mask, steps):
        """Mask dilated by `steps` pixels (4-neighbourhood)."""
        m = mask.copy()
        for _ in range(steps):
            n = m.copy()
            n[1:] |= m[:-1]
            n[:-1] |= m[1:]
            n[:, 1:] |= m[:, :-1]
            n[:, :-1] |= m[:, 1:]
            m = n
        return m

    outside = ~opaque
    ring1 = grow(outside, ERODE) & opaque
    alpha[ring1] = 0
    band = grow(outside, ERODE + DESPILL_RINGS) & ~outside
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    g[band] = np.minimum(g[band], np.maximum(r[band], b[band]))
    # Semi-transparent pixels further out (soft key) are despilled too.
    soft = (alpha > 0) & (alpha < 255)
    g[soft] = np.minimum(g[soft], np.maximum(r[soft], b[soft]))
    out = np.dstack([rgb, alpha]).round().clip(0, 255).astype(np.uint8)
    out[alpha == 0] = 0
    return Image.fromarray(out, "RGBA")


def column_spans(img: Image.Image, min_gap: int = MIN_GAP) -> list[tuple[int, int]]:
    alpha = img.getchannel("A")
    w, h = img.size
    a = alpha.load()
    filled = [any(a[x, y] > 128 for y in range(h)) for x in range(w)]
    spans, start, gap = [], None, 0
    for x, f in enumerate(filled):
        if f:
            if start is None:
                start = x
            gap = 0
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                end = x - gap + 1
                if end - start >= MIN_PART_WIDTH:
                    spans.append((start, end))
                start, gap = None, 0
    if start is not None:
        spans.append((start, w))
    return spans


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--gap=")]
    gap = next((int(a[6:]) for a in sys.argv[1:] if a.startswith("--gap=")), MIN_GAP)
    if len(args) != 3:
        print(__doc__)
        sys.exit(1)
    src, out_dir, names = Path(args[0]), Path(args[1]), args[2].split(",")
    keyed = key_out_green(Image.open(src))
    spans = column_spans(keyed, gap)
    out_dir.mkdir(parents=True, exist_ok=True)
    if len(spans) == len(names):
        parts = []
        for x0, x1 in spans:
            part = keyed.crop((x0, 0, x1, keyed.height))
            parts.append(part.crop(part.getbbox()))
    else:
        # The parts overlap in column (e.g. a hand under the crest of the neighboring view):
        # separate them by connected pixel regions.
        parts = component_parts(keyed, len(names))
        if parts is None:
            print(f"Found {len(spans)} parts by columns but received {len(names)} names: {spans}")
            sys.exit(2)
        print("Parts separated by connected regions")
    for name, part in zip(names, parts):
        dest = out_dir / f"{name}.png"
        part.save(dest)
        print(f"{dest}  {part.width}x{part.height}")


def component_parts(img: Image.Image, count: int):
    """Splits the image into `count` parts using connected regions of opaque pixels.

    Large regions are the parts; small ones (detached bits such as a crest or
    a strap) are assigned to the nearest large part.
    """
    w, h = img.size
    a = img.getchannel("A").load()
    labels = [[-1] * w for _ in range(h)]
    comps = []  # (area, x0, y0, x1, y1)
    for y in range(h):
        for x in range(w):
            if labels[y][x] != -1 or a[x, y] <= 128:
                continue
            cid = len(comps)
            stack = [(x, y)]
            labels[y][x] = cid
            area, x0, y0, x1, y1 = 0, x, y, x, y
            while stack:
                cx, cy = stack.pop()
                area += 1
                x0, y0, x1, y1 = min(x0, cx), min(y0, cy), max(x1, cx), max(y1, cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and labels[ny][nx] == -1 and a[nx, ny] > 128:
                        labels[ny][nx] = cid
                        stack.append((nx, ny))
            comps.append((area, x0, y0, x1, y1))
    order = sorted(range(len(comps)), key=lambda i: -comps[i][0])
    if len(order) < count:
        return None
    big = sorted(order[:count], key=lambda i: comps[i][1])  # left to right
    owner = {}
    for i in range(len(comps)):
        if i in big:
            owner[i] = i
            continue
        _, x0, y0, x1, y1 = comps[i]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2

        def dist(j):
            _, bx0, by0, bx1, by1 = comps[j]
            dx = max(bx0 - cx, 0, cx - bx1)
            dy = max(by0 - cy, 0, cy - by1)
            return dx * dx + dy * dy

        owner[i] = min(big, key=dist)
    src = img.load()
    parts = []
    for b in big:
        out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        o = out.load()
        for y in range(h):
            row = labels[y]
            for x in range(w):
                lab = row[x]
                if lab != -1 and owner[lab] == b:
                    o[x, y] = src[x, y]
        parts.append(out.crop(out.getbbox()))
    return parts


if __name__ == "__main__":
    main()
