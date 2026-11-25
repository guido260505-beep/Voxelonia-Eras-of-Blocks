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

# Quanto il verde deve superare rosso e blu perché il pixel sia considerato sfondo.
HARD_KEY = 60   # oltre questa soglia: completamente trasparente
SOFT_KEY = 20   # tra SOFT e HARD: bordo semitrasparente
MIN_GAP = 12    # colonne vuote minime tra due parti
MIN_PART_WIDTH = 8


def key_out_green(img: Image.Image) -> Image.Image:
    img = img.convert("RGBA")
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            dominance = g - max(r, b)
            if dominance >= HARD_KEY:
                px[x, y] = (0, 0, 0, 0)
                continue
            alpha = 255
            if dominance > SOFT_KEY:
                alpha = int(255 * (HARD_KEY - dominance) / (HARD_KEY - SOFT_KEY))
            # Toglie il riflesso verde dai bordi.
            g = min(g, max(r, b))
            px[x, y] = (r, g, b, alpha)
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
    if len(spans) != len(names):
        print(f"Trovate {len(spans)} parti ma ricevuti {len(names)} nomi: {spans}")
        sys.exit(2)
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, (x0, x1) in zip(names, spans):
        part = keyed.crop((x0, 0, x1, keyed.height))
        part = part.crop(part.getbbox())
        dest = out_dir / f"{name}.png"
        part.save(dest)
        print(f"{dest}  {part.width}x{part.height}")


if __name__ == "__main__":
    main()
