# Voxel Rendering & Models

> **Status**: Designed (revised 2026-11-30 for mountains, biomes and terrain types; needs re-review)
> **Author**: project owner + Claude
> **Last Updated**: 2026-11-30
> **Last Verified**: 2026-11-29
> **Implements Pillar**: A believable diorama; Physical logistics

## Summary

Voxel Rendering & Models turns the game's data into what the player sees: it builds every building, unit and resource node from the same 10 cm cube, in code, and draws it smoothly at 60 fps while only ever reading the simulation. It sets the look rules (cube size, palette, matte material, warm light) that the whole world follows, the ground and its mountains included, and fixes the scale: one tile is 16 cubes, 1.6 m. It exists so the game reads as a calm, believable diorama in which people, goods and danger are clear at a glance, with about 1,000 units on screen.

> **Quick reference** — Layer: `Foundation` · Priority: `MVP` · Key deps: `Simulation Core, Content Database`

## Overview

Voxel Rendering & Models turns the game's data into the things the player sees: it builds the model of every building, unit and resource node from a grid of cubes and draws it on screen. The ground is built and drawn by World & Map Generation, but the rules for how everything looks (the cube size, the palette, the matte material, the light) are set here and apply to both; this system also owns how a ground column is coloured from its terrain type and at what height a unit, resource node or building stands on the ground, mountains up to 96 cubes (9.6 m) included (Core Rules 15 to 18). Every model is made of the same 10 cm cube, coloured only from the shared palette, with no textures and no level of detail, and it is built in code at runtime from a shape description, not loaded from an art file. A model is found by the same id the Content Database gives its entry. The system only reads the world: it takes from Simulation Core each entity's position at the previous tick and at the current tick, which it blends so that motion looks smooth at 60 fps although the simulation runs at 10 ticks per second, and the events of the frame. Nothing it does changes the game state, so the same game plays identically with or without it, and tests can run with no drawing at all. The player never sees the system itself, only a calm diorama in which people, their goods and danger can be read at a glance, with about 1,000 units on screen at 60 frames per second as the target.

## Detailed Design

### Core Rules

