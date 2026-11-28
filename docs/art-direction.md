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

1. **Small voxels, big world.** Units are made of many small cubes (about 8×8×16),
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
