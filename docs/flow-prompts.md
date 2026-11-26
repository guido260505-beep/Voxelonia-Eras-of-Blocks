# Libreria prompt per Google Flow

Registro di ogni prompt usato: cosa ha prodotto, se è stato tenuto, dove è finito l'asset.
Serve a non rigenerare due volte la stessa cosa e a mantenere lo stile coerente.

## Regole per risparmiare crediti

1. **Immagini:** sul piano PRO costano 0 crediti (Nano Banana Pro e 2.1), quindi per le immagini
   importanti si possono chiedere più varianti (×2–×4) e scegliere. Download: 1K originale
   gratis, 2K ingrandita, 4K solo con abbonamento superiore.
2. **Modello:** Nano Banana Pro per gli asset definitivi; 2.1 o 2 Lite per prove veloci.
3. **Modificare invece di rigenerare**: se un'immagine è giusta all'80%, si corregge con
   un'istruzione di modifica ("rendi il cielo più nuvoloso"), non si riparte da zero.
4. **Immagine di riferimento come "ingrediente"**: una volta approvato il frame chiave di stile,
   lo si allega a ogni nuova richiesta, così lo stile resta uguale senza tentativi.
5. **Più elementi per immagine**: icone e schede si generano in griglia (es. 3×3) e si ritagliano.
6. **Niente video** finché non serve il trailer: costano molto più delle immagini.
7. Ogni generazione si annota qui sotto prima di farne un'altra.

## Come scrivere i prompt (Nano Banana)

- Frasi descrittive complete, non elenchi di parole chiave.
- Ordine: **soggetto → stile → inquadratura → luce → palette → cosa evitare**.
- Indicare sempre il formato (16:9, 1:1) e lo scopo ("game concept art", "UI icon sheet").
- Per gli asset da ritagliare: sfondo pieno e uniforme (`flat solid #00B140 background`),
  poi lo scontorno lo faccio io con uno script.
- Testo dentro le immagini: evitarlo (`no text, no letters, no UI`), il testo va in codice.

### Blocco di stile da incollare in ogni prompt

> Stylized realism voxel art: the world is built from small cubic voxels, but lighting,
> materials and colors are naturalistic — soft golden-hour sunlight, gentle ambient occlusion
> in corners, atmospheric haze in the distance, matte surfaces (wood, stone, earth, cloth)
> with subtle per-voxel color variation. Muted natural palette (olive greens, warm greys,
> earthy browns, slate blue water) with small accents of tribe colors. Calm, spacious,
> diorama-like mood. No cartoon outlines, no plastic shine, no text.

## Coda di generazione (in ordine di priorità)

### 01 — Frame chiave di stile (il più importante: diventa il riferimento per tutto)

> Game concept art, 16:9. A wide view from a high three-quarter isometric angle over a
> vast river valley at dawn. A small Bronze Age tribal village of thatched-roof huts,
> wooden palisade and tilled fields sits on a gentle hill beside a winding river; forested
> ridges and distant snowy mountains fade into haze. Tiny villagers carry logs along a
> dirt path. [BLOCCO DI STILE]

### 02 — Scontro tra due tribù (target per il combattimento animato)

> Game concept art, 16:9, closer three-quarter view. Two small voxel armies clash on a
> grassy slope: spearmen with round shields in brick-red banners hold a line against
> blue-bannered warriors charging uphill; archers on a ridge release a volley, arrows
> in mid-air; dust and small voxel debris kicked up. Readable silhouettes, clear tribe
> colors. [BLOCCO DI STILE]

### 03 — Kit interfaccia (cornici e texture, nessun testo)

> Game UI asset sheet, 16:9, flat front view on a plain dark charcoal background.
> Elegant expedition-cartographer style: dark aged parchment panels, worn leather edges,
> burnished brass corner fittings, thin ink border lines. Include: one large empty panel,
> one thin horizontal top bar, three empty rectangular buttons (normal, hover, pressed),
> one circular minimap frame. All empty, no text, no icons, evenly spaced.

### 04 — Icone risorse (griglia 3×3)

