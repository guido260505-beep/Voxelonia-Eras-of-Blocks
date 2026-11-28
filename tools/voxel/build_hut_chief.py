"""Procedurally build the Stone Age chief's hut as a MagicaVoxel ``.vox`` file.

The hut is a 40 x 40 x 28 block diorama (x, y horizontal, z up):

* an earth disc, a stone + hide wall ring held by wooden posts, a front door,
* a low wide cone of golden thatch with pole rings, radial poles and a crown
  of stakes around the smoke opening,
* a totem pole topped by a bone skull (front-right) and a hide banner with a
  red band (front-left).

Everything is deterministic: only ``random.Random`` instances seeded from the
``--seed`` value are used.  A Pillow-based isometric preview (front and back)
is rendered as well.

Usage::

    python build_hut_chief.py [--seed 7] [--out-dir C:/Dev/voxelonia/art/voxel]
"""
from __future__ import annotations

import argparse
import math
import random
import struct
from pathlib import Path

from PIL import Image, ImageDraw

# --------------------------------------------------------------------------
# Palette (same generation as the project's make_palette.py)
# --------------------------------------------------------------------------
BASES: list[tuple[str, str]] = [
    ("straw", "#C9A54E"), ("straw_dry", "#A8893F"), ("grass", "#7A8D42"),
    ("earth", "#7A5C3E"), ("stone", "#8C8A82"), ("wood", "#6E4A2E"),
    ("hide", "#A07850"), ("bone", "#D8CFC0"), ("tribe_red", "#A63D2F"),
    ("snow", "#E8ECEF"), ("sunlight", "#FFE3B8"), ("shadow", "#2E3A4A"),
    ("water", "#4F7F86"), ("ochre", "#C08A2E"), ("blue", "#3E5C9A"),
    ("green", "#2F6B4F"),
]
FACTORS: list[float] = [0.55, 0.68, 0.8, 0.9, 1.0, 1.08, 1.16, 1.25]
BASE_INDEX: dict[str, int] = {name: i for i, (name, _) in enumerate(BASES)}

Voxel = tuple[int, int, int]

SX, SY, SZ = 40, 40, 28  # grid size
CEN = 20.0               # grid centre (voxel edge coordinates)

# Roof geometry
ROOF_R = 18.3   # base radius of the cone
ROOF_ZB = 10    # z of the eaves
ROOF_ZA = 25    # z of the apex
ROOF_RA = 1.6   # radius of the smoke opening

# Wall geometry
WALL_IN = 14.3
WALL_OUT = 15.9
N_POSTS = 10


def shade_rgb(hex_color: str, f: float) -> tuple[int, int, int]:
    """Return ``hex_color`` darkened (f < 1) or lightened (f > 1) by ``f``."""
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    if f < 1:
        return (round(r * f), round(g * f), round(b * f))
    return (round(r + (255 - r) * (f - 1)), round(g + (255 - g) * (f - 1)),
            round(b + (255 - b) * (f - 1)))


def build_palette() -> list[tuple[int, int, int, int]]:
    """Return 256 RGBA entries: 16 bases x 8 shades, padded with black."""
    pal = [(*shade_rgb(h, f), 255) for _, h in BASES for f in FACTORS]
    pal += [(0, 0, 0, 255)] * (256 - len(pal))
    return pal


def col(base: str, shade: int) -> int:
    """Return the .vox colour index (1-based) of ``base`` at ``shade`` (0..7)."""
    shade = max(0, min(7, shade))
    return BASE_INDEX[base] * 8 + shade + 1


# --------------------------------------------------------------------------
# Roof helpers
# --------------------------------------------------------------------------
def roof_z(r: float) -> float:
    """Height of the ideal roof surface at radius ``r``."""
    return ROOF_ZB + (ROOF_R - r) * (ROOF_ZA - ROOF_ZB) / (ROOF_R - ROOF_RA)


def roof_top(r: float) -> int:
    """Highest thatch voxel z at radius ``r``."""
    return min(ROOF_ZA, round(roof_z(r - 0.5)))


def roof_bot(r: float) -> int:
    """Lowest thatch voxel z at radius ``r`` (thickness 2-3)."""
    return min(roof_top(r), round(roof_z(r + 0.5)))


