Verdict: NEEDS REVISION
Blocking: 5   Recommended: 5

## Blocking

1. **False claims about `design/gdd/systems-index.md`** — `Requirements on World & Map Generation` (line 68), `Dependencies` (line 197), and `Open Questions` (line 301).
   - Quoted text (line 68): `"World & Map Generation's latest review verdict was APPROVED, but the systems index marks its row Needs Revision until it is revised."`
   - Quoted text (line 197): `"(index row 5 does not list it for Voxel Rendering & Models). Construction, Voxel Rendering & Models and Combat read it but are not yet listed as depending on it (Open Questions)."` (Repeated in `Open Questions`, line 301.)
   - What is wrong and why: In the current `design/gdd/systems-index.md`, row 2 (`World & Map Generation`) has Status `Approved`, not `Needs Revision`. Rows 5 (`Voxel Rendering & Models`), 10 (`Construction`), and 20 (`Combat`) all already list `Terrain, Biomes & Modifiers` in their `Depends On` column (and Foundation Layer item 3 / Feature Layer item 5 also list it).

2. **False claims about `design/gdd/world-map-generation.md`** — `Requirements on World & Map Generation` (lines 68, 73), `Cross-References` (line 255), and `Open Questions` (line 298).
   - Quoted text (line 73, R4): `"`HEIGHT_MAX` is a parameter owned by World & Map Generation; its revision sets it, the current maximum of 32 will be raised, and it must be at least 72 so that the peak band can exist."`
   - Quoted text (line 255): `"The tile queries, `is_walkable`, `HEIGHT_MAX`, `water_distance`, the salts 12 to 14 and the other requirements R1 to R9 | World & Map Generation, next revision (a requirement, not a fact of its current text)"`
   - Quoted text (line 298): `"World & Map Generation must be revised for real mountains (a taller height range up to at least 72 cubes, peaks, the start area kept below the highland band, biome-aware node placement, `earth` placement, the climate pipeline, water distance) and its step-limit proofs redone for the new height range."`
   - What is wrong and why: `design/gdd/world-map-generation.md` has already been revised and approved. Its current text already sets `HEIGHT_MAX = 96` (not 32), includes peaks, the start valley cap (`<= 31`), the climate pipeline, exact `water_distance`, salts 12 to 14 (plus 15–16), biome-aware node placement, `earth` placement, and all tile queries (`terrain_of`, `biome_of`, `band_of`, `is_walkable`, `is_buildable`, `in_bounds`), fulfilling R1 to R9.

3. **False claim about `design/gdd/content-database.md`** — `Open Questions` (line 296), plus `(provisional tables)` wording in `Core Rule 1` (line 27), `Interactions with Other Systems` (line 52), `Dependencies` (line 188), and `Tuning Knobs` (line 201).
   - Quoted text (line 296): `"The Content Database needs new tables (terrain types, biomes, climate bands, altitude bands, modifier values) in addition to the map generation parameters World & Map Generation already asks for (provisional). Its GDD is approved and does not list them."`
   - What is wrong and why: `design/gdd/content-database.md` has already been revised and approved with all six land and map tables — tables `(g)` terrain types, `(h)` biomes, `(i)` altitude bands, `(j)` climate bands, `(k)` terrain rules, and `(l)` map generation parameters — along with load validations V1 to V12 and W1 to W17.

4. **False claim about `design/gdd/simulation-core.md`** — `Open Questions` (line 297).
   - Quoted text (line 297): `"Simulation Core's GDD has no terrain-dependent speed (it lists World & Map Generation only as a read-only input for the first state). Owner: Pathfinding & Movement GDD and the next Simulation Core revision."`
   - What is wrong and why: `design/gdd/simulation-core.md` has already been revised and approved. Its Core Rule 13 (`Movement and speed`), Formulas, Interactions, and Upstream Dependencies already define the terrain-dependent movement contract (`effective_speed` and `move_cost_pct_from`) and list World & Map Generation for read-only tile queries during command validation and unit movement, not only for creating the first state.

