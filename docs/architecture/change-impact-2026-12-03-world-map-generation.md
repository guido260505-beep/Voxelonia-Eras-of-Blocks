# Change Impact Report: world-map-generation.md

Date: 2026-12-03
GDD: design/gdd/world-map-generation.md (revision committed in 3d8188d)
Skill: /propagate-design-change (workflow standard, review_mode lean)
TD-CHANGE-IMPACT skipped — Lean mode

## Change Summary

Changed sections: every section except the "Detailed Design" heading itself (Summary, Overview, Player Fantasy, Core Rules, States and Transitions, Interactions, Formulas, Edge Cases, Dependencies, Tuning Knobs, Visual/Audio, Game Feel, UI, Cross-References, Acceptance Criteria, Open Questions).

Key changes affecting architecture:
- Fixed 128 x 128 map (`MAP_SIZE`) replaced by an infinite world of 32 x 32 chunks on signed coordinates inside a world border of ±1,000,000 tiles.
- Generation is per tile, a pure function of seed + settings + generator version + Content data, with a bounded halo (93 tiles); chunks generate lazily through a queue at tick end (`CHUNKS_PER_TICK`, `GENERATE_RADIUS`).
- Node entities are created per chunk when it generates (Core Rule 18); the generated-chunk set and queue are saved and hashed.
- Start zones and difficulty presets; start tile found by a spiral search and re-verified on load.
- Two-layer terrain: base layer up to 71 cubes plus a mountain layer up to 1,000 cubes (100 m); cliffs where slope > `MAX_WALK_STEP`; walkable passes.
- Edit overlay (Core Rule 20): sparse tile → edited height, Simulation Core state, saved and hashed; basis for Earthworks & Tunnels.
- GDD "world hash" is now an identity hash of (seed, settings, generator version, start tile).

Downstream GDDs to re-check (registry `design/registry/entities.yaml`, source = this GDD): `map_size_tiles` (retired), `ground_column_height` (range 4 to 1,000), `water_level_cubes`; plus the GDDs listed in the GDD's Open Questions (Terrain R11, Content Database, Camera, Voxel Rendering, Villager Jobs, Pathfinding, Construction, Menus & Settings, Simulation Core, Save/Load).

## Scope

Checked 9 ADRs in scope under the `standard` tier plus a sweep of the rest for knock-on effects. 6 reference the GDD in their GDD Requirements Addressed table (ADR-0002, 0006, 0007, 0010, 0012, 0016); 3 are named by the GDD's own Open Questions (ADR-0003, 0015, 0017); 2 were found by the knock-on sweep (ADR-0004, 0011). The remaining ADRs were not analysed by this check.

## Resolutions (owner, 2026-12-03)

Owner rule for every ADR marked Needs Review: update the affected parts in place when the result stays coherent; if it does not fit together, write a new ADR and mark the old one Superseded.

| ADR | Status | Resolution |
|---|---|---|
| ADR-0002 | Still Valid | Keep (optionally add negative-coordinate goldens) |
| ADR-0003 | Needs Review | Update in place if coherent, else new ADR |
| ADR-0004 | Needs Review | Update in place if coherent, else new ADR |
| ADR-0006 | Needs Review | Update in place if coherent, else new ADR |
| ADR-0007 | Needs Review | Update in place if coherent, else new ADR |
| ADR-0010 | Needs Review | Update in place if coherent, else new ADR (ground-mesh ADR as an option) |
| ADR-0011 | Still Valid | Keep (note overlay heights, tall columns, ungenerated chunks) |
| ADR-0012 | Needs Review | Update in place if coherent, else new ADR |
| ADR-0015 | Needs Review | Update in place if coherent, else new ADR |
| ADR-0016 | Needs Review | Update in place if coherent, else new ADR |
| ADR-0017 | Needs Review | Update in place if coherent, else new ADR |

Timing (owner, 2026-12-03): the ADR rewrites wait until the sibling GDDs they implement are revised (design-change plan steps 3 and 4: Simulation Core, Pathfinding, Save/Load, Terrain, Content Database), then run as plan step 4b. CCGS has no in-place amendment of an Accepted ADR: an edited ADR returns to Proposed and goes through `/architecture-decision accept`. Owner (2026-12-03): the 9 ADRs are marked `Proposed — Needs Revision` now (Status section only, content unchanged), so `adr-status.sh` reads them as Proposed and stories that depend on them block until the rewrite and re-acceptance; Sprint 001's map-dependent stories (SC-1, SC-2, SC-3, SC-5) stay on hold pending `/sprint-plan update`.