class HutBuilder:
    """Collects voxels for the chief's hut."""

    def __init__(self, seed: int = 7) -> None:
        self.seed = seed
        self.rng = random.Random(seed)
        self.vox: dict[Voxel, int] = {}

    # -- utilities ---------------------------------------------------------
    def put(self, x: int, y: int, z: int, color: int) -> None:
        """Set a voxel (ignored outside the grid)."""
        if 0 <= x < SX and 0 <= y < SY and 0 <= z < SZ:
            self.vox[(x, y, z)] = color

    def h01(self, *vals: int | str) -> float:
        """Deterministic hash of ``vals`` in [0, 1), seeded by the build seed."""
        return random.Random(f"{self.seed}:{vals}").random()

    @staticmethod
    def polar(x: int, y: int) -> tuple[float, float, float, float]:
        """Return (xc, yc, r, angle) of a column relative to the hut centre."""
        xc, yc = x + 0.5 - CEN, y + 0.5 - CEN
        return xc, yc, math.hypot(xc, yc), math.atan2(yc, xc)

    # -- parts -------------------------------------------------------------
    def build(self) -> dict[Voxel, int]:
        """Build every part and return the voxel dictionary."""
        self.floor()
        self.wall()
        self.door()
        self.roof()
        self.roof_poles()
        self.totem()
        self.banner()
        return self.vox

    def floor(self) -> None:
        """Irregular 1-voxel earth disc (darker inside the hut)."""
        rng = self.rng
        for x in range(SX):
            for y in range(SY):
                xc, yc, r, a = self.polar(x, y)
                edge = (19.2 + 0.35 * math.sin(3 * a + 1.0)
                        + 0.3 * math.sin(7 * a + 0.5))
                if r >= edge:
                    continue
                s = rng.choice([2, 3, 3, 4, 4, 5])
                if (x // 3 + y // 3) % 3 == 0:
                    s += 1
                if r < WALL_IN:
                    s -= 2
                if yc < -8 and abs(xc) < 5 and r < 15:
                    s -= 1
                base = "earth"
                if r > 17.5 and rng.random() < 0.08:
                    base = "grass"
                self.put(x, y, 0, col(base, s))

    def wall(self) -> None:
        """Stone footing, hide panels and wooden posts."""
        rng = self.rng
        n_blocks = 30
        step = 2 * math.pi / N_POSTS
        for x in range(SX):
            for y in range(SY):
                xc, yc, r, a = self.polar(x, y)
                bucket = int((a + math.pi) / (2 * math.pi) * n_blocks) % n_blocks
                stone_top = 3 + (1 if self.h01("st", bucket) > 0.6 else 0)
                bump = 0.0
                if r >= WALL_OUT:
                    # stone bumps stick out a little on some blocks
                    row = (1 + (bucket % 2)) // 2
                    bump = 0.0 if self.h01("bump", bucket, row) < 0.5 else 0.9
                outer = WALL_OUT + (bump if True else 0)
                in_wall = WALL_IN <= r < WALL_OUT
                zmax = roof_bot(r) - 1
                if in_wall or (WALL_OUT <= r < outer):
                    top_here = zmax if in_wall else min(stone_top, 3)
                    for z in range(1, top_here + 1):
                        if z <= stone_top:
                            row = (z - 1 + (bucket % 2)) // 2
                            sh = 2 + int(self.h01("stone", bucket, row) * 5)
                            sh += rng.choice([-1, 0, 0, 1])
                            if self.h01("moss", bucket, row) > 0.93:
                                self.put(x, y, z, col("green", 2 + rng.randint(0, 1)))
                            else:
                                self.put(x, y, z, col("stone", sh))
                        else:
                            panel = int(((a + math.pi) / step + 0.5) % N_POSTS)
                            ph = self.h01("panel", panel)
                            base = "hide" if ph > 0.25 else "earth"
                            sh = 3 + int(ph * 3) + rng.choice([-1, 0, 0, 1])
                            if z >= zmax - 1:
                                sh -= 1
                            if z > stone_top and z < stone_top + 2:
                                sh -= 1
                            self.put(x, y, z, col(base, sh))
                # wooden posts every 36 degrees, flanking the door
                for k in range(N_POSTS):
                    pa = math.radians(-90 + 18 + 36 * k)
                    d = math.atan2(math.sin(a - pa), math.cos(a - pa))
                    if abs(d) * r <= 0.8 and 14.8 <= r < 16.7:
                        for z in range(1, roof_bot(r) + 1):
                            self.put(x, y, z, col("wood", 1 + rng.randint(0, 3)))
        # keep stone bumps from overwriting posts: posts were written last

    def door(self) -> None:
        """Cut a wide door in the -y side and make the opening dark."""
        for (x, y, z) in list(self.vox):
            xc, yc, r, a = self.polar(x, y)
            if yc < -8 and abs(xc) < 4.0 and 1 <= z <= 6:
                del self.vox[(x, y, z)]
        for x in range(SX):
            for y in range(SY):
                xc, yc, r, a = self.polar(x, y)
                # lintel beam
                if yc < -8 and abs(xc) < 4.6 and 14.3 <= r < 17.0:
                    self.put(x, y, 7, col("wood", 1 + (x + y) % 3))
                # dark inner skin of the wall around the opening
                if yc < -9 and abs(xc) < 8 and r < 15.0:
                    for z in range(1, 8):
                        if (x, y, z) in self.vox:
                            self.put(x, y, z, col("shadow", self.rng.randint(0, 1)))
                # dark slab behind the opening
                if yc < -11 and abs(xc) < 5.5 and r >= 12.0 and r < 13.2:
                    for z in range(1, 8):
                        self.put(x, y, z, col("shadow", self.rng.randint(0, 1)))

    def roof(self) -> None:
        """Golden thatch cone with a ragged lower edge."""
        rng = self.rng
        for x in range(SX):
            for y in range(SY):
                xc, yc, r, a = self.polar(x, y)
                r_eff = (ROOF_R - 0.3 + 0.5 * math.sin(5 * a + 0.4)
                         + 0.4 * math.sin(9 * a + 2.0))
                if r < ROOF_RA or r >= r_eff:
                    continue
                top, bot = roof_top(r), roof_bot(r)
                strip = int((a + math.pi) / (2 * math.pi) * 80) % 80
                streak = int(self.h01("streak", strip) * 3) - 1
                tail = int(self.h01("tail", strip) * 3) if r > r_eff - 2.0 else 0
                low = bot - tail
                for z in range(low, top + 1):
                    if r > r_eff - 1.2 and rng.random() < 0.3 and z <= bot:
                        continue
                    course = (z // 2) % 2
                    sh = rng.choice([4, 5, 5, 6, 6, 7]) + streak - course
                    if z == bot or z < bot:
                        sh -= 1
                    if z == top:
                        sh += 0
                    base = "straw"
                    if rng.random() < 0.12:
                        base, sh = "straw_dry", sh + 1
                    elif rng.random() < 0.04:
                        base, sh = "grass", 4 + rng.randint(0, 2)
                    self.put(x, y, z, col(base, sh))

    def roof_poles(self) -> None:
        """Pole rings, radial poles and the stake crown."""
        rng = self.rng
        # concentric rings sitting on the thatch surface
        for ring_r in (5.2, 8.8, 12.4, 16.0):
            for x in range(SX):
                for y in range(SY):
                    xc, yc, r, a = self.polar(x, y)
                    if abs(r - ring_r) < 0.55:
                        self.put(x, y, roof_top(r) + 1, col("wood", 1 + rng.randint(0, 2)))
        # radial poles from the apex to the eaves
        for k in range(8):
            ang = math.radians(45 * k + 22.5)
            t = ROOF_RA + 0.6
            while t < ROOF_R + 1.3:
                x = int(math.floor(CEN + t * math.cos(ang)))
                y = int(math.floor(CEN + t * math.sin(ang)))
                z = roof_top(t) + 1
                if t > ROOF_R - 0.3:
                    z = round(roof_z(t)) + 1
                self.put(x, y, z, col("wood", 1 + rng.randint(0, 2)))
                t += 0.45
        # crown of spiky stakes around the smoke opening
        for k in range(10):
            ang = math.radians(36 * k + 9)
            x = int(math.floor(CEN + 2.7 * math.cos(ang)))
            y = int(math.floor(CEN + 2.7 * math.sin(ang)))
            base_z = roof_top(math.hypot(x + 0.5 - CEN, y + 0.5 - CEN))
            height = 2 + rng.randint(0, 1)
            for i in range(1, height + 1):
                self.put(x, y, min(SZ - 1, base_z + i),
                         col("wood", 1 + (i == height)))

    def totem(self) -> None:
        """Front-right 2x2 totem pole topped with a horned bone skull."""
        rng = self.rng
        x0, y0 = 29, 3
        # earth + stone footing
        for x in range(x0 - 1, x0 + 3):
            for y in range(y0 - 1, y0 + 3):
                self.put(x, y, 0, col("earth", 3))
                if not ((x in (x0 - 1, x0 + 2)) and (y in (y0 - 1, y0 + 2))):
                    self.put(x, y, 1, col("stone", 3 + rng.randint(0, 3)))
        for z in range(2, 18):
            for dx in range(2):
                for dy in range(2):
                    sh = 2 + rng.randint(0, 3)
                    if z in (5, 10, 15):
                        sh = 0
                    self.put(x0 + dx, y0 + dy, z, col("wood", sh))
        for dx in range(2):  # ochre carved bands on the front face
            self.put(x0 + dx, y0, 7, col("ochre", 3))
            self.put(x0 + dx, y0, 12, col("ochre", 2))
            self.put(x0 + dx, y0, 8, col("tribe_red", 2))
            self.put(x0 + dx, y0, 13, col("tribe_red", 2))
            self.put(x0 + dx, y0, 11, col("shadow", 1))  # eyes
            self.put(x0 + dx, y0, 9, col("shadow", 2))   # mouth
            self.put(x0 + dx, y0 - 1, 10, col("wood", 5))  # nose
        for z in (7, 8):  # arms
            for dy in range(2):
                self.put(x0 - 1, y0 + dy, z, col("wood", 4))
                self.put(x0 + 2, y0 + dy, z, col("wood", 4))
        self.put(x0 - 2, y0, 8, col("wood", 3))
        self.put(x0 + 3, y0, 8, col("wood", 3))
        # skull: cranium x 27..32, y 3..5, z 18..20
        for x in range(27, 33):
            for y in range(3, 6):
                for z in range(18, 21):
                    if z == 20 and x in (27, 32):
                        continue
                    sh = 4 + rng.randint(0, 2) + (1 if z == 20 else 0)
                    self.put(x, y, z, col("bone", min(sh, 7)))
        for x in (29, 30):  # snout
            for y in (1, 2):
                for z in (18, 19):
                    self.put(x, y, z, col("bone", 4 + rng.randint(0, 2)))
            self.put(x, 1, 18, col("shadow", 2))  # nostrils / teeth gap
        for x in (28, 31):  # eye sockets
            self.put(x, 3, 19, col("shadow", 1))
            self.put(x, 3, 18, col("bone", 2))
        horn = [(26, 20), (25, 21), (25, 22), (24, 23), (23, 24)]
        for hx, hz in horn:
            self.put(hx, 4, hz, col("bone", 5))
            self.put(59 - hx, 4, hz, col("bone", 5))
        self.put(26, 4, 22, col("bone", 4))
        self.put(33, 4, 22, col("bone", 4))

    def banner(self) -> None:
        """Front-left pole with a hide banner and a red band."""
        rng = self.rng
        px, py = 9, 4
        self.put(px, py, 0, col("earth", 3))
        for z in range(1, 23):
            self.put(px, py, z, col("wood", 2 + rng.randint(0, 2)))
        for x in range(7, 13):  # cross bar
            self.put(x, py, 19, col("wood", 1 + rng.randint(0, 2)))
        for dx in (-1, 1):  # fork on the top
            self.put(px + dx, py, 22, col("wood", 2))
        for x in range(8, 12):
            for z in range(11, 19):
                if z == 11 and x in (9, 10):
                    continue
                if z == 12 and x in (9,):
                    continue
                if z in (15, 16):
                    self.put(x, py - 1, z, col("tribe_red", 3 + rng.randint(0, 2)))
                else:
                    self.put(x, py - 1, z, col("hide", 2 + rng.randint(0, 3)))


# --------------------------------------------------------------------------
# .vox I/O
# --------------------------------------------------------------------------
def _chunk(cid: bytes, content: bytes, children: bytes = b"") -> bytes:
    return cid + struct.pack("<ii", len(content), len(children)) + content + children


def write_vox(path: Path, vox: dict[Voxel, int]) -> None:
    """Write ``vox`` as a MagicaVoxel version-150 file with our palette."""
    size = _chunk(b"SIZE", struct.pack("<iii", SX, SY, SZ))
    items = b"".join(struct.pack("<BBBB", x, y, z, c)
                     for (x, y, z), c in sorted(vox.items()))
    xyzi = _chunk(b"XYZI", struct.pack("<i", len(vox)) + items)
    rgba = _chunk(b"RGBA", b"".join(struct.pack("<BBBB", *c) for c in build_palette()))
    main = _chunk(b"MAIN", b"", size + xyzi + rgba)
    path.write_bytes(b"VOX " + struct.pack("<i", 150) + main)


def read_vox(path: Path) -> tuple[tuple[int, int, int], dict[Voxel, int], list]:
    """Parse a .vox written by :func:`write_vox`; returns size, voxels, palette."""
    data = path.read_bytes()
    assert data[:4] == b"VOX " and struct.unpack("<i", data[4:8])[0] == 150
    pos = 8
    size = (0, 0, 0)
    voxels: dict[Voxel, int] = {}
    palette: list = []

    def walk(pos: int, end: int) -> None:
        nonlocal size, palette
        while pos < end:
            cid = data[pos:pos + 4]
            n, m = struct.unpack("<ii", data[pos + 4:pos + 12])
            body = pos + 12
            if cid == b"SIZE":
                size = struct.unpack("<iii", data[body:body + 12])
            elif cid == b"XYZI":
                (count,) = struct.unpack("<i", data[body:body + 4])
                for i in range(count):
                    x, y, z, c = data[body + 4 + 4 * i: body + 8 + 4 * i]
                    voxels[(x, y, z)] = c
            elif cid == b"RGBA":
                palette = [tuple(data[body + 4 * i: body + 4 * i + 4])
                           for i in range(256)]
            walk(body + n, body + n + m)
            pos = body + n + m

    walk(pos, len(data))
    return size, voxels, palette


def validate(path: Path, expected: dict[Voxel, int]) -> int:
    """Re-parse ``path`` and check bounds, colour indices and equality."""
    size, voxels, palette = read_vox(path)
    assert size == (SX, SY, SZ), size
    assert voxels == expected
    for (x, y, z), c in voxels.items():
        assert 0 <= x < SX and 0 <= y < SY and 0 <= z < SZ
        assert 1 <= c <= 128
    assert palette == build_palette()
    return len(voxels)


# --------------------------------------------------------------------------
# Preview renderer (painter's algorithm)
# --------------------------------------------------------------------------
def render_preview(vox: dict[Voxel, int], path: Path, azimuth_deg: float,
                   scale: float = 10.0, elev_deg: float = 22.0) -> None:
    """Render an isometric-style preview seen from ``azimuth_deg``.

    Azimuth 0 looks from the -y side (door); positive values swing the camera
    towards +x.  Faces facing the camera are shaded (top bright, sides darker).
    """
    pal = build_palette()
    az, el = math.radians(azimuth_deg), math.radians(elev_deg)
    cx, cy = math.sin(az), -math.cos(az)             # horizontal camera dir
    rx, ry = -cy, cx                                 # screen-right direction
    ce, se = math.cos(el), math.sin(el)

    def proj(x: float, y: float, z: float) -> tuple[float, float]:
        return ((x * rx + y * ry) * scale,
                ((x * cx + y * cy) * se - z * ce) * scale)

    lx, ly = -0.5, -0.85  # light from front-left
    faces = [  # (normal, corner offsets)
        ((0, 0, 1), [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)]),
        ((-1, 0, 0), [(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)]),
        ((1, 0, 0), [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)]),
        ((0, -1, 0), [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)]),
        ((0, 1, 0), [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)]),
    ]
    order = sorted(vox, key=lambda p: ((p[0] + .5) * cx + (p[1] + .5) * cy) * ce
                   + (p[2] + .5) * se)
    polys: list[tuple[list[tuple[float, float]], tuple[int, int, int]]] = []
    for (x, y, z) in order:
        rgb = pal[vox[(x, y, z)] - 1][:3]
        for (nx, ny, nz), corners in faces:
            if (x + nx, y + ny, z + nz) in vox:
                continue
            if nz == 0 and nx * cx + ny * cy <= 0:
                continue
            if nz == 1:
                b = 1.08
            else:
                b = 0.52 + 0.3 * max(0.0, (nx * lx + ny * ly) / math.hypot(lx, ly))
            colr = tuple(max(0, min(255, int(c * b))) for c in rgb)
            polys.append(([proj(x + dx, y + dy, z + dz) for dx, dy, dz in corners],
                          colr))
    xs = [p[0] for poly, _ in polys for p in poly]
    ys = [p[1] for poly, _ in polys for p in poly]
    margin = 12
    w = int(max(xs) - min(xs)) + 2 * margin
    h = int(max(ys) - min(ys)) + 2 * margin
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    ox, oy = margin - min(xs), margin - min(ys)
    for poly, colr in polys:
        pts = [(px + ox, py + oy) for px, py in poly]
        draw.polygon(pts, fill=(*colr, 255), outline=(*colr, 255))
    img.save(path)


def main() -> None:
    """Build the hut, write the .vox, validate it and render previews."""
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--out-dir", type=Path,
                    default=Path(r"C:\Dev\voxelonia\art\voxel"))
    args = ap.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    vox = HutBuilder(args.seed).build()
    vox_path = args.out_dir / "hut_chief.vox"
    write_vox(vox_path, vox)
    n = validate(vox_path, vox)
    print(f"wrote {vox_path}: {n} voxels, validated")
    render_preview(vox, args.out_dir / "hut_chief_preview.png", 30.0)
    render_preview(vox, args.out_dir / "hut_chief_preview_back.png", 210.0)
    print("previews written")


if __name__ == "__main__":
    main()