1. **It only reads.** The system reads the world through Simulation Core's read-only queries and the events of the frame. It never writes to the game state, never draws numbers from the simulation's random generator, and runs after the ticks of a frame. A game run with no drawing at all gives the same state hashes as one run with it.
2. **What it draws.** The models of buildings, units, resource nodes and goods. Goods are drawn where they physically are: a load on the villager carrying it, a stack on the stockpile or building holding it (Pillar "Physical logistics"; the details belong to Resources & Goods and Storage & Stockpiles, provisional). The ground (columns of cubes, mountains included) is drawn by World & Map Generation, which follows the look rules below; what this system owns for it is Core Rules 15 to 18.
3. **Cube and tile scale.** One cube is 10 cm (0.1 m) everywhere. One tile is **16 cubes** (1.6 m) per side, so one sub-tile unit (Simulation Core) is 1.6 / 256 = 0.00625 m and one cube is 16 sub-tile units. A villager is 18 cubes tall (1.8 m) and a doorway at least 20 cubes (2.0 m). A model drawn on a coarser grid is enlarged by a whole factor, never by bigger cubes. The simulation's x axis is the world's +X (east) and its second horizontal axis is the world's +Z (south); the map's origin is its north-west corner.
4. **Models are code, found by id.** A model is built at runtime from a voxel grid by a shape script, not loaded from an art file. A building or resource node is found by the id of its Content Database entry; a unit by its unit kind. A new model is a new script that reuses the shared shape blocks (box, disc, cone, pole, panel). An id with no model is a programming error (assertion in test builds); in other builds a plain placeholder cube is drawn.
5. **A building model fits its footprint.** The footprint in tiles comes from the Content Database. The model's size is its **occupied bounding box** in cubes (the smallest box that holds every filled cube; empty margins do not count). Its width and depth must not exceed the footprint times 16 (for example a 5×5-tile footprint allows 80×80 cubes). A smaller model sits centred in its footprint. A rotation of 1 or 3 quarter turns swaps width and depth, as the footprint does. The anchor is always the north-west corner tile of the footprint as it lies on the map after the turn (provisional, like the rest of this rule), so a non-square footprint turned by 1 or 3 quarter turns keeps its anchor corner and swaps its width and depth. **Anchor and centring (provisional until Simulation Core defines the fields, see Open Questions):** a building's anchor is the tile at the **north-west corner of its footprint**, and the footprint's own corner (`anchor_tile × 1.6 m` on each axis) is the origin of its footprint in the world. At rotation 0 the footprint's width runs along X (east-west) and its depth along Z (north-south); at rotations 1 and 3 they swap, and the formula below uses the swapped values of both footprint and model. The model's bounding box is centred on the footprint centre, snapped to the cube grid: `offset_cubes(axis) = floor((footprint_tiles(axis) × 16 − model_cubes(axis)) / 2)` measured from the footprint's north-west corner, so cubes always sit on the 10 cm grid. When the difference is odd, the extra cube of margin goes to the east or south side. The bottom of the box rests on the ground, at the height given by Core Rule 17. Odd and even footprints differ only in where the centre falls: an odd footprint (for example 5 tiles) has its centre in the middle of a tile (40 cubes from the corner), an even one (for example 4 tiles) on a tile boundary (32 cubes); the formula is the same. For example a 77-cube-wide model in a 5-tile footprint has `floor(3 / 2) = 1` cube (0.1 m) of margin on the west and 2 on the east.
6. **Colour and material.** Colours are only palette indices (18 bases × 8 shades), with at most one shade of random-looking jitter per cube: every shape-script call that places cubes passes a jitter parameter of at most 1, and that parameter is what is tested. There are no image textures. The palette is the **144 colours** (18 bases × 8 shades) of the art bible's colours, `design/art/art-bible.md` Section 4. The owner decided on 2026-11-30 (decision log) to grow it from 16 to 18 bases by adding plum and deep water, because both are in the art bible; the code palette `godot/src/voxel/voxel_palette.gd` still has the first 16 bases and must add the two new ones, and the art bible's text "16 × 8 = 128" must be updated (Open Questions). Base `b` (0 to 17) at shade `s` (0 to 7) has index `b × 8 + s`, from 0 to 143 (base 17 at shade 7 is 17 × 8 + 7 = 143), and the indices of bases 0 to 15 do not change; the shade factors (unchanged by the growth) are `0.55, 0.68, 0.8, 0.9, 1.0, 1.08, 1.16, 1.25` (shade 4 is the base colour itself; factors below 1.0 darken it, above 1.0 blend it towards white). The bases are: 0 straw `#C9A54E`, 1 dry straw `#A8893F`, 2 grass `#7A8D42`, 3 earth `#7A5C3E`, 4 stone `#8C8A82`, 5 wood `#6E4A2E`, 6 hide `#A07850`, 7 bone `#D8CFC0`, 8 tribe red `#A63D2F`, 9 snow `#E8ECEF`, 10 sunlight `#FFE3B8`, 11 shadow `#2E3A4A`, 12 water (shallow) `#4F7F86`, 13 ochre `#C08A2E`, 14 blue `#3E5C9A`, 15 green `#2F6B4F`, 16 plum `#6A3E6E` (a tribe colour), 17 deep water `#24485A`. The new bases are appended after the old 16, so no existing index moves. The material is matte (roughness 0.9) and one shared material per look is reused by every model that has that look. Concave corners are darkened (ambient occlusion). Light is warm with cool shadow always (sunlight `#FFE3B8`, shadow `#2E3A4A`).
7. **No levels of detail.** The same model is used at every distance. If drawing is too expensive, the answer is fewer cubes in small props, never a second different-looking model.
8. **The same thing looks the same.** Every visual variation (shade jitter, which villager look is used) is a pure function of the entity's id and the model's own seed. It never uses time or the simulation's random generator, so an entity looks identical every frame, every run and after loading a save.
9. **Drawn movement and facing.** A moving entity is drawn at `drawn_pos = prev_pos + (curr_pos − prev_pos) × alpha` (Simulation Core, Core Rule 10), converted to metres with the scale of Rule 3. If `prev_pos` and `curr_pos` are more than `MAX_STEP` (255 sub-tile units, Euclidean) apart, i.e. more than the unit's kind can move in one tick, the entity is drawn at `curr_pos` with no sliding. A unit faces the direction of its drawn movement and turns at the fixed rate `TURN_RATE` (formula "unit facing"); when it stands still it keeps its last target and finishes any turn in progress; a new unit starts facing the default direction, which is the model's own front (+Z, south). A building's rotation comes from its state, in quarter turns clockwise seen from above, 0 to 3 (provisional until Simulation Core defines it). The model's front faces +Z (south) at rotation 0, −X (west) at rotation 1, −Z (north) at rotation 2 and +X (east) at rotation 3. The model turns about the centre of its **occupied bounding box** (Rule 5): the offset `(x, z)` of a cube is measured in cubes from that centre to the centre of the cube (X east, Z south; whole or half cubes, according to whether the box is odd or even in cubes along that axis), and it moves to `(−z, x)` for each quarter turn. The turned box (width and depth swapped at 1 and 3 quarter turns) is then placed by the rule of Rule 5, so a turn never moves a model out of its footprint. For example in a box of 5 × 3 cubes the north-west corner cube has offset (−2, −1) and after one quarter turn (1, −2), the north-east corner of the turned 3 × 5 box. The rotation is not smoothed: a building has one rotation for its whole life.
10. **Animation follows what is drawn.** A walk cycle advances by the distance the drawn model really moved this frame (an unwrapped accumulated walk angle, see Formulas), so feet never slide, and fades back to a standing pose when the unit stops. The distance is the horizontal distance of the drawn position; the height of the ground (Rule 17) lifts the whole model and adds nothing to it. A unit slowed by a slope or by snow (Terrain, Biomes & Modifiers) moves a shorter distance per frame, so its cadence falls in proportion (steps per second = metres per second ÷ `STEP_LENGTH`) while one step stays `STEP_LENGTH` long: the slowing is seen as slower steps, with no animation of its own for slopes. A unit that does not move breathes slightly. Animation never reads the tick counter or the simulation's random generator.
11. **Colour belongs to the interface or the tribe.** A unit carries exactly one tribe colour, only on banner, shield, sash or main roof, taken from its faction's tribe colour (provisional source, Open Questions). Selection and danger are drawn by Selection & Danger Overlays on top of the models, on demand, and are never baked into a model.
12. **Models appear and disappear with events.** After each frame the system reads the events of the frame in tick order. An entity created gets its model (first drawn with `prev_pos = curr_pos`); an entity removed loses it; a building completed switches from site to finished model. An entity created and removed inside the same frame is never drawn.
13. **A building under construction** is drawn as its finished model built up from the ground, layer by layer, in proportion to the fraction of build ticks done. The exact stages are provisional until the Construction GDD exists.
14. **Draw cost.** The target is about 1,000 units on screen at 60 fps on the minimum-spec machine, which means about 1 draw call per unit for crowds. One mesh per body part (8 to 19 per unit today) is accepted only in the prototype and in small scenes. The triangle, draw-call and memory ceilings are NOT SET: they come from profiling (`/perf-profile`), and the technique (shared batches, instancing or one skinned mesh per unit) is chosen in an ADR. The ground has its own cost (Formulas, draw cost arithmetic: about 4.2 million columns and 8.4 million top-face triangles for the whole map, an estimate): its meshing strategy is an ADR owned with World & Map Generation and its ceilings are NOT SET as well.
15. **The ground: who owns what.** World & Map Generation builds and draws the ground as columns of cubes, one column per 10 cm of the map, each of height `column_height(cx, cz)` (4 to `HEIGHT_MAX`, 96 by default; two columns that share an edge differ by at most 1; World & Map Generation, Core Rule 11 and Formulas). **This system owns for the ground:** (a) the shared look rules it follows: the 10 cm cube (Rule 3), the palette, matte roughness 0.9, one shared material, warm light with cool shadow, concave corners darkened by the corner darkening formula and no textures (Rule 6), no levels of detail (Rule 7: the ground is the same columns at every distance; merging faces of equal colour is not a level of detail, because it never changes what is drawn) and variation that is a pure function of the seed (Rule 8); (b) the colour mapping from terrain type to palette (Rule 16); (c) the height at which things stand on the ground (Rule 17); (d) what mountains mean for the camera and the draw distance (Rule 18). **World & Map Generation owns** the heights, the terrain types, the water, the column mesh and its strategy (an ADR). The ground is static (World & Map Generation, Core Rule 11): it is built once when a game is created or loaded, so the events of Rule 12 do not apply to it.
16. **Ground colour: terrain type to palette.** A ground column is coloured `palette index = base × 8 + shade` (Formulas, ground colour). The **base** is the palette base of the terrain type of the tile that contains the column, read from the Terrain, Biomes & Modifiers data (`palette_base(terrain_id)`); with the Milestone 1 data: grass 2, steppe 1, sand 0, earth 3, rock 4, snow 9, shallow water 12, deep water 17. The biome has no colour of its own in Milestone 1. For a **land** column the **shade** is chosen from the column height, higher is lighter and capped: `3 + min(2, (column_height − 9) // 8)`, so 3 to 5 for heights of 9 and more (it does not climb above height 25), plus a **jitter** of at most one shade (−1, 0 or +1) that is a pure function of the map seed and the cube column (the tile follows from the column), never of time and never of the simulation's random generator (Rule 8): the ground looks identical every frame, every run and after loading a save. A **water** column has shade 4 (the base colour itself, `#4F7F86` for shallow water and `#24485A` for deep water) and no jitter. The cubes of a column below its top use the same base; which of them are drawn at all is the ground-mesh strategy (ADR). A terrain type with no palette base, or one outside 0 to 17, is a programming error in test builds; in other builds its columns are drawn bone (base 7, shade 4), as an unknown tribe colour is (Edge Cases). The result is always a palette colour: the ground never blends or invents a colour. The numbers 3, 2 and 8 are fixed constants of this rule, equal to those in World & Map Generation's Visual/Audio Requirements; if the screenshot of Acceptance Criterion 33 shows that a mountain needs a stronger gradient they become presentation values (Open Questions).
17. **Things standing on the ground.** `ground_height_at(position)` (World & Map Generation) is the column height under a position, a whole number of cubes. It changes by up to 1 cube each time a position crosses a column boundary, which is every 16 sub-tile units (0.1 m), so a unit that stood at that height would jump 1 cube (10 cm) at each boundary. **A drawn unit does not jump: its drawn height is interpolated between the column heights around its drawn position** (Formulas, drawn height on the ground), so it rises or falls smoothly over the 16 sub-tile units (0.1 m) between two column centres. The unit stays upright (it is not tilted to the slope) and the height is only a picture: nothing in the simulation reads it. The same function gives the height of a **resource node** (at its tile centre). A **building** rests with the bottom of its model at the highest column height under its footprint, so no ground cube pokes through its floor; whether the ground under a footprint is levelled is the Construction GDD's decision (provisional, Open Questions). In **shallow water** the surface is at `WATER_LEVEL` (8 cubes) and units wade on it: a column below the water level is drawn as water up to `WATER_LEVEL` (World & Map Generation), so the height of a standing unit is never below it. Picking (Camera & Input) uses the drawn position including this height, as for Acceptance Criterion 22.
18. **Mountains: camera and draw distance.** The highest ground is 96 cubes, 9.6 m: 5.3 villagers tall (18 cubes) and 1.2 times the width of the Chief's Hut (80 cubes). Consequences for this system and for those that use it: (a) with no levels of detail a mountain is drawn at every distance as its columns, and the whole map is 204.8 m on a side, 289.6 m on its diagonal (204.8 × √2), so the far plane (draw distance) must be at least 290 m from any camera position, with the distance fog of the art bible as the only softening, never a cull that makes ground vanish (requirement on Camera & Input); (b) the camera is kept above the ground under it with a margin and never enters a mountain (requirement on Camera & Input, using `ground_height_at`); (c) a mountain hides what stands behind it: this system draws what is there, and whether units and buildings are shown through relief is for Selection & Danger Overlays (Open Questions); (d) a mountain casts a long shadow over the lowland, which is the intended mood (art bible, long soft shadows), and the shadow range is part of the lighting set-up decided with the ground-mesh ADR. No unit stands on a peak tile (not walkable, Terrain GDD), but every tile has a defined `ground_height_at`.

### States and Transitions

| State | Meaning | Enters from | Leaves to |
|---|---|---|---|
| No model | The entity has no drawn model | start | Drawn (its creation event is read), or nothing if it is created and removed in one frame |
| Drawn | The model exists and follows the entity every frame | No model | No model (its removal event is read) |
| Site | A building under construction (Rule 13) | its creation event | Finished (its completion event) |
| Finished | The building's full model | Site, or created finished (the Chief's Hut) | No model (removal) |

Lighting mood is also a state of the scene: **Calm day** is the only one in Milestone 1. Dusk and night, hostile approach and era transition (art bible, Section 2) are provisional until the systems that trigger them exist (time of day, Combat, Era Progression).

### Interactions with Other Systems

All rows are **provisional** except Simulation Core and Content Database, whose GDDs exist (and the terrain rows of the Content Database are being added in a parallel revision). This system only reads, and never calls another system to change it.

