Verdict: APPROVED
Blocking: 0   Advisory: 3

## Blocking

None.

## Advisory

1. **ADR-0003 Key Interfaces helper names (`villager_ids`, `has_entity`) not listed explicitly**
   - Manifest (line 91): `Callers use accessors only (villager(id), for_each_villager(), field getters and setters through the module that owns them); nobody indexes the storage directly.`
   - ADR-0003 Key Interfaces (lines 75–76): `func villager_ids() -> PackedInt32Array # ascending` and `func has_entity(id: int) -> bool`.
   - The accessor-only rule and all mutation/search-record accessors are present; adding these two read-only helper names is optional.

2. **ADR-0006 Decision 1 integer/length encoding qualifiers abbreviated**
   - Manifest (line 57): `each integer as 8 bytes little-endian ... strings as UTF-8 bytes preceded by their length.`
   - ADR-0006 Decision 1 (line 54): `each integer written as 8 bytes little-endian (two's complement), strings as UTF-8 bytes preceded by their length (an 8-byte integer).`
   - Adding `(two's complement)` and `(8-byte integer)` would make the manifest line self-contained without opening ADR-0006.

3. **ADR-0016 Decision 9 advisory status of profiling tests before first Recommended-tier baseline**
   - Manifest (line 164): `Profiling tests record mean and p99; budgets are checked on the Recommended tier (ADR-0017 Hardware Tiers), the owner laptop is only a stress check — source: ADR-0016, ADR-0017`
   - ADR-0016 Decision 9 (line 61): `Profiling tests record mean and p99 and are advisory until the first profile on the Recommended tier of ADR-0017 (Accepted) exists; budgets are checked there.`
   - Noting that profiling tests remain advisory until the first Recommended-tier profile exists would align with ADR-0017's provisional framing.

## Checked and correct

1. **Round 5 fix — ADR-0012 reverse class-3 search record validation (present and accurate)**
   - Manifest (line 114): `a class-3 record agreeing with its job's route_goal and requested_at, and the reverse (a job with route_goal and requested_at set but no class-3 record is refused)` — source: `ADR-0012`.
   - ADR-0012 Decision 5 step 7 (line 61): `a class-3 record agreeing with its job's route_goal and requested_at, and the reverse (a job with route_goal and requested_at set but no class-3 record is refused)`.

2. **Round 5 fix — ADR-0012 `content_version` hex encoding and `saved_at` frame-side injection (present and accurate)**
   - Manifest (lines 106–107): `Any other integer that can exceed 2^53 is also stored as a string; content_version (a signed 64-bit FNV-1a value) is stored the same way as hash: 16 lowercase hexadecimal digits of the unsigned value. — source: ADR-0012` and `saved_at is the real date and time, injected by the frame side when the save is requested; sim/ never reads a clock. — source: ADR-0012, ADR-0001, ADR-0002`.
   - ADR-0012 Decision 1 (line 56): `Any other integer that can exceed 2^53 is also a string; content_version (a signed 64-bit FNV-1a value, ADR-0006) is stored the same way as hash: 16 lowercase hexadecimal digits of the unsigned value. saved_at is the real date and time, injected by the frame side when the save is requested (the sim never reads a clock, ADR-0001 and ADR-0002).`

3. **Round 5 fix — ADR-0012 `SaveResult` notification object not a `frame_events` entry (present and accurate)**
   - Manifest (line 116): `The async result of save reaches the HUD as a frame-side SaveResult notification object, never as a frame_events entry (ADR-0005 allows events only from the simulation). — source: ADR-0012, ADR-0005`.
   - ADR-0012 Key Interfaces (line 67): `func save(slot: String, kind: StringName) -> void # async result as a frame-side SaveResult notification object passed to the HUD, NOT a frame_events entry (ADR-0005 allows events only from the simulation)`.

4. **Round 5 fix — ADR-0004 game start and replacement order outside ticks (present and accurate)**
   - Manifest (line 46): `Game start and replacement order, outside ticks: content is loaded and validated; build_map(seed) runs synchronously and outside any tick; then the state is built (new_game(seed), or the staged import on a load); then Time Controls starts paused with the player reason and a zero accumulator. The map arrays are immutable, rebuilt from the seed, and never saved or hashed. — source: ADR-0004`.
   - ADR-0004 Decision (line 64): `Game start and replacement order (outside ticks): content is loaded and validated; build_map(seed) runs synchronously and outside any tick; then the state is built (new_game(seed), or the staged import on a load, ADR-0012 Decision 5 step 6); then Time Controls starts paused with the player reason and a zero accumulator. The map arrays are immutable, rebuilt from the seed, and never saved or hashed (architecture.md, Data Flow 4).`