## Follow-up

- Step 4b: update each ADR above in place where coherent; where not, `/architecture-decision [title]` for the replacement and mark the old one Superseded.
- Cross-cutting choices to settle once for all ADRs (schema, ask the owner): signed tile key and `route_goal` coding (0003, 0006, 0012, 0015); names for the GDD identity hash vs ADR-0006 world hash (0006, 0012, 0016); export/hash position of chunk set, queue, edit overlay, settings, start tile (0003, 0006, 0012); tick slot for chunk generation (0004).
- After the updates: `/architecture-review` (plan step 6) to recheck the traceability matrix.

## Impact Analysis

### ADR-0002: Determinism rules
Status: Still Valid
What the ADR assumed about this GDD: "World Rule 2 require integer arithmetic ... `floor_div` and `posmod`" and "`hash32` ... pinned golden values"
What the GDD now says: "Core Rule 2: Integer arithmetic only ... coordinates are often negative, so the code uses the `floor_div` helper and `posmod` ... pinned by golden values (Acceptance Criterion 24), including negative coordinates"
Assessment: The decision (integer-only state, one saved mulberry32, floor_div/posmod, ascending ids) is unchanged and reinforced: coordinates are now signed. Positions stay below 2^31 (256 sub-tile units x 1,000,000 half-extent). The cited rule number (Rule 2) is still correct. Only optional hardening: the pinned golden values in Verification Required should include negative coordinates (AC 24).
Recommended action: Keep as-is (optionally add "negative coordinates" to the pinned golden values line).

### ADR-0003: Entity and state storage
Status: Needs Review
What the ADR assumed about this GDD: "`route_goal` ... a tile is its `tile_index` (`z * MAP_SIZE + x`), an entity id is `MAP_SIZE * MAP_SIZE + entity_id`" (Decision 6 item 6); "Never exported, saved or hashed: ... map arrays"; "Factions, buildings, nodes: record classes (counts are small: tens to hundreds)"
What the GDD now says: "There is no `MAP_SIZE` any more" (Core Rule 3); Core Rule 18: "A chunk is ungenerated, queued or generated ... this is game state, owned by Simulation Core"; node entities are created per chunk when it generates; Core Rule 20: edit overlay "owned by Simulation Core as game state (saved and hashed)"
Assessment: The storage decision itself (id-ordered record tables, accessors, spike-validated) holds. What breaks:
1. `tile_index = z*MAP_SIZE + x` and the entity offset `MAP_SIZE*MAP_SIZE + entity_id` no longer exist; tiles are signed (tx,tz) in a world of +-1,000,000. route_goal, `dest` and every `path` entry need a new collision-free integer coding (for example an offset-binary pack of (tx,tz), with entity ids in a disjoint range), and -1 for none must stay unambiguous.
2. The export order (Decision 6) has no place for new state: world settings (start_zone, difficulty), start tile, generated-chunk set, generation queue, edit overlay (sparse tile -> height). The "never exported: map arrays" line must be restated (natural terrain is still never saved; the chunk set and overlay are).
3. Nodes are no longer "tens to hundreds": every generated chunk adds nodes and the world grows without bound. The record-class table, the id->index dictionary rebuilt at tick end, and the 4 ms spike (fixed small node count) must be re-checked. GDD Effects list adds "far idle entities sleep; occupancy sparse per chunk".
4. Node ids are created in chunk order at generation time (Rule 18), so `next_id` depends on the generation order; creation at tick end must obey "new entities start updating next tick".
Recommended action: Review and update: Decision 6 (tile/route_goal coding, new tables in a fixed order: settings and start tile, chunk set, queue, overlay), the "never exported" list, Decision 4 (node count assumption, sparse occupancy, sleeping entities), Key Interfaces (chunk-generation and overlay accessors), Validation Criteria (export test with chunk set and overlay). ADR-0006 and ADR-0012 mirror this order and must be amended in the same pass.

