Verdict: NEEDS REVISION
Blocking: 5   Advisory: 3

## Blocking

1. **Missing mandatory load-validation refusal (reverse class-3 search record check) from ADR-0012.**
   - **Manifest** (`docs/architecture/control-manifest.md`, line 111): `"a class-3 record agreeing with its job's route_goal and requested_at, a matching-version record whose replay ends at or before its expansions_done-th expansion refused, and at most MAX_PARTIAL_SEARCHES records with expansions_done > 0"`
   - **ADR-0012** (`docs/architecture/adr-0012-save-format-io-and-threading.md`, Decision 5 step 7, line 61): `"a class-3 record agreeing with its job's route_goal and requested_at, and the reverse (a job with route_goal and requested_at set but no class-3 record is refused), and a matching-version record whose replay ends at or before its expansions_done-th expansion is refused"`
   - **Why blocking:** The reverse validation check is a mandatory refusal rule in ADR-0012 (one of the four newly added ADRs). Omitting it allows a damaged save with a pending job route and no class-3 search record to pass load validation.

2. **Missing mandatory header encoding and clock-injection rules (`content_version` and `saved_at`) from ADR-0012.**
   - **Manifest** (`docs/architecture/control-manifest.md`, line 104): `"The header hash is a string of exactly 16 lowercase hexadecimal digits of the unsigned 64-bit value; parsing is strict (anything else is a damaged save). Any other integer that can exceed 2^53 is also stored as a string."`
   - **ADR-0012** (`docs/architecture/adr-0012-save-format-io-and-threading.md`, Decision 1, line 56): `"Any other integer that can exceed 2^53 is also a string; content_version (a signed 64-bit FNV-1a value, ADR-0006) is stored the same way as hash: 16 lowercase hexadecimal digits of the unsigned value. saved_at is the real date and time, injected by the frame side when the save is requested (the sim never reads a clock, ADR-0001 and ADR-0002)."`
   - **Why blocking:** ADR-0012 Decision 1 mandates the exact wire format of `content_version` (16 lowercase hex digits, not an arbitrary decimal string) and mandates that `saved_at` is injected by the frame side so `sim/` never reads a clock. Both mandatory rules from ADR-0012 are missing.

3. **Missing mandatory boundary rule (`SaveResult` notification vs `frame_events`) from ADR-0012.**
   - **Manifest** (`docs/architecture/control-manifest.md`, lines 101–118): No mention of `SaveResult` or the prohibition on reporting async save results through `frame_events`.
   - **ADR-0012** (`docs/architecture/adr-0012-save-format-io-and-threading.md`, Key Interfaces, line 67): `"func save(slot: String, kind: StringName) -> void     # async result as a frame-side SaveResult notification object passed to the HUD, NOT a frame_events entry (ADR-0005 allows events only from the simulation)"`
   - **Why blocking:** This is an explicit architectural boundary rule in ADR-0012 (enforcing ADR-0005) that prevents programmers from pushing frame-side save results into `sim.frame_events`.

4. **Missing mandatory game start and replacement order (outside ticks) from ADR-0004.**
   - **Manifest** (`docs/architecture/control-manifest.md`, lines 42–46): Covers only the inside-tick procedure, `TICK_SLOTS`, adding slots, and frame events; the outside-ticks start/replacement sequence is omitted (only the paused start appears under ADR-0008 line 74 and `build_map(seed)` inside load under ADR-0012 line 111).
   - **ADR-0004** (`docs/architecture/adr-0004-tick-scheduler-and-slot-order.md`, Decision, line 64): `"Game start and replacement order (outside ticks): content is loaded and validated; build_map(seed) runs synchronously and outside any tick; then the state is built (new_game(seed), or the staged import on a load, ADR-0012 Decision 5 step 6); then Time Controls starts paused with the player reason and a zero accumulator. The map arrays are immutable, rebuilt from the seed, and never saved or hashed (architecture.md, Data Flow 4)."`
   - **Why blocking:** Explicit mandatory startup ordering and map-immutability rule in ADR-0004 Decision.