5. **Round 5 fix — ADR-0006 `FIELDS` constant and row field order (present and accurate)**
   - Manifest (line 62): `Row field order inside factions, nodes, buildings and the job part of a villager row is the order of the owner GDD record table (job record: kind, target, goal, resource, phase, timer, route_goal, requested_at, villager-jobs.md Core Rule 1). Each record class declares it once in a FIELDS constant that both the hash writer and the save export read; a golden file pins it. — source: ADR-0006`.
   - ADR-0006 Decision 1 (line 62): `Row field order inside factions, nodes, buildings and the job part of a villager row is the order of the owner GDD record table (the job record: kind, target, goal, resource, phase, timer, route_goal, requested_at per villager-jobs.md Core Rule 1; the other tables: the field list of their owner GDD, in the order printed there). Each record class declares it once in a FIELDS constant, and the writer and the save export both read that constant. A golden file pins it.`

6. **Earlier fix intact — ADR-0010 `MultiMesh` per part kind and pose-bucket gate**
   - Manifest (lines 213–214): `Units: MultiMesh per part kind (one per body-part mesh, with per-instance transform arrays) is the recommended mode near 1,000 units and the one to build first for the full-size scene. One MeshInstance3D per body part sharing part meshes may be used below about 500 units where its simpler code helps. Both are animated by transforms from the walk-angle formula; the simulation contract does not change. — source: ADR-0010` and `Gate: if 1,000 units with real cube-grid parts miss 60 fps on the Recommended tier, add one merged mesh per unit "pose bucket". — source: ADR-0010`.
   - ADR-0010 Decision 4 (line 57): `MultiMesh per part kind (as the spike measured it: one MultiMesh per box part kind, 8 of them) with per-instance transform arrays is recommended near 1,000 units and is the mode to build first for the full-size scene. One MeshInstance3D per body part sharing part meshes ... may be used below about 500 units ... Gate: if 1,000 units with real cube-grid parts miss 60 fps on the Recommended tier, add one merged mesh per unit "pose bucket".`

7. **Earlier fix intact — ADR-0017 6 ms presentation budget share**
   - Manifest (lines 243, 317): `Presentation (render update, snapshot, picking, camera): 6 ms, a budget share to be measured (the spike measured units plus ground only) — source: ADR-0017` and `| Presentation (render update, snapshot, picking, camera) | 6 ms | a budget share, not a measurement (the spike measured units plus ground only) | ADR-0017 |`.
   - ADR-0017 Decision table (line 61): `| Presentation (render update, snapshot, picking, camera) | 6 ms | A budget share, not a measurement: the spike measured units plus ground only ... |`.

8. **Systematic pass over ADR-0003 (Decisions 1–8, Key Interfaces, Implementation Guidelines, Alternatives, Performance Implications, Engine Compatibility)**
   - Manifest (lines 90–101, 132, 150–152, 165): Covers accessors-only contract, `Array[Record]` + id-to-index `Dictionary`, spike-verified record layout (`0.96 ms mean, 1.90 ms p99 against 4 ms`) with optional SoA upgrade behind same accessors, `StringName` boundary ids, full export order including `occupancy_version` and `SearchRecord` 6-integer tuples, `route_goal` integer encoding, `bump_occupancy_version()` (+1), immediate search-record removal vs tick-end entity removal, `create_villager` next-tick visibility, no derived fields stored, and both rejected alternatives (Dictionary of Dictionaries; Godot nodes as entities). All sources and numbers match ADR-0003.

9. **Systematic pass over ADR-0004 (Decision, Key Interfaces, Implementation Guidelines, Alternatives, Performance Implications, Engine Compatibility)**
   - Manifest (lines 42–47, 141): Covers tick steps (a)–(d), `TICK_SLOTS` in `sim/core/slots.gd` (`movement, jobs, gathering, construction, workplaces, population`), `run(sim)` ownership, append-only/amendment rule for new slots, game start and replacement order outside ticks, ascending-id unit processing, frame-event ordering, and both rejected alternatives (folding route service into `movement`; event-driven order). All sources match ADR-0004.

10. **Systematic pass over ADR-0006 (Decisions 1–5, Key Interfaces, Implementation Guidelines, Alternatives, Performance Implications, Engine Compatibility)**
    - Manifest (lines 56–62, 144, 163): Covers FNV-1a 64-bit constants (`0xcbf29ce484222325`, `0x100000001b3`, signed `-3750763034362895579` test requirement and two-halves fallback), canonical stream order and counts, `FIELDS` constant and golden file, world hash exclusion of `tick` and command queue while keeping `occupancy_version` and pending search records, `hash32` golden values, `content_version` FNV-1a 64 at load, shared canonical writer with save export, and both rejected alternatives (hashing JSON text; `HashingContext`/SHA-256). All sources and numbers match ADR-0006.

