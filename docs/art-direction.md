# Art Direction — Voxelonia

Living document: every approved visual choice ends up here, so that the Flow images
and the 3D rendering stay consistent.

## The idea in one sentence

A **believable** block diorama: voxel shapes, but the light, materials and colors of a
real landscape. Calm, wide, with air and depth. Not toy-like, not cartoon.

## Approved reference frame

![Style frame](../src/assets/concept/01-style-frame-valley-village.jpg)

`src/assets/concept/01-style-frame-valley-village.jpg`: it must be attached as a reference to every
new generation in Flow and is the target of the 3D rendering. What to reproduce:

- terrain in **one-voxel steps** that follow the contour lines (soft hills made of stairs);
- a wide, calm river with reflections and stepped banks;
- pale thatched roofs, wooden walls and blue-grey plaster, a palisade of pointed stakes;
- dark ploughed fields in plots, packed-earth paths;
- very dense blocky firs on the ridges, distant mountains fading into the haze;
- low, warm light from behind (backlight), pale sky, long soft shadows;
- small but readable inhabitants, a red banner as the only saturated accent.

### Approved combat frame

![Battle](../src/assets/concept/02-battle-clash.jpg)

`src/assets/concept/02-battle-clash.jpg`: target for the animated combat. To reproduce:
a tight line of spearmen with round shields, an enemy charge breaking against the line,
**voxel shards** exploding on impact, arrows in flight in an arc from the archers on the
highest step, banners in the tribe's color, no blood.

> Frames 01 and 02 are **general directions**, not game assets. Every character,
> building and object is then regenerated individually (see "Asset pipeline").

## Asset pipeline (one PNG for each thing)

Every element of the game has its own dedicated PNG, generated and approved one by one.
If one doesn't turn out well, only that one is regenerated.

1. **Generation in Flow**, always with frame 01 attached as a style reference:
   - units and characters: a sheet with **front, side and back** views side by side,
     orthographic, same scale, solid uniform background;
   - buildings: front + side view (+ isometric as a check), solid background;
   - icons, portraits, interface elements: single object or grid, solid background.
2. **Cutout**: the chosen sheet is saved in `art/sheets/`, then
   `python tools/sheet_to_png.py <sheet> <folder> <comma,separated,names>` removes the
   green and saves a transparent PNG for each part, from left to right
   (e.g. `src/assets/units/spearman-red/front.png`). Discarded attempts go in `art/raw/`
   (not versioned).
3. **Use in the game**:
   - interface (icons, portraits, frames): the PNG is used as is;
   - units and buildings: the PNG is the **blueprint** of the 3D model. The voxel model
     (silhouette + colors) is derived from the front and side views, then animated in code
     (walking, striking, blocking, a death that crumbles into voxels).
     Command: `python tools/png_to_voxels.py art/sheets/<unit>.rig.json`. The `.rig.json` file
     says where the head, torso, arms and legs are in the grid of the front view and
     produces `model.json` next to the PNGs. The tribe color (the strong reds of sash and
     shield) is replaced automatically, so a single sheet is enough for all tribes.
   - testing: `npm run dev` and open http://localhost:3000/lab.html (lab with terrain,
     light, an animation showcase and a test battle).
4. **Registry**: every asset has a row in `docs/flow-prompts.md` with prompt, outcome and file.

Why 3D and not animated 2D images: with voxel models a unit moves in every
direction, animates and changes tribe color without generating dozens of images for each
pose and direction, which with AI would never stay consistent with each other.

## Visual pillars

1. **Small voxels, big world.** Units are made of many small cubes (about 6×4×18, 1.8 m tall),
   not 3 blocks. The terrain has real elevation changes: hills, cliffs, valleys, rivers.
2. **Realistic light.** Low warm sun, soft shadows, ambient occlusion in the
   corners, atmospheric fog in the distance, day/night cycle.
3. **Matte materials.** Wood, stone, earth, cloth: no glossy plastic.
   Slight color variations from one cube to the next.
4. **Natural, muted palette.** Saturated colors are reserved for what matters:
   tribe banners, selection, danger.
5. **Strategic readability.** Even from afar you can tell who is who: clear
   silhouettes and tribe color on banners and shields.

## Base palette

| Role | Color | Notes |
|---|---|---|
| Grass | `#6B7F3A` → `#8A9A4B` | olive green, never acid green |
| Earth | `#7A5C3E` | roads and ploughed fields |
| Stone | `#8C8A82` | warm grey |
| Wood | `#6E4A2E` | |
| Shallow / deep water | `#4F7F86` / `#24485A` | |
| Snow | `#E8ECEF` | slightly bluish |
| Sunlight | `#FFE3B8` | |
| Shadows | `#2E3A4A` | cool bluish shadows |