5. **Missing mandatory `FIELDS` constant and row field order rule from ADR-0006.**
   - **Manifest** (`docs/architecture/control-manifest.md`, lines 55–60): Captures the table order and the villager movement record tail, and says `"Use the same canonical writer for hashing and for save export field order"`, but omits the per-record `FIELDS` constant and owner-GDD row field order.
   - **ADR-0006** (`docs/architecture/adr-0006-state-hash-and-hash32.md`, Decision 1, line 62): `"Row field order inside factions, nodes, buildings and the job part of a villager row is the order of the owner GDD record table (the job record: kind, target, goal, resource, phase, timer, route_goal, requested_at per villager-jobs.md Core Rule 1; the other tables: the field list of their owner GDD, in the order printed there). Each record class declares it once in a FIELDS constant, and the writer and the save export both read that constant. A golden file pins it."`
   - **Why blocking:** Mandatory canonical-order implementation pattern (`FIELDS` constant on every record class, shared by hash writer and save export, pinned by golden file) in ADR-0006 Decision 1.

## Advisory

1. **ADR-0002 float-to-int boundary exception wording.**
   - **Manifest** (`docs/architecture/control-manifest.md`, line 132): `"Never use floats, int(f) or floori conversions in sim/ — source: ADR-0002"`
   - **ADR-0002** (`docs/architecture/adr-0002-determinism-rules.md`, Implementation Guidelines, line 74): `"Must never convert float to int in sim/ (no int(f), floori). One boundary exception: the content loader and the save loader convert numbers parsed from JSON to int once, through the checked integer cast of ADR-0007, which refuses any non-integral value; nothing else in sim/ may do it."`
   - The checked integer cast is already documented under ADR-0007 (line 64) and ADR-0012 (line 105), so noting the one boundary exception on line 132 would prevent apparent self-contradiction.

2. **ADR-0006 Engine Compatibility signed offset-basis literal check.**
   - **Manifest** (`docs/architecture/control-manifest.md`, line 58): `"Verify in a unit test that GDScript 64-bit signed int multiplication wraps modulo 2^64 and gives the published FNV-1a test vectors; if it does not, use two 32-bit halves. — source: ADR-0006 (Engine Compatibility)"`
   - **ADR-0006** (`docs/architecture/adr-0006-state-hash-and-hash32.md`, Engine Compatibility, line 28): `"Also test the constants: write the offset basis as the signed value -3750763034362895579 (the same bits as 0xcbf29ce484222325) unless a test shows that the hex literal parses to it"`
   - Adding this second sentence keeps the Engine Compatibility verification check complete.

3. **ADR-0015 / ADR-0017 worst-case expansion timing bounds.**
   - **Manifest** (`docs/architecture/control-manifest.md`, lines 164, 166, 235, 312): Quotes `about 1.5 ms` (at 3.85 microseconds/expansion) and `at most 4 x 63 ms = 252 ms` for load replay.
   - **ADR-0017** (`docs/architecture/adr-0017-performance-envelope.md`, Decision table, line 60) and **ADR-0015** (`docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md`, Decision 5d, line 68): Also record the spike worst case (`4.57 microseconds` per expansion: `1.5 to 1.8 ms` for the 400-pool and `about 300 ms` for load-time replay). Including those upper bounds would give implementers the full range.

## Checked and correct

1. **R5 Fix 1 verified — Units `MultiMesh` per part kind (ADR-0010 Decision 4).**
   - **Manifest** (line 209): `"Units: MultiMesh per part kind (one per body-part mesh, with per-instance transform arrays) is the recommended mode near 1,000 units and the one to build first for the full-size scene. One MeshInstance3D per body part sharing part meshes may be used below about 500 units where its simpler code helps. Both are animated by transforms from the walk-angle formula; the simulation contract does not change."`
   - **ADR-0010** (Decision 4, line 57): `"MultiMesh per part kind (as the spike measured it: one MultiMesh per box part kind, 8 of them) with per-instance transform arrays is recommended near 1,000 units and is the mode to build first for the full-size scene. One MeshInstance3D per body part sharing part meshes (the GDD's per-part approach) fits as well ... and may be used below about 500 units where its simpler code helps."` Matches accurately, along with the pose-bucket gate on line 210.