| System | Direction | What flows | Owner of the interface |
|---|---|---|---|
| Simulation Core | in | Entity positions (previous and current), the events of the frame, and, **provisional until Simulation Core defines them** (it has none today; Open Questions), the building anchor tile, building rotation (0 to 3), build progress and carried goods per carrier and per stockpile | Simulation Core |
| Time Controls | in | The alpha value used to blend positions, and the game speed (0 paused, 1, 2 or 3) that scales `dt` for the walk cycle and the facing; both frozen while paused | Time Controls |
| Content Database | in | Entry ids, footprints, display names and the era a building unlocks in; provisionally also the terrain tables (terrain types and their palette bases), which this system reads through Terrain's `palette_base` | Content Database |
| World & Map Generation | out and in | Out: the look rules of this document, which the ground follows, and the colour mapping rule (Core Rule 16); this system draws the resource nodes it places. In: `column_height`, `ground_height_at(position)`, the terrain type and kind of a column's tile, the seed (for the jitter) and `WATER_LEVEL`, for the colour of the ground and the height of units, nodes and buildings (Core Rule 17); World & Map Generation draws the ground | World & Map Generation (the ground and its queries), this system (the rules, the nodes) |
| Terrain, Biomes & Modifiers | in | `palette_base(terrain_id)` of each terrain type, the base of the ground colour (a soft read); the biome gives no colour in Milestone 1 | Terrain, Biomes & Modifiers |
| Camera & Input | out | The size and position in the world of each drawn model, so a click picks what the player sees (the drawing lags the simulation by one tick) | this system (the data), Camera & Input (the picking) |
| Selection & Danger Overlays | out | The outline and position hooks for rings and outlines drawn on top | Selection & Danger Overlays |
| Resources & Goods, Storage & Stockpiles | in | What goods are carried or stacked where | those GDDs |
| Accessibility | out | Shape backups for colour (colour-blind safety, art bible Section 4) | Accessibility |

## Formulas

The **world scale** formula is defined as:

`metres_per_sub_unit = TILE_CUBES × CUBE_M / SUB` and `world_m = sub_pos × metres_per_sub_unit`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| TILE_CUBES | int | 16 | constant | Cubes along one side of a tile |
| CUBE_M | float | 0.1 | constant | Edge of one cube in metres (10 cm) |
| SUB | int | 256 | constant | Sub-tile units per tile (registered as `sub_tile_units`) |
| sub_pos | int | 0 to 32,767 (Milestone 1) | calculated | A position on one axis, from the simulation |
| world_m | float | 0 to 204.8 | calculated | The same position in metres; used only to draw |

**Output Range:** `metres_per_sub_unit` is 0.00625; a Milestone 1 map is 128 × 1.6 = 204.8 m on a side. Floating point is allowed because the value only draws (Simulation Core, Core Rule 6).
**Example:** the centre of tile 5 is 1,408 sub-tile units, which is 1,408 × 0.00625 = 8.8 m.

The **drawn position** rule applies Simulation Core's interpolation (Core Rule 10) with a guard against jumps:

`drawn_pos = curr_pos` if `|curr_pos − prev_pos| > MAX_STEP`, otherwise `prev_pos + (curr_pos − prev_pos) × alpha`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| prev_pos, curr_pos | int | valid position | calculated | Position at the previous and the current tick (Simulation Core) |
| alpha | float | 0 to below 1 | calculated | Fraction of the current tick already elapsed (Time Controls) |
| MAX_STEP | int | 255 | constant | The largest sub-tile distance a unit can move in one tick: the speed ceiling of its unit kind (Content Database speed 1 to 255 sub-tile units per tick). Every unit kind has 255 today; a kind with a higher ceiling states its own `MAX_STEP`. |

The distance is **Euclidean over the two horizontal axes**: `|curr_pos − prev_pos| = sqrt(dx² + dz²)` in sub-tile units, compared with `MAX_STEP`.

**Output Range:** between `prev_pos` and `curr_pos`, or exactly `curr_pos` after a jump. At alpha 0 it is `prev_pos`; with `prev_pos = curr_pos` it never moves.
**Example:** previous 1,408, current 1,536, alpha 0.25 gives 1,440 sub-tile units, which is 9.0 m. Previous 1,408 and current 2,000 is a distance of 592, so the unit is drawn at 2,000 (12.5 m) with no sliding. A diagonal step of 180 on both axes is `180 × √2 = 254.56`, so it is blended; 181 on both axes is 255.97, so it is a jump.

The **building fit** rule is defined as:

`model_cubes(axis) ≤ footprint_tiles(axis) × TILE_CUBES`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| model_cubes(axis) | int | 1 upward | calculated | Width or depth of the finished model, in cubes |
| footprint_tiles(axis) | int | 1 upward | data file | Width or depth of the building's footprint in tiles (Content Database) |

`model_cubes` is the occupied bounding box (Core Rule 5), not the size of the grid the shape script allocates.

**Output Range:** true or false; a model that does not fit is an error caught by a test. A 1-tile footprint allows 16 cubes; a 5-tile footprint allows 80.
**Example:** the Chief's Hut has a 5×5-tile footprint, so it may occupy up to 80×80 cubes (8.0 m). Its shape script allocates a grid of 80 cubes but its floor disc has a radius of about 19.2 cubes plus jitter, so its occupied width is about 77 to 80 cubes; the test measures it and records the value rather than assuming 80. A Hut (4×4 tiles) allows up to 64×64 cubes.

The **model placement** rule (anchor and centring, Core Rule 5) is:

`origin_m(axis) = (anchor_tile(axis) × 16 + floor((footprint_tiles(axis) × 16 − model_cubes(axis)) / 2)) × CUBE_M` for the north-west corner of the model's bounding box.

**Example:** anchor tile (10, 20), footprint 5×5, model 77×77: `(10 × 16 + 1) × 0.1 = 16.1 m` on X and `(20 × 16 + 1) × 0.1 = 32.1 m` on Z; with a model of 80×80 it is 16.0 m and 32.0 m. A 4×4 footprint with a 60×40 model at rotation 1 (40 wide, 60 deep after the swap) gives margins `floor((64 − 40) / 2) = 12` cubes (1.2 m) on X and `floor((64 − 60) / 2) = 2` cubes (0.2 m) on Z.

The **walk cycle** is defined as:

`walk_angle_next = walk_angle + (distance_m / STEP_LENGTH) × π` while the unit moves faster than `WALK_SPEED_MIN` (speed is `distance_m / dt`, in metres per game second, with `dt` the frame time scaled by the game speed; when `dt` is 0, as when paused, the update is skipped and nothing changes), and `walk_amount_next = move_toward(walk_amount, target, BLEND_RATE × dt)` with `target` 1 while walking and 0 otherwise. `move_toward` is linear: it changes the value by at most `BLEND_RATE × dt` towards the target and never overshoots.

The pose is read through `sin(walk_angle)` and `cos(walk_angle)`, so the angle is never wrapped; it only grows. It is a 64-bit float (a GDScript `float`), which keeps its precision for far longer than any session (at 6.6 rad/s, 100 hours is about 2.4 million rad). Tests read this accumulated angle.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| walk_angle | float | 0 upward, unwrapped | calculated | Accumulated walk angle in radians; one full turn (2π) is two steps. Starts at 0 for a new model. |
| distance_m | float | 0 upward | calculated | Metres the drawn model moved this frame (0 on a jump frame) |
| STEP_LENGTH | float | 0.8 | data file (presentation) | Metres covered by one step (half a cycle) |
| WALK_SPEED_MIN | float | 0.05 | data file (presentation) | Speed in m/s above which the unit counts as walking |
| BLEND_RATE | float | 6 | data file (presentation) | How fast the walking pose blends in and out, per second |
| walk_amount | float | 0 to 1 | calculated | 0 is standing, 1 is full walk pose |
| dt | float | 0 upward | calculated | Frame time in seconds times the game speed (Time Controls: 0 paused, 1, 2 or 3) |

`distance_m` is the horizontal distance (X and Z) of the drawn position in metres; the rise of the ground is not added to it (Core Rule 10).

**Output Range:** the walk angle never advances when the unit does not move, and does not advance on a jump frame, so the legs never spin. The walk blend goes from 0 to 1 and back in exactly `1 / BLEND_RATE = 1/6 = 0.167` s, about 0.17 s.
**Example:** on steady flat-grass routed travel (not the final tile), speed 27 takes `ceil(256/27) = 10` ticks per tile because leftover movement at each centre is discarded (Pathfinding & Movement Core Rule 7). Thus 1.6 m per game second at 1x gives `1.6 / 0.8 × π = 6.283` radians per second and 2 steps/s; at 3x, 4.8 m per real second gives 18.850 radians per real second. At 60 fps the average distance is 0.026667 m/frame, angle 0.104720 rad/frame; individual frames follow the actual interpolated displacement. Measure steady travel over complete tile periods after interpolation warm-up. **Slowed examples:** on a continuing +3-cube grass ascent each step has effective speed `2700 // 145 = 18`; after crossing a border the next routed tile is another +3 ascent, so this cost continues: `ceil(256/18) = 15` ticks/tile, 1.066667 m/game s, 4.188790 rad/game s and 1.333333 steps/game s (12.566371 rad/real s at 3x). On a continuing flat snow route speed is `2700 // 170 = 15`: `ceil(256/15) = 18` ticks/tile, 0.888889 m/game s, 3.490659 rad/game s and 1.111111 steps/game s (10.471976 rad/real s at 3x). These are steady routed fixtures, excluding the last tile where Pathfinding uses cost 100 once there is no next tile. One step remains 0.8 m; only cadence slows. The walk-angle formula above still integrates the distance actually drawn.

