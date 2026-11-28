# Prompt library for Google Flow

Log of every prompt used: what it produced, whether it was kept, where the asset ended up.
It exists to avoid regenerating the same thing twice and to keep the style consistent.

## Rules for saving credits

1. **Images:** on the PRO plan they cost 0 credits (Nano Banana Pro and 2.1), so for important
   images you can ask for several variants (×2–×4) and pick one. Download: 1K original
   free, 2K upscaled, 4K only with a higher subscription.
2. **Model:** Nano Banana Pro for final assets; 2.1 or 2 Lite for quick tests.
3. **Edit instead of regenerating**: if an image is 80% right, fix it with
   an edit instruction ("make the sky cloudier"), don't start from scratch.
4. **Reference image as an "ingredient"**: once the key style frame is approved,
   attach it to every new request, so the style stays the same without retries.
5. **Multiple elements per image**: icons and sheets are generated in a grid (e.g. 3×3) and cropped.
6. **No video** until the trailer is needed: it costs much more than images.
7. Log every generation below before making another one.

## How to write prompts (Nano Banana)

- Complete descriptive sentences, not keyword lists.
- Order: **subject → style → framing → light → palette → what to avoid**.
- Always state the format (16:9, 1:1) and the purpose ("game concept art", "UI icon sheet").
- For assets to be cut out: solid, uniform background (`flat solid #00B140 background`),
  then I do the cutout with a script.
- Text inside images: avoid it (`no text, no letters, no UI`), text goes in code.

### Style block to paste into every prompt

> Stylized realism voxel art: the world is built from small cubic voxels, but lighting,
> materials and colors are naturalistic — soft golden-hour sunlight, gentle ambient occlusion
> in corners, atmospheric haze in the distance, matte surfaces (wood, stone, earth, cloth)
> with subtle per-voxel color variation. Muted natural palette (olive greens, warm greys,
> earthy browns, slate blue water) with small accents of tribe colors. Calm, spacious,
> diorama-like mood. No cartoon outlines, no plastic shine, no text.

## Generation queue (in priority order)

### 01 — Key style frame (the most important: it becomes the reference for everything)

> Game concept art, 16:9. A wide view from a high three-quarter isometric angle over a
> vast river valley at dawn. A small Bronze Age tribal village of thatched-roof huts,
> wooden palisade and tilled fields sits on a gentle hill beside a winding river; forested
> ridges and distant snowy mountains fade into haze. Tiny villagers carry logs along a
> dirt path. [STYLE BLOCK]

### 02 — Clash between two tribes (target for the animated combat)

> Game concept art, 16:9, closer three-quarter view. Two small voxel armies clash on a
> grassy slope: spearmen with round shields in brick-red banners hold a line against
> blue-bannered warriors charging uphill; archers on a ridge release a volley, arrows
> in mid-air; dust and small voxel debris kicked up. Readable silhouettes, clear tribe
> colors. [STYLE BLOCK]

### 03 — Interface kit (frames and textures, no text)

> Game UI asset sheet, 16:9, flat front view on a plain dark charcoal background.
> Elegant expedition-cartographer style: dark aged parchment panels, worn leather edges,
> burnished brass corner fittings, thin ink border lines. Include: one large empty panel,
> one thin horizontal top bar, three empty rectangular buttons (normal, hover, pressed),
> one circular minimap frame. All empty, no text, no icons, evenly spaced.

### 04 — Resource icons (3×3 grid)

> Game UI icon sheet, 1:1, a 3×3 grid of nine icons evenly spaced on a flat solid #00B140
> background. Painted icon style with soft lighting and a subtle dark outline, consistent
> scale: wood logs, wheat sheaf, cut stone block, gold nugget, iron ingot, clay brick,
> bread loaf, wool bundle, pottery jar. No text.

### 05 — Unit sheet: Bronze Age spearman

> Character turnaround sheet for a voxel game unit, 16:9, flat neutral grey background.
> A Bronze Age spearman built from small cubic voxels (about 8 voxels wide, 16 tall):
> leather tunic, round wooden shield painted brick red, bronze-tipped spear, simple
> helmet. Show front view, side view and back view side by side, orthographic, same
> scale, even lighting. No text.

## Generation log

| # | Date | Prompt | Model | Output | Outcome | File |
|---|---|---|---|---|---|---|
| 1 | 2026-11-26 | 01 Key style frame | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose the top-right variant (detailed village, wide view) | `src/assets/concept/01-style-frame-valley-village.jpg` (1376×768) |
| 2 | 2026-11-26 | 02 Clash between two tribes (with frame #1 attached as a reference) | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose the top-left variant (close melee, voxel shards) | `src/assets/concept/02-battle-clash.jpg` (1376×768) |
| 3 | 2026-11-26 | 05 Unit sheet: red tribe spearman (frames #1 and #2 attached; 4 views: front, side, back, equipment; #00B140 background) | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose bottom-right (large figures, more detail) | sheet `art/sheets/unit-spearman-red.jpg` → PNGs in `src/assets/units/spearman-red/` (front, side, back, shield, spear) |
| 4 | 2026-11-26 | Unit sheet: red tribe archer (spearman sheet #3 + frame #2 attached; front, side, back, bow, quiver, arrow) | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose top-left | sheet `art/sheets/unit-archer-red.jpg` → PNGs and `model.json` in `src/assets/units/archer-red/` |
| 5 | 2026-11-26 | Riding horse sheet (archer sheet attached; side facing right, front, back; brick-red saddle cloth) | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose top-left | see below |
| 6 | 2026-11-26 | Unit sheet: red tribe rider (archer sheet attached; front, side, back, spear, small shield) | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose top-left | see below |
| 7 | 2026-11-26 | Unit sheet: red tribe heavy infantry (swordsman) (archer sheet attached; front, side, back, sword, rectangular shield) | Nano Banana Pro (0 credits) | ×4, 16:9 | Rejected by the user: too similar to the rider | — |
| 8 | 2026-11-26 | Heavy infantry, second version: full bronze armor with patina, closed helmet, pauldrons, plate skirt, tower shield; red only on the kilt and shield (archer sheet attached) | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose bottom-left (the bulkiest) | `art/sheets/unit-heavy-red.jpg` → `src/assets/units/heavy-red/` |
| 9 | 2026-11-26 | Village house sheet: house with a gabled thatched roof, plank walls and grey-blue plaster, stone base, red curtain over the door; front, side, back views (village frame attached) | Nano Banana Pro (0 credits) | ×4, 16:9 | Chose top-right (beams and grey-blue plaster, as in the frame) | `art/sheets/building-house.jpg` → `src/assets/buildings/house/` |

Video cost (Animate / Video mode), read on 2026-11-26: Omni 1.2 Flash, 720p, 8 s =
24 credits per video (×4 = 96).

Note: on the PRO plan images with Nano Banana Pro / 2.1 cost 0 credits; credits
only matter for videos. Flow project: "nov 26 - 00:10".

Files for generations 5 and 6: `art/sheets/unit-horse.jpg` → `src/assets/units/horse/` (rig with
separate legs and a "saddle" point); `art/sheets/unit-rider-red.jpg` → `src/assets/units/rider-red/`.