Tribe colors (banners, shields, main roofs): brick red `#A63D2F`,
cornflower blue `#3E5C9A`, ochre `#C08A2E`, forest green `#2F6B4F`,
plum purple `#6A3E6E`, bone white `#D8CFC0`.

## Eras

The look above is the **Bronze Age** reading of the world (frame 01 is a Bronze Age
village). The other five eras are variations of the same diorama, not new styles: same
voxel scale (villagers about 6×4×18), same one-voxel terrain steps, same low warm
backlight, same matte materials. What changes is what people build with, what they wear
and how much they have altered the land. Order: Stone → Bronze → Iron/Classical →
Medieval → Industrial → Modern.

Rules valid for every era:

- **No new hues.** An era palette is made by mixing and lightening/darkening the base
  palette (Grass, Earth, Stone, Wood, Water, Snow, Sunlight, Shadows). Saturation stays
  low; tribe colors remain the only saturated accent, whatever the technology.
- Technology shows up first as **shape and density** (straight lines, bigger spans, more
  cubes per object, more roads) and only then as color.
- Metal, glass and lamps may have a faint sheen at most. No mirror finish, no neon.
- Night light is always **warm** (the Sunlight `#FFE3B8` family) and made of small points
  or pools; shadows stay cool (`#2E3A4A`). Even the Modern Age has no cold white glare.
- Keep the same river, hill and ridge layout across eras, so one map can be shown in six
  eras (era illustrations, loading screens). A village may contain worn, weathered
  buildings of the previous era next to the new ones.
- Smoke is always a few thin columns of voxel puffs, never a black wall.

### 1. Stone Age

- **Materials and shapes:** earth, branches, hides, reeds, bundled-grass thatch; rough
  field stones, flint, bone. Round or oval huts with domed or conical roofs on a pole
  frame (stepped cones in voxels). No straight walls, no plaster, no palisade. Low
  overall: nothing is taller than the chief's hut.
- **Villagers:** hide wraps and furs tied at waist and shoulder, bare arms and legs, hair
  loose or in a knot. Digging stick, flint-edged hand axe, stone club, woven basket,
  sling, bone knife. Nothing metal.
- **Palette:** the most muted of all: Earth, Wood, Grass, with Stone grey only on tools.
  Hides are Earth lightened toward Sunlight. Tribe color only in one small dyed band,
  feather or hide strip.
- **Signature buildings:** round hut, storage pit/stockpile, gatherers' camp, chief's
  hut, central fire pit, drying rack, flint-knapping spot. No automation: muscle only.
- **Landscape:** wilderness dominates (dense firs, berry thickets, animals). No fields,
  only clearings. Paths are trampled-earth tracks that appear where people walk. Thin
  smoke from roof holes. Night: only fire pits and hearths, small orange pools in a
  very dark blue scene.

### 2. Bronze Age (frame 01 and the house sheet are the reference)

- **Materials and shapes:** thatch, timber, wattle and blue-grey plaster, stone footings,
  palisade of pointed stakes. Rectangular huts and longhouses with gabled roofs, clay
  jars, bronze fittings.
- **Villagers:** wool and linen tunics, leather belts, simple cloaks. Bronze axe, sickle,
  bronze-tipped spear, round shield, carrying yoke, clay jar.
- **Palette:** the base palette as it stands. New tones: bronze with a green patina (Stone
  grey nudged toward shallow water) and plaster (Shadows mixed with Water, very pale).
- **Signature buildings:** house, granary on stilts, pottery kiln, bronze smithy (small
  open furnace), palisade gate, watchtower. No automation yet, but the first shared work
  animals: oxen pulling a plough or cart.
- **Landscape:** dark ploughed plots with ridges, packed-earth paths from huts to fields
  and river, palisade ring around the village, smoke from kiln and smithy. Night:
  hearths glowing through doors, a few torches on the palisade.

### 3. Iron / Classical Age

- **Materials and shapes:** cut stone blocks, terracotta tiles, lime plaster, iron fittings.
  Regular, symmetrical, straight-lined buildings with low-pitched tile roofs; columns and
  porticos only on civic buildings; stone walls with square towers; arched aqueducts. The
  diorama becomes visibly more orderly.
- **Villagers:** knee-length tunics, shoulder-pinned cloaks for elders, sandals, caps.
  Iron plough, hoe, pickaxe, hammer, chisel, mason's tools. Soldiers: iron helmet,
  rectangular shield with tribe color.
- **Palette:** Stone becomes the main material beside Wood. Limestone is Stone lightened
  toward Sunlight; terracotta is Earth lightened and warmed; iron is Shadows, dulled.
  Tribe color goes on the roof of the main building, on banners and shields.