The **unit facing** rule is defined as:

`target = atan2(−dx, dz)` of the drawn movement while the unit moves faster than `WALK_SPEED_MIN`, and `facing_next = facing + clamp(shortest_diff(target, facing), −TURN_RATE × dt, TURN_RATE × dt)`

`shortest_diff(a, b)` is `a − b` wrapped into `(−π, π]` (the shortest arc). Facing is an angle in radians, 0 = south (+Z, the model's front), increasing clockwise seen from above, so west is π/2, north is π and east is −π/2 (3π/2). `target` keeps its last value when the unit stops or moves slower than `WALK_SPEED_MIN`, so a unit finishes a turn in progress and then keeps that facing.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| facing | float | −π to π | calculated | The angle the unit's front points to. A new unit starts at 0. Not saved. |
| target | float | −π to π | calculated | The direction of the last drawn movement above `WALK_SPEED_MIN` (dx east, dz south, in metres); starts at 0 |
| TURN_RATE | float | 2π (provisional) | data file (presentation) | Turn speed in radians per second, linear, so a half turn (180°) takes 0.5 s |
| dt | float | 0 upward | calculated | Frame time in seconds scaled by the game speed (0 when paused, ×2 or ×3 at those speeds) |

**Output Range:** `facing` moves towards `target` by at most `TURN_RATE × dt` per frame (0.1047 rad, 6°, at 60 fps and 1x), never past it, always by the shorter way round. If the difference is exactly π (opposite direction), the turn is clockwise seen from above (the positive direction), so the result never depends on rounding.
**Example and boundaries:** a turn of 0°: `facing` stays equal to `target`. A turn of 90° (π/2 = 1.5708 rad): 1.5708 / 0.1047 = 15 frames, which is 0.25 s. A turn of 180° (π = 3.1416 rad): 30 frames, 0.5 s. At 3x, `dt` is 3 times larger, so the same 90° turn takes 5 frames (about 0.083 s of real time).

The **corner darkening** (ambient occlusion) is defined as:

`ao_level = 0` if both side cubes are filled, otherwise `3 − (side_a + side_b + corner)`, and `shade = AO_BRIGHTNESS[ao_level]` with `AO_BRIGHTNESS = [0.6, 0.76, 0.89, 1.0]`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| side_a, side_b, corner | int | 0 or 1 | calculated | 1 when the neighbouring cube beside that corner is filled |
| ao_level | int | 0 to 3 | calculated | 0 is a fully enclosed corner, 3 is open |
| AO_BRIGHTNESS | float | 0.6 to 1.0 | data file (presentation) | The brightness factor per level |

**Output Range:** the brightness factor is 0.6 to 1.0; a corner is never fully black.
**Example:** an open corner has `3 − (0 + 0 + 0) = 3` and keeps full brightness (1.0); a corner with both sides filled gets level 0 and brightness 0.6.

The **ground colour** rule (Core Rule 16) is defined as:

`index = base × 8 + shade`, with `base = palette_base(terrain_id)`, and `shade = clamp(3 + min(2, (column_height − 9) // 8) + jitter, 0, 7)` for a land column, `shade = 4` for a water column. `jitter = (hash32(seed, S_GROUND, cx, cz) mod 3) − 1` is proposed as the function, and the requirement is that it is a pure integer function of the seed and the column that gives −1, 0 or +1.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| base | int | 0 to 17 | data file (Terrain, Biomes & Modifiers, `palette_base`) | Palette base of the terrain type of the tile that contains the column |
| column_height | int | 4 to `HEIGHT_MAX` (96) | World & Map Generation | Cubes in the column; `//` is a floor division, so a height below 9 gives a negative term |
| jitter | int | −1, 0, +1 | calculated | Pure function of seed and column; 0 for water |
| S_GROUND | int | not yet reserved | World & Map Generation (salt table) | A salt no other part of the map uses (Open Questions) |
| shade | int | 2 to 5 before jitter and 1 to 6 after for land; 4 for water | calculated | Shade within the base, kept in 0 to 7 by the clamp |
| index | int | 0 to 143 | calculated | The palette index of the column |

**Output Range:** land indices run from base 0 (shade 1) to base 9 (shade 6), at most 9 × 8 + 6 = 78; water indices are 100 (shallow) and 140 (deep); every index is in 0 to 143, so no colour outside the palette can come out.
**Example:** grass (base 2) at column height 9 with jitter 0: shade 3, index 19. Grass at height 40 with jitter +1: `3 + min(2, 31 // 8 = 3) = 5`, plus 1 is 6, index 22. Snow (base 9) at height 90 with jitter −1: shade 4, index 76. Rock (base 4) at height 17: `3 + min(2, 8 // 8 = 1) = 4`, index 36. Deep water: 17 × 8 + 4 = 140, which is `#24485A` itself.

The **drawn height on the ground** (Core Rule 17) is defined as follows, with `x`, `z` the drawn position in sub-tile units (a float, from the drawn position formula) and `N = MAP_SIZE × 16` (2,048) the columns per side:

`u = x / 16 − 0.5`, `v = z / 16 − 0.5`, `i = floor(u)`, `j = floor(v)`, `fx = u − i`, `fz = v − j`, then `ground_y = H(i, j) × (1 − fx) × (1 − fz) + H(i+1, j) × fx × (1 − fz) + H(i, j+1) × (1 − fx) × fz + H(i+1, j+1) × fx × fz`, and `feet_y_m = max(ground_y, WATER_LEVEL) × CUBE_M`

where `H(a, b)` is `column_height(a, b)` with each index clamped to 0 to `N − 1` (at the map edge the nearest column counts twice) and `WATER_LEVEL` is 8 cubes.

**Variables:** `u`, `v` are in column units, so that column `c` has its centre at `u = c` (a column covers 16 sub-tile units; its centre is at `16 × c + 8`); `fx`, `fz` are 0 to below 1; `H` is 4 to 96 cubes; `ground_y` is in cubes and is a float, used only to draw.
**Output Range:** between the lowest and the highest of the four columns around the position, so never outside 4 to 96; exactly the column height at a column centre; and since neighbouring columns differ by at most 1, it changes by at most 1 cube per 16 sub-tile units (0.1 m) moved along an axis.
**Example:** columns 10 and 11 are 12 and 13 cubes high (equal rows). At `x = 168` (the centre of column 10) `u = 10.0` and `ground_y = 12`, 1.2 m; at `x = 176` (the boundary) `u = 10.5` and `ground_y = 12.5`, 1.25 m; at `x = 184` `u = 11.0` and `ground_y = 13`, 1.3 m. A villager at speed 27 moves 27 / 6 = 4.5 sub-tile units per frame at 60 fps and 1x, so it crosses these 16 sub-tile units in 3.6 frames and rises 0.28 cube (2.8 cm) per frame instead of 1 cube (10 cm) in one frame. In shallow water a column of 7 cubes gives `max(7, 8) × 0.1 = 0.8 m`.

**Draw cost arithmetic (an estimate to compare with profiling, not a ceiling):** `draw_calls ≈ units × draw_calls_per_unit + buildings + nodes + goods`. With one mesh per body part a villager costs 8 and a rider on a horse 19, so 1,000 units are about 8,000 to 19,000 draw calls; at about 1 per unit they are about 1,000. By measurement (2026-11-28) a villager has 1,152 triangles and a horse with a rider 4,896, so 1,000 units are about 1.2 to 4.9 million triangles before buildings; the Chief's Hut alone is 80,928 triangles, and other buildings are not yet measured. **The ground** adds, for the whole 128 × 128 map, `128 × 16 = 2,048` columns per side, 4,194,304 columns (about 4.2 million) and, with two triangles per top face and no merging, 8,388,608 top-face triangles (about 8.4 million), plus the side faces of the one-cube steps, which are not estimated here (World & Map Generation, Formulas, resolution cost). Only the part in view is drawn, so this is an upper bound of the top faces and not a frame cost; it is more than the 1.2 to 4.9 million triangles of 1,000 units, which is why the ground-mesh strategy (chunks, culling, face merging) is an ADR and why the ground is part of the profiling of Acceptance Criterion 34. Mountains add taller columns, not more columns. The ceilings are NOT SET (art bible, Section 8): they are derived by profiling.

**No feedback loops:** the system never writes to the game, so nothing it computes can feed back into the simulation.

## Edge Cases

- **If an entity's id has no model**: a programming error (assertion) in test builds; in other builds a plain placeholder cube is drawn. The game never crashes for a missing model.
- **If a building model is larger than its footprint allows**: a test fails (Formulas, building fit). At run time the model is still drawn, centred, so the game stays playable.
- **If a shape script returns an empty grid**: nothing is drawn for it and a test fails; it is never an error at run time.
- **If an entity is created and removed inside the same frame**: its model is never built and never drawn.
- **If an entity is removed**: its model disappears at once, with no fade, in the frame that reads the removal event.
- **If several ticks run in one frame** (a slow frame or a hitch): only the movement between the previous tick and the current tick is blended, so a unit is never drawn between positions more than one tick apart, but its drawn position may advance by up to `ticks_run + 1` ticks of movement in that frame (it goes from a blend of ticks T−1 and T to a blend of ticks T+k−1 and T+k). For example, with 3 ticks run at speed 27 the drawn position can advance 4 ticks, 4 × 0.16875 = 0.675 m, in one frame. The walk angle follows this drawn distance, so the feet do not slide even then. The events of all those ticks are applied in tick order (Simulation Core, Core Rule 11).
- **If a unit moves more than `MAX_STEP` (255 sub-tile units, Euclidean) between two ticks** (a jump): it is drawn at its new position with no sliding, and its walk cycle does not advance.
- **If a unit moves slower than 0.05 m/s**: it counts as standing. It does not change its facing target and does not walk, so tiny movements never make it twitch; a turn already in progress finishes.
- **If a unit reverses direction (a turn of 180°)**: it turns clockwise seen from above at `TURN_RATE`, in 0.5 s, while it keeps walking; its feet follow the distance moved, not the turn.
- **If the building's anchor, rotation or footprint is missing from the state**: provisional until Simulation Core defines them. In test builds it is a programming error; in other builds the building is drawn at rotation 0 centred on its position.
- **If the game is paused**: alpha stays frozen, so models do not move and the walk cycle stops. Standing units keep breathing in real time, so a paused game does not look like a frozen picture.
- **If the speed is 2x or 3x**: the walk cycle follows the distance moved, so it runs 2 or 3 times faster; it is not slowed to look calm.
- **If a game is loaded or a new game is created**: every model is destroyed and rebuilt from the new state, every entity is drawn with `prev_pos = curr_pos` (nothing slides), and every unit faces the default direction until it moves, because facing is not saved (it is only a picture).
- **If a faction's tribe colour is unknown**: the unit is drawn in a neutral bone colour, and a test build reports a programming error.
- **If a building completes while its site is half drawn**: the finished model replaces the site model at once, with no leftover cubes.
- **If two entities stand at the same position**: both are drawn and overlap. Keeping them apart is a Pathfinding & Movement matter, not a drawing one.
- **If more than about 1,000 units are on screen**: the frame rate may fall below 60. The system never hides or simplifies a unit to save time (no levels of detail); the levers are fewer cubes in small props and the draw-cost technique chosen in an ADR.
- **If a unit crosses the boundary between two ground columns** (up to 1 cube higher or lower): its drawn height changes smoothly over the 16 sub-tile units between the two column centres (Formulas, drawn height on the ground), never in one frame. A unit that stands still on a boundary stands at the interpolated height, up to 0.5 cube (5 cm) from either top; that is accepted.
- **If a unit stands in shallow water or on ground below the water level**: it stands at `WATER_LEVEL` (8 cubes, 0.8 m) at least (Core Rule 17). Deep water is not walkable, so no unit is drawn on it; a test that asks for it still gets a defined height.
- **If a drawn position is at the edge of the map**: the nearest column is used on the outer side, so the height is defined and does not extrapolate.
- **If a ground column's terrain type has no palette base or one outside 0 to 17**: a programming error in test builds; in other builds the column is drawn bone (base 7, shade 4).
- **If a column height is below 4 or above `HEIGHT_MAX`**: a programming error in test builds (World & Map Generation guarantees 4 to `HEIGHT_MAX`); in other builds the value is clamped to that range for the colour and the height.
- **If a building's footprint is not level**: the model rests at the highest column under the footprint (Core Rule 17, provisional); lower columns beside the model show as ground below its floor edge.
- **If a mountain stands between the camera and a unit**: the unit is hidden by the ground, as by any solid; this system never draws it through relief (Core Rule 18).
- **If the game runs with no window** (automated tests): the system creates models and meshes with no display, so tests can check shapes, scale and fit without drawing.

## Dependencies

**Upstream (this system reads from them)**

| System | Type | Interface |
|---|---|---|
| Simulation Core | Hard | Reads entity positions (previous and current), building state, carried goods and the events of the frame. Its own GDD lists the rendering as a reader, so the link is two-way. It types the rendering as a Soft downstream and this GDD types Simulation Core as a Hard upstream; both are true, because each type says how much that side needs the other: the rendering cannot draw anything without the simulation, while the simulation runs unchanged without the rendering (Core Rule 1). |
| Content Database | Soft | Reads entry ids, footprints and display names to find and fit models. Its GDD mentions this system but its Dependencies table does not list it yet (Open Questions). |
| Time Controls | Soft | Provides `alpha` and the game speed. Without `alpha` models are drawn at the current position, with no smoothing; without the game speed `dt` is the real frame time. |
| Terrain, Biomes & Modifiers | Soft | Reads the palette base of each terrain type (`palette_base`) for the ground colour (Core Rule 16). Without it the ground is drawn bone (base 7). Its data lives in the Content Database terrain tables (provisional; a parallel revision is adding them), so this system depends on the function, not on the final text of those tables. The Terrain GDD lists this system as a reader. |
| World & Map Generation | Soft | Reads `column_height`, `ground_height_at`, the terrain type of a column's tile and `WATER_LEVEL`, to colour the ground and to stand units, nodes and buildings on it (Core Rules 16 and 17). Without it everything is drawn on a flat ground at height 0. |
| Resources & Goods, Storage & Stockpiles | Soft | Provide which goods are carried or stacked where, so they can be drawn. |

**Downstream (they need this system)**

| System | Type | Interface |
|---|---|---|
| Camera & Input | Hard | Needs the size and position of each drawn model to pick what the player clicks. |
| Selection & Danger Overlays | Hard | Needs the outline and position hooks of drawn models. |
| World & Map Generation | Soft | Follows the look rules of this document (cube, palette, matte material, light) and the colour mapping rule (Core Rule 16) when it draws the ground; it draws the ground, this system draws the resource nodes it places. |
| Accessibility | Soft | Needs shape backups for colour. |
| Combat, Rival Village AI (later) | Soft | Add unit kinds that need models. |

All rows are provisional except Simulation Core and Content Database, whose GDDs exist. The two-way link with Terrain, Biomes & Modifiers (its Interactions table lists this system as a reader of the palette base) and with World & Map Generation (its Interactions table lists this system) is already stated in those GDDs; the systems index row 5 already lists both as Depends On.

## Tuning Knobs

The five presentation values below live in a **presentation settings file owned by this system**, read at start and validated like the Content Database (a missing, non-numeric or out-of-range value is rejected with a clear message and the game does not start with it; file format and path are decided in an ADR, Open Questions). They are not in the Content Database, because they change only how things look, never the game. Each is a presentation value: changing it never changes the state hash.

| Knob | Current value | Safe range | Too high | Too low | Interactions |
|---|---|---|---|---|---|
| STEP_LENGTH | 0.8 m | 0.6 to 1.1 m (2.67 to 1.45 steps/s at speed 27) | Legs look slow and the unit seems to glide | Legs look frantic, like a cartoon scurry | Sets the cadence with unit speed: steps/s = speed in m/s / STEP_LENGTH (1.6 / 0.8 = 2) |
| WALK_SPEED_MIN | 0.05 m/s | 0.01 to 0.06 m/s | Slow units slide without walking (speed 1 is 0.0625 m/s, so it must stay below that) | Tiny movements make a standing unit twitch and turn | Also decides when facing's target updates (unit facing) |
| BLEND_RATE | 6 per s (0.17 s) | 3 to 12 per s (0.33 to 0.083 s) | The pose snaps between standing and walking | The pose lags the movement, so feet seem to slide at the start and stop | Blends in and out at the same rate; `walk_amount` moves linearly (`move_toward`) |
| AO_BRIGHTNESS | 0.6, 0.76, 0.89, 1.0 | level 0 from 0.4 to 0.8; never decreasing with level; level 3 stays 1.0 | Corners look flat and the depth of the cubes is lost | Corners go near black, hiding the palette (art bible: never fully black) | Multiplies the palette shade, whose factors run 0.55 to 1.25 |
| TURN_RATE | 2π rad/s (180° in 0.5 s) | π to 4π rad/s (1.0 to 0.25 s for 180°) | Turns snap, against the calm mood | Units turn like slow ships and seem to slide sideways | Together with unit speed it sets how wide a turning path looks; at 3x `dt` is 3 times larger |

**Ground colour constants.** The numbers of the ground shade rule (base shade 3, cap 2, height step 8, jitter at most 1) are fixed constants of Core Rule 16, not knobs, and equal those in World & Map Generation's Visual/Audio Requirements. If the screenshot of Acceptance Criterion 33 shows that mountains need a stronger gradient, they are moved to the presentation settings file (and Acceptance Criterion 25 extended); the jitter never exceeds 1, whatever the setting (Core Rule 6).

## Visual/Audio Requirements

This system draws everything the player sees of the models, so its look rules are those of the art bible. Audio is none: Audio reads the events of the frame itself.

- **One grain, real light.** Every model is made of the same 10 cm cube; a thing looks big because it uses more cubes. Light and matte materials do the realism.
- **Quiet ground, loud intent.** Land and materials stay in the muted base palette. Saturated colour belongs only to the tribe (banner, shield, sash, main roof), to selection and to danger; selection and danger are overlays, never part of a model.
- **Light.** The default state is a calm day: low warm backlight in the `#FFE3B8` family, cool shadows `#2E3A4A`, long soft shadows, a pale hazy sky and distance fog. The world changes mood through light, never by adding saturation. Dusk and night, hostile approach and era transition (art bible, Section 2) are provisional until the systems that trigger them exist.
- **The ground follows the same rules.** Ground columns are the same 10 cm cubes, the same palette, the same matte material and light, with the concave corners of every one-cube step darkened. Terrain colours are the quiet base colours (grass 2, steppe 1, sand 0, earth 3, rock 4, snow 9, shallow water 12, deep water 17); higher ground is a little lighter up to height 25 and no further, and a jitter of one shade breaks up flat areas (Core Rule 16). Snow is the palest ground (base 9, shades 3 to 5, up to 6 with jitter): whether it reads as quiet bone-white and not bright is judged on the screenshot of Acceptance Criterion 33.
- **Mountains.** Broad stair-stepped slopes up to 9.6 m, read by their steps and shades and by long soft shadows, never by new saturated colours (Core Rule 18).
- **Silhouettes.** Every unit is 18 cubes tall and carries exactly one exaggerated feature that survives at about 45 px tall: a tool or bundle for the villager, a long spear and round shield, a bow arc, a block of helmet and shield, a horse and rider pair. The shape is the same for the same job, ally or enemy; an enemy is told apart by tribe colour and banner pattern, never by a more menacing shape.
- **Effects driven by events (provisional, owners in brackets).** Thin smoke columns from lived-in buildings on a calm day; voxel shards on impact in the colours of the hit object, never blood (Combat); a slow warm lift on an era transition (Era Progression). All use cubes of the standard size.
- **Flow is read by shape and motion.** Goods are placed physically at regular spacing on carriers, stockpiles, carts and belts, so rhythm shows the flow (details in the Resources & Goods, Storage and Transport GDDs).

## Game Feel

None of its own beyond smoothness. Motion looks smooth at 60 fps despite the 10 Hz simulation, through interpolation: no visible stepping. A command applied on the next tick shows from that tick: the villager starts moving at the tick boundary, and its walking pose blends in over about 0.17 s. Feet never slide, and the cadence is a natural 2 steps per second at the villager's speed. On a slope or in snow the steps visibly slow (1.33 steps per second uphill at +45 %) and the unit rises and falls smoothly over the one-cube steps of the ground, never with a jump. The mood is calm and unhurried: no snapping turns, standing units breathe, a building under construction rises layer by layer. These qualities cannot be fully automated, so they are checked by the retained screenshot of Acceptance Criterion 23 and by a lead's playtest.

## UI Requirements

None for the player: the system draws the world and has no screen of its own. HUD & Era Panel, Selection & Danger Overlays and Menus & Settings draw the interface, and Selection & Danger Overlays reads the outline and position of each drawn model from this system. One development-only requirement: in debug builds a small overlay shows frame time, draw calls, triangle count and units drawn, so profiling (Acceptance Criterion 17) can read them. It is a development tool, not a player-facing screen, so it needs no UX spec.

## Cross-References

| This document references | Document | What is referenced | Why |
|---|---|---|---|
| Render interpolation formula | `design/gdd/simulation-core.md`, Core Rule 10 and Formulas | `drawn_pos = prev_pos + (curr_pos − prev_pos) × alpha` | Core Rule 9 and the drawn position formula here follow it |
| Events of the frame | `design/gdd/simulation-core.md`, Core Rule 11 | A per-frame buffer with the tick number on each event | Core Rule 12 reads it |
| Rendering never writes to the simulation | `design/gdd/simulation-core.md`, Core Rule 10 | The read-only rule | Core Rule 1 |
| The drawing lags one tick; picking must allow for it | `design/gdd/simulation-core.md`, Game Feel | The interpolation lag | Interactions with Camera & Input, Acceptance Criterion 22 |
| `sub_tile_units` (256) | `design/registry/entities.yaml` | The registered constant | The world scale formula |
| Footprints, ids, display names; speed 1 to 255 | `design/gdd/content-database.md`, Core Rules 2 and 6 and Formulas | The data this system reads; the maximum step per tick | Core Rules 4 and 5, `MAX_STEP`, the building fit formula |
| Visual identity, light, shapes, palette, no LOD, asset standards, provisional budget | `design/art/art-bible.md`, Sections 1 to 5 and 8 | The look rules and the performance budget; Section 4 still says "16 × 8 = 128" and must be updated to 18 × 8 = 144 (Open Questions) | Core Rules 3 and 6 to 14, Visual/Audio |
| Terrain types and their palette bases (grass 2, steppe 1, sand 0, earth 3, rock 4, snow 9, shallow water 12, deep water: base 17 after this revision) | `design/gdd/terrain-biomes-modifiers.md`, Core Rule 3, Formulas (M1 data set) and Visual/Audio Requirements | The base of the ground colour; its text still says palette base 0 to 15 and deep water as base 12 at shade 0, which this revision supersedes (Open Questions) | Core Rule 16, Acceptance Criterion 26 |
| The slowed unit shows slower steps with a fixed 0.8 m stride | `design/gdd/terrain-biomes-modifiers.md`, Visual/Audio Requirements and Core Rule 12 (`effective_speed`) | The walk cycle uses the distance really moved | Core Rule 10, the walk cycle example, Acceptance Criterion 32 |
| Ground drawn as columns of cubes: `column_height` 4 to 96, adjacent columns differ by at most 1, `ground_height_at`, `WATER_LEVEL` 8, resolution cost, the look | `design/gdd/world-map-generation.md`, Core Rules 5 and 11, Formulas (Ground column height) and Interactions (queries), Visual/Audio Requirements | What the ground is and what it asks of this system | Core Rules 15 to 18, the drawn height formula, Acceptance Criteria 26 to 34 |
| Terrain tables (provisional) | `design/gdd/content-database.md`, Interactions (a parallel revision adds them) | Where the terrain types and palette bases are stored; read through Terrain's `palette_base` | Core Rule 16 (not depended on in its final text) |
| Pillar "A believable diorama"; the 1,000-unit technical risk | `design/gdd/game-concept.md` | Pillar 5 and the technical challenges | Overview and Core Rule 14 |
| Existing implementation | `godot/src/voxel/`, `godot/src/units/`, `godot/src/buildings/` | The current voxel grid, mesher, palette, humanoid and hut | It differs in several places (Open Questions) |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4), **R** = review or profiling, **V** = retained screenshot with lead sign-off (`production/qa/evidence/`), **N** = cannot be assessed yet because it needs a budget that is NOT SET (the result is NOT ASSESSED, never a pass). Criteria 1 to 25 are unchanged in number; 26 to 34 were appended for the ground and the 144-colour palette.