### ADR-0004: Tick scheduler and slot order (knock-on, not in the nine)
Status: Needs Review
What the ADR assumed about this GDD: "`build_map(seed)` runs synchronously and outside any tick ... The map arrays are immutable, rebuilt from the seed, and never saved or hashed"
What the GDD now says: "At game creation every chunk that meets the square of Chebyshev radius `START_AREA_RADIUS + GENERATE_RADIUS` ... is generated ... During play, at the end of each tick ... queues ... then the first `CHUNKS_PER_TICK` = 2 chunks of the queue are generated" (Core Rule 18)
Assessment: The slot-order decision stands, but the game-start sequence and the tick need a new step: chunk queueing and generation (and node-entity creation) at tick end, at a defined place relative to other slots; the start-tile spiral search at world creation replaces a single `build_map(seed)`. "Map arrays are immutable" is wrong for the edit overlay (saved and hashed state; edits change walkability so `occupancy_version` must bump).
Recommended action: Review and update: add a generation step with its place in the order, rewrite the game-start sentence (settings, start tile search, initial chunks), and the immutable-map sentence.

### ADR-0006: State hash and hash32
Status: Needs Review
What the ADR assumed about this GDD: "World hash: the same stream without `tick` ... and without the command queue"; `route_goal` "an entity as `MAP_SIZE * MAP_SIZE + entity_id`"; "Must never hash ... map arrays"
What the GDD now says: "world hash = hash of (seed, settings, generator version, start tile); no hash over a whole map" (Open Questions, Effects on other documents)
Assessment: The core decision (FNV-1a 64 over a canonical integer stream; hash32 as the GDD defines it) holds. Problems:
1. Name collision: ADR-0006's "world hash" is the state hash minus tick and command queue; the GDD wants a map identity hash over (seed, settings, generator version, start tile). They need distinct names and the second needs a defined field order here.
2. The hash stream (Decision 1) lacks the new state: settings, start tile, generated-chunk set, queue, edit overlay (hashed per Rules 18 and 20), each needing a canonical row order (for example chunks by (cz,cx), overlay by (tz,tx)).
3. `route_goal` and path coding use `MAP_SIZE` (same fix as ADR-0003).
4. "Never hash map arrays" stays true for natural terrain but must say the overlay is hashed. Pinned `hash32` goldens must include negative coordinates.
Recommended action: Review and update: Decision 1 items 1 to 7 (new tables, tile coding), Decision 2 (rename/redefine world hash, add the map identity hash), Implementation Guidelines, golden values.

### ADR-0007: Content data format and loader
Status: Needs Review
What the ADR assumed about this GDD: files "... `start.json` ... `map_params.json`"; "the GDD checks V1 to V13 (land/terrain) and W1 to W17 (map)"
What the GDD now says: "Content Database: table (l) loses `MAP_SIZE`, the single-river parameters, `FORD_MIN`, `FORD_MAX`, `START_RIVER_GAP` ...; gains `RIVER_P`, `DEEP_RADIUS`, `FORD_CELL`, `FORD_CHANCE`, `START_AREA_RADIUS`, `START_REACH_RADIUS`, `GENERATE_RADIUS`, `CHUNKS_PER_TICK`; new `start_zone` and `difficulty` tables; W1 to W17 reworked to the Edge Cases list"
Assessment: JSON-per-table with atomic validation is unaffected. The file list is not: `start_zone` and `difficulty` tables are new and `map_params.json` / `start.json` change; the W1 to W17 validator set is reworked; some checks derive from several knobs (halo sum 93, `R_V` range 32 to 60) while ADR-0007 forbids validators calling World functions, so those checks must be pure arithmetic over the knobs. The schema is "confirmed in step 4" of the plan, so the ADR should follow it.
Recommended action: Review and update: Decision 1 file list, Decision 3 validation set (W-numbers), tuning-knob list. No change to the loader design.

