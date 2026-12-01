Verdict: APPROVED
Blocking: 0   Recommended: 5

## Blocking

1. None.

## Recommended

1. **Detailed Design — Core Rule 10(a) (missing target entity on stand-next-to requests):** Core Rule 10(a) (line 62) states `"(a) the ordered unit no longer exists: \"target gone\" (Simulation Core, Edge Cases)"` without mentioning the target building or resource node of a stand-next-to request. Simulation Core (Edge Cases, line 154) already covers any command targeting a removed entity with `"target gone"`, so mentioning a removed stand-next-to target alongside the ordered unit would make Core Rule 10(a) self-contained.
2. **Interactions / Dependencies (`MIN_COST_PCT` getter on Terrain):** `Interactions` (line 88) and `Dependencies` (line 149) state that `MIN_COST_PCT` and `MAX_COST_PCT` are `"exposed through Terrain"`, while `design/gdd/terrain-biomes-modifiers.md` (Core Rule 16, line 42) does not yet list a named getter function for those constants in its public pure-function list. Track adding a read-only getter (e.g. `min_cost_pct()`) at Terrain's next revision or during implementation.
3. **UI Requirements (`route_query` return values when unreachable):** `UI Requirements` (line 177) defines `route_query(unit, target)` returning `{reachable, cost, length}` and the route tiles, without stating what `cost`, `length`, and the route tiles hold when `reachable` is false (or whether `target` accepts both a tile target and a stand-next-to target). Clarifying those details will remove ambiguity when Selection & Danger Overlays is designed.
4. **Acceptance Criteria — Coverage (remaining sibling type-N handoffs):** AC 17 and AC 18 explicitly note that they close Simulation Core AC 34, Simulation Core AC 39, and Terrain AC 22b. AC 10 and AC 3 also cover the substance of Simulation Core AC 36 (1,000-tick batching determinism on a sloped map) and Terrain AC 18 (uphill takes more ticks and downhill takes fewer than flat grass); citing those two closures in the Coverage line (line 217) would keep cross-GDD handoff tracking complete.
5. **Entity Registry (`design/registry/entities.yaml`):** Once approved, add `design/gdd/pathfinding-movement.md` to `referenced_by` for `tile_centre`, `effective_speed`, `move_cost_pct`, `tick_hz`, `sub_tile_units`, and `map_size_tiles`.

## Checked and correct

1. **Completeness (standard workflow, lean mode):** All 6 required sections (Overview, Detailed Design, Formulas, Edge Cases, Dependencies, Acceptance Criteria) and both advisory sections (Player Fantasy, Tuning Knobs) are present and substantive, along with Summary, Visual/Audio Requirements, Game Feel, UI Requirements, Cross-References, and Open Questions.
2. **Numeric examples and acceptance-criteria fixtures:** Independently recomputed in `production/gemini/runs/pfm-review-r2/scratch/verify.py` (no changes to repo files):
   - Flat grass 1 tile east = cost 100, 10 ticks; 3 tiles east = cost 300, 30 ticks (Formulas, AC 1).
   - Uphill +3 cubes on grass (speed 27) = cost 145, 13 ticks, `step = 18` for 8 ticks (positions 384 to 528) then `step = 27` for 5 ticks (555 to 640) (Formulas, AC 3).
   - Downhill −3 cubes on grass (speed 27) = cost 85, 9 ticks, `step = 31` for 5 ticks then `step = 27` for 4 ticks (Formulas, AC 3).
   - M1 step costs and effective speeds for speed 27: grass +3 = 145 (18), grass −3 = 85 (31), snow +3 = 215 (12), flat earth = 90 (30), earth −3 = 75 (36), shallow water flat = 140 (19), rock +3 = 175 (15), flat sand = 125 (21), no next tile = 100 (27); clamps speed 200 at cost 50 -> 255 and speed 1 at cost 400 -> 1 (Formulas, AC 17).
   - Diagonal (1,1) to (4,4) on flat grass = cost 600, path `(2,1), (3,1), (4,1), (4,2), (4,3), (4,4)` under N/W/E/S neighbour order and `(f, h, tile_index)` tie-break (Formulas, AC 2).
   - Ford on 7 × 5 map along x = 3 with crossing at z = 2 from (0,0) to (6,0) = cost 1040 through `(3,2)` (Formulas, AC 4).
   - Stand next to building on (3,2) from (0,2) = path `(1,2), (2,2)`, cost 200 (AC 5).
   - Off-centre start `(10, 200)` in `(1,1)`: to `(1,1)` takes 8 ticks at cost 100 (`path = [(1,1)]`); to `(2,1)` takes 17 ticks staying inside `{(1,1), (2,1)}` (Formulas, Edge Cases, AC 1, AC 9).
   - Game Feel map crossing: 127 steps × 1.0 s = 127 s ≈ 2.1 min at 1x (Game Feel, line 173).
3. **Heuristic optimality and tie-break invariants:** `h(t) = MIN_COST_PCT * min Manhattan` is admissible and consistent because every step costs at least `MIN_COST_PCT`. Verified against independent Dijkstra across 200 random 12 × 12 maps (single-goal and multi-goal stand-next-to, varying terrains, step-limited heights, and obstacles) in `production/gemini/runs/pfm-review-r2/scratch/verify_dijkstra.py` with 0 cost mismatches (AC 12).
4. **Off-centre x-first-then-z invariant (Core Rule 8):** Verified exhaustively across all 4 orthogonal directions and boundary/interior offsets in `verify.py` (0 violations; unit never leaves `{current tile, path[0]}`).
5. **Determinism and state ownership:** Movement records (`dest`, `path`, `result`) are plain data stored in Simulation Core's state and hashed; movement never reads the per-frame events buffer (Core Rules 6, 7, 9, 11), and simulation consumers read `result` rather than frame events. Step 0 blocked-checking on `path[0]` only, replanning once in the same tick, and stop reasons (`"blocked"` vs `"unreachable"`) are unambiguous and consistent with Simulation Core's tick order (`movement` before `construction`).
6. **Cross-document consistency:**
   - `design/gdd/simulation-core.md`: Core Rules 1, 3, 4, 7, 10, 11, 12, 13, Edge Cases (`target gone`, `not owner`), AC 21 (4 ms whole-tick provisional ceiling), AC 34, and AC 39 all match.
   - `design/gdd/terrain-biomes-modifiers.md`: `move_cost_pct_from`, `effective_speed`, `MIN_COST_PCT` (50, safe range 25 to 100), `MAX_COST_PCT` (400), and AC 22b all match.
   - `design/gdd/world-map-generation.md`: 4-neighbour connectivity, `is_walkable`, `in_bounds`, `terrain_of`, `height`, `MAX_TILE_STEP = 3`, immutable map in M1, and reachability prune all match.
   - `design/gdd/content-database.md`: Interactions (line 53: `"Nothing directly"`), table (k), and villager speed 1 to 255 all match.
   - `design/gdd/voxel-rendering-models.md`: Edge Cases (line 225) claim about stacked units is accurately cited and tracked in Open Questions.
   - `design/gdd/systems-index.md`: Row 3 dependencies (`Simulation Core, World & Map Generation, Terrain, Biomes & Modifiers`) match exactly.
   - `design/registry/entities.yaml`: All referenced constants and formulas (`tile_centre`, `effective_speed`, `move_cost_pct`, `tick_hz`, `sub_tile_units`, `map_size_tiles`) match with zero value conflicts.
