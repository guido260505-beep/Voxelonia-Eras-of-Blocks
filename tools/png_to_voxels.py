"""Converte le viste PNG di un personaggio (fronte, lato, retro) in un modello voxel a parti.

Uso:
    python tools/png_to_voxels.py art/sheets/unit-spearman-red.rig.json

Il file .rig.json indica la griglia (colonne/righe/profondità) e dove stanno le parti
(testa, busto, braccia, gambe) in coordinate di griglia della vista frontale.
"zRange": [min, max] limita la profondità di una parte (colonne della vista laterale).

Metodo:
- ogni vista viene ricampionata sulla griglia (un colore per cella, mediana dei pixel interni);
- testa, busto e gambe: "scolpite" incrociando la sagoma frontale con quella laterale;
- braccia: sagoma frontale estrusa con uno spessore fisso, centrate sul busto;
- colore di ogni voxel: dalla vista frontale se è il voxel più avanti della sua colonna,
  dalla vista posteriore se è il più indietro, altrimenti dalla vista laterale;
- scudo e lancia: sagoma estrusa con lo spessore indicato.

Uscita (JSON): palette di colori + per ogni parte un pivot e la lista [x, y, z, colore].
Assi: x verso la sinistra del personaggio, y in alto (piedi a 0), z in avanti.
"""

import json
import sys
from pathlib import Path
from statistics import median

from PIL import Image


def sample_grid(path: Path, cols: int, rows: int):
    """Ritorna una matrice rows x cols di colori (r, g, b) o None se trasparente."""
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
    """Colori del modello. Un colore "di tribù" (da ricolorare) ha un indice suo,
    anche se identico a un colore normale."""

    def __init__(self):
        self.colors: list[str] = []
        self.tribe: list[int] = []
        self.index: dict[str, int] = {}

    def add(self, rgb, tribe: bool = False) -> int:
        # Leggera quantizzazione per non avere migliaia di colori quasi uguali.
        q = tuple(min(255, (v // 4) * 4) for v in rgb)
        key = hex_color(q) + ("*" if tribe else "")
        if key not in self.index:
            self.index[key] = len(self.colors)
            self.colors.append(hex_color(q))
            if tribe:
                self.tribe.append(self.index[key])
        return self.index[key]


def tribe_test(rig: dict):
    """Ritorna f(rgb, col, row, z) -> True se il voxel ha il colore della tribù.

    Predefinito: rossi decisi (fasce, scudi, mantelli). Il rig può restringere
    la tinta e limitare la ricerca a una zona (es. la gualdrappa del cavallo):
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
    """Colore della cella opaca più vicina (per celle interne senza informazione)."""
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

    # Profondità del busto a ogni riga (dalla vista laterale), usata per centrare le braccia.
    def side_span(row):
        zs = [z for z in range(depth) if side[row][z] is not None]
        return (min(zs), max(zs)) if zs else (depth // 2, depth // 2)

    solid: dict[tuple[int, int, int], str] = {}  # (col, row, z) -> nome parte

    for name, spec in rig["parts"].items():
        r0, r1 = spec["rows"]
        c0, c1 = spec.get("cols", [0, cols - 1])
        for row in range(r0, r1 + 1):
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
                    # Esclude ciò che nella vista laterale sta davanti/dietro alla parte
                    # (es. la faretra sulla schiena, che è un oggetto a sé).
                    z0, z1 = spec["zRange"]
                    zs = [z for z in zs if z0 <= z <= z1]
                for z in zs:
                    solid.setdefault((col, row, z), name)

    palette = Palette()
    is_tribe = tribe_test(rig)
    parts: dict[str, list] = {name: [] for name in rig["parts"]}
    for (col, row, z), name in solid.items():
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
        # Coordinate finali: x positivo = sinistra del personaggio (destra nell'immagine frontale).
        x = col - (cols - 1) / 2
        y = rows - 1 - row
        zz = z - (depth - 1) / 2
        parts[name].append([x, y, zz, palette.add(rgb, is_tribe(rgb, col, row, z))])

    return parts, palette, (cols, rows, depth)


def build_flat(path: Path, thickness: int, cell: float, palette: Palette, is_tribe=lambda rgb: False):
    """Estrude un PNG piatto (scudo, lancia) alla stessa scala del personaggio."""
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
        return [cx, min(ys), cz]           # collo
    if name.startswith("arm"):
        inner = min(xs) if name == "armL" else max(xs)
        return [inner, max(ys) - 1, cz]    # spalla
    if name.startswith("leg"):
        return [cx, max(ys), cz]           # anca
    if name == "torso":
        return [cx, min(ys), cz]           # bacino
    if name == "tail":
        return [cx, max(ys), max(zs)]      # attaccatura della coda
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
    # Indici della palette da ricolorare con il colore della tribù.
    model["tribe"] = palette.tribe

    # Punti di aggancio (es. la sella), dati in coordinate di griglia [colonna, riga, z].
    for name, (col, row, z) in rig.get("anchors", {}).items():
        model.setdefault("anchors", {})[name] = [col - (cols - 1) / 2, rows - 1 - row, z - (depth - 1) / 2]

    out = Path(rig["output"])
    out.write_text(json.dumps(model, separators=(",", ":")), encoding="utf-8")
    total = sum(len(p["voxels"]) for p in model["parts"].values())
    print(f"{out}: {total} voxel nel corpo, {len(palette.colors)} colori ({len(palette.tribe)} di tribù)")
    for name, p in model["parts"].items():
        print(f"  {name:6s} {len(p['voxels']):5d} voxel, pivot {p['pivot']}")
    for name, e in model["equipment"].items():
        print(f"  {name:6s} {len(e['voxels']):5d} voxel")


if __name__ == "__main__":
    main()