5. **Unguaranteed invariant: "no snow in the start valley" for all data sets that load** — `Core Rule 7` (line 33), `Formulas` (`Ground type`, line 117), and `Edge Cases` (V9, line 167).
   - Quoted text (line 33): `"the lowest temperature the start area can reach, `T_BASE − T_NOISE_AMP − max(0, 31 − LAPSE_START) × LAPSE_PER_CUBE` (31 is the last height below the highland band), must be at least `ARCTIC_TEMP`; with the defaults it is 240, against 100. So the guarantee holds for every data set that loads, not only for the defaults"`
   - What is wrong and why: `temperature_at` clamps its output to `[0, 1023]`, but neither V9, V11, nor V12 caps `ARCTIC_TEMP` at `<= 1023`. A data set with `ARCTIC_TEMP = 1100`, `SNOW_TEMP = 1200`, and `T_BASE = 1500` (other defaults unchanged) passes V9 (`1500 - 150 - 90 = 1260 >= 1100`) and V12 (`1200 > 1100`), yet `temperature_at` returns at most `1023 < 1100` on every tile, making `ground_type_for` return non-buildable `snow` for the entire start valley. Add an upper bound `ARCTIC_TEMP <= 1023` (or `0..1023` for `ARCTIC_TEMP` and `SNOW_TEMP`) to V9/V12 so the invariant genuinely holds for every data set that loads.

## Recommended

1. **Update stale provisional notes in Acceptance Criteria** — `Acceptance Criteria` (AC 5, AC 20, AC 21, AC 23, AC 26b). They still state `"Provisional until World & Map Generation is revised"`, whereas that GDD revision is already approved; update the notes to reflect what is actually still pending (implementation / fixtures) rather than an unrevised GDD.
2. **Generalise V8 beyond `MAP_SIZE = 128`** — `Requirements on World & Map Generation` (R3, line 72), `Edge Cases` (V8, line 167), `Tuning Knobs` (line 222). V8 hard-codes start x as `64` (`MAP_SIZE − 1 − 64 − 8 = 55`, and just `55` in Tuning Knobs), whereas `world-map-generation.md` and `content-database.md` support `MAP_SIZE` 96 to 256 with start x `MAP_SIZE // 2` and enforce `MAP_SIZE - 1 - MAP_SIZE // 2 - 8` (39 at 96, 55 at 128, 119 at 256). Adopt the general formula for consistency.
3. **Adopt display names for terrain types, biomes, and altitude bands** — `Core Rule 4` (line 30) and `Formulas` (`Milestone 1 data set`, lines 137–161). Core Rules 3 and 5 list a `name` field for terrain types and biomes, Core Rule 4 omits `name` for altitude bands, and none of the three M1 tables has a `name` column. `content-database.md` defines all 17 M1 display names and asks this GDD to adopt them.
4. **Update partially stale Registry note** — `Open Questions` (line 303). States that `design/registry/entities.yaml` should add `"with the default limits"` to both `move_cost_pct` and `effective_speed`; `move_cost_pct` (line 194 of `entities.yaml`) already reads `"Range 50 to 400 holds for the default limits."`, leaving only `effective_speed` (line 180).
5. **Align load-validation additions and header metadata** — Header (`Status: In Design`, `Last Updated` / `Last Verified: 2026-11-30`), `Edge Cases` (V1–V12). Consider explicitly adopting `content-database.md`'s proposed additions (`palette_base <= 17`, divisor fields `>= 1`, reserved biome id `none`, `deep_water` non-walkable, and `MIN_COST_PCT <= MAX_COST_PCT` / `MIN_RATE_PCT <= MAX_RATE_PCT`) into V1–V12, and update the header dates when revising.

## Checked and correct

