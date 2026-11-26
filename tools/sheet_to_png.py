"""Scontorna una scheda generata con Flow (sfondo verde pieno) e la divide in PNG trasparenti.

Uso:
    python tools/sheet_to_png.py art/sheets/unit-spearman-red.jpg \
        src/assets/units/spearman-red front,side,back,shield,spear

Le parti vengono trovate da sinistra a destra cercando le colonne vuote tra un elemento
e l'altro; i nomi si assegnano nello stesso ordine. Se due parti sono molto vicine,
`--gap=3` accetta spazi vuoti più stretti (predefinito 12 pixel).
"""

import sys
from pathlib import Path

from PIL import Image

# Distanza di colore dallo sfondo (letto dai bordi dell'immagine).
HARD_KEY = 42   # sotto questa distanza: completamente trasparente
SOFT_KEY = 72   # tra HARD e SOFT: bordo semitrasparente
MIN_GAP = 12    # colonne vuote minime tra due parti
MIN_PART_WIDTH = 8


def background_color(img: Image.Image) -> tuple[int, int, int]:
    """Mediana dei pixel sul bordo dell'immagine: il verde pieno dello sfondo."""
    px = img.load()
    w, h = img.size
    border = [px[x, y] for x in range(0, w, 4) for y in (0, 1, h - 2, h - 1)]
    border += [px[x, y] for y in range(0, h, 4) for x in (0, 1, w - 2, w - 1)]
    return tuple(sorted(c[i] for c in border)[len(border) // 2] for i in range(3))


def key_out_green(img: Image.Image) -> Image.Image:
    """Rende trasparente lo sfondo. Usa la distanza dal colore esatto dello sfondo,
    così anche colori verdastri del soggetto (patina del bronzo, foglie) restano."""
    img = img.convert("RGBA")
    br, bg, bb = background_color(img)
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            dist = ((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2) ** 0.5
            if dist <= HARD_KEY:
                px[x, y] = (0, 0, 0, 0)
                continue
            if dist < SOFT_KEY:
                # Bordo: semitrasparente e senza il riflesso verde.
                alpha = int(255 * (dist - HARD_KEY) / (SOFT_KEY - HARD_KEY))
                px[x, y] = (r, min(g, max(r, b) + 10), b, alpha)
    return img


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
        # Le parti si sovrappongono in colonna (es. una mano sotto la cresta della vista
        # accanto): le separo per zone di pixel collegate.
        parts = component_parts(keyed, len(names))
        if parts is None:
            print(f"Trovate {len(spans)} parti a colonne ma ricevuti {len(names)} nomi: {spans}")
            sys.exit(2)
        print("Parti separate per zone collegate")
    for name, part in zip(names, parts):
        dest = out_dir / f"{name}.png"
        part.save(dest)
        print(f"{dest}  {part.width}x{part.height}")


def component_parts(img: Image.Image, count: int):
    """Divide l'immagine in `count` parti usando le zone di pixel opachi collegate.

    Le zone grandi sono le parti; quelle piccole (pezzetti staccati come una cresta o
    una cinghia) vengono assegnate alla parte grande più vicina.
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
    big = sorted(order[:count], key=lambda i: comps[i][1])  # da sinistra a destra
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