| # | GIVEN / WHEN / THEN | Type |
|---|---|---|
| 1 | GIVEN the same seed and command list, WHEN a game runs 1,000 ticks with the rendering attached and again with no rendering, THEN the state hashes are equal at every 100th tick, and the rendering built its models and meshes with no window. | A |
| 2 | GIVEN a game state, WHEN 100 frames are drawn, THEN the state hash and the random generator state are unchanged. | A |
| 3 | GIVEN a state with a building, a villager, a tree and a villager carrying 5 wood, WHEN it is drawn, THEN each has a model and the carried wood is drawn on that villager. | A |
| 4 | GIVEN the drawn villager, WHEN its size is measured, THEN it is 1.8 m tall (18 cubes of 0.1 m); GIVEN position 1,408 sub-tile units, THEN it is drawn at 8.8 m; GIVEN the Chief's Hut model, THEN its occupied bounding box does not exceed 8.0 m (80 cubes, 5 tiles of 1.6 m), and the measured width and depth in cubes (about 77 to 80 today) are recorded by the test. | A |
| 5 | GIVEN every building id and resource node id in the Milestone 1 Content Database, WHEN each model is requested, THEN each returns a model; GIVEN the id `castle`, THEN a test build reports a programming error and a non-test build returns a one-cube placeholder. | A |
| 6 | GIVEN every building model, WHEN its width and depth in cubes are compared with its footprint times 16, THEN none is larger, using the occupied bounding box (Chief's Hut at most 80×80; Hut at most 64×64; Stockpile and Gatherers' Camp at most 32×32); GIVEN a fixture whose Hut footprint is 3×3 while its model is 64 cubes wide, THEN the check fails and names the building; GIVEN a rotation of 1 quarter turn, THEN width and depth swap. | A |
| 7 | GIVEN every model, WHEN its cubes are read, THEN each colour is a palette index from 0 to 143, every shape-script call passes a jitter parameter of at most 1, the surface roughness is 0.9, no image texture is used, and the number of material objects is at most the number of looks (fails today: `VoxelMesher.build_mesh` creates a material per mesh, Open Questions). | A |
| 8 | GIVEN one unit seen from the camera at 10 m and at 200 m, WHEN its mesh is read, THEN the triangle count is identical. | A |
| 9 | GIVEN entity id 42 drawn in two separate runs and after a save and load, WHEN its shade pattern and villager look are compared, THEN they are identical, and the simulation's random generator state is unchanged. | A |
| 10 | GIVEN previous 1,408 and current 1,536 sub-tile units, WHEN alpha is 0, 0.25 and 0.999, THEN the drawn positions are 8.8 m, 9.0 m and below 9.6 m; GIVEN a distance of 255, THEN it is blended; GIVEN a distance of 256 or more, THEN the unit is drawn at its current position; GIVEN a diagonal step of 180 on both axes (254.56), THEN it is blended, and of 181 on both axes (255.97), THEN it is a jump; GIVEN a new entity, THEN it is drawn at its current position at any alpha. | A |
| 11 | GIVEN a new unit (facing south) at `TURN_RATE` 2π and 60 frames per second at 1x, WHEN it moves east, THEN its facing reaches east (a 90° turn) within 0.25 s plus or minus one frame (15 frames, 14 to 16) and never overshoots; GIVEN it then moves west (a 180° turn), THEN it faces west within 0.5 s plus or minus one frame (30 frames, 29 to 31), turning clockwise seen from above; GIVEN a turn of 0° or a target equal to the facing, THEN the facing does not change; GIVEN the unit stops, THEN it finishes a turn in progress and then keeps its facing; GIVEN a movement slower than 0.05 m/s, THEN its target and facing do not change; GIVEN a loaded save, THEN every unit faces the default direction. | A |
| 12 | GIVEN a villager at speed 27 that has moved in a straight line on a continuing flat-grass route for at least 2 seconds (excluding the final tile), WHEN the unwrapped walk angle is read before and after the next 1 second (60 frames, 10 ticks at 1x), THEN it gained 6.283 radians (1.6 m / 0.8 m × π) within 5%; with 30 ticks in that second (3x) it gained 18.850 radians (3 times as much) within 5%; GIVEN a jump frame or a standing unit, THEN the angle did not advance; GIVEN a unit starting to walk, THEN `walk_amount` reaches 1 in 1/6 s (0.167 s) plus or minus one frame. | A |
| 13 | GIVEN the corner darkening, WHEN the side and corner cubes are (0,0,0), (1,0,0), (1,0,1) and (1,1,0), THEN the brightness factors are 1.0, 0.89, 0.76 and 0.6. | A |
| 14 | GIVEN a unit built with a red tribe colour and rebuilt with a blue one, WHEN the two models are compared, THEN only the cubes of banner, shield, sash and main roof differ, and no model contains the selection warm white `#FFF4D6`, and every tribe colour used is one of the six tribe palette colours, all of which are in the 144-colour palette (brick red base 8, cornflower base 14, ochre base 13, forest green base 15, plum base 16, bone base 7), checked for all six. The danger colour is added to this check when its hex is recorded in the art bible (Open Questions). | A |
| 15 | GIVEN a frame whose events create one entity, remove another, complete a building, and create and remove a third inside the same frame, WHEN the frame ends, THEN the first has a model, the second has none, the building shows its finished model, and the third was never built. | A |
| 16 | GIVEN a Hut under construction at 0%, 50% and 100% progress, WHEN it is drawn, THEN 0 layers, about half of the model's layers (within one layer) and all of them are visible (provisional until the Construction GDD). | A |
| 17 | GIVEN 1,000 villagers on screen on the minimum-spec machine, WHEN frames are timed, THEN frame time, draw calls and triangles are written to the profiling report and compared with the budget. The ceilings are NOT SET (art bible, Section 8), so until they exist the result is **NOT ASSESSED**, never a pass, and the story cannot close. | R |
| 18 | GIVEN 3 ticks in one frame, WHEN it is drawn, THEN a unit is drawn between its positions at tick 2 and tick 3 (never between positions more than one tick apart), the drawn position advanced by at most 4 ticks of movement since the previous frame (0.675 m at speed 27), the walk angle advanced by that drawn distance divided by 0.8 m × π, and the events of all 3 ticks are applied in tick order. | A |
| 19 | GIVEN a paused game, WHEN 120 frames are drawn, THEN positions, the walk angle and the facing are unchanged, and the breathing offset of a standing villager changes. | A |
| 20 | GIVEN a save loaded at tick 500 with 20 units, WHEN the next two frames are drawn, THEN every model was rebuilt, no unit moved across those frames, and every unit is drawn at its current position; GIVEN a new game created while another runs, THEN the old models are gone. | A |
| 21 | GIVEN a unit whose faction colour is unknown, WHEN it is drawn, THEN it is bone-coloured and a test build reports a programming error. | A |
| 22 | GIVEN a drawn villager at alpha 0.5, WHEN its world position is read for picking, THEN it equals the blended position, not the simulation's current position. | A |
| 23 | GIVEN the Milestone 1 village (Chief's Hut, 5 villagers, trees and rocks) in the strategy camera at calm day, WHEN a screenshot is taken, THEN it is retained in `production/qa/evidence/` and the lead confirms warm light with cool shadows, quiet ground and no saturated colour except the tribe's. | V |
| 24 | GIVEN a building with anchor tile (10, 20), footprint 5×5 and models of 77×77 and of 80×80 cubes, WHEN it is placed, THEN the model's north-west corner is at (16.1 m, 32.1 m) and at (16.0 m, 32.0 m); GIVEN a 4×4 footprint and a 60×40 model at rotation 1, THEN the box is 40 wide and 60 deep with margins of 1.2 m on X and 0.2 m on Z; GIVEN a marked front cube on the model, WHEN rotations 0, 1, 2 and 3 are drawn, THEN the front faces south (+Z), west (−X), north (−Z) and east (+X); GIVEN a model whose occupied box is 5 × 3 cubes and a marked cube at its north-west corner (offset (−2, −1)), WHEN it is turned one quarter turn, THEN the cube is at offset (1, −2), the north-east corner of the 3 × 5 box, whatever size the allocated grid has. Provisional until Simulation Core defines the anchor and rotation. | A |
| 25 | GIVEN a presentation settings file with a missing, non-numeric or out-of-range value for any of STEP_LENGTH, WALK_SPEED_MIN, BLEND_RATE, AO_BRIGHTNESS or TURN_RATE, WHEN it is read, THEN it is rejected with a message that names the value; GIVEN a valid file, THEN the values equal the Tuning Knobs table and are used by the formulas. Provisional until the file's format is decided in an ADR. | A |
| 26 | GIVEN a fixture map with one column of each Milestone 1 terrain type (grass, steppe, sand, earth, rock, snow, shallow water, deep water) at column height 17 and the jitter replaced by 0, WHEN each is coloured, THEN the bases are 2, 1, 0, 3, 4, 9, 12 and 17 and the indices are 20, 12, 4, 28, 36, 76, 100 and 140; GIVEN grass columns at heights 4, 9, 17, 25 and 96 with jitter 0, THEN the shades are 2, 3, 4, 5 and 5; GIVEN a terrain id with no palette base, THEN a test build reports a programming error and a non-test build draws it bone (base 7, shade 4). | A |
| 27 | GIVEN the palette, WHEN it is read, THEN it has 144 colours, index `b × 8 + s` is valid for `b` 0 to 17 and `s` 0 to 7 (the last is 143), base 16 at shade 4 is `#6A3E6E` and base 17 at shade 4 is `#24485A`, the colours of bases 0 to 15 and their indices are the same as before the growth, and the eight shade factors are unchanged (fails today: the code palette has 128 colours, Open Questions). | A |
| 28 | GIVEN a fixture ground with a column of 96 cubes (neighbours 95 and 96), WHEN the ground is drawn headlessly, THEN its top is 9.6 m above the bottom of the world, it has no gap or missing cube, and no column is drawn shorter or taller than its height times 0.1 m. | A |
| 29 | GIVEN columns 10 and 11 of 12 and 13 cubes and a unit at 168, 176 and 184 sub-tile units on X, WHEN its drawn height is read, THEN it is 1.2 m, 1.25 m and 1.3 m; GIVEN the unit walking from 168 to 184 at speed 27 at 60 fps and 1x, THEN its drawn height never changes by more than 0.03 m between two frames; GIVEN a shallow-water column of 7 cubes, THEN a unit on it is at 0.8 m; GIVEN a position outside the first or last column, THEN the height is that of the nearest column; GIVEN a building footprint over columns of 12, 13 and 14 cubes, THEN the model's bottom is at 1.4 m (provisional until Construction decides the levelling). | A |
| 30 | GIVEN seed 1, WHEN the ground colours of every column are computed in two separate runs and again after a save and load, THEN they are identical, every jitter is −1, 0 or +1 (0 for water), each of the three values is between 30 % and 37 % of the land columns, and the simulation's random generator state is unchanged. | A |
| 31 | GIVEN the whole ground of seed 1 and a fixture with columns of heights 4 and 96, WHEN every ground cube's colour is read, THEN each is a palette index from 0 to 143, its base is one of 0, 1, 2, 3, 4, 9, 12 and 17, land shades are 1 to 6 and water shades 4, and none is the selection warm white `#FFF4D6`. | A |
| 32 | GIVEN continuing routed straight-line fixtures on flat grass, repeated +3-cube grass ascents and flat snow, with base speed 27 and effective speeds 27/18/15, WHEN drawn displacement is integrated after warm-up over whole tile periods (10/15/18 ticks per tile, excluding the final route tile), THEN angle rates are 6.283185/4.188790/3.490659 rad per game second within 5%, or 18.849556/12.566371/10.471976 rad per real second at 3x, and all remain walking. GIVEN `dt` 0, THEN walk angle and facing do not change. | A |
| 33 | GIVEN a map region with mountains (heights up to 96 cubes), a river and a village in the strategy camera at calm day, WHEN a screenshot is taken, THEN it is retained in `production/qa/evidence/` and the lead confirms stair-stepped slopes with soft shadows, the ground colours of the terrain types with higher ground a little lighter, snow quiet and not bright, deep water darker than shallow water, the same palette as the models, and no ground vanishing at the far end of the map. | V |
| 34 | GIVEN the whole 128 × 128 ground with mountains and 1,000 villagers on screen on the minimum-spec machine, WHEN frames are timed, THEN frame time, draw calls and triangles of the ground and of the units are written to the profiling report and compared with the budget. The ceilings and the ground-mesh strategy (an ADR) are NOT SET, so the result is **NOT ASSESSED**, never a pass, and the story cannot close; the estimate to compare with is about 4.2 million columns and 8.4 million top-face triangles for the whole ground. | N |

Coverage: criteria 1-2 cover Core Rule 1; 3 covers Rule 2; 4 covers Rule 3 and the world scale formula; 5 covers Rule 4; 6 covers Rule 5 and the building fit formula; 24 covers Rule 5 (anchor, centring) and the rotation and front in Rule 9, with the model placement rule; 7 covers Rule 6; 8 covers Rule 7; 9 covers Rule 8; 10-11 cover Rule 9, the drawn position formula and the unit facing formula; 12 covers Rule 10 and the walk cycle formula; 25 covers the Tuning Knobs; 13 covers the corner darkening formula; 14 covers Rule 11 (all six tribe colours); 15 covers Rule 12; 16 covers Rule 13; 17 covers Rule 14 and the draw cost arithmetic; 18-21 cover the edge cases that could ship broken (several ticks per frame, pause, load and new game, unknown tribe colour); 22 checks the link to Camera & Input; 23 checks the look against the art bible. For the ground: 26 and 31 cover Rule 16 and the ground colour formula (26 the mapping per terrain type, 31 no colour outside the palette), 27 covers the 144-colour palette of Rule 6, 28 covers Rule 15 and the tall columns of Rule 18, 29 covers Rule 17 and the drawn height formula, 30 covers the determinism of Rule 16 (with Rule 8), 32 covers the slowed unit of Rule 10, 33 checks the mountains and the ground look (Rules 15 and 18, and the camera and draw distance requirements as far as a screenshot shows them) and 34 covers the ground part of Rule 14 and the draw cost arithmetic. The far plane and the camera clearance of Rule 18 are Camera & Input's to test.

## Open Questions

- Which technique gives about 1 draw call per unit (shared batches, instancing, or one skinned mesh per unit), and when does face merging (greedy meshing) become worth its cost? (To be decided in an ADR, with `/perf-profile`.)
- What are the triangle, draw-call and memory ceilings, and which machine is the minimum-spec reference? (NOT SET in the art bible; the owner decides after profiling.)
- Where does a faction's tribe colour live? (Proposal: a factions table in the Content Database; owner: Content Database at its next revision, and Rival Village AI.)
- Which unit kinds exist and how is a villager's look chosen? (Owner: Villager Jobs and Combat GDDs; the choice is only a picture, made from the entity id.)
- How are the stages of a building under construction drawn? (Owner: Construction GDD; Core Rule 13 is provisional.)
- What triggers dusk and night, hostile approach and the era transition, and where does time of day come from? (Owners: a future time-of-day decision, Combat, Era Progression.)
- How are goods drawn on carriers, stockpiles, carts and belts? (Owners: Resources & Goods, Storage & Stockpiles, Transport & Automation GDDs.)
- The Content Database GDD's Dependencies table does not list this system as a reader. (To be aligned at its next revision; it is approved, so it is not edited here.)
- The ground is now answered by World & Map Generation's revision (Core Rule 11: columns of 10 cm cubes, shared palette, colour by terrain type); the ground-mesh strategy (chunks, culling, face merging, side faces, shadow range) is an ADR. (Owner: World & Map Generation with the technical director, using `/perf-profile`; Acceptance Criterion 34.)
- Salt for the ground colour jitter (`S_GROUND` in Formulas): a salt no other part of the map uses, and the exact jitter function, since this system only requires a pure integer function of the seed and the column. (Owner: World & Map Generation, in its salt table.)
- Does a unit in shallow water stand at the water surface (`WATER_LEVEL`, 8 cubes), as Core Rule 17 says, and is `WATER_LEVEL` readable by this system? (Owner: World & Map Generation to confirm.)
- A building on ground that is not level: does Construction level the footprint, or limit the slope? Core Rule 17 rests the model at the highest column under its footprint until then. (Owner: Construction GDD.)
- Camera & Input must keep the far plane at least 290 m (the map diagonal, 289.6 m) and the camera above the ground under it; and whether units and buildings behind mountains are shown through relief is for Selection & Danger Overlays. (Owners: Camera & Input, Selection & Danger Overlays.)
- Terrain cadence wording resolved: both documents describe slower steps with a fixed 0.8 m stride (Core Rule 10 and AC 32).
- Simulation Core's state must expose, for the rendering, a building's anchor tile (north-west corner tile of its footprint), its rotation (0 to 3 quarter turns clockwise), its build progress, and the goods carried per carrier and per stockpile. None exists today, so Core Rules 5, 9 and 13 and the building rows of Interactions are provisional. (Owner: Simulation Core, to be added at its next revision; it is approved, so it is not edited here.)
- Where do the presentation values (STEP_LENGTH, WALK_SPEED_MIN, BLEND_RATE, AO_BRIGHTNESS, TURN_RATE) live and in what format? (Proposal: a presentation settings file owned by this system, read at start and validated like the Content Database, not in the Content Database; format and path to be decided in an ADR.)
- The danger colour has no hex in the art bible (only "orange-red", Section 4). Its hex must be recorded there; after that, Acceptance Criterion 14 also checks that no model contains it. (Owner: the art bible, at its next revision.)
- **Palette growth decided (owner, 2026-11-30, decision log):** the palette grows from 16 to 18 bases, 144 colours, by adding base 16 plum `#6A3E6E` and base 17 deep water `#24485A`, both already in the art bible. Follow-ups, none done here: the art bible Section 4 text ("one of the 128 palette shades (16 base colours × 8 shades)") must be updated to 18 × 8 = 144 (owner: art bible); `godot/src/voxel/voxel_palette.gd` must add the two bases and its 0 to 127 index range and comments must become 0 to 143 (owner: implementation; Acceptance Criterion 27 fails until then); **the Terrain, Biomes & Modifiers GDD** (Core Rule 3 and Acceptance Criterion 15 say palette base 0 to 15; the M1 table and Visual/Audio give deep water as base 12 at shade 0) and **the World & Map Generation GDD** (Visual/Audio Requirements and its Cross-References, "16 × 8 palette", deep water drawn as base 12 at shade 0) must follow: deep water is base 17 at shade 4 (`#24485A`) and the base range is 0 to 17 (owners: those GDDs at their next revision; both are approved, so they are not edited here).
- The code has no unit facing or turn logic today (the humanoid model never rotates towards its movement); the unit facing formula and `TURN_RATE` are new work.
- Known gaps between this GDD and the code today, to become story items: the mesher's default cube size is 0.15 m and must be 0.1 m; the walk step length is 0.55 m and must be 0.8 m (verify with a screenshot); `VoxelMesher.build_mesh` creates a new material for every mesh through `create_material()`, so Acceptance Criterion 7's check of the number of materials fails until one material per look is shared; and the code palette has 128 colours and must have 144 (Acceptance Criterion 27).
