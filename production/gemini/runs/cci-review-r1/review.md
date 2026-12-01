Verdict: NEEDS REVISION
Blocking: 5   Recommended: 7

## Blocking

1. **Detailed Design — Core Rule 2 (line 33): internal contradiction on `yaw = 0` look direction.**
   Quoted: *"Yaw has no limit; the default is 0 (looking toward increasing z, so the screen's up is the map's north, z decreasing; Formulas)."*
   Under Core Rule 1 (`pos = T + D × (cos(pitch) × sin(yaw), sin(pitch), cos(pitch) × cos(yaw))`) and Formulas (`forward = (−sin(yaw), 0, −cos(yaw))`), at `yaw = 0` the camera sits south of the target at `+Z` (e.g., `z = 184.80` for `T.z = 100`) and looks toward **decreasing `z`** (`−Z`, map north), not increasing `z`. Core Rule 2 contradicts Core Rule 1, Formulas, `camera_ref.py`, and the second half of its own parenthetical.

2. **Detailed Design — Core Rules 6, 7, 15 & Formulas (lines 41, 43, 59, 101): `ground_height_at` argument/return unit mismatch with World & Map Generation, missing `× 0.1` in Core Rule 7, and out-of-bounds upper edge at `204.8 m`.**
   Quoted: Core Rule 6: *"moves towards `ground_height_at(x, z)` (World & Map Generation, in metres: cubes × 0.1)"*; Core Rule 7: *"below `ground_height_at(camera x, camera z) + CLEARANCE` (`CLEARANCE` = 1.5 m...)"*; Formulas: *"cam_y' = max(cam_y, ground_height_at(cam_x, cam_z) × 0.1 + 1.5)"*.
   - In `design/gdd/world-map-generation.md` (Interactions — Queries, line 72), `ground_height_at(position)` takes a **position in sub-tile units** (`0` to `MAP_SIZE × 256 − 1`, i.e., `0..32,767`, defined as `column_height(position.x // 16, position.z // 16)`) and returns a **whole number of cubes** (`4..96`), with `column_height` valid on `0..MAP_SIZE × 16 − 1` (`0..2047`). Passing camera/target coordinates `(x, z)` or `(cam_x, cam_z)` in **metres** directly to `ground_height_at` is a false interface claim and a 160× scale error (`1 m = 160` sub-tile units, or `10` columns).
   - Core Rule 7 adds `ground_height_at(camera x, camera z)` (cubes) directly to `CLEARANCE` (`1.5 m`) without multiplying by `0.1`, contradicting both World & Map Generation and Formulas line 101.
   - Core Rule 6 clamps `T.x, T.z` to `0..204.8 m` inclusive, and Core Rule 7 queries `ground_height_at` outside the map. At `204.8 m`, the column index is `2048` (`sub_pos = 32,768`), which is out of bounds for `column_height(0..2047)`; the spec must explicitly convert metres to column indices and clamp to `0..MAP_SIZE × 16 − 1` before calling `column_height` (or define a clamped metre-space helper).