> Game UI icon sheet, 1:1, a 3×3 grid of nine icons evenly spaced on a flat solid #00B140
> background. Painted icon style with soft lighting and a subtle dark outline, consistent
> scale: wood logs, wheat sheaf, cut stone block, gold nugget, iron ingot, clay brick,
> bread loaf, wool bundle, pottery jar. No text.

### 05 — Scheda unità: lanciere dell'età del bronzo

> Character turnaround sheet for a voxel game unit, 16:9, flat neutral grey background.
> A Bronze Age spearman built from small cubic voxels (about 8 voxels wide, 16 tall):
> leather tunic, round wooden shield painted brick red, bronze-tipped spear, simple
> helmet. Show front view, side view and back view side by side, orthographic, same
> scale, even lighting. No text.

## Registro generazioni

| # | Data | Prompt | Modello | Output | Esito | File |
|---|---|---|---|---|---|---|
| 1 | 2026-11-26 | 01 Frame chiave di stile | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta la variante in alto a destra (villaggio dettagliato, vista ampia) | `src/assets/concept/01-style-frame-valley-village.jpg` (1376×768) |
| 2 | 2026-11-26 | 02 Scontro tra due tribù (con frame #1 allegato come riferimento) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta la variante in alto a sinistra (mischia ravvicinata, schegge di voxel) | `src/assets/concept/02-battle-clash.jpg` (1376×768) |
| 3 | 2026-11-26 | 05 Scheda unità: lanciere tribù rossa (frame #1 e #2 allegati; 4 viste: fronte, lato, retro, equipaggiamento; sfondo #00B140) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta in basso a destra (figure grandi, più dettaglio) | scheda `art/sheets/unit-spearman-red.jpg` → PNG in `src/assets/units/spearman-red/` (front, side, back, shield, spear) |
| 4 | 2026-11-26 | Scheda unità: arciere tribù rossa (scheda lanciere #3 + frame #2 allegati; fronte, lato, retro, arco, faretra, freccia) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta in alto a sinistra | scheda `art/sheets/unit-archer-red.jpg` → PNG e `model.json` in `src/assets/units/archer-red/` |
| 5 | 2026-11-26 | Scheda cavallo da sella (scheda arciere allegata; lato verso destra, fronte, retro; gualdrappa rosso mattone) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta in alto a sinistra | vedi sotto |
| 6 | 2026-11-26 | Scheda cavaliere tribù rossa (scheda arciere allegata; fronte, lato, retro, lancia, scudo piccolo) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta in alto a sinistra | vedi sotto |
| 7 | 2026-11-26 | Scheda fanteria pesante (spadaccino) tribù rossa (scheda arciere allegata; fronte, lato, retro, spada, scudo rettangolare) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scartata dall'utente: troppo simile al cavaliere | — |
| 8 | 2026-11-26 | Fanteria pesante, seconda versione: armatura completa di bronzo con patina, elmo chiuso, spallacci, gonna di piastre, scudo a torre; rosso solo su gonnellino e scudo (scheda arciere allegata) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta in basso a sinistra (la più massiccia) | `art/sheets/unit-heavy-red.jpg` → `src/assets/units/heavy-red/` |
| 9 | 2026-11-26 | Scheda casa del villaggio: casa con tetto di paglia a due falde, pareti di tavole e intonaco grigio-blu, base in pietra, tenda rossa sulla porta; viste fronte, lato, retro (frame villaggio allegato) | Nano Banana Pro (0 crediti) | ×4, 16:9 | Scelta in alto a destra (travi e intonaco grigio-blu, come nel frame) | `art/sheets/building-house.jpg` → `src/assets/buildings/house/` |

Costo video (Anima / modalità Video), letto il 2026-11-26: Omni 1.2 Flash, 720p, 8 s =
24 crediti a video (×4 = 96).

Nota: sul piano PRO le immagini con Nano Banana Pro / 2.1 costano 0 crediti; i crediti
contano solo per i video. Progetto Flow: "nov 26 - 00:10".

File delle generazioni 5 e 6: `art/sheets/unit-horse.jpg` → `src/assets/units/horse/` (rig con
zampe separate e punto "saddle"); `art/sheets/unit-rider-red.jpg` → `src/assets/units/rider-red/`.
