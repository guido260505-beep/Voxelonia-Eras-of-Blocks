"""Converts the PNG views of a character or building (front, side, back) into a voxel model made of parts.

Usage:
    python tools/png_to_voxels.py art/sheets/unit-spearman-red.rig.json

The .rig.json file gives the grid (columns/rows/depth) and where the parts
(head, torso, arms, legs, ...) are, in grid coordinates of the front view.

Rig options:
- "sideFacing": "left" | "right" (default "right"): which way the model faces in the side view.
  Flow sheets usually show the subject facing the LEFT of the image (we see its left side, +x).
  The side view is flipped as needed so that a larger z is always nearer the front.
Part options:
- "rows": [r0, r1] and "cols": [c0, c1], or "rects": [[r0, r1, c0, c1], ...] (several boxes);
- "zRange": [min, max] limits the depth (z index after the flip above, front = depth - 1);
- "extrude": true fills the whole zRange instead of following the side silhouette
  (for things the side view cannot see, e.g. a banner hidden behind the hut);
- "thickness": n extrudes the front silhouette n voxels deep, centered on the body (arms);
  "thick": [[r0, r1, n], ...] overrides the thickness for some rows (e.g. a basket in the hand);
- "round": true makes each horizontal slice an ellipse (round huts). With "roundFrom": "back"
  the ellipse is measured on the back view (which has no totem or banner in front) and the
  part keeps only the cells inside the ellipse.
Parts are filled in the rig order; a cell already taken stays with the first part.
Only the visible shell is written: voxels hidden on all six sides are dropped.

Method:
- each view is resampled onto the grid: a cell is filled when at least half of it is opaque, and
  its color is the trimmed mean (15% darkest and lightest dropped) of the pixels well inside the
  silhouette, so the cut-out edge never leaks in. A strong accent (e.g. the red tribe band) that
  covers a good part of the cell wins over the mean;
- head, torso, legs, bodies: "sculpted" by intersecting the front silhouette with the side one;
- arms: front silhouette extruded with a fixed thickness, centered on the torso;
- color of each surface voxel: from the view that sees it best. The outward normal is estimated
  from the occupancy around the voxel, and among the views in which the voxel is not hidden
  (front, back, left side, right side = mirrored left side) the one facing the normal most wins.
  Voxels no view sees take the color of the nearest colored surface voxel;
- shield and spear: silhouette extruded with the given thickness.

Output (JSON): color palette + for each part a pivot and the list [x, y, z, color].
Axes: x toward the character's left, y up (feet at 0), z forward.
"""

import colorsys
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

TRIM = 0.15          # fraction of darkest and lightest pixels dropped from each cell
EDGE_INSET = 2       # pixels near the silhouette edge not used for colors
ACCENT_SHARE = 0.3   # share of saturated pixels that makes a cell take the accent color
MIRROR_WEIGHT = 0.85 # the right side is the mirrored left side: trusted a little less
NORMAL_RADIUS = 2


def _shrink(mask: np.ndarray, steps: int) -> np.ndarray:
    m = mask.copy()
    for _ in range(steps):
        n = m.copy()
        n[1:] &= m[:-1]
        n[:-1] &= m[1:]
        n[:, 1:] &= m[:, :-1]
        n[:, :-1] &= m[:, 1:]
        m = n
    return m


def sample_grid(path: Path, cols: int, rows: int, flip: bool = False):
    """Returns a rows x cols matrix of colors (r, g, b), or None if transparent."""
    im = Image.open(path).convert("RGBA")
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    opaque = a[..., 3] > 128
    inner = _shrink(a[..., 3] >= 250, EDGE_INSET)
    rgb = a[..., :3]
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    accent = (sat > 0.5) & (mx > 60) & (mx < 235)
    cw, ch = w / cols, h / rows
    grid = []
    for r in range(rows):
        y0, y1 = int(round(r * ch)), max(int(round(r * ch)) + 1, int(round((r + 1) * ch)))
        line = []
        for c in range(cols):
            x0, x1 = int(round(c * cw)), max(int(round(c * cw)) + 1, int(round((c + 1) * cw)))
            cell = (slice(y0, y1), slice(x0, x1))
            if opaque[cell].mean() < 0.5:
                line.append(None)
                continue
            use = inner[cell]
            if use.sum() < max(3, 0.15 * use.size):
                use = opaque[cell]
            px = rgb[cell][use]
            order = np.argsort(lum[cell][use])
            k = int(len(order) * TRIM)
            kept = px[order[k:len(order) - k]] if len(order) - 2 * k >= 1 else px
            color = kept.mean(0)
            acc = accent[cell][use]
            if acc.mean() >= ACCENT_SHARE:
                color = px[acc].mean(0)
            line.append(tuple(int(round(v)) for v in color))
        grid.append(line)
    return grid