11. **Systematic pass over ADR-0010 (Decisions 1–8, Key Interfaces, Implementation Guidelines, Alternatives, Performance Implications, Engine Compatibility)**
    - Manifest (lines 209–219, 233–235, 242–244, 287): Correctly placed under Core layer (ADR-0010 layer is `Core`) with cross-reference from Presentation; covers static `ArrayMesh` 16 x 16 ground chunks, merged cached building meshes, `MultiMesh` resource nodes, `MultiMesh`-per-part-kind units and pose-bucket gate, 144-entry palette, baked vertex-colour AO scaled by `AO_BRIGHTNESS`, no distance LOD, validated presentation settings (`STEP_LENGTH`, `WALK_SPEED_MIN`, `BLEND_RATE`, `AO_BRIGHTNESS`, `TURN_RATE`), all four Key Interfaces (`build_ground`, `model_for`, `update_frame`, `build_draw_snapshot`), `MAX_STEP` snap, spike numbers and `/perf-profile` verification requirement, and both rejected alternatives (`GridMap`/`VoxelTools`; per-cube GPU instancing).

12. **Systematic pass over ADR-0012 (Decisions 1–7, Key Interfaces, Implementation Guidelines, Alternatives, Performance Implications, Engine Compatibility)**
    - Manifest (lines 103–121, 153–155, 169–171): Covers JSON format and `state` shape, 16-char lowercase hex for `hash` and `content_version`, frame-side `saved_at` injection, checked integer cast (no `int(float)`), slot paths, `user://saves/index.json` autosave sequence, `resolve_slot_name` rules (1–48 chars, reserved slot names, Windows device names, case-folding), detached snapshot + `WorkerThreadPool` write/verify/rename-to-`.bak`/rename-to-live + `.bak` retention, request serialisation, 8-step load validation including all search-record checks and reverse class-3 check, load-time replay (at most 4 x 63 ms = 252 ms, ~300 ms worst case), `SaveResult` notification object, dirty-tracking clear rule, `recover_at_startup()`, Windows 11 NTFS rename verification and untested OSes/worker IO caveats, `FileAccess.store_*` bool return check, and both rejected alternatives (`ResourceSaver`/`var_to_bytes`; synchronous main-thread save).

13. **Systematic pass over ADR-0017 (Decision table, Rules 1–3, Implementation Guidelines, Alternatives, Performance Implications, Engine Compatibility, Hardware Tiers)**
    - Manifest (lines 123–128, 156–157, 163–169, 243, 285–286, 306–325): Covers all envelope rows and numbers (60 fps / 16.6 ms Recommended, 30 fps Minimum, 4 ms tick at 1x and 3x, 12 ms worst normal frame, 8.7 ms mean at 1x, 10 ms mean at 3x, 8-tick / 40 ms catch-up frame, 400-expansion / 1.5–1.8 ms route service, 6 ms presentation, 1 ms overlays, 1 ms HUD, 50 ms p99 save snapshot), hardware tiers including unsupported owner laptop (`i5-1235U`, integrated UHD), `/perf-profile` and evidence logging rules, open search-throughput item, unmeasured rows list, `draw_call_limit` / `memory_ceiling_mb` explicitly marked NOT SOURCEABLE, and both rejected alternatives (per-system budgets in isolation; fixed 30 fps for Recommended).

14. **Full manifest pass — remaining 12 ADRs (ADR-0001, 0002, 0005, 0007, 0008, 0009, 0011, 0013, 0014, 0015, 0016, 0018), project config, and engine reference**
    - Header metadata (`Engine: Godot 4.7.2 (GDScript)`, `ADRs Covered: all 18 (ADR-0001 to ADR-0018, all Accepted)`, `ADRs Left Out: None`, `Manifest Version == Last Updated == 2026-12-02`) matches `project.yaml` and all 18 ADR `## Status` sections.
    - All required patterns, forbidden approaches, performance guardrails, and engine-compatibility rules from the remaining 12 ADRs are present with accurate layer placement and sources.
    - Global Rules correctly reflect that `naming.*` and `performance.*` are unset in `project.yaml` and `.claude/docs/technical-preferences.md`, scope `Forbidden APIs` from `docs/engine-reference/godot/deprecated-apis.md` to what this project builds with an explicit "Left out as not applicable" note per `.claude/skills/create-control-manifest/SKILL.md`, and include the applicable `current-best-practices.md` and `.claude/docs/coding-standards.md` cross-cutting constraints.
