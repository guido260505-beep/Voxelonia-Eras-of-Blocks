Verdict: NEEDS REVISION
Blocking: 2   Recommended: 5

## Blocking

1. **Detailed Design — Core Rule 4 (line 37) contradicts Core Rule 1 (line 31), Formulas (line 91), Examples (line 143) and AC 1 (line 231) on yaw orbit direction.**
   Core Rule 4 states: `"Q and E turn the yaw at 1.6 rad/s (about 92°/s): Q decreases yaw (the camera orbits counter-clockwise seen from above) and E increases yaw (clockwise)."`
   Under Core Rule 1 and Formulas (`pos = T + D × (cos(pitch) × sin(yaw), sin(pitch), cos(pitch) × cos(yaw))`) and the project's world coordinate system (+X = east, +Z = south, −Z = north, +Y = up; `voxel-rendering-models.md` Core Rule 3, `world-map-generation.md` Core Rule 3):
   - At `yaw = 0°`, the camera sits at `(100.0, 52.99, 184.80)` — directly south (+Z, 6 o'clock on a north-up map) of `T = (100, 0, 100)`.
   - Increasing `yaw` from `0°` to `+90°` moves the camera to `(184.80, 52.99, 100.0)` — directly east (+X, 3 o'clock), as confirmed by Examples (line 143) and AC 1 (line 231). Moving from 6 o'clock to 3 o'clock seen from above is **counter-clockwise**, not clockwise.
   - Decreasing `yaw` from `0°` to `−90°` moves the camera to `(15.20, 52.99, 100.0)` — directly west (−X, 9 o'clock). Moving from 6 o'clock to 9 o'clock seen from above is **clockwise**, not counter-clockwise.
   A programmer cannot satisfy both `"Q decreases yaw"` and `"the camera orbits counter-clockwise seen from above"` under Core Rule 1's formula. Either swap the parenthetical orbit descriptions (decreasing yaw = clockwise seen from above; increasing yaw = counter-clockwise) or swap which key increases/decreases yaw (and check `"dragging right increases yaw"` in the same rule for consistency).

2. **Acceptance Criteria — AC 2 (line 232) and Formulas — Examples (line 146) fail against the GDD's own `surface_height_m` formula (Core Rules 6 and 15, Formulas lines 93–98).**
   AC 1 (line 231) defines the test-fixture camera with `T = (100, 0, 100) m`, `yaw = 0`, `pitch = 32°`, `D = 100 m`, and AC 2 (line 232) states: `"GIVEN the same test-fixture camera, WHEN pick_ground is called for the pixels (959, 539), (960, 100), (960, 1000) and (100, 539), THEN the tiles are (62, 62), (62, 34), (62, 79) and (41, 62) on flat ground."`
   However, Core Rule 6 (line 41), Core Rule 15 (line 59), and Formulas (line 96) define `pick_ground` using `surface_height_m(x, z) = max(ground_height_at((sub_x, sub_z)), WATER_LEVEL) × 0.1` with `WATER_LEVEL = 8` cubes (`0.8 m`). Therefore `surface_height_m` can never return `0.0 m`: its minimum is `0.8 m` (and on valid flat land, `LAND_MIN = 9` cubes = `0.9 m`). Recomputing AC 2 with `T = (100, 0, 100)` against `y = 0.8 m` (or `y = 0.9 m`) gives:
   - `(959, 539)` → `(99.98, 0.80, 101.24)` → tile `(62, 63)` (not `(62, 62)`)
   - `(960, 100)` → `(100.03, 0.80, 56.82)` → tile `(62, 35)` (not `(62, 34)`)
   - `(960, 1000)` → `(100.02, 0.80, 127.39)` → tile `(62, 79)`
   - `(100, 539)` → `(66.67, 0.80, 101.24)` → tile `(41, 63)` (not `(41, 62)`)
   Three of the four pixels fail. To keep the same expected tiles `(62, 62)`, `(62, 34)`, `(62, 79)`, `(41, 62)` while obeying `surface_height_m` (`WATER_LEVEL = 8`, `LAND_MIN = 9`), shift both the fixture target and the flat ground to a valid constant height such as `y = 0.9 m` (`T = (100, 0.9, 100)` on flat land of `9` cubes; the relative ray geometry and `(x, z)` hits are unchanged), or explicitly state that the test fixture bypasses `WATER_LEVEL` with `surface_height_m = 0`. (Likewise note in Examples line 148 that the `y = 3 m` hit `(99.98, 3.0, 104.77)` assumes `T.y = 0`.)

## Recommended

1. **Open Questions (line 262) — Include `sub_tile_units` in the registry `referenced_by` follow-up list.**
   Core Rule 6 (line 41), Formulas (line 93), and AC 13 (line 243) reference `sub_tile_units` (`256` per tile), which is registered in `design/registry/entities.yaml`, but line 262 only lists `tile_cubes`, `cube_size_m`, `map_size_tiles`, `water_level_cubes`, and `ground_column_height`. Add `sub_tile_units` to that list.

2. **Detailed Design — Core Rule 3 (line 35) — Clarify the reference plane for grab-pan (`camera_grab_pan`).**
   Core Rule 3 says `"hold the right mouse button and move more than 6 px: the ground point under the cursor follows the cursor"`, without specifying whether subsequent drag frames intersect the horizontal plane at the initial grabbed ground point's height (`y_grab`) or re-march against varying terrain (which can jump on hills or return `none` near the map edge), nor what happens if the initial right-press missed the ground. Specifying intersection against the horizontal plane `y = y_grab` removes guesswork.

3. **Detailed Design — Core Rule 7 (line 43) — Clarify that clearance adjusts placed `cam_y` without mutating stored `pitch` or `D`.**
   Core Rule 7 raises `cam_y` to `surface_height_m + CLEARANCE` after placing the camera by Core Rule 1 and notes `"the pitch becomes steeper"`. Stating explicitly that this adjustment is per-frame on the placed camera position and does not overwrite stored `pitch` or `D` (so panning off a mountain restores the player's tilt) prevents accidental state mutation.

4. **Formulas — Variables table (lines 121–140) and Tuning Knobs (lines 185–198) — Include remaining numeric constants.**
   Four numeric constants defined in Core Rules do not appear in the Variables table or Tuning Knobs: Q/E rotation speed (`1.6 rad/s`, Core Rule 4), mouse-drag rotate/tilt sensitivity (`0.005 rad/px`, Core Rule 4), maximum frame `dt` clamp (`0.1 s`, Core Rule 9), and focus-glide duration (`0.4 s`, Core Rule 10). Adding them to the Variables table (and rotation speed / sensitivity to Tuning Knobs if tunable) keeps all numeric parameters in one place.

5. **Acceptance Criteria — AC 6 (line 236) — Add a numeric tolerance for the diagonal pan check.**
   AC 6 says `"moves 0.707 of each per axis"` (`1 / sqrt(2) = 0.70710678...`). Adding an explicit tolerance (e.g., `within 0.01 m`, matching ACs 1, 4, 5, and 20) makes the automated test assertion unambiguous.

## Checked and correct

1. **Completeness (`standard` workflow, `lean` review mode):** All 6 required sections (`Overview`, `Detailed Design`, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) and both advisory sections (`Player Fantasy`, `Tuning Knobs`), plus `Summary`, `Visual/Audio Requirements`, `Game Feel`, `UI Requirements`, `Cross-References`, and `Open Questions`, are present and substantive.
2. **Camera placement & projection math (recomputed in Python against `camera_ref.py`):**
   - `D = 100, yaw = 0, pitch = 32°, T = (100, 0, 100)` → `(100.0000, 52.9919, 184.8048)`; `yaw = 90°` → `(184.8048, 52.9919, 100.0000)` (matches Examples and AC 1).
   - `2 × tan(12°) = 0.425113` (`0.4251`); `visible_h(87) = 36.9848 m` (`36.98 m`).
   - Projected 1.8 m villager height at 1080 p, `pitch = 32°`: `45.07 px` at `D = 87 m` (exact `45 px` at `87.13 m`), `276.09 px` at `D = 15 m`, `39.15 px` at `D = 100 m`, `14.97 px` at `D = 260 m` (all match Formulas, Examples, and AC 19).
   - View span at `D = 260 m`, `pitch = 32°`, 16:9: horizontal span at mid-screen `196.39 m` (exact frustum `196.50 m`), north–south ground span `235.59 m` (exact `235.87 m`) — matches `"about 196 m horizontally at mid-screen and 236 m north–south"` in Core Rule 2 and Game Feel.
3. **Pan, zoom, smoothing, clearance, and draw-distance math (recomputed in Python):**
   - Pan speeds (`0.35 × D`): `5.25 m/s` at 15 m, `30.45 m/s` at 87 m (`204.8 / 30.45 = 6.73 s`), `35.0 m/s` at 100 m (`204.8 / 35 = 5.85 s`), `91.0 m/s` at 260 m (matches Core Rule 3, Examples, AC 6).
   - Zoom steps & held-key zoom: `87 × 1.12 = 97.44`, `87 / 1.12 = 77.68`, `87 → 260` = `9.66` notches (`9.7`); `100 × 1.12 = 112.0`, `100 / 1.12 = 89.29`, `100 → 260` = `8.43` notches (`8.4`); `1.12^5 = 1.76234`, `100 × 1.12^5 = 176.23`, `100 / 1.12^5 = 56.74` (matches Core Rule 5, Formulas, Examples, AC 4, AC 20).
   - Smoothing: `1 − exp(−10 / 60) = 0.153518`; AC 5 gives `100 + 12 × 0.153518 = 101.8422 m` (within `0.01 m` of `101.84 m`); AC 4 after `1 s` settles to `111.9995 m` and `89.2862 m` (within `0.01 m` of `112.0 m` and `89.29 m`).
   - Clearance fixture (Examples line 149, AC 7): `0.9 + 15 × sin(25°) = 7.2393 m` (`7.24 m`), raised to `9.6 + 1.5 = 11.1 m` over a 96-cube mountain. Verified also that the near plane `0.1 × D = 1.5 m` at `D = 15 m` does not clip a max-slope (`3 cubes / tile`) mountain inside the 24° FOV (`min z_cam = 1.716 m > 1.5 m`).
   - Far plane (Core Rule 8): map diagonal `204.8 × √2 = 289.63 m`, `260 + 289.63 = 549.63 m < 600 m`, satisfying Voxel Rendering & Models Core Rule 18 (`>= 290 m`).
   - Unit conversion (Core Rule 6, AC 8): `1 tile = 1.6 m = 256 sub-tile units` → `1 m = 160 sub-tile units`; `204.8 × 160 = 32,768` clamps to `32,767`, and `32,767 // 16 = 2,047` (last column).
   - AC 13 interpolation fixture: `200 sub-tile units/tick × 0.00625 m = 1.25 m/tick`, half-tick offset `0.625 m > 0.6 m` villager width (`6 cubes`, art bible Section 1).
4. **Sibling GDDs, Art Bible, and Registry consistency:**
   - `design/gdd/voxel-rendering-models.md`: Core Rules 3 (10 cm cube, 16 cubes = 1.6 m), 5 (occupied bounding box), 17 (water surface at `WATER_LEVEL = 8`), 18 (far plane >= 290 m, camera above ground / never inside mountain), and Interactions/Dependencies rows for Camera & Input all match.
   - `design/gdd/world-map-generation.md`: `ground_height_at(position)` (sub-tile units → cubes, `column_height(x // 16, z // 16)`), `in_bounds`, `MAP_SIZE = 128` (`204.8 m`), `WATER_LEVEL = 8` cubes, `HEIGHT_MAX = 96` cubes, and `4..96` range all match.
   - `design/gdd/simulation-core.md`: Core Rule 10 (`prev_pos`, `curr_pos` interpolation, read-only) and Game Feel (one-tick lag for picking) match.
   - `design/art/art-bible.md`: Strategy camera (`~32°` pitch, `24°` FOV, `~45 px` villager), distance fog, keyboard usability / no gamepad, and `100 / 125 / 150 %` UI scale all match.
   - `design/registry/entities.yaml`: All restated values (`sub_tile_units = 256`, `tile_cubes = 16`, `cube_size_m = 0.1`, `map_size_tiles = 128`, `water_level_cubes = 8`, `ground_column_height = [4, 96]`) agree with the registry.
   - `design/gdd/systems-index.md`: Row 4 currently lists only `Voxel Rendering & Models` as a dependency; `camera-input.md` accurately flags this in Dependencies (line 183) and Open Questions (line 262) as a follow-up edit. Upstream dependencies (`voxel-rendering-models.md`, `world-map-generation.md`, `simulation-core.md`) all exist on disk; downstream systems are `Not Started` in the index.