3. **Overview, Core Rule 2, Formulas, Game Feel & Acceptance Criterion 19 (lines 17, 33, 93, 122, 169, 211): wrong villager pixel-height formula and numbers (omits `pitch = 32°` foreshortening), making AC 19 impossible to pass.**
   Quoted: Formulas (line 93): *"`visible_h(D) = 2 × D × tan(FOV / 2)` with FOV 24°, so `visible_h = 0.4252 × D` metres ... A villager (1.8 m) is `1.8 × S / visible_h(D)` pixels tall; at 1080 p and `D` = 100 m: 25.4 px/m and 45.7 px."* Examples (line 122): *"`D` 15: a villager 304.9 px; `D` 260: 17.6 px; the distance that gives exactly 45 px is 101.6 m."* AC 19 (line 211): *"GIVEN the default camera (`D` 100, pitch 32°) and a villager, WHEN a screenshot is taken at 1080 p, THEN the villager is about 45 px tall (within 5 px) ... GIVEN `D` 15, THEN about 305 px."*
   - `1.8 × S / visible_h(D)` computes the screen height of a segment perpendicular to the view ray (`pitch = 0°`), ignoring that a villager stands vertically along world `+Y` while the camera looks down at `pitch = 32°` (foreshortening factor `cos(32°) ≈ 0.848`, plus near-field perspective at `D = 15 m`).
   - Exact perspective projection of `(100, 0, 100)` to `(100, 1.8, 100)` at `FOV = 24°`, `pitch = 32°`, `1920 × 1080` gives **39.15 px** at `D = 100 m`, **276.1 px** at `D = 15 m`, and **15.0 px** at `D = 260 m`. Reaching `45 px` at `pitch = 32°` requires **D = 87.1 m** (not `101.6 m`).
   - Because `39.15 px` is outside `45 ± 5 px` (`40..50 px`) and `276.1 px` is ~29 px below `305 px`, AC 19 fails by construction at `D = 100, pitch = 32°`. Either the default distance `D` must be adjusted (e.g., ~87 m) or the formula, examples, and AC 19 expectations must account for `pitch = 32°`.
   - Also in Formulas line 93, `2 × tan(12°) = 0.425113...`, which rounds to `0.4251`, not `0.4252`.

4. **Acceptance Criteria — AC 7 (line 199): misstated and geometrically impossible clearance fixture.**
   Quoted: *"GIVEN a camera whose position would be at 3 m above the ground at its xz where the ground reaches 4 m, WHEN the camera is placed, THEN its height is raised to ground + 1.5 m = 5.5 m and it still looks at the target"*.
   - Literally, a camera "3 m above the ground ... where the ground reaches 4 m" is at world height `y = 7 m`, which is already above `5.5 m` and would not be raised.
   - Even if intended as world height `y = 3 m`, under Core Rules 1–2 (`D ∈ [15, 260] m`, `pitch ∈ [25°, 55°]`) and `T.y ≥ 0 m` (`≥ 0.4 m` on any valid map), the lowest possible unraised camera height is `cam_y = 0 + 15 × sin(25°) = 6.34 m` (`7.24 m` for land `T.y ≥ 0.9 m`). No valid camera can ever be placed at `y = 3 m` or trigger clearance over `4 m` ground. The fixture must use a taller ground column (e.g., `T` on lowland `y = 0.9 m`, `D = 15 m`, `pitch = 25°` giving `cam_y = 7.24 m`, over mountain ground of `8.0 m` or `9.6 m` so it is raised to `9.5 m` or `11.1 m`).

5. **Detailed Design — Core Rule 5 & Formulas (lines 39, 95): held-key zoom rate is contradictory and unimplementable.**
   Quoted: *"One wheel notch (or one press of the zoom-in key `+`) multiplies the wanted distance by `1 / 1.12` when zooming in and by `1.12` when zooming out; the held key changes it continuously at the same rate (about 1.8 per second)."*
   `1.12` is a per-notch factor, not a per-second rate, so "at the same rate" has no defined value, and `Formulas` (line 95) gives no formula for held-key zoom. A programmer cannot tell whether `1.8 per second` means `D_wanted ×= 1.8^dt` (about 5.19 notches/s) or `1.8` notches/s (`D_wanted ×= 1.12^(1.8 × dt)` ≈ `1.226^dt`). State the exact continuous formula in Formulas.

## Recommended

1. **Completeness (standard tier — advisory): missing `## Tuning Knobs` section.**
   At `workflow: standard`, Tuning Knobs is advisory (not blocking), but `Formulas` already labels `PAN_SPEED_FACTOR` as `constant (tuning)` and Open Questions lists pitch/zoom limits, smoothing rates, and drag/edge thresholds as starting values. Adding a concise Tuning Knobs table with safe ranges will keep this GDD aligned with sibling GDDs.

