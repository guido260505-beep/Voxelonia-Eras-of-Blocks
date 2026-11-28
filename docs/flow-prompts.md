# Prompt library for Google Flow

Log of every prompt used: what it produced, whether it was kept, where the asset ended up.
It exists to avoid regenerating the same thing twice and to keep the style consistent.

## Rules for saving credits

1. **Images:** on the PRO plan they cost 0 credits (Nano Banana Pro and 2.1), so for important
   images you can ask for several variants (×2–×4) and pick one. Download: 1K original
   free, 2K upscaled, 4K only with a higher subscription.
   **Always use Flow's own download** (open the image → ⋮ → Download → **1K original
   size**). Never take the `<img>` shown in the page or a screenshot: those are
   re-compressed previews (e.g. 212 KB instead of 535 KB, different pixels).
   **No dialog (preferred):** with `npm run dev` running, paste `tools/flowCapture.js` into
   the Flow tab (javascript_tool), run `__vox.arm('<file-name>')`, then click Download → 1K.
   The real file lands in `art/downloads/` (git-ignored, never overwritten), byte-identical
   to a normal download; `__vox.results` confirms it. The built-in browser otherwise opens
   a Windows "Save as" dialog that the user must click.
   **Fallback:** after a normal download run `python -I tools/collect_download.py <name>`,
   which moves only that fresh image from Windows Downloads to `art/downloads/`.
   Then copy the chosen one to `art/sheets/`.
   **Cutout order:** `sheet_to_png.py` names parts by their left edge, so stacked or
   overlapping parts can swap names: always look at the PNGs and rename if needed.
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

## Prompt templates by asset type

Fill the `[SLOTS]`, paste the style block, attach frame 01 (plus the sheet of a sibling
asset when there is one). `[ERA CUES]` = the materials/clothing/palette lines of that era
from `docs/art-direction.md`, section "Eras". Always `flat solid #00B140 background`
for cutouts, with no bright green on the asset (olive foliage is fine); the swatch sheet
G uses a dark charcoal background instead. Stone Age and nature examples are listed in
the art direction doc.

### A — Villager / unit sheet (front, side, back + tools)

> Character turnaround sheet for a voxel game villager, 16:9, flat solid #00B140
> background. A [ERA] [male/female] villager built from small cubic voxels (about 8 voxels
> wide, 16 tall), [CLOTHING], holding [MAIN TOOL]. Tribe color only on [ONE SMALL
> ACCENT, e.g. sash or band]. Show front view, side view and back view side by side,
> orthographic, same scale, even lighting, then the separate tools [LIST OF TOOLS] laid
> out on the right. [ERA CUES] [STYLE BLOCK] No text.

### B — Building sheet (front, side, back + isometric check)

> Building sheet for a voxel game, 16:9, flat solid #00B140 background. A [ERA]
> [BUILDING NAME] made of small cubic voxels: [SHAPE AND ROOF], [MATERIALS], [ONE OR TWO
> DISTINCTIVE DETAILS]. Show front view, side view and back view side by side,
> orthographic, same scale, plus one three-quarter isometric view as a check. No
> ground scenery, only a thin base of earth. Tribe color only on [BANNER / CURTAIN /
> ROOF PART]. [ERA CUES] [STYLE BLOCK] No text.

### C — Storage / stockpile (small structure or heap, with a top view)

> Prop sheet for a voxel game, 1:1, flat solid #00B140 background. A [ERA] [STORAGE
> TYPE, e.g. earth pit with a woven cover and a heap of logs and stones] made of small
> cubic voxels, shown empty-ish but readable from far away, so that the filled and the
> nearly empty state can be told apart. Show top view, front view and one isometric view
> side by side, same scale, plus [N] separate resource heaps (e.g. logs, stones, berries
> in baskets) for the "filling up" states. [ERA CUES] [STYLE BLOCK] No text.

### D — Camp / work site (several small parts forming one place)

> Site sheet for a voxel game, 16:9, flat solid #00B140 background. A [ERA] [SITE NAME,
> e.g. gatherers' camp] made of small cubic voxels, a compact cluster of [LIST OF 3–5
> PARTS, e.g. lean-to shelter, drying rack, fire pit, woven baskets] on a small
> irregular patch of trampled earth, no more than [N]×[N] tiles. Show front view, side
> view and a three-quarter isometric view, then each part separately below so it can be
> placed in the game on its own. No villagers, no scenery. Tribe color only on [ONE
> DETAIL]. [ERA CUES] [STYLE BLOCK] No text.

### E — Vegetation sheet (trees and bushes: several sizes or variants)