- **Signature buildings:** quarry with a treadwheel crane, warehouse, town hall/forum,
  aqueduct, bloomery (ironworks), stone bridge. First machine help, still driven by
  people or animals: treadwheel crane, donkey mill, irrigation channels.
- **Landscape:** terraced fields with straight rows, olive and vine rows, paved roads
  with milestones, a stone bridge over the river, walls around towns. Smoke from kilns
  and bloomery. Night: oil lamps and braziers in rows along the main road.

### 4. Medieval Age

- **Materials and shapes:** half-timbered walls (dark beams, pale plaster), stone keep and
  curtain wall, slate, shingle or thatch roofs, steeper gables. Vertical shapes: towers,
  a church spire, tall narrow houses packed close together. Wood and stone in equal parts.
- **Villagers:** layered wool tunics with hoods, belts, aprons, boots. Iron scythe, flail,
  sickle, handsaw, wheelbarrow, hand cart. Guards: mail and kettle helmet, surcoat in
  tribe color.
- **Palette:** the woodiest era: wood and moss green dominate. Slate is Stone darkened
  with Shadows; plaster is Snow mixed with Stone; harvest straw is Sunlight mixed with
  Earth. Tribe color on banners, surcoats, tents.
- **Signature buildings:** **watermill** (wheel on the river, stepped weir, mill pond),
  **windmill** (post mill on a ridge, four sails), keep, chapel, market square,
  blacksmith, tavern, granary. **First automation:** wheels and sails turn on their own,
  so once loaded the mill grinds grain (or saws logs) without a villager working it.
- **Landscape:** open fields in long strips of alternating tone (ploughed, green, fallow),
  hedgerows, rutted dirt roads, wooden bridges, windmills on the ridges, a castle on the
  highest step. Chimney smoke. Night: lanterns, candle-lit windows, wall torches, the
  smithy glow.

### 5. Industrial Age

- **Materials and shapes:** fired brick, cast iron, riveted steel, soot-darkened stone,
  glass skylights. Big boxy halls with sawtooth roofs, tall chimneys, iron bridges,
  railway. Rows of identical windows (grids of cubes), long straight lines.
- **Villagers:** long coats, waistcoats, flat caps, leather aprons, heavy boots, goggles.
  Shovel, pickaxe, wrench, coal barrow, miner's lamp. Tribe color on armband, sash or cap.
- **Palette:** dirtier but never black. Soot grey (Stone mixed with Shadows), brick (Earth
  warmed and darkened), pale steam (Snow). Haze takes over the distance. Clean tribe
  banners stand out against the soot, which helps readability.
- **Signature buildings:** **steam** engine house, factory with chimney, coal mine with
  headframe, foundry, railway station, water tower, and **conveyor belts** (wood and iron,
  steam-driven) linking mine → foundry → workshop. This is the big automation step:
  the first chains that move goods with no one carrying them.
- **Landscape:** brick works along the river, canals, rails on iron bridges, fields
  shrinking around the town, thicker (still stylized) smoke leaning with the wind. Night:
  gas lamps in warm pools along the streets, red-orange only at furnace mouths, lit
  windows in factory rows.

### 6. Modern Age

- **Materials and shapes:** concrete, steel frames, glass curtain walls, corrugated sheet,
  asphalt. Flat roofs, clean modular boxes, silos, pylons, wind turbines. Repeated
  shapes, large spans, very little ornament.
- **Villagers:** work overalls, gloves, hard hats and vests in tribe color (the only
  accent), radios. Wrench, power tool, forklift, tablet.
- **Palette:** the palest and coolest-looking era, still inside the base palette: concrete
  is Stone lightened, glass is shallow Water, lane markings are Snow. Greens stay olive.
  Tribe color on hard hats, vests, roof panels, vehicles.
- **Signature buildings:** automated factory with robot arms and conveyor lines, power
  plant, transformer and **electricity** grid on pylons, wind and solar farms, silos,
  automated warehouse, radio mast. Full automation chain: generators → pylon grid →
  machines → conveyors.
- **Landscape:** large geometric fields with stepped irrigation circles, asphalt roads
  with lane markings, power lines crossing the hills, turbines on the ridges, thin white
  vapor from cooling towers (not black smoke). Night: the brightest of all, but made of
  many tiny warm points (street lamps, factory windows), with no glow beyond a soft halo.

## Stone Age asset list for Flow

First batch, in this order. All sheets use the pipeline above (frame 01 attached,
`#00B140` background, no green on the assets themselves). Templates are in
`docs/flow-prompts.md` ("Prompt templates by asset type"). Remember: ask for confirmation
before a series of generations, and log each one in the registry.

