# Art Bible: Voxelonia: Eras of Blocks

> **Status**: Draft
> **Owned By**: art-director
> **Last Updated**: 2026-11-28
> **Art Director Sign-Off (AD-ART-BIBLE)**: SKIPPED 2026-11-28 — lean mode

`/art-bible` writes these nine sections in this order and replaces each
section's `[To be designed]` line as that section is approved. A section still
holding its placeholder is incomplete; a later run fills only those.

## 1. Visual Identity Statement

**Visual rule:**

> A real landscape built from one size of cube: nature stays quiet so that people,
> their goods and their danger can be read at a glance.

Pillars referred to below are the five visual pillars in `docs/art-direction.md`:
1 small voxels, big world · 2 realistic light · 3 matte materials ·
4 natural muted palette · 5 strategic readability.

### Principle 1 — One grain, real light (pillars 1, 2, 3)

Everything, from a villager to a factory, is built from the same 10 cm cube. A thing
looks big because it uses more cubes, never because its cubes are bigger. Light and
matte materials do the rest of the realism.

*Test: when scale or level of detail is unclear, add or remove cubes of the standard
size. Never make the cube bigger or smaller, and never fake detail with a texture.*

### Principle 2 — Quiet ground, loud intent (pillar 4)

Land, vegetation and materials stay in the muted base palette. Saturated colour
belongs only to tribe, selection and danger.

*Test: when you cannot tell whether something deserves a strong colour, ask whether
the player would act on it. If not, it stays muted.*

### Principle 3 — Flow is read by shape and motion, not by paint (pillars 5, 4)

Belts, carts and machines are legible from the strategy camera through silhouette,
rhythm (goods spaced along a belt), direction of movement and brightness against the
ground. This follows the era rule "technology shows up first as shape and density".

*Test: when a logistics element is hard to read, fix its shape, spacing, motion and
brightness against the ground first. If that is not enough, use a selection or
overlay colour shown only when the player asks for it. Never add a permanent
saturated hue to the world.*

### Resolved tension: logistics readability vs. a muted diorama

A Factorio-like game stays readable with dense, high-contrast, colour-coded
machinery. Here that would break pillar 4 and the era rule "no new hues, no neon".
The statement resolves it in three layers: **shape in the world** (distinct
silhouettes, goods physically on the belt), **motion and brightness**, and **colour
only on demand** (selection highlight or a logistics overlay the player turns on).
The world itself stays a diorama; colour-coding is an interface layer. If shape
alone fails at Industrial density, that is a trade-off between UX and pillar 4 for
the creative director to decide. It is never quietly allowed into the art.

### Open items raised while drafting

- ~~Pillar 1 and the Eras section of `docs/art-direction.md` said villagers are
  "about 8×8×16" cubes.~~ Fixed 2026-11-29: they now say about 6×4×18 cubes, 1.8 m
  tall (the built standard, Section 8).
- The first Godot models drift from the approved style frame 01 (bright yellow
  thatch, flat lime ground, saturated yellow helmet and shield). Principle 2 asks
  to tone them down; tracked for the correction pass after this bible.

## 2. Mood & Atmosphere

The game has five visual states. There is no victory or defeat screen, because the
brief defines none; this is deliberate. The states are told apart by **light first,
then colour temperature, then contrast**. The world changes mood through light,
never by adding saturation (Principle 2, pillar 2).

### Calm day: work and exploration (the default state)

- **Emotional target:** unhurried stewardship. The player looks over a living valley
  and feels there is time.
- **Lighting:** late morning to afternoon; low warm backlight in the `#FFE3B8`
  family (about 5500–4500 K in feel), cool shadows `#2E3A4A`, pale hazy sky, long
  soft shadows. Medium-low contrast, a wide tonal range softened by distance fog.
- **Adjectives:** patient, airy, pastoral, hazy.
- **Energy:** low. Villagers walking, a few thin smoke columns, river glints.
- **Carrying element:** layered atmospheric depth (ridges fading into haze, as in
  style frame 01) and a single red banner as the only saturated note.

### Dusk and night

- **Emotional target:** shelter and intimacy. The village is a small warm island and
  the wild outside is unknown.