### ADR-0010: Voxel rendering strategy
Status: Needs Review
What the ADR assumed about this GDD: "Ground: built once from `column_height` into static `ArrayMesh` chunks (initial 16 x 16 tiles ...)"; "the whole-map ground"; GDD row "Core Rule 11: ground built once as static cube columns"
What the GDD now says: "Only generated and charted ch[unks are drawn]" (Core Rule 14); columns up to 1,000 cubes; chunk meshes and fog; terrain edits change `height` in play (Core Rule 20); Open Questions: "Ground-mesh strategy and budgets ... Owner: `/architecture-decision`"
Assessment: Static chunked ArrayMesh is still the right technique and now lines up with the 32 x 32 simulation chunks, but: (1) "built once" / "ground built once at game start" no longer holds: chunks are built as they generate (budgeted, queued) and rebuilt, with neighbours, when the overlay changes a tile; (2) "whole map" cost (Voxel GDD AC 17 and 34, the spike's single ground) becomes a view-radius cost with bounded resident meshes, fog and unloading of far chunks; (3) columns up to 1,000 cubes tall multiply cliff wall faces, so triangle and memory estimates and the chunk size (only 16 x 16 tried; GDD chunk is 32 x 32) need new numbers. Units, buildings, palette and AO decisions are unaffected.
Recommended action: Review and update Decision 1, Verification Required, Performance Implications and the requirement row; the GDD itself asks for a ground-mesh ADR, so write a new one and keep ADR-0010 for units/buildings/palette.

### ADR-0011: Picking and draw snapshot (knock-on, not in the nine)
Status: Still Valid
What the ADR assumed about this GDD: "first-hit column traversal (DDA over tiles with cube-height tests) ... using `World.ground_height_at`"
What the GDD now says: `height` honours the edit overlay and columns reach 1,000 cubes (Core Rules 7, 20); Camera: no map-edge clamp except the world border
Assessment: The method holds as long as `ground_height_at` answers overlay-edited heights (its owner is still not an ADR, traceability row 010). Notes: the ray must reach 100 m tall columns, and ungenerated chunks must answer "no ground" without triggering generation.
Recommended action: Keep as-is (add a note when the Camera GDD is revised).

### ADR-0012: Save format, I/O and threading
Status: Needs Review
What the ADR assumed about this GDD: "the candidate state and map are staged ... (5) generator version; (6) `build_map(seed)` ... `expansions_done` from 0 to `MAP_SIZE * MAP_SIZE - 1`"; GDD row "Core Rule 12: generator version refuses incompatible saves"
What the GDD now says: "save stores settings, start tile, generated-chunk set, queue and node entities; load verifies the recomputed start tile" (Effects list); the edit overlay is saved state (Core Rule 20); generator version is Core Rule 15 now
Assessment: The format decision (JSON, background write, safe replace, `.bak`, validation order) is untouched, and "natural terrain is never saved, only rebuilt" holds. What breaks:
1. STATE shape (Decision 1) needs the new fields (settings, start tile, chunk set, queue, overlay) in the new ADR-0003 order; unknown-field refusal means old saves are refused (they are anyway: Rule 15, "nothing recorded for the fixed 128 x 128 map is valid").
2. Load step 6 `build_map(seed)` becomes: recompute the start tile by the spiral search and verify it equals the saved one, then regenerate the saved chunk set. That cost grows with the explored area and the 252 ms replay already budgeted; it needs a measured or background plan (generation is budgeted per tick in the GDD).
3. Step 7 validation: the `expansions_done` bound `MAP_SIZE*MAP_SIZE-1` is meaningless (use the 16,384 cap minus one, ADR-0015); add checks for chunk-set coordinates inside the world border, queue entries not generated, overlay tiles in bounds/land with heights in range, nodes present for every generated chunk.
4. The rule numbers cited (Core Rule 12 for generator version) are now Core Rule 15.
5. Snapshot size: nodes per generated chunk and the overlay grow without bound, so the 50 ms p99 export-plus-hash budget must be rechecked for big worlds.
Recommended action: Review and update: Decision 1 (state shape), Decision 5 steps 5 to 7, requirement row rule number, Performance Implications and Consequences (load time, snapshot size), Validation Criteria (round trip with chunk set and overlay).

### ADR-0015: Pathfinding implementation and budgets
Status: Needs Review
What the ADR assumed about this GDD: "ordered by `(f, h, tile_index)`"; scratch "arrays of 16,384 four-byte entries" (16,384 = the old 128 x 128 map); "Search cap 16,384 expansions on the M1 map"; 4-neighbour A* "over map walkability"
What the GDD now says: "tie-break by `(f, h, tz, tx)`; the generation gate; bounded search in M1, hierarchical (chunk graph) later; eight directions (D4) rely on F2 (deep water blocks diagonal steps)"; "edits change walkability during play, so cached routes and any chunk graph must be invalidated when the overlay changes"
Assessment: The algorithm choice (custom deterministic A*, sliced service, no NavigationServer, partial-search pool) still holds. Broken pieces:
1. `tile_index` is gone: the heap key and tie-break become `(f, h, tz, tx)` with signed coordinates packed with an offset; route_goal coding follows ADR-0003.
2. Scratch arrays cannot be indexed by `tile_index` over a map; they need a bounded window with local indexing or a hash map. The ADR does not say how arrays are indexed; the 16,384-entry size matched the old whole map, so this must now be written as a design choice ("bounded search in M1").
3. A tile in an ungenerated chunk needs a defined generation-gate behaviour (treated as blocked/unknown, or the search waits); the ADR has no such rule.
4. 4 neighbours (N, W, E, S) vs the GDD's eight directions (D4): the Pathfinding GDD must settle it; the expansion order and the diagonal rule (both side tiles walkable) follow.
5. Every overlay edit changes walkability, so it must call `bump_occupancy_version()` (ADR-0003 Decision 7) and invalidate caches.
6. Heights up to 1,000 and slope-based walkability change the `delta` range of `move_cost_pct_from`; the cost function must be checked.
7. With rivers and cliffs able to cut regions off outside the start area (Rule 12), a full 16,384-expansion `unreachable` (about 41 ticks) becomes common, so Decision 5c's connected-component check (a chunk graph, as the GDD says) moves from optional to likely required.
Recommended action: Review and update: Decision 2 key, Decision 1 neighbours (after the Pathfinding GDD revision), Decisions 4 and 6 array indexing and size, add the generation-gate rule and overlay invalidation, revisit 5c. Keep slicing, pool and `MAX_PARTIAL_SEARCHES`.

### ADR-0016: Test strategy and fixtures
Status: Needs Review (minor)
What the ADR assumed about this GDD: "Golden values: `hash32`, a `mulberry32` stream, world hashes for fixed seeds; changing them requires a generator-version bump"; fixtures include "fake maps"
What the GDD now says: "This revision changes every world, so the version and the golden hashes are recorded at its implementation; nothing recorded for the fixed 128 x 128 map is valid" (Core Rule 15); AC 24 (negative coordinates), AC 31 (forgotten version bump fails), AC 43 (start-site sweep), chunk independence (Core Rule 4)
Assessment: The strategy (gdUnit4, golden values, replay tests, fixtures through the real validation path) holds. Small edits: "world hashes" must name the map identity hash (after ADR-0006's rename) plus per-chunk goldens including negative chunk coordinates; add tests for chunk independence (different generation order/window gives equal tiles), the start-site sweep (mark slow), and replay tests that cover mid-queue save/load and overlay edits; "fake maps" become fixture zone data and start tiles (AC 51 and 53 use fixture data).
Recommended action: Review and update (small): Decisions 3, 5, 6 wording and the test list.

### ADR-0017: Performance envelope
Status: Needs Review
What the ADR assumed about this GDD: Hardware Tiers: "30 fps, full map, 1,000 villagers" and "60 fps, full map, 1,000 villagers"; spike on the old fixed map; GDD row for Voxel "whole-map ground cost" (ADR-0010)
What the GDD now says: no total map; `CHUNKS_PER_TICK` = 2 generated at tick end (Core Rule 18); "Ground-mesh strategy and budgets. Chunk meshes, culling and the per-chunk generation budget are an ADR with Voxel Rendering's budgets"; Effects list names "ADR-0010 and ADR-0017 budgets"
Assessment: The envelope method (one 16.6 ms frame, declared shares, gates measured on the Recommended tier) holds. Not valid: "full map" in both tier targets (replace by a defined view or explored area, for example the start area plus generate radius). The table has no row for chunk generation (2 chunks per tick, each from a 93-tile-halo window, plus node creation) nor for chunk mesh building and rebuilds after edits; they compete with the 4 ms tick or the 6 ms presentation share. The 4 ms tick was measured on a toy loop with a fixed node count; sleeping far entities and sparse occupancy are new assumptions. The 50 ms save snapshot and memory (resident chunk meshes and caches) need rechecking for an unbounded world.
Recommended action: Review and update: Hardware Tiers "full map" wording, add rows for chunk generation and chunk meshing, a memory row with a resident-chunk cap, re-check the save row. Keep the rest.

## Superseded requirements (for requirements-traceability.md / tr-registry.yaml)
| TR | Old text (short) | New text | ADRs affected |
|---|---|---|---|
| TR-world-map-generation-001 | Pure function of seed and parameters, rebuilt outside ticks, excluded from saved and hashed state | Pure function of seed + settings (start_zone, difficulty) + generator version + Content data, per tile with a bounded halo (93 tiles); natural terrain still not saved, but chunk generation runs in the simulation (queue, `CHUNKS_PER_TICK`) and the generated-chunk set, queue, node entities and edit overlay are saved and hashed (Rules 1, 5, 17, 18, 20) | ADR-0012, 0003, 0004, 0006 |
| TR-world-map-generation-002 | hash32, integer noise, floor_div, posmod with explicit negative-division handling | Still matches; strengthened (signed coords, AC 24 goldens with negative coordinates). Not superseded | ADR-0002, 0006 |
| TR-world-map-generation-003 | Immutable map holds kind, height, temperature, humidity, band, biome, terrain type on the north-west-origin x/z grid | Values defined per tile on signed (tx,tz) coordinates inside a world border of +-1,000,000; computed per 32 x 32 chunk, no whole-map arrays; heights up to 1,000 cubes (base <= 71 + mountain layer); `height` honours the edit overlay (Rules 3, 4, 7, 20) | ADR-0003, 0015, 0010 |
| TR-world-map-generation-004 | Preserve river/ford topology, fixed start-pad heights and connected walkable terrain via the step limiter | Multiple rivers (`RIVER_P`), fords per `FORD_CELL`; guarantees (flat pad, reachability, node access) only inside the start area (radius 64, reach 96); outside, water or cliffs can cut regions off; base step limit `MAX_TILE_STEP` 3, cliffs where slope > `MAX_WALK_STEP` 3, walkable passes (Rules 6 to 9, 12) | ADR-0015 |
| TR-world-map-generation-005 | Initial-node placement scans z then x, natural placement, minimums, reachability/pruning | Per chunk: `chunk_nodes(chunk)` in tile z then x order; natural placement and prune (halo 2) everywhere, top-up and minimums only in the start area from the difficulty table (Rule 13) | ADR-0003 |
| TR-world-map-generation-006 | `initial_nodes` list initializes core-owned node entities only once | Simulation Core creates node entities from `chunk_nodes(chunk)` when each chunk generates (game creation for the initial square, tick end afterwards), in deterministic order (Rule 18) | ADR-0003, 0004, 0006, 0012 |
| TR-world-map-generation-007 | Ground built once as static cube columns with `column_height` and visible water surfaces | Only generated chunks drawn (chunk meshes, fog), columns up to 1,000 cubes, rebuilt where the overlay changes (Rules 14, 20); strategy is an open ADR | ADR-0010, 0017 |
| TR-world-map-generation-008 | Code-owned generator version and golden map hashes change when the map a seed produces changes | Still true, but all old goldens are invalid (new version recorded at implementation, Rule 15); the "world hash" is an identity hash of (seed, settings, generator version, start tile), not a hash over a whole map; AC 31 | ADR-0006, 0016 |
| TR-world-map-generation-009 | Read-only queries (`terrain_of`, `biome_of`, `band_of`, `is_walkable`, `is_buildable`, `in_bounds`) with out-of-... handling | Same names, new semantics: `in_bounds` is the world border, `is_walkable` includes the cliff/slope rule and the overlay, ungenerated chunks follow the generation gate; `size()` dropped (Rules 3, 6, 17, 20) | ADR-0015, 0011 |
| TR-world-map-generation-010 | `ground_height_at(position)` gives integer cube heights for sub-tile positions | Same in kind; heights up to 1,000, edited height honoured, undefined for ungenerated chunks | ADR-0011, 0010 |
| TR-world-map-generation-011 | Map parameters, node roles, minimums content-driven, validated by W1 to W17 | `MAP_SIZE` and single-river knobs removed; `RIVER_P`, `DEEP_RADIUS`, `FORD_CELL`, `FORD_CHANCE`, `START_AREA_RADIUS`, `START_REACH_RADIUS`, `GENERATE_RADIUS`, `CHUNKS_PER_TICK` added; new `start_zone` and `difficulty` tables; W1 to W17 reworked | ADR-0007 |
| TR-world-map-generation-012 | Tests cover reproducible maps, pinned hash32 values, impossible-node refusals; GAP ground-mesh strategy | Also chunk independence, start-site search per zone (AC 43, 53), edit overlay, generation order; ground-mesh GAP stays | ADR-0016, 0010 |

New requirements to register (no existing TR row): chunk generation queue as simulation state (Rule 18); edit overlay saved and hashed (Rule 20); start-tile search and verification on load (Rule 11); world border and signed coordinates (Rule 3); two-layer tall mountains and cliffs (Rules 7, 9).