def hex_color(rgb) -> str:
    return "#%02x%02x%02x" % rgb


class Palette:
    """Model colors. A "tribe" color (to be recolored) has its own index,
    even if identical to a normal color."""

    def __init__(self):
        self.colors: list[str] = []
        self.tribe: list[int] = []
        self.index: dict[str, int] = {}

    def add(self, rgb, tribe: bool = False) -> int:
        # Light quantization to avoid thousands of nearly identical colors.
        q = tuple(min(255, (v // 4) * 4) for v in rgb)
        key = hex_color(q) + ("*" if tribe else "")
        if key not in self.index:
            self.index[key] = len(self.colors)
            self.colors.append(hex_color(q))
            if tribe:
                self.tribe.append(self.index[key])
        return self.index[key]


def tribe_test(rig: dict):
    """Returns f(rgb, col, row, z) -> True if the voxel has the tribe color.

    Default: strong reds (sashes, shields, cloaks). The rig can narrow the hue
    and limit the search to an area (e.g. the horse's saddle cloth):
    "tribe": {"hueMax": 16, "satMin": 0.4, "region": {"rows": [..], "cols": [..], "zRange": [..]}}
    """
    spec = rig.get("tribe", {})
    hue_max = spec.get("hueMax", 18)
    sat_min = spec.get("satMin", 0.35)
    region = spec.get("region")

    def test(rgb, col=None, row=None, z=None) -> bool:
        if region and col is not None:
            for key, val in (("rows", row), ("cols", col), ("zRange", z)):
                if key in region and not (region[key][0] <= val <= region[key][1]):
                    return False
        h, l, sat = colorsys.rgb_to_hls(*(v / 255 for v in rgb))
        deg = h * 360
        return (deg < hue_max or deg > 345) and sat > sat_min and 0.12 < l < 0.6

    return test


def part_cells(spec: dict, cols: int):
    """(row, c0, c1) spans covered by a part."""
    if "rects" in spec:
        for r0, r1, c0, c1 in spec["rects"]:
            for row in range(r0, r1 + 1):
                yield row, c0, c1
        return
    r0, r1 = spec["rows"]
    c0, c1 = spec.get("cols", [0, cols - 1])
    for row in range(r0, r1 + 1):
        yield row, c0, c1


def extent(line, lo, hi):
    """First and last filled cell of `line` between lo and hi, or None."""
    filled = [i for i in range(lo, hi + 1) if line[i] is not None]
    return (filled[0], filled[-1]) if filled else None


def build_character(rig: dict, src: Path):
    cols, rows, depth = rig["grid"]["cols"], rig["grid"]["rows"], rig["grid"]["depth"]
    front = sample_grid(src / "front.png", cols, rows)
    back = sample_grid(src / "back.png", cols, rows)
    side = sample_grid(src / "side.png", depth, rows, flip=rig.get("sideFacing", "right") == "left")

    # Torso depth at each row (from the side view), used to center the arms.
    def side_span(row):
        zs = [z for z in range(depth) if side[row][z] is not None]
        return (min(zs), max(zs)) if zs else (depth // 2, depth // 2)

    solid: dict[tuple[int, int, int], str] = {}  # (col, row, z) -> part name

    for name, spec in rig["parts"].items():
        z_lo, z_hi = spec.get("zRange", [0, depth - 1])
        thick_rows = {}
        for r0, r1, t in spec.get("thick", []):
            for row in range(r0, r1 + 1):
                thick_rows[row] = t
        for row, c0, c1 in part_cells(spec, cols):
            # "round": the horizontal slice is an ellipse inscribed in the front (or back) and side
            # spans of this row.
            ellipse = None
            if spec.get("round"):
                # Full extent of the row, not just the run around the center: a smoke hole or a
                # gap between crest poles must not shrink the slice to one pole.
                if spec.get("roundFrom") == "back":
                    mirrored = [back[row][cols - 1 - c] for c in range(cols)]
                    fr = extent(mirrored, c0, c1)
                else:
                    fr = extent(front[row], c0, c1)
                sr = extent(side[row], z_lo, z_hi)
                if fr and sr:
                    ellipse = fr, sr
                elif spec.get("roundFrom"):
                    continue
            for col in range(c0, c1 + 1):
                if front[row][col] is None:
                    continue
                inside = ellipse and ellipse[0][0] <= col <= ellipse[0][1]
                if spec.get("roundFrom") and not inside:
                    continue
                if "thickness" in spec:
                    zmin, zmax = side_span(row)
                    center = (zmin + zmax) / 2
                    half = thick_rows.get(row, spec["thickness"]) / 2
                    zs = [z for z in range(depth) if abs(z - center) <= half]
                elif spec.get("extrude"):
                    zs = list(range(depth))
                else:
                    zs = [z for z in range(depth) if side[row][z] is not None]
                # Excludes what in the side view lies in front of/behind the part
                # (e.g. the quiver on the back, which is a separate object).
                zs = [z for z in zs if z_lo <= z <= z_hi]
                if inside:
                    (fa, fb), (sa, sb) = ellipse
                    cx, rx = (fa + fb + 1) / 2, (fb - fa + 1) / 2
                    cz, rz = (sa + sb + 1) / 2, (sb - sa + 1) / 2
                    zs = [z for z in zs if ((col + 0.5 - cx) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1.0]
                for z in zs:
                    solid.setdefault((col, row, z), name)

    colors = color_surface(solid, front, back, side, cols, rows, depth)

    palette = Palette()
    is_tribe = tribe_test(rig)
    parts: dict[str, list] = {name: [] for name in rig["parts"]}
    for (col, row, z), rgb in colors.items():
        name = solid[(col, row, z)]
        # Final coordinates: positive x = character's left (right in the front image).
        x = col - (cols - 1) / 2
        y = rows - 1 - row
        zz = z - (depth - 1) / 2
        parts[name].append([x, y, zz, palette.add(rgb, is_tribe(rgb, col, row, z))])
    return parts, palette, (cols, rows, depth)


def color_surface(solid, front, back, side, cols, rows, depth):
    """Color of every surface voxel, taken from the view that sees it best."""
    occ = np.zeros((cols + 2, rows + 2, depth + 2), bool)  # padded by one empty cell
    for col, row, z in solid:
        occ[col + 1, row + 1, z + 1] = True

    # Outward normal: sum of the offsets toward the empty cells within NORMAL_RADIUS.
    R = NORMAL_RADIUS
    pad = np.pad(occ, R)
    empty = ~pad
    normal = np.zeros(occ.shape + (3,), np.float32)
    for dc in range(-R, R + 1):
        for dr in range(-R, R + 1):
            for dz in range(-R, R + 1):
                if (dc, dr, dz) == (0, 0, 0) or dc * dc + dr * dr + dz * dz > R * R + 1:
                    continue
                shifted = empty[R + dc:R + dc + occ.shape[0], R + dr:R + dr + occ.shape[1], R + dz:R + dz + occ.shape[2]]
                normal += shifted[..., None] * np.array([dc, dr, dz], np.float32)

    # Visibility: first solid cell along each axis.
    any_cz = occ.any(2)
    zmax = np.where(any_cz, occ.shape[2] - 1 - np.argmax(occ[:, :, ::-1], 2), -1)
    zmin = np.where(any_cz, np.argmax(occ, 2), -1)
    any_cx = occ.any(0)
    cmax = np.where(any_cx, occ.shape[0] - 1 - np.argmax(occ[::-1], 0), -1)
    cmin = np.where(any_cx, np.argmax(occ, 0), -1)

    def exposed(col, row, z):
        return any(
            (col + dc, row + dr, z + dz) not in solid
            for dc, dr, dz in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))
        )

    colors = {}
    pending = []
    for col, row, z in solid:
        if not exposed(col, row, z):
            continue  # keeps model.json small: the renderer only draws the shell anyway
        pc, pr, pz = col + 1, row + 1, z + 1
        n = normal[pc, pr, pz]
        length = float(np.linalg.norm(n)) or 1.0
        nc, nz = n[0] / length, n[2] / length
        cands = []
        if zmax[pc, pr] == pz and front[row][col] is not None:
            cands.append((nz, front[row][col]))
        if zmin[pc, pr] == pz and back[row][cols - 1 - col] is not None:
            cands.append((-nz, back[row][cols - 1 - col]))
        if side[row][z] is not None:
            if cmax[pr, pz] == pc:
                cands.append((nc, side[row][z]))
            if cmin[pr, pz] == pc:
                cands.append((-nc * MIRROR_WEIGHT, side[row][z]))
        if cands:
            colors[(col, row, z)] = max(cands, key=lambda t: t[0])[1]
        else:
            pending.append((col, row, z))

    # Surface voxels no view sees (under a totem, inside a smoke hole): nearest colored voxel.
    queue = deque(colors.keys())
    todo = set(pending)
    while queue and todo:
        col, row, z = queue.popleft()
        for dc in (-1, 0, 1):
            for dr in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    k = (col + dc, row + dr, z + dz)
                    if k in todo:
                        todo.discard(k)
                        colors[k] = colors[(col, row, z)]
                        queue.append(k)
    for k in todo:
        colors[k] = (128, 128, 128)
    return colors


def build_flat(path: Path, thickness: int, cell: float, palette: Palette, is_tribe=lambda rgb: False):
    """Extrudes a flat PNG (shield, spear) at the same scale as the character."""
    im = Image.open(path)
    cols = max(1, round(im.width / cell))
    rows = max(1, round(im.height / cell))
    grid = sample_grid(path, cols, rows)
    voxels = []
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] is None:
                continue
            for t in range(thickness):
                voxels.append([c - (cols - 1) / 2, rows - 1 - r - (rows - 1) / 2,
                               t - (thickness - 1) / 2, palette.add(grid[r][c], is_tribe(grid[r][c]))])
    return voxels


def pivot_for(name: str, voxels: list) -> list[float]:
    xs = [v[0] for v in voxels]
    ys = [v[1] for v in voxels]
    zs = [v[2] for v in voxels]
    cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
    if name == "head":
        return [cx, min(ys), cz]           # neck
    if name.startswith("arm"):
        inner = min(xs) if name == "armL" else max(xs)
        return [inner, max(ys) - 1, cz]    # shoulder
    if name.startswith("leg"):
        return [cx, max(ys), cz]           # hip
    if name == "torso":
        return [cx, min(ys), cz]           # pelvis
    if name == "tail":
        return [cx, max(ys), max(zs)]      # base of the tail
    return [cx, (min(ys) + max(ys)) / 2, cz]


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    rig_path = Path(sys.argv[1])
    rig = json.loads(rig_path.read_text(encoding="utf-8"))
    src = Path(rig["source"])
    parts, palette, (cols, rows, depth) = build_character(rig, src)

    front_w = Image.open(src / "front.png").width
    cell = front_w / cols

    model = {
        "name": src.name,
        "grid": {"cols": cols, "rows": rows, "depth": depth},
        "palette": palette.colors,
        "parts": {},
        "equipment": {},
    }
    for name, voxels in parts.items():
        if voxels:
            model["parts"][name] = {"pivot": pivot_for(name, voxels), "voxels": voxels}
    for name, spec in rig.get("equipment", {}).items():
        voxels = build_flat(src / spec["file"], spec["thickness"], cell, palette, tribe_test({}))
        model["equipment"][name] = {"voxels": voxels}
    # Palette indices to recolor with the tribe color.
    model["tribe"] = palette.tribe

    # Attachment points (e.g. the saddle), given in grid coordinates [column, row, z].
    for name, (col, row, z) in rig.get("anchors", {}).items():
        model.setdefault("anchors", {})[name] = [col - (cols - 1) / 2, rows - 1 - row, z - (depth - 1) / 2]

    out = Path(rig["output"])
    text = json.dumps(model, separators=(",", ":"))
    out.write_text(text, encoding="utf-8")
    total = sum(len(p["voxels"]) for p in model["parts"].values())
    print(f"{out}: {total} voxels in the body, {len(palette.colors)} colors ({len(palette.tribe)} tribe), "
          f"{len(text) / 1024:.0f} KB")
    for name, p in model["parts"].items():
        print(f"  {name:6s} {len(p['voxels']):5d} voxels, pivot {p['pivot']}")
    for name, e in model["equipment"].items():
        print(f"  {name:6s} {len(e['voxels']):5d} voxels")


if __name__ == "__main__":
    main()