1. **18-base palette alignment (focus of this revision)**: All palette references in `terrain-biomes-modifiers.md` are consistent with `design/gdd/voxel-rendering-models.md` (Core Rules 6 and 16), `design/gdd/content-database.md` (table `(g)` and AC 24), and `design/gdd/world-map-generation.md` (Visual/Audio Requirements):
   - `Core Rule 3` (line 29): palette base range `0 to 17`.
   - `Formulas`, M1 data set (lines 137–146): all 8 terrain palette bases match (`grass` 2, `steppe` 1, `sand` 0, `earth` 3, `rock` 4, `snow` 9, `shallow_water` 12, `deep_water` 17).
   - `Visual/Audio Requirements` (line 228): `shallow water base 12 (shade 4, #4F7F86)`, `deep water base 17 (shade 4, #24485A)`, `18 × 8 palette`.
   - `Cross-References` (line 252): `18 × 8 palette bases (0 to 17, including deep water base 17 at shade 4, #24485A)`.
   - `Acceptance Criteria` AC 15 (line 278): base `0 to 17` matching the M1 table.
   - `Open Questions` (line 302): `Palette (resolved)` accurately records the 2026-11-30 decision (plum base 16, deep water base 17 at shade 4) and implementation follow-up.
   - Confirmed by full-file search: zero stale `0 to 15`, `16 × 8`, `128 colours`, or `deep_water` base 12 / shade 0 references remain.
2. **Completeness (standard workflow, lean mode)**: All 6 REQUIRED sections (`Overview`, `Detailed Design`, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) and both ADVISORY sections (`Player Fantasy`, `Tuning Knobs`), plus `Summary`, `Visual/Audio Requirements`, `Game Feel`, `UI Requirements`, `Cross-References`, and `Open Questions`, are present and substantive.
3. **All formulas, worked examples, boundaries, and AC fixtures** (independently recomputed with Python in `scratch/verify.py`):
   - `R3` strip widths, L1 distances, and corner height bounds for both `R = 52` and `R = 55` across `z0 = 38..61`: all exact.
   - `band_for_height` (line 84, AC 1): all 10 boundary heights and `h = 40` exact.
   - `temperature_at` (lines 86–100, 113, 117, 174, 178, 222, AC 2, AC 26a): max `929`, examples `516`, `396`, `324`, `367`, `295`, clamp at `0` (raw `-6`), cold-band threshold (`h = 28 -> 258`, `h = 29 -> 252`, `h = 31 -> 240`), and all V9 combinations (`60`, `100`, `140`, `144`, `180`, `20`, `-80`) exact.
   - `humidity_at` (line 102, AC 3): max `1019`, min `120`, examples `703`, `478`, `478` exact.
   - `start_area_biome` (line 115, AC 5, AC 25): thresholds `939` (91.7%), `512`, `86` (8.4%) and all 7 AC 25 fixtures exact.
   - `ground_type_for` (line 117, AC 6, AC 26a): all fixtures exact.
   - `move_cost_pct_from` and `effective_speed` (lines 119–131, 171, AC 7, AC 8, AC 9, AC 22a, AC 24): lowest M1 cost `75` (speed `36`), grass up/down (`18`/`0.70`, `31`/`1.21`), snow up (`12`/`0.47`), flat earth (`30`), no next tile (`27`), clamp fixtures (`50`, `400`, `255`, `1`), and `deep_water` (`100`, `145`, `85`) all exact.
   - `rate_pct`, `rate_to_ticks`, and `gather_ticks` (line 133, AC 10): `8`, `9`, `11`, `80`, `1`, `3` all exact.
4. **Registry consistency (`design/registry/entities.yaml`)**: `effective_speed`, `move_cost_pct`, `tick_hz` (10), `sub_tile_units` (256), `map_size_tiles` (128), `tile_cubes` (16), and `cube_size_m` (0.1) all match the registry definitions and ranges.