> Nature asset sheet for a voxel game, 16:9, flat solid #00B140 background. [N]
> [SIZES / VARIANTS] of a [PLANT, e.g. fir tree / broadleaf tree / berry bush] made of
> small cubic voxels: [FOLIAGE SHAPE, e.g. dense layered blocky tiers], [TRUNK AND
> BARK], olive and muted greens only with subtle per-voxel variation, a few darker
> clumps for depth. Show each one in front view and side view, orthographic, evenly
> spaced, drawn to the same scale so the size differences are readable, thin base of
> earth. No seasonal colors, no flowers unless stated. [STYLE BLOCK] No text.

### F — Rock sheet (boulders and outcrops)

> Nature asset sheet for a voxel game, 16:9, flat solid #00B140 background. [N]
> [VARIANTS, e.g. boulders / one large stone outcrop] made of small cubic voxels:
> warm grey stone, [FACES, e.g. stepped faces and chipped edges], a little moss on the
> top and in the cracks, subtle per-voxel variation, strata visible on the side. Show
> each in front view, side view and top view (the outcrop also in three-quarter
> isometric), orthographic, same scale, evenly spaced, thin base of earth. [STYLE
> BLOCK] No text.

### G — Terrain material swatch sheet (palette sample, not a texture)

> Material reference sheet for a voxel game, 16:9, flat dark charcoal background. A
> neat grid of [N] equal flat squares, seen straight from above, orthographic and
> evenly lit, separated by thin gaps. Each square is a patch of small cubic voxels with
> subtle per-voxel color variation: [LIST, e.g. grass, dry grass, packed earth, ploughed
> earth, step-side earth, sand and gravel bank, riverbed, shallow water, deep water].
> Matte natural colors only, no shadows across squares, no scenery, no objects, no
> waves or foam on the water. [STYLE BLOCK] No text.

## Stone Age batch (milestone 1) — ready to generate

Order matters: the first sheets become the scale reference for the rest. Every prompt ends
with the style block; "attach" = reference images added in Flow. All are ×4 variants,
image mode (0 credits).

**Era cues used below (Stone Age):** "Stone Age: hides, furs, reeds, branches, bundled-grass
thatch, rough field stones, flint and bone, nothing metal, no straight walls, no plaster,
no palisade; the most muted earthy palette, tribe colour only on one small dyed band."

**World**

| # | Asset | Attach | Template | Folder |
|---|---|---|---|---|
| S01 | Villager, male | frame 01 | A | `src/assets/units/villager-male/` |
| S02 | Round hut | frame 01, S01 | B | `src/assets/buildings/hut-stone/` |
| S03 | Villager, female | S01 | A | `src/assets/units/villager-female/` |
| S04 | Chief's hut | S02 | B | `src/assets/buildings/hut-chief/` |
| S05 | Stockpile | S02 | C | `src/assets/buildings/stockpile-stone/` |
| S06 | Gatherers' camp | S02 | D | `src/assets/buildings/camp-gatherers/` |
| S07 | Fir trees ×3 sizes | frame 01, S01 | E | `src/assets/nature/fir/` |
| S08 | Broadleaf ×2 | S07 | E | `src/assets/nature/broadleaf/` |
| S09 | Boulders ×3 | frame 01 | F | `src/assets/nature/rocks/` |
| S10 | Berry bush ×2 | S07 | E | `src/assets/nature/berry-bush/` |
| S11 | Stone outcrop | S09 | F | `src/assets/nature/outcrop/` |
| S12 | Terrain swatches | frame 01 | G | `src/assets/terrain/swatches/` |

**Interface** (text and numbers stay in CSS; these become CSS `border-image` 9-slice frames, icons and portraits)

| # | Asset | Attach | Folder |
|---|---|---|---|
| S13 | UI kit: panel, top bar, buttons | frame 01 | `src/assets/ui/kit/` |
| S14 | Resource and status icons 3×3 | S13 | `src/assets/ui/icons/` |
| S15 | Building icons 2×2 | S02, S04, S05, S06 | `src/assets/ui/buildings/` |
| S16 | Villager portraits ×2 | S01, S03 | `src/assets/ui/portraits/` |

### S01 — Villager, male
> Character turnaround sheet for a voxel game villager, 16:9, flat solid #00B140 background.
> A Stone Age male villager built from small cubic voxels (about 8 voxels wide, 16 tall),
> wearing a hide wrap tied at the waist and a fur over one shoulder, bare arms and legs,
> hair in a knot, holding a flint-edged hand axe. Tribe colour only on a thin dyed band
> on the upper arm. Show front view, side view and back view side by side, orthographic,
> same scale, even lighting, arms slightly away from the body, then the separate tools
> laid out on the right: hand axe, woven basket, digging stick. [ERA CUES] [STYLE BLOCK] No text.

