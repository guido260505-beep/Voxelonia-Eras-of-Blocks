"""Converts the PNG views of a character (front, side, back) into a voxel model made of parts.

Usage:
    python tools/png_to_voxels.py art/sheets/unit-spearman-red.rig.json

The .rig.json file gives the grid (columns/rows/depth) and where the parts
(head, torso, arms, legs) are, in grid coordinates of the front view.
"zRange": [min, max] limits the depth of a part (columns of the side view).
"round": true makes each horizontal slice of the main body an ellipse (round huts).
Only the visible shell is written: voxels hidden on all six sides are dropped.

Method:
- each view is resampled onto the grid (one color per cell, median of the inner pixels);
- head, torso and legs: "sculpted" by intersecting the front silhouette with the side one;
- arms: front silhouette extruded with a fixed thickness, centered on the torso;
- color of each voxel: from the front view if it is the frontmost voxel of its column,
  from the back view if it is the rearmost, otherwise from the side view;
- shield and spear: silhouette extruded with the given thickness.

Output (JSON): color palette + for each part a pivot and the list [x, y, z, color].
Axes: x toward the character's left, y up (feet at 0), z forward.
"""

import json
import sys
from pathlib import Path
from statistics import median

from PIL import Image


def sample_grid(path: Path, cols: int, rows: int):
    """Returns a rows x cols matrix of colors (r, g, b), or None if transparent."""
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    px = im.load()
    cw, ch = w / cols, h / rows
    grid = []
    for r in range(rows):
        line = []
        for c in range(cols):
            x0, x1 = int(c * cw + cw * 0.25), int(c * cw + cw * 0.75) + 1
            y0, y1 = int(r * ch + ch * 0.25), int(r * ch + ch * 0.75) + 1
            samples = [px[min(x, w - 1), min(y, h - 1)] for x in range(x0, x1) for y in range(y0, y1)]
            opaque = [s for s in samples if s[3] > 128]
            if len(opaque) * 2 < len(samples):
                line.append(None)
            else:
                line.append(tuple(int(median(s[i] for s in opaque)) for i in range(3)))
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
    import colorsys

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


def nearest_color(grid, r, c):
    """Color of the nearest opaque cell (for inner cells with no information)."""
    rows, cols = len(grid), len(grid[0])
    for radius in range(0, max(rows, cols)):
        for dr in range(-radius, radius + 1):
            for dc in range(-radius, radius + 1):
                rr, cc = r + dr, c + dc
                if 0 <= rr < rows and 0 <= cc < cols and grid[rr][cc] is not None:
                    return grid[rr][cc]
    return (128, 128, 128)


def build_character(rig: dict, src: Path):
    cols, rows, depth = rig["grid"]["cols"], rig["grid"]["rows"], rig["grid"]["depth"]
    front = sample_grid(src / "front.png", cols, rows)
    back = sample_grid(src / "back.png", cols, rows)
    side = sample_grid(src / "side.png", depth, rows)

    # Torso depth at each row (from the side view), used to center the arms.
    def side_span(row):
        zs = [z for z in range(depth) if side[row][z] is not None]
        return (min(zs), max(zs)) if zs else (depth // 2, depth // 2)

    solid: dict[tuple[int, int, int], str] = {}  # (col, row, z) -> part name

    def run_around(line, center):
        """Contiguous run of filled cells containing (or nearest to) `center`, or None."""
        filled = [i for i, v in enumerate(line) if v is not None]
        if not filled:
            return None
        start = min(filled, key=lambda i: abs(i - center))
        lo = hi = start
        while lo - 1 >= 0 and line[lo - 1] is not None:
            lo -= 1
        while hi + 1 < len(line) and line[hi + 1] is not None:
            hi += 1
        return lo, hi

    for name, spec in rig["parts"].items():
        r0, r1 = spec["rows"]
        c0, c1 = spec.get("cols", [0, cols - 1])
        for row in range(r0, r1 + 1):
            # "round": the horizontal slice of the main body is an ellipse inscribed in the
            # front and side spans of this row (round huts, towers). Cells outside the main
            # body's run (a totem, a pole) keep the plain front x side sculpting.
            ellipse = None
            if spec.get("round"):
                fr = run_around(front[row], (c0 + c1) / 2)
                sr = run_around(side[row], (depth - 1) / 2)
                if fr and sr:
                    ellipse = fr, sr
            for col in range(c0, c1 + 1):
                if front[row][col] is None:
                    continue
                if "thickness" in spec:
                    zmin, zmax = side_span(row)
                    center = (zmin + zmax) / 2
                    half = spec["thickness"] / 2
                    zs = [z for z in range(depth) if abs(z + 0.5 - (center + 0.5)) <= half]
                else:
                    zs = [z for z in range(depth) if side[row][z] is not None]
                if "zRange" in spec:
                    # Excludes what in the side view lies in front of/behind the part
                    # (e.g. the quiver on the back, which is a separate object).
                    z0, z1 = spec["zRange"]
                    zs = [z for z in zs if z0 <= z <= z1]
                if ellipse and ellipse[0][0] <= col <= ellipse[0][1]:
                    (fa, fb), (sa, sb) = ellipse
                    cx, rx = (fa + fb + 1) / 2, (fb - fa + 1) / 2
                    cz, rz = (sa + sb + 1) / 2, (sb - sa + 1) / 2
                    zs = [z for z in zs if ((col + 0.5 - cx) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1.0]
                for z in zs:
                    solid.setdefault((col, row, z), name)

    palette = Palette()
    is_tribe = tribe_test(rig)
    parts: dict[str, list] = {name: [] for name in rig["parts"]}

    def hidden(col, row, z):
        """Interior voxel: all 6 neighbours are solid, so no face is ever visible."""
        return all(
            (col + dc, row + dr, z + dz) in solid
            for dc, dr, dz in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))
        )

    for (col, row, z), name in solid.items():
        if hidden(col, row, z):
            continue  # keeps model.json small: the renderer only draws the shell anyway
        column = [zz for zz in range(depth) if (col, row, zz) in solid]
        across = [cc for cc in range(cols) if (cc, row, z) in solid]
        if z == max(column):
            rgb = front[row][col]
        elif z == min(column):
            rgb = back[row][cols - 1 - col] or front[row][col]
        elif col in (min(across), max(across)) and side[row][z] is not None:
            rgb = side[row][z]
        else:
            rgb = front[row][col] or nearest_color(front, row, col)
        # Final coordinates: positive x = character's left (right in the front image).
        x = col - (cols - 1) / 2
        y = rows - 1 - row
        zz = z - (depth - 1) / 2
        parts[name].append([x, y, zz, palette.add(rgb, is_tribe(rgb, col, row, z))])

    return parts, palette, (cols, rows, depth)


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
    out.write_text(json.dumps(model, separators=(",", ":")), encoding="utf-8")
    total = sum(len(p["voxels"]) for p in model["parts"].values())
    print(f"{out}: {total} voxels in the body, {len(palette.colors)} colors ({len(palette.tribe)} tribe)")
    for name, p in model["parts"].items():
        print(f"  {name:6s} {len(p['voxels']):5d} voxels, pivot {p['pivot']}")
    for name, e in model["equipment"].items():
        print(f"  {name:6s} {len(e['voxels']):5d} voxels")


if __name__ == "__main__":
    main()