2. **R5 Fix 2 verified — 6 ms Presentation budget line (ADR-0017).**
   - **Manifest** (line 239): `"Presentation (render update, snapshot, picking, camera): 6 ms, a budget share to be measured (the spike measured units plus ground only) — source: ADR-0017"` and (line 313): `"| Presentation (render update, snapshot, picking, camera) | 6 ms | a budget share, not a measurement (the spike measured units plus ground only) | ADR-0017 |"`
   - **ADR-0017** (Decision table, line 61): `"| Presentation (render update, snapshot, picking, camera) | 6 ms | A budget share, not a measurement: the spike measured units plus ground only (3.85 to 6.82 ms with MultiMesh, 12.05 to 14.70 ms node per part on the stress machine), without snapshot or picking |"` Matches accurately.

3. **All 18 ADRs verified Accepted and mapped to the right layer.**
   - Every file `docs/architecture/adr-0001-*.md` through `adr-0018-*.md` has `## Status` = `Accepted`.
   - Layer placement matches each ADR's `Layer` field: Foundation (ADR-0001, 0002, 0003, 0004, 0005, 0006, 0007, 0008, 0012, 0016, 0017), Core (ADR-0010, 0011, 0013, 0015, 0018), Presentation (ADR-0009, 0014), with a clear cross-pointer under Presentation (line 283) for ADR-0010.

4. **ADR-0003 (Entity and state storage) fully captured.**
   - Accessor-first contract (line 89), default `Array[Record]` + id-to-index `Dictionary` (line 90), spike outcome (`0.96 ms mean, 1.90 ms p99 against 4 ms`) and optional SoA upgrade behind same accessors (lines 91–92), `StringName` boundary ids (line 93), export order and `route_goal` coding (lines 94–95), `occupancy_version` accessors and bump rules (line 96), `SearchRecord` table and immediate removal/slot-freeing (line 97), deferred creation/tick-end removal and no derived fields stored (lines 98–99), and both rejected alternatives (lines 128, 146) all match ADR-0003.

5. **ADR-0010 (Voxel rendering strategy) fully captured.**
   - Ground chunked `ArrayMesh` (16 x 16 initial, column face merging, water surface, vertex colours, one `StandardMaterial3D`) (line 206), buildings cached merged `ArrayMesh` per `(model id, rotation)` (line 207), resource nodes `MultiMesh` per node model (line 208), units `MultiMesh` per part kind / shared-part fallback / pose-bucket gate (lines 209–210), 144-entry palette, baked vertex-colour AO, no distance LOD, presentation settings, interfaces, variation/snap rules (lines 211–215), both rejected alternatives (`GridMap`/`VoxelTools`, one instance per cube) and no per-frame allocations (lines 229–231), and spike guardrail notes (lines 238, 240) all match ADR-0010.

6. **ADR-0017 (Performance envelope) fully captured.**
   - All envelope rows, provisional labels, 1x/3x/catch-up math (`4 + 6 + 1 + 1 = 12 ms`, `8 x 4 + 8 = 40 ms`), hardware tiers (Minimum `i5-7500 / Ryzen 5 1600, GTX 970 / RX 470, 8 GB, 30 fps`; Recommended `i5-11400 / Ryzen 5 5600, RTX 3060 / RX 6600 XT, 16 GB, 60 fps`; owner laptop `i5-1235U, integrated UHD` stress check below Minimum and unsupported), GPU-vs-CPU caveat, `/perf-profile` requirement, failed-budget ADR amendment rule, search-throughput open item, unmeasured list, NOT SOURCEABLE draw-call/memory note, and both rejected alternatives (lines 119–124, 152–153, 160–165, 239, 281–282, 302–322) all match ADR-0017.

7. **ADR-0001, 0002, 0005, 0007, 0008, 0009, 0011, 0013, 0014, 0015, 0016, 0018 rules and rejected alternatives accurate.**
   - All mandatory patterns, numbers, file paths, interfaces, performance guardrails, and rejected alternatives from these 12 ADRs are accurately represented with correct source citations.

8. **Global Rules, Naming Conventions, Approved Libraries, Forbidden APIs, and Cross-Cutting Constraints verified.**
   - `project.yaml` and `.claude/docs/technical-preferences.md` have `naming.*` and `performance.*` unset; the manifest states this honestly, labels the naming table as `"Convention seen in the ADRs"` (no invented config), cites ADR-0016 for `gdUnit4`, accounts for every entry of `docs/engine-reference/godot/deprecated-apis.md` (applicable entries listed in lines 328–339; non-applicable 2D/unused entries explicitly listed in line 341), and accurately cites `.claude/docs/coding-standards.md`, `VERSION.md`, and `current-best-practices.md` (lines 343–349).