### S02 — Round hut
> Building sheet for a voxel game, 16:9, flat solid #00B140 background. A Stone Age round
> hut made of small cubic voxels: a low domed roof of bundled-grass thatch and hides on a
> pole frame (a stepped cone in voxels), a smoke hole at the top, one low door with a hide
> flap, a ring of field stones at the base. About twice as tall as the villager in the
> attached sheet. Show front, side and back views side by side, orthographic, same scale,
> plus one three-quarter isometric view as a check. Only a thin base of earth. Tribe colour
> only on the hide door flap. [ERA CUES] [STYLE BLOCK] No text.

### S03 — Villager, female
> Same character turnaround sheet layout and exactly the same body scale and proportions as
> the attached villager sheet. A Stone Age female villager: hide dress, a sling bag across
> the chest, hair loose, holding a woven basket. Tribe colour only on a dyed hair band.
> Front, side, back, then the tools on the right: woven basket, digging stick, bone knife.
> [ERA CUES] [STYLE BLOCK] No text.

### S04 — Chief's hut
> Same building sheet layout as the attached round hut. A larger, more important Stone Age
> chief's hut: wider oval plan, taller stepped conical thatch roof, an antler-and-skull totem
> pole beside the door, hides stretched on the walls, a hide banner in the tribe colour on a
> pole. Clearly the biggest building of the village, still low. Front, side, back and one
> isometric view. [ERA CUES] [STYLE BLOCK] No text.

### S05 — Stockpile
> Prop sheet for a voxel game, 1:1, flat solid #00B140 background. A Stone Age storage pit
> made of small cubic voxels: a shallow earth pit with a woven reed cover pulled half open,
> beside it a stack of logs and a heap of field stones. Readable from far away. Show top
> view, front view and one isometric view side by side, same scale, plus three separate
> heaps below: logs, stones, berries in baskets (for the "filling up" states). [ERA CUES]
> [STYLE BLOCK] No text.

### S06 — Gatherers' camp
> Site sheet for a voxel game, 16:9, flat solid #00B140 background. A Stone Age gatherers'
> camp made of small cubic voxels: a compact cluster of a branch lean-to shelter, a wooden
> drying rack with hides and herbs, a stone-ringed fire pit and woven baskets, on a small
> patch of trampled earth no more than 2×2 tiles. Front view, side view and a three-quarter
> isometric view, then each part separately below. No villagers, no scenery. Tribe colour
> only on one hide on the rack. [ERA CUES] [STYLE BLOCK] No text.

### S07 — Fir trees
> Nature asset sheet for a voxel game, 16:9, flat solid #00B140 background. Three sizes of
> fir tree made of small cubic voxels (young, medium, tall ridge fir; the tall one about five
> times the height of the attached villager): dense layered blocky tiers of foliage, short
> dark brown trunk with rough bark, olive and muted dark greens only with subtle per-voxel
> variation, a few darker clumps for depth. Each in front view and side view, orthographic,
> evenly spaced, same scale, thin base of earth. No seasonal colours. [STYLE BLOCK] No text.

### S08 — Broadleaf trees
> Same nature sheet layout as the attached firs. Two variants of a broadleaf tree: one with a
> round dense crown, one with a wide spreading crown, brown-grey trunks with a few voxel
> branches, olive foliage with lighter sunlit tops. Front and side view each, same scale as
> the firs. [STYLE BLOCK] No text.

### S09 — Boulders
> Nature asset sheet for a voxel game, 16:9, flat solid #00B140 background. Three boulders
> made of small cubic voxels (small, medium, large; the large one about as tall as a
> villager): warm grey stone, stepped faces and chipped edges, a little olive moss on top and
> in the cracks, subtle per-voxel variation, strata on the sides. Each in front, side and top
> view, orthographic, same scale, evenly spaced, thin base of earth. [STYLE BLOCK] No text.

### S10 — Berry bushes
> Same nature sheet layout as the attached firs. Two variants of a low berry bush: round
> dense dark olive foliage, clusters of small dark red-purple berries, a few voxel stems at
> the base. Knee height of a villager. Front and side view each. [STYLE BLOCK] No text.

### S11 — Stone outcrop
> Same rock sheet layout as the attached boulders. One large layered stone outcrop, a rock mass
> wider than a hut, with one-voxel steps and ledges like the terrain, warm grey strata, moss
> on the ledges, a few loose stones at the foot. Front, side, top and a three-quarter
> isometric view. [STYLE BLOCK] No text.