- **Lighting:** dusk runs from amber to rose-grey with the sun nearly horizontal.
  Night is a deep desaturated blue-slate built from `#2E3A4A` and deep water
  `#24485A`. All night light is warm, small and local (doorways, hearths, torches,
  pools in the `#FFE3B8` family). No cold white glare, even in the Modern Age.
  High contrast, but local: bright points on dark ground.
- **Adjectives:** hushed, enclosed, glowing, watchful.
- **Energy:** very low, slower animation.
- **Carrying element:** a lit doorway or hearth pool on dark ground. Their size and
  count show how big the settlement is and, in later eras, how far automation has
  reached.

### Hostile approach and combat

- **Emotional target:** tension turning to controlled urgency. The rival is a threat
  to the village and the player should feel it, but the pace stays strategic, never
  twitchy.
- **Lighting:** the same sun, but a tighter, lower, harder-edged key (lower sun
  angle, shorter fog distance, slightly cooler ambient), so the scene goes from soft
  to crisp. Medium-high contrast. Warm light stays, so combat does not look like a
  different game.
- **Adjectives:** taut, tense, brittle, stark.
- **Energy:** high but readable. Fast movement, arrows in arcs, units clashing.
- **Carrying elements:** voxel shards on impact (no blood) in the colours of the hit
  object, rival banners in their tribe colour, and the danger overlay (Section 4)
  at the point of threat.

### Era transition and automation milestones

- **Emotional target:** quiet pride and a sense of progress. A small, earned moment,
  not a celebration screen.
- **Lighting:** a slow warm lift, as if a cloud has cleared, with a brief
  golden-hour wash on the changed settlement. Contrast eases down, then settles. The
  map layout stays the same so the player can compare eras.
- **Adjectives:** warm, expansive, earned, steady.
- **Energy:** medium-low, rising briefly.
- **Carrying element:** the first new shape arriving (a bigger span, a straighter
  line, more cubes) in the sunlit foreground, with the previous era's weathered
  buildings beside it. Technology appears as shape first, never as a new hue.

### Menus and era illustrations

- **Emotional target:** reverent, like opening an atlas or an expedition journal.
  Calm and contemplative.
- **Lighting:** a stylised, fixed golden-hour version of the world, slightly higher
  contrast than gameplay for legibility, framed by dark parchment, leather and brass
  (the interface tone in `docs/art-direction.md`). The same river and ridge layout in
  every era, so the six era illustrations read as one place.
- **Adjectives:** archival, composed, warm, quiet.
- **Energy:** still, with only slow ambient movement (drifting smoke, water).
- **Carrying element:** the cartographer frame itself: parchment texture, brass
  corners, ink linework around a world view.

### Distinction rule

Day is soft and warm with long shadows. Night is dark with small warm points. Combat
is crisp and tense. Transition is a golden lift. Menus are framed, still and
archival. A screenshot of any state must be identifiable from light alone, even in
greyscale.

## 3. Shape Language

### Silhouette philosophy