| # | Asset | Must show | Views | Template | Folder |
|---|---|---|---|---|---|
| 1 | Villager, male | hide wrap, hand axe, basket, digging stick | front, side, back + tools | A | `src/assets/units/villager-male/` |
| 2 | Villager, female | hide dress, woven basket, digging stick, sling bag | front, side, back + tools | A | `src/assets/units/villager-female/` |
| 3 | Round hut | pole frame, thatch/hide dome, low door | front, side, back, iso | B | `src/assets/buildings/hut-stone/` |
| 4 | Storage pit / stockpile | earth pit with a woven cover, stacked logs and stones | top, front, iso | C | `src/assets/buildings/stockpile-stone/` |
| 5 | Gatherers' camp | lean-to, drying rack, fire pit, baskets | front, side, iso | D | `src/assets/buildings/camp-gatherers/` |
| 6 | Chief's hut | larger hut, antler/skull totem, tribe-color hide banner | front, side, back, iso | B | `src/assets/buildings/hut-chief/` |

Notes:

- Villagers 1 and 2 share the same body scale and proportions (about 6×4×18, 1.8 m tall), so they can
  share one rig; the second sheet attaches the first as a reference.
- Hut 3 is the base for chief's hut 6 (attach it, ask for "larger, more important").
- Frame 01 is Bronze Age: for the Stone Age the prompt must **subtract** (no plaster, no
  palisade, no straight walls), as written in the era block above.

### Nature and terrain

Every visual element comes from Flow, nature and map included: no tree, rock or ground
color is invented in code. Same pipeline and same style frame. These are era-independent
(templates E–G in `docs/flow-prompts.md`).

| # | Asset | Must show | Views | Template | Folder |
|---|---|---|---|---|---|
| 7 | Fir trees | 3 sizes (young, medium, tall ridge fir), dense blocky layered foliage | front + side, each size | E | `src/assets/nature/fir/` |
| 8 | Broadleaf tree | 2 variants (round crown, wide spreading crown), olive foliage | front + side, each variant | E | `src/assets/nature/broadleaf/` |
| 9 | Rocks / boulders | 2–3 variants, mossy on top, stepped faces | front + side + top | F | `src/assets/nature/rocks/` |
| 10 | Berry bush | low bush with small dark berries | front + side | E | `src/assets/nature/berry-bush/` |
| 11 | Stone outcrop | large layered rock mass, one-voxel steps like the terrain | front, side, iso | F | `src/assets/nature/outcrop/` |
| 12 | Terrain material swatches | grass, dry grass, packed earth, ploughed earth, step-side earth, sand/gravel bank, riverbed, shallow water, deep water | one flat square each | G | `src/assets/terrain/swatches/` |

Notes:

- Items 7–11 are cut out like the others (`#00B140`). Foliage must stay **olive** (the
  Grass range `#6B7F3A` → `#8A9A4B`), never bright green: the cutout script keys by color
  distance, so olive is kept and acid green would be eaten.
- Item 12 is **not** cut out and **not** a texture: it is a palette sample. We read the
  average color and the per-voxel variation of each square to tune the terrain colors in
  the 3D rendering. It uses a neutral dark grey background instead of green (grass and
  riverbed would clash with it).
- Water squares (shallow and deep) are plain surface color with a hint of depth, no
  waves, foam or reflections: those belong to the shader.
- Generate trees, rocks and bush after the first villager and hut, attaching one of them
  and frame 01, so scale stays consistent (a fir must tower over a villager).

## Interface

- Tone: **cartographer / expedition archive**. Dark parchment, leather, burnished brass,
  ink. Elegant and sober, not heavy fantasy.
- The interface takes up little screen: thin bars, panels that open only when needed.
- Text, numbers and layout are built in code (CSS), **never** inside the generated images.
  From Flow we take only: frames and textures, icons, portraits, illustrations, menu backgrounds.
- Fonts: a serif for titles (e.g. *Cormorant Garamond*), a readable sans for data
  (e.g. *Inter*).

## What we generate with Flow and how we use it

| Type | Use in the game | Format |
|---|---|---|
| Concept / key frames | Visual target to reproduce with 3D | 16:9 |
| Unit/building sheets (front and side view) | Reference for building the voxel models in code | 16:9 or 1:1 |
| Icons (resources, technologies, commands) | Directly in the interface | 1:1, grid on solid background |
| Portraits | Unit panel, diplomacy | 1:1 or 3:4 |
| Era illustrations, loading screen | Directly | 16:9 |
| Textures (parchment, leather) | Panel backgrounds | 1:1 |

The images do not become 3D models on their own: the voxel models are built by me in code,
using the sheets as a reference.

## Atmosphere references (mood only, no copying)

Landscape photography at dawn and dusk, museum scale models and dioramas, tilt-shift
miniatures, historical cartography and illustrated atlases.