### S12 — Terrain swatches
> Material reference sheet for a voxel game, 16:9, flat dark charcoal background. A neat
> 3×3 grid of nine equal flat squares, seen straight from above, orthographic and evenly
> lit, separated by thin gaps. Each square is a patch of small cubic voxels with subtle
> per-voxel colour variation: grass, dry grass, packed earth, ploughed earth, step-side
> earth, sand and gravel bank, riverbed, shallow water, deep water. Matte natural colours
> matching the attached frame, no shadows across squares, no objects, no waves or foam.
> [STYLE BLOCK] No text.

### S13 — UI kit
> Game UI asset sheet, 16:9, flat front view on a flat solid #00B140 background. Elegant
> expedition-cartographer style: dark aged parchment and walnut panels, worn leather edges,
> burnished brass corner fittings, thin ink border lines. Include, evenly spaced and fully
> separated: one large empty square panel, one long thin horizontal top bar, three empty
> rectangular buttons (normal, hover with a warm brass glow, pressed and darker), one small
> square slot frame for an icon, one thin horizontal divider. Borders even on every side so
> they can be stretched. All empty: no text, no icons, no symbols. [STYLE BLOCK]

### S14 — Resource and status icons
> Game UI icon sheet, 1:1, a 3×3 grid of nine icons evenly spaced on a flat solid #00B140
> background, painted icon style with soft lighting and a subtle dark ink outline, consistent
> scale, matching the attached UI kit: stacked wood logs, rough grey stone block, woven
> basket of berries, a villager's head in profile (population), a small round hut (housing),
> a flint hand axe (Stone Age), an hourglass (speed), a rolled scroll with a wax seal (save),
> an open scroll (load). No text.

### S15 — Building icons
> Game UI icon sheet, 1:1, a 2×2 grid of four icons evenly spaced on a flat solid #00B140
> background, three-quarter isometric miniatures of the attached buildings, painted icon
> style with soft lighting and a subtle dark ink outline: round hut, chief's hut, storage pit
> with logs and stones, gatherers' camp. Same scale and framing for all four. No text.

### S16 — Villager portraits
> Two square character portraits for a game interface, 1:1 each side by side on a flat solid
> #00B140 background: the attached Stone Age male and female villagers, head and shoulders,
> three-quarter view, painted in the stylized-realism voxel style, warm low light from the
> side, inside a thin worn brass oval frame. Calm, dignified expressions. No text.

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
| 10 | 2026-11-28 | S01 Villager, male (frame 01 attached) | Nano Banana Pro (0 credits) | x4, 16:9 | Chose the 2nd (top-right): arms slightly away from the body, tools stacked vertically and well separated (chosen by the user) | `art/sheets/unit-villager-male.jpg` (1376x768) -> `src/assets/units/villager-male/` (front, side, back, axe, basket, stick). Download: Flow button (1K original) |
| 11 | 2026-11-28 | S02 Round hut (frame 01 + S01 sheet attached; "village image is a style reference only") | Nano Banana Pro (0 credits) | x4, 16:9 | Chose the 2nd: dome roof straight on a field-stone ring (no straight walls), door with red flap, clean 3 views + iso, no green on the asset | `art/sheets/building-hut-stone.jpg` -> `src/assets/buildings/hut-stone/` (front, side, back, iso). Download: Flow button. Note: very wide and low, probably less than twice a villager's height |
| 12 | 2026-11-28 | S03 Villager, female (S01 sheet attached) | Nano Banana Pro (0 credits) | x4, 16:9 | Chose the 3rd: arms away, basket in hand, red hair band, tools exactly basket/stick/knife on flat #00B140 (the 1st variant had a teal background) | `art/sheets/unit-villager-female.jpg` -> `src/assets/units/villager-female/` (front, side, back, basket, stick, knife). Download: Flow button |
| 13 | 2026-11-28 | S04 Chief's hut (frame 01 + S02 hut attached; "clearly different from the round hut") | Nano Banana Pro (0 credits) | x4, 16:9 | Chose the 4th: tall conical roof, antler-skull totem, tribe-colour banner, exactly 3 views + iso, clearly different from the round hut | `art/sheets/building-hut-chief.jpg` -> `src/assets/buildings/hut-chief/` (front, side, back, iso). Download: Flow button, 1K original (535 KB); replaces a first copy taken from the page preview |

Video cost (Animate / Video mode), read on 2026-11-26: Omni 1.2 Flash, 720p, 8 s =
24 credits per video (×4 = 96).

Note: on the PRO plan images with Nano Banana Pro / 2.1 cost 0 credits; credits
only matter for videos. Flow project: "nov 26 - 00:10".

Files for generations 5 and 6: `art/sheets/unit-horse.jpg` → `src/assets/units/horse/` (rig with
separate legs and a "saddle" point); `art/sheets/unit-rider-red.jpg` → `src/assets/units/rider-red/`.