At the strategy camera (about 32° pitch, FOV 24°) a unit is about 45 px tall. At that
size the eye reads only three things: overall proportion, one oversized shape and one
colour accent. So every unit archetype carries **exactly one exaggerated feature**
that survives at 45 px, and everything else stays plain. Detail below that (faces,
trim) is not an identification tool, in line with Principle 1 ("add or remove cubes,
never fake detail"). This serves pillar 5 and the visual rule's "people … can be read
at a glance".

### Unit archetypes

All are 18 cubes tall. The distinguishing trait is a **shape, never a hue**.

| Archetype | Distinguishing silhouette |
|---|---|
| Villager | No weapon, no tall item; compact rounded outline with a tool or bundle on the back or shoulder that follows the job. The gentlest silhouette, the baseline for the others. |
| Spearman | A long vertical line above the head (spear) plus a round shield. The tallest, thinnest thing in a group. |
| Archer | A bow arc held out to one side, no shield. An open, asymmetric outline. |
| Heavy infantry | The widest unit: flat-topped helmet and a large rectangular shield, so the outline is a block. |
| Cavalry | A wide horizontal horse body with a rider on top: the only unit wider than tall. Horse and rider read as a pair. |

**Ally vs enemy:** the shape is the same for the same job, so the player learns each
archetype once. An enemy is identified by **tribe colour on banner, shield and sash
and by a banner pattern** (Section 4), never by a different or more menacing
silhouette. Rivals are hostile, not monsters.

### Environment geometry

- **Terrain:** one-voxel steps that follow the contour lines, giving soft stair-stepped
  hills. No smooth ramps; no vertical drop of more than a few cubes without steps.
  This is the signature of Principle 1 and of style frame 01.
- **Buildings by era:** Stone is rounded, organic and low (domes, piles). Bronze adds
  pitched thatch, timber frames and palisades. Iron/Classical and Medieval get larger
  spans and straighter lines. Industrial is straight, repeating geometry (belts,
  chimneys); Modern has larger flat spans and denser cube counts. This is the era rule
  "technology shows up first as shape and density".
- **Logistics:** goods are physically placed on carts and belts at regular spacing, so
  rhythm shows the flow (Principle 3).

### UI shape grammar

Cartographer / expedition-archive tone (`docs/art-direction.md`). Frames use thin
straight rules with small brass corner pieces. Panels are slightly rounded rectangles
with rivet or stitch details at the corners, never bubbly. Icons are simple line or
stamp-like glyphs, closer to map symbols than to cartoon icons. UI geometry is flatter
and more rectilinear than the world, so interface and world are never confused. Text
and layout are built in CSS, not in images.

### Hero vs supporting shapes

- **Hero (draws the eye):** people, their goods and their danger. Units and banners,
  vertical lines above the ground plane, carts and belts in motion, the building the
  player is currently focused on.
- **Supporting (recedes):** terrain, forests, rocks and water: repetitive, low-contrast
  and horizontal. A forest is a dense mass, not a collection of distinct trees.
- This is the visual rule applied directly: nature stays quiet, so it cannot compete
  for the eye.

## 4. Color System

### Primary palette

Derived from the existing base palette in `docs/art-direction.md`; no new hues.

| Colour | Hex | Meaning in this world |
|---|---|---|
| Olive grass | `#6B7F3A` → `#8A9A4B` | The living ground, the quietest large area. |
| Earth | `#7A5C3E` | Roads, fields, labour: where people have worked the land. |
| Stone | `#8C8A82` | Warm grey; permanence, ruins, building bases. |
| Wood | `#6E4A2E` | Human making; the main structural material. |
| Water | `#4F7F86` shallow, `#24485A` deep | Movement; the river is the map's organising line. |
| Sunlight | `#FFE3B8` | Light, warmth, shelter. The only warm tint on the world and the only night-light colour. |
| Shadow | `#2E3A4A` | Cool counterweight; depth and air. |

Snow `#E8ECEF` and bone `#D8CFC0` are special-case neutrals (snow ground, bone-white
tribe).

### Semantic colour usage

- **Tribe colours** (brick red `#A63D2F`, cornflower `#3E5C9A`, ochre `#C08A2E`,
  forest green `#2F6B4F`, plum `#6A3E6E`, bone `#D8CFC0`) appear only on banners,
  shields, sashes and main roofs. They say "who this belongs to". Red in the world
  means tribe brick red only; it is not a general danger signal.
- **Gold:** ochre is a tribe colour on banners and sashes. A brighter gold is not used
  in the world; it belongs to the interface (brass).
- **Blue:** tribe cornflower, and water. Both are low in saturation and appear in
  different places (shields and banners vs the ground plane).
- **Green:** tribe forest green, darker and bluer than grass; used on cloth only,
  never on terrain.
- **White:** bone tribe, snow, smoke. Neutral.
- **Selection and danger** are the only two non-tribe saturated colours. They appear
  **only as overlays shown on demand, never baked into models**.
  - *Selection:* a ring or outline in warm white `#FFF4D6` with a thin dark edge,
    brighter than any tribe colour. It is sunlight pushed to white, not a new hue.
  - *Danger:* a pulsing orange-red outline with a notched (zig-zag) edge and an icon,
    much brighter and more orange than tribe brick red.
  - They cannot be confused with tribe colours because (a) they are outlines and
    rings, never fills on cloth, (b) they are brighter than any tribe colour, and
    (c) each has its own shape backup (ring vs notched outline plus icon).

### Colour temperature by era and area

- Whole world: warm light, cool shadow, always. This never changes.
- Stone and Bronze are the warmest and earthiest. Iron and Medieval are slightly greyer
  and cooler in stone and metal. Industrial adds grey and brown from smoke and soot,
  mixed from existing neutrals, with warm lamp points. Modern has the lightest, most
  neutral materials but still warm light and no cold white glare.
- Day is warm. Night is cool in the ambient and warm in the points. Combat is slightly
  cooler in the ambient with the same warm sun.
- Village interiors are warmer (wood, thatch, hearth); wilderness and forest are cooler
  and greener; water is the coolest.

### UI palette and where it diverges

Dark parchment, aged leather, burnished brass, ink: warm, dark and low in saturation,
built from the world's earth and wood colours so that the two are related. It diverges
in two ways: (a) the UI is darker and flatter than the world, so it reads as a separate
layer, and (b) the UI owns brass gold and the selection and danger overlay colours.
Tribe colours are never used for interface chrome, only for tribe identity (banners,
diplomacy portraits).

### Colour-blind safety

- **Pairs that fail:** tribe red vs forest green (the classic red-green confusion, and
  these two tribes may sit next to each other on the map); danger orange-red vs tribe
  red; selection vs ochre tribe in some conditions; blue vs plum under some
  deficiencies.
- **Backups:**
  1. a **banner pattern per tribe** (stripe, chevron, cross, border, dots) on banners
     and shields, so the tribe is readable without colour;
  2. a shield shape per tribe if the budget allows;
  3. selection is a ring and danger is an icon with a notched outline, so they differ
     by shape;
  4. HUD and diplomacy panels show the tribe name and its pattern next to the colour
     swatch;
  5. a sound cue for an incoming attack (owned by the audio director).
- A colour-blind preview must be checked with a simulator before sign-off.

### Open items raised while drafting (Sections 2–4)

- **Built models vs this palette:** the spearman's bright yellow straw hat and
  saturated shield, the saturated ochre horse, the bright green heavy infantry with
  red and gold specks and the saturated yellow thatch contradict "quiet ground, loud
  intent". Tracked for the model correction pass.
  *Correction pass done 2026-11-29:* metal is now dark slate (`SHADOW`) on spearman,
  heavy infantry and rider; horse coat is earth brown; archer bowstring is bone; the
  thatch is a mix of dark dry straw, dark olive and grey, with no saturated yellow.
  Every unit now uses only the red tribe colour. Evidence:
  `production/qa/evidence/colorfix4*.png`. Still open: a colour-blind simulator check,
  and whether dark slate steel reads too close to the cornflower tribe.
- **Red + green on one unit:** heavy infantry and cavalry combine green armour with a
  red shield or saddle, the exact colour-blind failure pair, and break "one tribe
  colour per unit".
- **Horse coat = ochre tribe:** horses must move to a brown (earth/wood) coat so they
  are not confused with the ochre tribe.
- **Style frame 02** shows enemies in blue tribe colour with grey-blue faces and
  helmets, which reads as a different unit set. Section 3 keeps enemy shapes equal to
  ally shapes; this is a small, known deviation from the frame.
- Selection and danger colours, the night look and the combat look are **new
  decisions** of this bible; they were not in earlier documents.

## 5. Character Design Direction

### Player archetype

There is **no player avatar**: the player is an unseen guiding hand. The player's
presence in the world is the tribe: its banner, its colour and its people. The
villager (Section 3) is the baseline "face" of the game. A named chief figure is out
of scope until the design asks for one.

### Telling units apart at a glance

1. **Job by shape** (Section 3): one exaggerated silhouette feature per archetype.
2. **Owner by colour and pattern:** each unit carries **exactly one tribe colour**, on
   a part that can be seen from every side (sash, band, shield face, cape or crest).
   At the strategy camera one pixel is about 4 cm, so the tribe accent must be at
   least **3×3 cubes visible from any horizontal direction**, or it disappears.
   The banner and shield also carry the tribe's pattern (Section 4), so the owner
   survives colour blindness.
3. **Ally vs enemy:** the same shape for the same job. An enemy differs only by its
   tribe colour and pattern. No horns, scars, dark palettes or other "evil" cues;
   rivals are hostile neighbours, not monsters.
4. **Never two saturated colours on one unit:** a unit with a red shield and green
   armour breaks rule 2 and the colour-blind rule in Section 4.
5. **Value contrast with the ground:** units are lighter or darker than the olive
   grass (`#6B7F3A`), never the same mid-tone, so a still unit does not melt into the
   terrain.

### Face, pose and expression style

The tone is restrained and believable (the diorama, not a cartoon).

- **Faces:** minimal, built from cubes: two dark eye cubes, a brow row, a jaw shade,
  optional beard or hair mass. No mouths that change shape; no emotion shown by the
  face.
- **Skin and hair:** a small range of muted, natural tones with ±1 shade jitter from
  cube to cube. No saturated hair colours except as a tribe accent.
- **Body language carries the emotion:** the walk has weight (a bob when the legs
  pass, a slight lean forward), arms trail the legs a little instead of swinging in
  lockstep, and a unit at rest breathes. Working poses are simple and readable
  (digging, carrying, striking). A defeated unit crumbles into voxels instead of
  playing a death animation.
- **Held items** (spear, bow, shield, basket) are modelled into the arm that holds
  them and swing less than a free arm; they are never separate floating objects.

### LOD philosophy

There is **no mesh LOD**. The cube is the grain of the world (Principle 1), so a unit
at overview distance is the same model as a unit up close. What survives at distance
is what Section 3 puts there: proportion, one silhouette feature and one colour
accent. Detail below about 2 cubes (faces, trim) is allowed but never relied on to
identify a unit. If performance requires it, the answer is fewer cubes in small
props, decided in Section 8, not a second, different-looking model.

## 6. Environment Design Language

### Architecture and its culture

Buildings follow the real vernacular of each era (`docs/art-direction.md`, Eras), made
with what that people could gather: Stone Age round huts of branches, hides and
bundled grass; Bronze timber frames and pitched thatch; then stone, brick, iron and
concrete as the tribe learns them. **A building says what it is for by its shape**
(a store, a house, a workshop, a mill), and technology shows up first as shape and
density, only then as colour (Section 3). Rule for the Stone Age: nothing is taller
than the chief's hut, and there are no straight walls, plaster or palisades.

**Scale rule:** every building is made of the same 10 cm cube as the units
(Principle 1). It is big because it has more cubes. A building's doors, steps and
roofs are sized from the 18-cube villager (a doorway at least 2.0 m high, 20 cubes).

### Texture philosophy: no textures

There are **no image textures and no PBR maps**. Colour lives in the cube: each cube
takes one of the 128 palette shades (16 base colours × 8 shades), with ±1 shade
jitter from cube to cube so surfaces are not flat. Depth comes from the mesher's
corner ambient occlusion and from the light, not from painted detail. Materials are
matte (roughness about 0.9); metal, glass and lamps have at most a faint sheen.
*Why:* Principle 1 forbids faking detail with a texture; one colour per cube keeps
every asset in one consistent style, is cheap to render on modest hardware and makes
a model fully readable from its cube data.

### Prop density by area

| Area | Density | Rule |
|---|---|---|
| Village core | Dense | Hearth, drying racks, storage, tools: the place looks used. Props leave clear ground on routes so workers and carts stay readable. |
| Settlement edge | Sparse | A few props that show the work done there (woodpile, field). Open ground separates one cluster from another. |
| Wilderness | Mass, not objects | Forest is a dense dark mass, rocks are a few big shapes. No scattered small props; nature stays quiet (Principle 2). |
| Clearings and paths | Very sparse | Trampled-earth tracks and bare ground only, so a path reads as a path. |

Density rises with era inside the settlement; wilderness stays quiet in every era.
Props never fully block a route, and no prop outshines a unit or a good being carried.

### Environmental storytelling without text

There is **no text in the world**. The place tells the story:

- **Paths appear where people walk** and wear into earth tracks.
- **A store shows how full it is** (visible goods on and around it).
- **Smoke columns** (a few thin voxel puffs) show which buildings are working.
- **Lit doorways and hearths at night** show how large and occupied the village is
  (Section 2).
- **Weathered buildings of the previous era** stand beside new ones, showing history.
- **After a fight**, a few voxel shards and a scorched patch of ground remain for a
  while: the cost is visible, with no blood.

### Legibility of characters against environments

Units must read against the ground: the terrain is mid-tone and muted, forests are
darker masses, and units sit lighter or darker than the grass (Section 5). Terrain
detail is kept larger and calmer than unit detail, so the eye separates "land" from
"people" first.

## 7. UI/HUD Visual Direction

### Art view

- **Screen-space HUD over a diegetic world.** The HUD is a flat layer on top of the
  3D view, deliberately flatter and more rectilinear than the world (Section 3).
  Information the world already shows stays in the world (goods on belts, smoke over
  working buildings, lit doorways); numbers and commands live in the HUD.
- **Takes little screen:** thin bars and panels that open only when needed. Tone:
  cartographer / expedition archive: dark parchment, aged leather, burnished brass,
  ink (Section 4, UI palette).
- **Typography:** a serif with personality for titles (for example *Cormorant
  Garamond*) and a readable sans for data (for example *Inter*). Text, numbers and
  layout are built in code, never inside generated images.
- **Icons:** simple line or stamp-like glyphs, closer to map symbols than cartoon
  icons, one stroke weight throughout.
- **UI animation feel:** slow and quiet: panels unfurl or fade in over roughly
  150–250 ms, no bounce, no shake. Motion never competes with the world.
- **Ornament:** thin straight rules and small brass corner pieces.

### UX view (checked against use)

- **Interaction fit:** play is mouse-driven (select, box-select, right-click
  commands) at a slow pace, so the HUD is read between actions rather than under
  twitch pressure. The state where style could hurt is **hostile approach and combat**
  (Section 2): a muted parchment UI must not bury an alert.
- **Readability:** the most important information in each state is the most
  prominent: the selected units and their orders; resource and era requirements in
  calm play; the danger overlay (Section 4) in combat. Alerts use the overlay colour
  and a shape, never the UI's muted palette alone.
- **Accessibility floor:** data text at least **16 px at 1080p** and scalable
  (100 / 125 / 150%); text contrast at least **4.5:1** on dark parchment; nothing
  relies on colour alone (Section 4 backups); no strong flashing; usable by keyboard
  for camera and selection (no gamepad is planned for this PC title).
- **Feedback:** every command shows what happened and why: a move marker on the
  ground, the target highlighted when gathering, a clear "cannot build here" reason.

### Conflicts and how they were decided

1. **Ornamental thin frames vs. readable text and hit targets.** The art view wants
   thin rules and brass corners; the UX view needs bigger text and buttons.
   *Decided (by the project owner):* minimum thresholds win. Data text ≥ 16 px at
   1080p, contrast ≥ 4.5:1, clickable controls ≥ 32 px. Ornaments stay thin but are
   **decoration outside the clickable areas**.
2. **Pulsing danger outline vs. flash sensitivity.** Section 4 proposed a pulsing
   danger outline. *Decided (by the project owner):* the pulse is gentle, **at most
   once per second**, never a sharp flash, and a **reduce-motion option** replaces it
   with a thicker static outline. The notched edge and the icon are always present.

## 8. Asset Standards

### Art view

- **World models are code, not files.** Buildings and units are built at runtime from
  voxel grids by GDScript (`src/buildings/`, `src/units/`, shared library
  in `src/voxel/`). The Flow sheets in `art/sheets/` are the blueprint, not game
  assets. A new building or unit is a new script that reuses the shared blocks.
- **Cube and scale:** one cube is 10 cm everywhere (Principle 1). A villager is 18
  cubes (1.8 m); a doorway is at least 20 cubes (2.0 m). A model made at a coarser
  grid is upscaled by a whole factor (`VoxelGrid.upscaled`), never given bigger cubes.
- **Colour:** only palette indices (16 bases × 8 shades, Section 4), at most ±1 shade
  jitter per cube. No image textures on world models (Section 6).
- **UI and illustration images:** PNG with alpha for icons and portraits (tiers:
  64 and 128 px icons, 256 and 512 px portraits, each with a 2× version for high-DPI);
  large illustrations and menu backgrounds at 1920×1080 or larger in lossless or
  high-quality WebP/JPG. These tiers are starting standards, to be checked against the
  texture-memory budget once one is set.
- **Naming direction:** `[category]_[name]_[variant]_[size].[ext]`, for example
  `ui_icon_wood_line_64.png` or `char_spearman_front_01.png`. The existing sheet
  names in `art/sheets/` (`unit-spearman-red.jpg`, `building-hut-chief.jpg`) are kept
  as they are; the convention applies to new assets.
- **LOD:** none for meshes (Section 5): the cube is the grain.
- **Export:** a Windows desktop build for Steam. UI sources stay lossless.

### Technical view

**Engine:** Godot 4.7.2, Forward+ renderer (`project.godot`).

**Performance budget (provisional, set by the project owner on 2026-11-28):**

| Item | Value |
|---|---|
| Target framerate | 60 fps on the Recommended tier; 30 fps on the Minimum tier (ADR-0017 Hardware Tiers) |
| Reference hardware | Recommended: i5-11400 or Ryzen 5 5600, RTX 3060 or RX 6600 XT, 16 GB. Minimum: i5-7500 or Ryzen 5 1600, GTX 970 or RX 470, 8 GB. The owner laptop (i5-1235U, integrated UHD) is only a stress check below Minimum and is unsupported (ADR-0017 Hardware Tiers) |
| Maximum units in scene | About 1000 (own and enemy together) |
| Triangle ceiling, draw-call ceiling, memory ceiling | **NOT SET.** To be derived by profiling on the Recommended and Minimum tiers (`/perf-profile`), never guessed. |

`project.yaml` and `.claude/docs/technical-preferences.md` hold no `performance.*`
values yet; recording the three rows above there needs the owner's approval.

**Measured on 2026-11-28** (GDScript-built models, one mesh per body part; the hut is a
single mesh):

| Asset | Triangles | Meshes (≈ draw calls) |
|---|---|---|
| Chief's hut (40-cube grid upscaled ×2, about 8 m wide) | 80,928 | 1 |
| Villager | 1,152 | 8 |
| Female villager | 1,680 | 8 |
| Spearman | 1,776 | 8 |
| Archer | 1,768 | 8 |
| Heavy infantry | 2,560 | 8 |
| Horse | 2,812 | 11 |
| Horse with rider | 4,896 | 19 |

No framerate has been measured yet. The seven-unit parade and the hut ran in Forward+
on the development PC's integrated GPU, but that is not a measurement.

**Findings that constrain the art:**

1. **Draw calls per unit.** At 8–19 meshes per unit, 1000 units would mean about
   8,000–19,000 draw calls per frame. The exact limit is not known, but that is
   almost certainly too many for 60 fps on the Recommended tier or 30 fps on the Minimum tier. Per-part meshes
   (needed to animate joints) are therefore a **prototype-only** standard; crowd
   rendering needs about one draw call per unit or shared batches per archetype
   (single skinned mesh per unit, or instanced parts). The ceiling is set by profiling.
2. **Materials are not shared.** `VoxelMesher.build_mesh` creates a new
   `StandardMaterial3D` for every mesh. One cached shared material per vertex-colour
   look would cut material objects and help batching.
3. **Face count.** The mesher emits one face per exposed cube side and does not merge
   neighbouring faces. Merging same-colour faces (greedy meshing) is possible later,
   at the cost of the per-cube shade variation and per-vertex corner occlusion on the
   merged faces.
4. **Material slots:** one per mesh (vertex colour as albedo, matte), by design.
5. **Godot 4.7 importer and format limits:** NOT SOURCEABLE; not covered by
   `docs/engine-reference/godot/VERSION.md`. Marked unverified until a story needs a
   file import.

### Conflicts and how they were decided

1. **Per-part meshes (animation) vs. draw calls with about 1000 units.** The ideal
   standard is one mesh per body part on a pivot (current). The constrained standard
   is about one draw call per unit. *Decided (by the project owner):* set a
   provisional budget now (table above). It implies the constrained standard for crowds,
   so the per-part standard is for the prototype and small scenes only. The migration
   is planned when the first crowd story is written.
2. **Cube size everywhere (80,928-triangle hut) vs. triangle cost.** The ideal standard
   is 10 cm cubes on every building. The constrained standard would be 20 cm cubes on
   buildings, which breaks Principle 1. *Decided (by the project owner):* keep the
   ideal standard; plan greedy meshing in the mesher when profiling asks for it.

## 9. Reference Direction

Five references. Each takes one specific element, serves one locked section and points
a different way from the others. None is a style to copy. Every claim about a specific
work is **(unverified)**: it was not checked against the work itself.

### 1. Factorio (the owner's gameplay reference): how flow is read

- **Take:** a logistics line shows its state through the goods themselves: items spaced
  on the belt, a visibly full or empty line. Throughput is read from spacing and
  density, not from a label (unverified). Serves Principle 3 and Section 3 (Logistics).
- **Avoid:** dense, high-contrast, colour-coded machinery and saturated belt tiers.
  They break Principle 2, pillar 4 and the era rule "no new hues, no neon". Colour
  coding exists only as an on-demand overlay (Section 1, resolved tension). Its busy
  ground is also off limits: our ground stays quiet.

### 2. Minecraft Legends (the owner's world reference): hostile tribes as a readable army

- **Take:** a unit group reads as a mass of repeated, simple figures, and the player's
  army and the rival's are told apart at distance by tribe identity, not by detail
  (unverified). Serves Section 3 (one silhouette feature per unit) and Section 5 (3×3
  cube tribe accent, same shape for ally and enemy).
- **Avoid:** toy-like saturation and chunky, oversized cubes. Our cube stays 10 cm
  (Principle 1) and the palette stays muted. Its hostile faction is coded as monstrous
  (unverified); ours is a neighbouring tribe, never an "evil" cue (Section 5).

### 3. Dawn and dusk landscape photography: how light and depth feel

- **Take:** layered atmospheric depth, each ridge lighter and cooler than the one in
  front; the warm low light and cool shadow pair that gives the calm-day state its
  look. Serves Section 2 (calm day) and Section 4 (`#FFE3B8` light, `#2E3A4A` shadow).
  It also gives a test: a screenshot is identifiable from light alone, in greyscale.
- **Avoid:** cinematic colour grading and lens flare. The mood comes from light
  direction and fog distance, never from added saturation (Principle 2). No cold white
  glare at night.

### 4. Museum scale models and tilt-shift miniatures: why it feels like a diorama

- **Take:** scale from restraint: a slightly raised viewpoint, soft ground-level
  shadows and small, deliberate props, so the world reads as a handmade model. Serves
  Principle 1, Section 6 (props in few readable groups, no text in the world) and the
  strategy camera.
- **Avoid:** heavy blur and strong depth of field, which would hide units that
  Sections 3 and 5 require to stay legible at about 45 px, and the candy-coloured look
  common in tilt-shift photos. Any blur stays a faint, optional post effect, never
  baked into the art.

### 5. Historical cartography and illustrated atlases: the interface layer

- **Take:** thin ink rules, small corner ornaments, map-symbol glyphs in one stroke
  weight, and an old serif title over a plain data face. Serves Section 7 and the UI
  shape grammar in Section 3; it is where brass gold is allowed (Section 4).
- **Avoid:** faux-antique excess: burnt edges, stains, heavy texture and decorative
  scrollwork. They would break the UI accessibility floor (16 px text, 4.5:1 contrast,
  clickable areas outside the decoration). The UI also stays flatter and darker than the
  world, so the two are never confused.

| Reference | Owns |
|---|---|
| Factorio | how flow is read |
| Minecraft Legends | how an army is read |
| Dawn and dusk photography | how light and depth feel |
| Dioramas and tilt-shift | how the scale feels |
| Cartography and atlases | how the interface looks |

### Open item

The two owner-named references pull against the muted diorama (Factorio on density,
Minecraft Legends on saturation). This section borrows a readability rule from each and
refuses its colour treatment, consistent with the resolved tension in Section 1. If the
owner wants either reference to push the look further, that is a creative-director
trade-off, not an art-direction call.