2. **Core Rules 6, 7, 15 (lines 41, 43, 59): specify water surface (`WATER_LEVEL = 8` cubes = `0.8 m`) vs riverbed height.**
   In `world-map-generation.md` and `voxel-rendering-models.md` (Core Rule 17), `column_height` returns `4` (deep water) or `7` (shallow water) while water is drawn up to `WATER_LEVEL = 8` cubes (`0.8 m`). State explicitly whether ground following, camera clearance, and `pick_ground` use `max(column_height, WATER_LEVEL) × 0.1` so clicks on the river hit the visible water surface rather than the submerged bed.

3. **Core Rule 2 (line 33): clarify "at 260 m the whole 204.8 m map side is in view".**
   At `D = 260 m`, `pitch = 32°`, `1920 × 1080` looking at the map centre `(102.4, 0, 102.4)`, the vertical (north–south) ground span is `235.6 m` (fits one side if panned slightly south), while the horizontal (east–west) span at mid-screen is `196.3 m < 204.8 m` and the SW/SE map corners are off-screen. Clarify that this is approximate or applies along depth, not full-map framing.

4. **Interactions & Dependencies (lines 81, 83, 152, 154, 160): clarify interpolation ownership and cross-doc links.**
   `Interactions` and `Dependencies` list `Simulation Core` as providing `prev_pos` and `curr_pos` for interpolation while also listing `Voxel Rendering & Models` as providing the interpolated `drawn_pos` (and `Time Controls`'s `alpha` is not listed as an upstream dependency). Simplify so Camera & Input reads only the already-interpolated drawn position and bounding box from Voxel Rendering & Models (matching `voxel-rendering-models.md` Interactions, line 64). Also note for future alignment: `world-map-generation.md` and `design/gdd/systems-index.md` (row 4) do not yet list Camera & Input's dependency on World & Map Generation (the index gap is already in Open Questions), and `design/registry/entities.yaml` `referenced_by` lists (`tile_cubes`, `cube_size_m`, `map_size_tiles`, `ground_column_height`) should add `design/gdd/camera-input.md` upon approval.

5. **Core Rules 4 & 10 (lines 37, 49): specify rotation sign conventions and focus ease-out curve.**
   Core Rule 4 does not state whether Q increases or decreases yaw, nor the sign convention for mouse-drag yaw/pitch. Core Rule 10 says "ease out" in `0.4 s` without naming the curve in Formulas (e.g., `1 − (1 − t)^3` vs quadratic).

6. **Core Rules 15, 16, 17 & Formulas (lines 59, 61, 63, 103): picking edge cases, pixel-centre convention, and performance.**
   - `pick_ground` when the camera is outside the map or high above `HEIGHT_MAX × 0.1 = 9.6 m`: clip/advance the ray to the map's 3D bounding box `[0, MAP_SIZE × 1.6] × [0, HEIGHT_MAX × 0.1] × [0, MAP_SIZE × 1.6]` before marching in `0.1 m` steps, so rays starting outside the map do not immediately return `none` and `pick_box` with up to 1,000 units does not perform ~5.5 million empty column steps per frame.
   - `pick_entities`: state that sorting and ground-occlusion comparison use ray-entry distance `t_near` and break equal-distance ties deterministically by entity id (Voxel Rendering Edge Cases allows two entities at the same position).
   - `pick_box`: explicitly reject entities whose bounding-box centre is behind the camera (`z_cam <= 0`) before projecting to screen coordinates.
   - State the pixel-centre convention `(u + 0.5) / W`, `(v + 0.5) / H` (used by `camera_ref.py`) in Formulas.

7. **Acceptance Criteria 4, 9, 13 (lines 196, 201, 205): tighten test fixture details.**
   - AC 4: exponential smoothing approaches `D_wanted` asymptotically; specify a settle duration and tolerance (e.g., within `0.01 m` after `1 s`).
   - AC 9: specify whether the `6 px` drag threshold is Euclidean distance and that the fixture runs at 100% interface scale.
   - AC 13: note that the test fixture must use a fast unit (e.g., speed ≥ 200 sub-tile units/tick) for `curr_pos` to be more than one villager width (`0.6 m`) away from `drawn_pos` at `alpha = 0.5` (a default speed-27 villager moves only `0.16875 m/tick`, so its half-tick offset is `0.084 m`).

## Checked and correct

1. **Completeness (standard workflow tier):** All 6 required sections (`Overview`, `Detailed Design`, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) plus `Summary`, `Player Fantasy`, `Visual/Audio Requirements`, `Game Feel`, `UI Requirements`, `Cross-References`, and `Open Questions` are present and populated.
2. **Camera position formula and AC 1:** Recomputed with `camera_ref.py` — for `T = (100, 0, 100)`, `pitch = 32°`, `D = 100`, `yaw = 0` gives `(100.0, 52.9919, 184.8048)` and `yaw = 90°` gives `(184.8048, 52.9919, 100.0)`, both within `0.01 m` of the stated values.
3. **Ground-picking examples and AC 2:** Recomputed with `camera_ref.py` — pixels `(959, 539)`, `(960, 100)`, `(960, 1000)`, `(100, 539)` on flat ground `y = 0` hit tiles `(62, 62)`, `(62, 34)`, `(62, 79)`, `(41, 62)` respectively; on `y = 3.0 m`, `(959, 539)` hits `(99.9814, 3.0, 104.7660)` → `(99.98, 3.0, 104.77)`.
4. **Zoom notch math, smoothing factor, and ACs 4–5:** `100 × 1.12 = 112.0`, `100 / 1.12 = 89.2857` (`89.29`), `log(2.6) / log(1.12) = 8.43` notches (`8.4`), `1 − exp(−10 / 60) = 0.153518` (`0.1535`), `100 + 12 × 0.153518 = 101.842` (within `0.01` of `101.84`).
5. **Pan speed, rotation speed, and AC 6:** `0.35 × 15 = 5.25 m/s`, `0.35 × 100 = 35 m/s`, `0.35 × 260 = 91 m/s`, `204.8 / 35 = 5.85 s` ("about 6 s"), `1.6 rad/s = 91.67°/s` ("about 92°/s"), diagonal normalisation `1 / √2 = 0.7071`.
6. **Far plane & near plane (Core Rule 8, AC 18) vs Voxel Rendering Core Rule 18:** Map diagonal is `204.8 × √2 = 289.63 m` (`289.6 m`), `260 + 289.6 = 549.6 m`, exact worst-case camera-to-corner distance at `D = 260, pitch = 25°` is `538.7 m`, all safely inside `FAR = 600 m` (satisfying Voxel Rendering Core Rule 18's `≥ 290 m` requirement); near plane `0.1 × D` gives `1.5 m` at `15 m` and `26 m` at `260 m`.
7. **Sibling & art-bible references (except the `ground_height_at` contract in Blocking #2):** Voxel Rendering Core Rules 3 (`10 cm` cube, `16` cubes = `1.6 m` tile), 5 (occupied bounding box), 18 (far plane and mountain clearance) and its Interactions row for Camera & Input; Simulation Core Core Rule 10 & Game Feel (one-tick interpolation lag, read-only); Art Bible Sections 2, 3, 7, 8 (`32°` pitch, `24°` FOV, `1.8 m` / `~45 px` target, distance fog, keyboard-only accessibility, `100 / 125 / 150%` UI scale); Registry constants (`tile_cubes = 16`, `cube_size_m = 0.1`, `map_size_tiles = 128`) all match.
8. **Dependency graph check:** Upstream GDDs `voxel-rendering-models.md`, `world-map-generation.md`, and `simulation-core.md` all exist in `design/gdd/`. Downstream systems (`Selection & Commands`, `HUD & Era Panel`, `Selection & Danger Overlays`, `Time Controls`, `Villager Jobs`, `Menus & Settings`, `Save/Load`) do not have GDDs yet (`Not Started` in `systems-index.md`), which is expected for an early Core-layer GDD.
