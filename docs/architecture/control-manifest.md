# Control Manifest

> **Engine**: Godot 4.7.2 (GDScript)
> **Last Updated**: 2026-12-02
> **Manifest Version**: 2026-12-02
> **ADRs Covered**: all 18 (ADR-0001 to ADR-0018, all Accepted)
> **ADRs Left Out**: None
> **Status**: Active — regenerate with `/create-control-manifest update` when ADRs change

`Manifest Version` is the date this manifest was generated. Stories embed it when they are written, and `/story-readiness` compares a story's version with this one to find stories written against old rules. It always equals `Last Updated`.

This manifest is a programmer's quick reference taken from the Accepted ADRs, the technical preferences and the engine reference docs. For the reason behind a rule, read its ADR (`docs/architecture/adr-NNNN-*.md`).

Paths are relative to the repository root (`src/sim/`, `src/present/`, `src/frame/`, `data/content/`, `tests/`).

---

## Foundation Layer Rules

*Applies to: scene management, event architecture, save/load, engine start-up, determinism, content data, tests*

### Required Patterns

**Simulation and presentation split (ADR-0001)**
- **Two source trees under `src/`: `sim/` (scene-free, classes extend `RefCounted` or nothing) and `present/` (nodes, meshes, input, HUD).** — source: ADR-0001
- **`present/` reads `sim/` only through query and event interfaces and never writes simulation state; every command goes through `sim.submit()`.** — source: ADR-0001
- **`frame/frame_driver.gd` is the single autoload that owns the `Sim` instance, runs Time Controls, calls `clear_events()` and `tick()`, then lets `present/` update.** — source: ADR-0001, ADR-0008
- **A gdUnit4 dependency test scans `sim/**/*.gd` for forbidden identifiers and for `preload`/`load` paths into `present/`; a hit fails CI. A lint test also greps `sim/` for `randi|randf|RandomNumberGenerator|shuffle|pick_random|Time\.|OS\.` and for `/` and `%` on signed values.** — source: ADR-0001, ADR-0002, ADR-0016
- **Presentation derives what it shows from queries each frame; it never caches simulation data across ticks as authority.** — source: ADR-0001
- **Anything a test needs from `present/` is injected through an interface, not found through the scene tree.** — source: ADR-0001
- **Typed GDScript everywhere in `sim/` (`var x: int`, typed arrays); a typed override return must contain an explicit `return` (Godot 4.7).** — source: ADR-0001

**Determinism (ADR-0002)**
- **Types in `sim/` are `int`, `bool`, `StringName`, `Vector2i` and typed arrays of them; floats only in `present/`.** — source: ADR-0002
- **One random source: the generator state stored in `Sim` (`mulberry32`, every operation masked with `& 0xFFFFFFFF`). Queries never draw.** — source: ADR-0002
- **Entities are processed in ascending id. Any `Dictionary` walked to produce state or events is iterated over explicitly sorted `keys()`; arrays of records are kept in ascending id order.** — source: ADR-0002
- **Signed division and modulo only through the shared helpers `floor_div(a, b)` and `posmod(a, b)`.** — source: ADR-0002
- **Packed-array state is written by element or by whole-array assignment; no invariant may live in a property setter (Godot 4.7 change).** — source: ADR-0002, engine reference breaking-changes
- **Mask after every multiplication or addition in `mulberry32` and `hash32`; pin `hash32` and a short `rng_next` sequence as golden values in unit tests.** — source: ADR-0002
- **Build constants (generator version) come from code, not the environment.** — source: ADR-0002

**Tick scheduler (ADR-0004)**
- **One tick: (a) `tick += 1`, (b) apply queued commands with `tick <= now` in issue order, (c) the slots in order `movement, jobs, gathering, construction, workplaces, population`, (d) tick end: remove entities marked for removal; depleted nodes are removed by the core.** — source: ADR-0004
- **The slot order is the constant array `TICK_SLOTS` in `sim/core/slots.gd`; each system registers a `run(sim)` callable for its slot and nobody calls another system's slot.** — source: ADR-0004
- **A new slot may only be appended after `population`, or inserted by an ADR amendment listing every contested-goods and visibility rule affected.** — source: ADR-0004
- **Game start and replacement order, outside ticks: content is loaded and validated; `build_map(seed)` runs synchronously and outside any tick; then the state is built (`new_game(seed)`, or the staged import on a load); then Time Controls starts paused with the `player` reason and a zero accumulator. The map arrays are immutable, rebuilt from the seed, and never saved or hashed.** — source: ADR-0004
- **Frame events are appended inside slots in tick order; units are processed in ascending id inside a slot.** — source: ADR-0004

**Commands and events (ADR-0005)**
- **The command queue is an ordered array in `Sim` (saved and hashed). `submit(cmd)` runs the read-only pre-check and returns `{ok, reason}`; submitting changes nothing except the queue.** — source: ADR-0005
- **Each due command is validated again by its effect owner at apply time and is applied or rejected with a `command rejected` event whose reason comes from the GDD catalog.** — source: ADR-0005
- **Command catalog: `move`, `gather`, `place_building`, `build`, `assign`, `unassign`, `advance_era`. The queue ceiling is 4,096; beyond it `submit` refuses with reason `queue full`.** — source: ADR-0005
- **Events are a typed append-only buffer `frame_events: Array[Dictionary]` (`tick`, `type`, payload keys); the schema table in `sim/core/events.gd` is the single list of event types and rejection reasons. A test fails if a system appends an unregistered type.** — source: ADR-0005
- **`clear_events()` is called by the frame driver once per frame before ticks. Rival AI and later network peers call the same `submit`.** — source: ADR-0005

**State hash (ADR-0006)**
- **State hash is FNV-1a 64-bit (offset basis `0xcbf29ce484222325`, prime `0x100000001b3`) over a canonical stream: each integer as 8 bytes little-endian in this fixed order: the five header integers `seed`, `tick`, `rng_state`, `next_id`, `occupancy_version`; then the tables factions, nodes, buildings, villagers (each row ends with its movement record `dest`, `path` length and tiles, `result`), pending search records (ascending by villager id, six integers `(villager, route_goal, class, requested_at, expansions_done, started_version)` each) and the command queue; every table is preceded by its row count; `none` is -1; strings as UTF-8 bytes preceded by their length.** — source: ADR-0006
- **The state hash is a signed 64-bit `int`; tests print it as unsigned hex. `hash32(x, y, z, seed)` is exactly as World & Map Generation defines it (32-bit masked), pinned by golden values.** — source: ADR-0006
- **Verify in a unit test that GDScript 64-bit signed int multiplication wraps modulo 2^64 and gives the published FNV-1a test vectors; if it does not, use two 32-bit halves. Also test the constants: write the offset basis as the signed value -3750763034362895579 (the same bits as `0xcbf29ce484222325`) unless a test shows that the hex literal parses to it.** — source: ADR-0006 (Engine Compatibility)
- **World hash is the same stream without `tick` and the command queue (the pending search records and `occupancy_version` are included). `content_version` is FNV-1a 64 over the canonical ordered JSON-normalised content tables, computed at load.** — source: ADR-0006
- **Use the same canonical writer for hashing and for save export field order; hash only fields the GDDs mark as saved and hashed. The search heap, scratch arrays and generation stamps are never hashed or saved. A golden-hash test pins a state with at least two pending records.** — source: ADR-0006
- **Row field order inside factions, nodes, buildings and the job part of a villager row is the order of the owner GDD record table (job record: `kind, target, goal, resource, phase, timer, route_goal, requested_at`, villager-jobs.md Core Rule 1). Each record class declares it once in a `FIELDS` constant that both the hash writer and the save export read; a golden file pins it.** — source: ADR-0006

**Content data (ADR-0007)**
- **Content is JSON, one file per table, in `data/content/` (`resources`, `nodes`, `buildings`, `eras`, `villager`, `start`, `terrain_types`, `biomes`, `altitude_bands`, `climate_bands`, `terrain_rules`, `map_params`). Each file is `{ "rows": [...] }`, or a single object for single-row tables.** — source: ADR-0007
- **`Content.load_from(dir_path)` reads all files with `FileAccess`, parses with `JSON.parse_string`, converts numbers with a checked integer cast, validates everything, and only then publishes the immutable tables; on any problem it returns all diagnostics and publishes nothing.** — source: ADR-0007
- **GDD checks V1 to V13 and W1 to W17 are code in `sim/content/validate_*.gd`, one function per check, each with a failing-fixture test.** — source: ADR-0007
- **Ids are `StringName` in the API; `has_id(table, id)` is the guard used by Save/Load. Presentation settings are in the separate validated file `data/presentation_settings.json` (not state, not hashed).** — source: ADR-0007
- **Gameplay values come from data, never hardcoded.** — source: ADR-0007, `.claude/docs/coding-standards.md`
- **`Content.load_from` accepts any directory so tests can point to a fixture folder.** — source: ADR-0007
- **Validators must not call World or Terrain functions beyond what the GDD owner-checks name. Table array order is declaration order.** — source: ADR-0007

**Frame driver (ADR-0008)**
- **Per frame, in `_process(delta)`: read time actions, `sim.clear_events()`, compute scheduled ticks with the integer microsecond accumulator capped at `MAX_TICKS_PER_FRAME` (8), run `sim.tick()` that many times, compute `alpha` and presentation speed (0 while paused), then update in order: camera, render, draw snapshot, selection and picking, overlays, HUD.** — source: ADR-0008
- **Clock is `Time.get_ticks_usec()`; tests inject a fake clock into `TimeControls`.** — source: ADR-0008
- **Pause reasons are a set with reference-counted `menu` tokens; new and loaded games start paused with the `player` reason and a zero accumulator.** — source: ADR-0008
- **Presentation modules expose `update(dt)` called by the frame driver so order never depends on scene-tree order.** — source: ADR-0008
- **Autoloads are limited to `frame_driver` and `settings`.** — source: ADR-0008
- **On the frame that resumes from pause, do not accumulate elapsed time (`paused_since_last_frame` flag).** — source: ADR-0008

**Tests (ADR-0016)**
- **Framework is gdUnit4 in `addons/gdUnit4`; command per `.claude/engines/engines.tsv` (see `project.yaml` `commands.test`).** — source: ADR-0016
- **Test layers: unit, system (with a stub neighbour), integration or replay (hash equality), evidence (screenshots).** — source: ADR-0016
- **Fixtures live in `tests/fixtures/` (small content databases loaded through `Content.load_from`, and fake maps; no inline magic numbers except boundary tests); helpers in `tests/helpers/` (`make_sim`, `run_ticks`, `assert_same_hash`).** — source: ADR-0016
- **Golden values (`hash32`, a `mulberry32` stream, world hashes for fixed seeds); changing them requires a generator-version bump.** — source: ADR-0016
- **Every tick slot has a replay test: run N ticks in different frame batches, at different speeds and with a save and load in the middle; hashes must match at equal ticks.** — source: ADR-0016
- **Each GDD acceptance criterion maps to a test or an evidence file; the mapping lives in the story.** — source: ADR-0016
- **Tests must not depend on real time, files outside a `user://` temp folder, or unfixed random seeds, each test is independent, and tests are named per the engine rule in `.claude/rules/test-standards.md`.** — source: ADR-0016

**Entity and state storage (ADR-0003)**
- **Callers use accessors only (`villager(id)`, `for_each_villager()`, field getters and setters through the module that owns the field); nobody indexes the storage directly. The interface is the contract, the storage is a detail.** — source: ADR-0003
- **Default layout: per entity kind one `Array[Record]` of typed record classes extending `RefCounted`, kept in ascending id order (ids are appended in creation order), plus one `Dictionary` id to index rebuilt after removals at tick end (removals are batched there).** — source: ADR-0003
- **Factions, buildings and nodes are record classes. Villagers are record classes too: the 2026-12-02 spike showed they meet the budget (1,000 villagers: 0.96 ms mean, 1.90 ms p99 against 4 ms), so struct-of-arrays is optional.** — source: ADR-0003
- **Allowed later upgrade: the villager table may become struct-of-arrays (one `PackedInt32Array` per hot field such as `x`, `z`, `prev_x`, `prev_z`, `speed`, `job_kind`, `job_phase`, `timer`; dense slots; ids map to slots) only if a later measurement of the full tick fails the budget, and only behind the same accessors. Writes to packed arrays are per element in module code; no invariant lives in a property setter (4.7).** — source: ADR-0003
- **Content ids are `StringName` at module boundaries; interned small ints inside hot tables only if a measurement shows `StringName` comparison is a cost (ADR-0007 owns the id representation).** — source: ADR-0003
- **Export order for save and hash (ADR-0006 and ADR-0012 mirror it): scalar header (`seed`, `tick`, `rng_state`, `next_id`, `occupancy_version`), then factions, nodes, buildings, villagers, pending search records, command queue, each as a row count followed by its rows. Rows are in ascending id (queue: by tick, then arrival). Each villager row ends with its movement record: `dest` (tile index or -1), `path` (length then tiles), `result` (0 none, 1 arrived, 2 blocked, 3 unreachable); the job record fields (including `route_goal` and `requested_at`) come before it, in the order of the job record definition. `none` is -1 everywhere in the export.** — source: ADR-0003
- **`route_goal` is one integer: a tile is its `tile_index` (`z * MAP_SIZE + x`), an entity id is `MAP_SIZE * MAP_SIZE + entity_id`, none is -1.** — source: ADR-0003
- **`occupancy_version` is a non-negative integer in Simulation Core state, read through `occupancy_version()` and raised only through `bump_occupancy_version()` (adds exactly 1). The module that changes tile walkability or occupancy (placing or removing a building, depleting a node) calls it once per change (one placement is one change, whatever its footprint). It is saved and hashed.** — source: ADR-0003
- **A `SearchRecord` is a `RefCounted` record of six integer fields `(villager, route_goal, class, requested_at, expansions_done, started_version)`, in one table in ascending villager id with a villager-to-index dictionary; at most one per villager. It is not an entity (no entity id, `next_id` untouched). Records are created, replaced and removed only through `search_record`, `search_record_ids`, `put_search_record` (replaces any record of that villager) and `remove_search_record`; a record is removed at once when its search ends or is cancelled and its scratch slot is freed at the same time (the tick-end removal rule is for entities only).** — source: ADR-0003
- **Entity creation (`create_villager`) is visible from the next tick; `remove_entity` only marks, removal is applied at tick end. Never keep a record reference across a tick end (removal may invalidate indexes). Never reuse an id; `next_id` is saved and hashed.** — source: ADR-0003
- **Do not store values the GDDs say are derived (activity, `population`, `housing`, `stack_level`, `prev_pos`).** — source: ADR-0003

**Save format, IO and threading (ADR-0012)**
- **A save is UTF-8 JSON `{ header: {format, generator_version, content_version, seed, tick, hash, autosave_seq?, saved_at, ...}, state: {...}, view?: {camera...} }`. `state` holds the scalars `seed`, `tick`, `rng_state`, `next_id`, `occupancy_version` in that order, then the arrays `factions`, `nodes`, `buildings`, `villagers`, `search_records`, `queue` (ADR-0003 export order). Each villager row carries its job record and its movement record (`dest`, `path`, `result`) last. Each `search_records` row is exactly the six integers of ADR-0003, one per villager at most, ascending by villager id. The file stores the same integer values as the hash stream (none is -1; `result` is 0 to 3). The search heap, scratch arrays and slot indices are never saved.** — source: ADR-0012
- **Write the state with the same canonical writer as the hash (ADR-0006) so field order cannot differ.** — source: ADR-0012
- **The header `hash` is a string of exactly 16 lowercase hexadecimal digits of the unsigned 64-bit value; parsing is strict (anything else is a damaged save). Any other integer that can exceed 2^53 is also stored as a string; `content_version` (a signed 64-bit FNV-1a value) is stored the same way as `hash`: 16 lowercase hexadecimal digits of the unsigned value.** — source: ADR-0012
- **`saved_at` is the real date and time, injected by the frame side when the save is requested; `sim/` never reads a clock.** — source: ADR-0012, ADR-0001, ADR-0002
- **JSON numbers are read as floats: every other number from the file goes through a checked int cast (finite, integral, inside the domain of its field), else the load is refused as damaged. Never round, mask or wrap silently; never `int(float)`.** — source: ADR-0012
- **Slots are `user://saves/<name>.json` plus a kind (manual, quick, autosave). Autosave rotation uses `autosave_seq`, its high-water mark stored outside state in `user://saves/index.json`.** — source: ADR-0012
- **Slot names (`resolve_slot_name(name) -> {ok, file_name, reason}`): 1 to 48 characters before normalisation; forbidden file characters become underscores; leading spaces and trailing dots and spaces are stripped; an empty result is refused; `Quick save` and `Autosave 1` to `Autosave 9` are reserved (case-insensitive); reserved Windows device names `CON`, `PRN`, `AUX`, `NUL`, `COM1` to `COM9`, `LPT1` to `LPT9` are refused with or without an extension, in any case. Names are compared case-folded: two names that fold to the same filename are one slot and ask for the overwrite confirmation.** — source: ADR-0012
- **Save path: the main thread exports the canonical dictionary and hash between ticks as a deep-copied detached snapshot. A `WorkerThreadPool` task then encodes the JSON; writes `<name>.json.tmp` in the same folder as the live file; flushes and closes it; re-reads it and verifies header and state hash; renames an existing live file to `<name>.json.bak`, replacing any older `.bak`; renames the temp file to live. If the second rename fails the `.bak` is renamed back to live; if that fails the complete `.bak` is kept and its recovery location is reported. The temp file is removed on any failure and the reason is reported.** — source: ADR-0012
- **The `.bak` stays after a successful save as the previous version (shown as "previous version of [name]") until the next save of that slot; it is deleted only with the slot when the player deletes the save.** — source: ADR-0012
- **Requests are serialised: manual and quick saves keep submission order and are never dropped; a redundant autosave is dropped while another autosave is running or queued or a manual or quick request is pending.** — source: ADR-0012
- **Load path, stopping at the first failure: (1) read and parse; (2) format version; (3) required fields and types, unknown STATE fields refused, seed and tick; (4) every content id through `Content.has_id`, even at equal content versions; (5) generator version; (6) `build_map(seed)`; (7) state validity (every integer against its domain, ids, positions, jobs, movement records, and the search records and `occupancy_version`: existing villager, `class` 1 to 3, `requested_at` 0 to saved tick, `expansions_done` 0 to `MAP_SIZE * MAP_SIZE - 1`, `started_version` 0 to `occupancy_version`, valid `route_goal`, at most one per villager, a class-3 record agreeing with its job's `route_goal` and `requested_at`, and the reverse (a job with `route_goal` and `requested_at` set but no class-3 record is refused), a matching-version record whose replay ends at or before its `expansions_done`-th expansion refused, and at most `MAX_PARTIAL_SEARCHES` records with `expansions_done > 0`); (8) the hash recomputed from the loaded state equals the header's.** — source: ADR-0012
- **At load, for every record with `started_version == occupancy_version` replay the first `expansions_done` expansions on the staged state (at most 4 x 63 ms = 252 ms, about 300 ms at the worst case, once). The commit replaces the active game and map on the main thread between frames; success clears events, equalises `prev_pos` to `curr_pos`, leaves the game paused with the `player` reason and resumes the services from the restored movement and search records; failure adds the `player` pause and keeps the old game.** — source: ADR-0012
- **The async result of `save` reaches the HUD as a frame-side `SaveResult` notification object, never as a `frame_events` entry (ADR-0005 allows events only from the simulation).** — source: ADR-0012, ADR-0005
- **Dirty tracking clears only for successfully committed snapshots.** — source: ADR-0012
- **Startup recovery (`recover_at_startup()`), run before the slot list is built: a leftover `.tmp` is removed; if the live file is missing and a `.bak` exists, the `.bak` is renamed to live; a surviving `.bak` next to a live file stays and is listed as the previous version. Atomicity and power-loss durability of rename are not proven and not claimed: the guarantee is the recovery path.** — source: ADR-0012
- **`DirAccess.rename` over an existing file replaces it on Windows 11, NTFS, Godot 4.7.2 (measured). Other operating systems are untested: where rename refuses an existing target, amend ADR-0012 before release there.** — source: ADR-0012 (Engine Compatibility, Decision 7)
- **The worker thread never touches `Sim`; only the detached dictionary crosses. The temp file lives in the same folder as the live save.** — source: ADR-0012
- **`FileAccess.store_*` return `bool` since 4.4: check the result.** — source: ADR-0012 (Engine Compatibility)

**Performance envelope (ADR-0017)**
- **The envelope is per rendered frame at the 60 fps target (16.6 ms); its table is in Global Rules, Performance Budgets. Ticks run at 10 Hz times the speed, so at 60 fps a frame runs 0 or 1 tick at 1x and at 3x; the worst normal frame (1 tick + 6 + 1 + 1 = 12 ms) must stay at most 16.6 ms at both speeds. A frame with more than 1 tick is a catch-up frame after a hitch (at most `MAX_TICKS_PER_FRAME` 8 ticks, 8 x 4 + 8 = 40 ms), and the next frame must be back on the normal line.** — source: ADR-0017
- **Each system's profiling story records mean and p99 on the Recommended tier (and, as a stress check, on the Minimum tier or the owner laptop). Run `/perf-profile` for each hot path before its story closes, and record machine description, build mode and numbers in `production/qa/evidence/`.** — source: ADR-0017
- **Budgets are checked on the Recommended tier; the Minimum tier must reach 30 fps. The owner laptop (i5-1235U, integrated UHD, below Minimum) is a harsher stress case: a miss there is not by itself a failure. That a fit there implies a fit on the Recommended tier is sound for the GPU but not sourced for single-thread CPU speed, so the Recommended-tier numbers must come from a real machine of that class before Pre-Production exit. Players must be told it is unsupported.** — source: ADR-0017 (Decision rule 3, Hardware Tiers)
- **A failed budget opens a performance bug and a decision (optimize, relax, or native extension) recorded in an ADR amendment.** — source: ADR-0017
- **The route-search pool may be raised only together with a revised tick row (see Guardrails). Search throughput is an open item: the first gather-loop profile and an owner statement on acceptable wait times decide whether the pool is raised or trips share destinations.** — source: ADR-0017

### Forbidden Approaches

- **Never put game logic or state on nodes (villagers and buildings as scenes with scripts)** — update order depends on the scene tree, hard to hash and save, needs a window to test — source: ADR-0001, ADR-0003
- **Never hold a node reference in `sim/`, and never emit a Godot `signal` as simulation truth** — signal order depends on connections, is not hashable and is fragile across ticks in one frame — source: ADR-0001, ADR-0005
- **`sim/` must never reference `Node`, `SceneTree`, `Viewport`, `Input`, `Time`, `OS`, `DisplayServer`, `randf*`, `randi*`, `RandomNumberGenerator`, `PhysicsServer*`, `NavigationServer*`, `shuffle`, `pick_random`, or anything under `present/`** — source: ADR-0001, ADR-0002
- **Never start the simulation in a GDExtension from day one** — premature; the split keeps the option open — source: ADR-0001
- **Never use floats, `int(f)` or `floori` conversions in `sim/`; the one boundary exception is the content loader and the save loader converting numbers parsed from JSON through the checked integer cast of ADR-0007, which refuses any non-integral value** — source: ADR-0002, ADR-0007
- **Never use the engine `RandomNumberGenerator` with a saved seed** — the algorithm may change across versions — source: ADR-0002
- **Never use GDScript `/` or `%` on signed values in `sim/`** — they differ from the GDD definition on negatives — source: ADR-0002
- **Never rely on Dictionary insertion order, or iterate a Dictionary directly in a slot** — source: ADR-0002
- **Never use fixed-point objects** — not needed by any approved GDD, slower in GDScript — source: ADR-0002
- **Never fold route service into `movement` or run a seventh slot without amending ADR-0004; never make tick order event-driven** — folding route service into movement contradicts an approved GDD; event-driven order violates determinism — source: ADR-0004
- **Never let the UI call simulation methods directly (`build()` and similar); always `submit()`** — no replay, no AI parity — source: ADR-0005
- **Never give a module a direct setter for state that a command owns; never read `frame_events` as authority (it is cleared each frame and not saved)** — source: ADR-0005
- **Never hash floats, `prev_pos`, events, map arrays, speed or pause state; never hash the saved JSON text or use `HashingContext`/SHA-256 for the state hash** — fragile and slow; not needed (revisit only if co-op needs tamper detection) — source: ADR-0006
- **Never use Godot `.tres` Resources or GDScript dictionaries in code for content tables** — worse for review and delegated edits; violates "data decides numbers" — source: ADR-0007
- **Never mutate a loaded content table (deep-copy first); never accept unknown fields or wrong types** — source: ADR-0007
- **Never drive ticks from `_physics_process`, and never pass the real `delta` as simulation time** — it couples the simulation to physics settings and contradicts Time Controls Rule 5 — source: ADR-0008
- **Never run the simulation on a thread yet** — revisit only if the budget fails — source: ADR-0008
- **Never use a custom GDScript test runner or rely on manual playtests only** — gdUnit4 is the project standard; determinism needs automated hashes — source: ADR-0016
- **Never store entities as a Dictionary of Dictionaries (id to fields)** — slow, untyped, easy to typo fields, large memory per entity; too slow for 1,000 villagers — source: ADR-0003
- **Never write `occupancy_version` or a search record except through the accessors; never put the search heap or scratch arrays into a record or into the state** — source: ADR-0003
- **Never export, save or hash the search heap, the `g`, parent and open-flag scratch arrays or their generation stamps, `prev_pos`, events or map arrays** — a loaded game rebuilds the search state by replaying `expansions_done` expansions — source: ADR-0003
- **Never save with Godot `ResourceSaver` or binary `var_to_bytes`** — opaque, version-fragile, hard to diff or validate; the GDD chooses readable canonical JSON with strict validation — source: ADR-0012
- **Never save synchronously on the main thread** — frame hitches; violates the background-write rule — source: ADR-0012
- **Never touch `Sim` from the worker thread, never accept a load without validating every id with `Content.has_id`, and never skip the hash recomputation check** — source: ADR-0012
- **Never plan against one per-system budget in isolation** — the GDD figures alone do not sum and cannot be gate-checked; use the ADR-0017 envelope — source: ADR-0017
- **Never relax the target to a fixed 30 fps for the Recommended tier** — it contradicts the 60 fps target of the GDDs (30 fps is only the Minimum tier target) — source: ADR-0017

### Performance Guardrails

- **Ticks per frame**: at most `MAX_TICKS_PER_FRAME` = 8 (3x speed); the backlog is discarded beyond it — source: ADR-0008
- **Command queue**: at most 4,096 queued commands — source: ADR-0005
- **State hash and save export**: linear in state size; inside the 50 ms p99 save snapshot budget with the export — source: ADR-0006, ADR-0017
- **Profiling tests** record mean and p99; budgets are checked on the Recommended tier (ADR-0017 Hardware Tiers), the owner laptop is only a stress check — source: ADR-0016, ADR-0017
- **Simulation tick**: 4 ms per tick at 1x (gate: p99; the mean is lower) (includes route service and the A* share), checked at 1,000 villagers; the spike measured 0.96 ms mean and 1.90 ms p99 with record classes (movement only, toy loop; full tick still to measure) — source: ADR-0017, ADR-0003
- **Simulation at 3x**: 30 ticks per second, so 0 or 1 tick per frame at 60 fps (worst frame 4 + 8 = 12 ms, the same pass line as 1x; mean 10 ms) and 1 tick per frame at 30 fps (12 ms of 33.3 ms) — source: ADR-0017
- **Catch-up after a stall**: at most 8 ticks in a frame (8 x 4 + 8 = 40 ms, not held to 16.6 ms); backlog beyond 8 is discarded and the game slows rather than stutters; the next frame returns to the normal line — source: ADR-0017, ADR-0008
- **Route search service**: 400 expansions per tick (about 1.5 ms at 3.85 microseconds per expansion, measured on the stress machine; 1.5 to 1.8 ms up to the spike's worst case of 4.57 microseconds), not additive to the tick row; raising the pool (safe maximum 2,000, about 7.7 ms per tick, above the 4 ms row) needs a revised tick row — source: ADR-0017
- **Save snapshot (export + hash)**: 50 ms p99 on the main thread, between ticks, once per save; the autosave schedule avoids busy frames — source: ADR-0017, ADR-0012
- **Load replay**: at most 4 x 63 ms = 252 ms (about 300 ms at the worst-case 4.57 microseconds per expansion), once; one extra snapshot copy of memory during a save; JSON encode and file write are off the main thread — source: ADR-0012
- **Not yet verified (ADR-0012)**: use of `FileAccess` and `JSON` from a `WorkerThreadPool` task, and the 50 ms p99 export plus hash at 1,000 villagers: verify before relying on them — source: ADR-0012 (Engine Compatibility)

---

## Core Layer Rules

*Applies to: picking, input, pathfinding, procedural models, the core gameplay loop*

### Required Patterns

**Picking and draw snapshot (ADR-0011)**
- **`DrawSnapshot` is built once per frame by `render` after poses are computed, as struct-of-arrays (`ids`, `kinds`, interpolated `pos`, `presentation_height`, occupied `bounds`, `rotation`, posed cube list); it is immutable for the rest of the frame.** — source: ADR-0011
- **Ground picking is a first-hit column traversal (DDA over tiles with cube-height tests) using `World.ground_height_at`. Entity picking: broad phase on occupied bounds, then ray-vs-filled-cube tests in posed space, clipped against the ray interval, rejecting hits behind nearer ground. Box pick projects occupied-box centres with depth and ground-occlusion guards and returns ids ascending.** — source: ADR-0011
- **`pick_entities(screen_pos, radius_px)` is the tolerance variant; `CLICK_RADIUS_PX` is scaled by `interface_scale`. Picking reads only the snapshot and uses the same near and far as the renderer.** — source: ADR-0011

**Input map and UI layering (ADR-0013)**
- **Actions are registered in `InputMap` by name at startup from one table (`input/actions.gd`) with defaults; contexts are `game`, `camera`, `hud`, `modal`. Rebinds are stored in `user://settings.cfg`.** — source: ADR-0013
- **Priority: a text field or modal first; then the HUD (`Control` input and `hud_focus` traversal); then camera and world selection. The HUD marks events handled so the world does not also act.** — source: ADR-0013
- **Identify events by class (`InputEventMouseButton`, `InputEventKey`), not by device.** — source: ADR-0013, engine reference deprecated-apis (4.7 device IDs)
- **On `NOTIFICATION_APPLICATION_FOCUS_OUT` clear held actions and drags. `consume_right_drag()` follows Camera Rule 14, scaled by `interface_scale`.** — source: ADR-0013
- **Use per-frame polling for continuous camera input and discrete events for clicks; route all HUD key reminders through the input map (`action_bound_text`).** — source: ADR-0013
- **Test every interactive screen with both mouse focus and keyboard focus (Godot 4.6 dual focus).** — source: ADR-0013, engine reference breaking-changes

**Pathfinding (ADR-0015)**
- **A* on integer arrays (`PackedInt32Array` for `g`, parent, open flag); Manhattan heuristic; entering cost from `move_cost_pct_from`; expansion order N, W, E, S; parent replaced only on strictly lower cost.** — source: ADR-0015
- **The open list is a binary heap with the key `(f, h, tile_index)` packed into one integer.** — source: ADR-0015
- **A single search expands at most 16,384 tiles, then returns `unreachable`. Searches are sliced: one service per tick in the `jobs` slot spends at most `ROUTE_BUDGET_EXPANSIONS` (400, provisional, safe range 100 to 2,000) expansions, counted in expansions never milliseconds, ordered by class (replan, command, automatic) then `(requested_at, villager_id)`; an unfinished search continues next tick, restarts from zero if `occupancy_version` changed, and is saved with `expansions_done` and `started_version`.** — source: ADR-0015
- **At most `MAX_PARTIAL_SEARCHES` (4, provisional, safe range 1 to 16) records may be partly done (`expansions_done > 0`) at once. A pool of that many scratch slots is allocated once; the service skips starting a new record while the pool is full and keeps spending the budget on partly done records in order; a slot is freed when its record ends or is cancelled; a restart on an `occupancy_version` change keeps the slot. A loaded state with more partly done records than the bound is refused.** — source: ADR-0015
- **Multi-goal (stand-next-to) searches seed a goal set; own-tile and off-centre cases follow the GDD rules.** — source: ADR-0015
- **Scratch arrays belong to the pool slots (not to records), are allocated once and cleared by a per-slot generation counter. Identical inputs must give identical paths on any machine; replan at most once per blocked step.** — source: ADR-0015

**Procedural model scripts (ADR-0018)**
- **`present/render/models/` holds one script per model with `static func build(seed: int) -> VoxelModel`; a registry maps content id (and unit kind) to its build function. An unknown id asserts in test builds and returns the placeholder elsewhere.** — source: ADR-0018
- **`VoxelModel` is plain data (cube grid as `PackedInt32Array` of palette indices with dimensions, occupied bounds, anchor, named parts with pivots), no engine nodes. Model scripts never touch `Mesh`, `Node` or `Material`; the renderer converts the cube list to a mesh.** — source: ADR-0018
- **Rotation is quarter turns of the cube grid (width and depth swap for odd turns; anchor at the north-west tile). Variation is a pure function of entity id and model seed. Use palette indices, never hardcoded colours.** — source: ADR-0018
- **Helper shape blocks (box, wall, roof, log, rock) are reused and parts are built once and shared.** — source: ADR-0018
- **Units animate named parts with code transforms (walk-angle formula); no `AnimationPlayer` in M1.** — source: ADR-0018

**Voxel rendering strategy (ADR-0010)** (rendering rules; the ADR's layer is Core)
- **Ground is built once from `column_height` into static `ArrayMesh` chunks (initial 16 x 16 tiles; change the size only from profiling numbers), faces merged per column, only visible faces emitted, water as a separate surface, vertex colours from the terrain palette, one `StandardMaterial3D` with vertex colours enabled.** — source: ADR-0010
- **Buildings: one merged `ArrayMesh` per (model id, rotation), cached and shared by `MeshInstance3D`s; construction progress reveals parts by the clip or part-visibility rule of the Rendering GDD.** — source: ADR-0010
- **Resource nodes: one `MultiMesh` per node model; instance colour and variation derived from entity id.** — source: ADR-0010
- **Units: `MultiMesh` per part kind (one per body-part mesh, with per-instance transform arrays) is the recommended mode near 1,000 units and the one to build first for the full-size scene. One `MeshInstance3D` per body part sharing part meshes may be used below about 500 units where its simpler code helps. Both are animated by transforms from the walk-angle formula; the simulation contract does not change.** — source: ADR-0010
- **Gate: if 1,000 units with real cube-grid parts miss 60 fps on the Recommended tier, add one merged mesh per unit "pose bucket".** — source: ADR-0010
- **One shared 144-entry palette and a small fixed set of materials; no per-entity material instances. Ambient occlusion is baked into vertex colours at mesh build, scaled by `AO_BRIGHTNESS`.** — source: ADR-0010
- **No distance LOD for models (GDD); culling by Godot's frustum culling only.** — source: ADR-0010
- **`STEP_LENGTH`, `WALK_SPEED_MIN`, `BLEND_RATE`, `AO_BRIGHTNESS`, `TURN_RATE` come from the validated presentation settings file (ADR-0007).** — source: ADR-0010
- **Interfaces: `build_ground(world)`, `model_for(content_id, rotation) -> ArrayMesh`, `update_frame(sim, alpha, presentation_speed)`, `build_draw_snapshot()`.** — source: ADR-0010
- **Derive visual variation from entity id and model seed only (no stored presentation state); snap to `curr_pos` when displacement exceeds `MAX_STEP`.** — source: ADR-0010

### Forbidden Approaches

- **Never use physics raycasts on collision shapes, `PhysicsServer` or `RayCast3D` for picking** — mismatched to the drawn cubes — source: ADR-0011
- **Never use a colour-ID picking buffer** — readback stalls — source: ADR-0011
- **Never mutate the snapshot, and never read nodes while picking** — source: ADR-0011
- **Never call `Input.is_key_pressed` or hardcode keys in gameplay code (use action names only)** — rebinding is required — source: ADR-0013
- **Never use `event.device == 0` to detect mouse or keyboard** — Godot 4.7 no longer reports device 0 for them — source: ADR-0013, engine reference
- **Never rely on per-node `_unhandled_input` alone for priority** — priority must be explicit — source: ADR-0013
- **Never use `NavigationServer` or `AStarGrid2D`** — tie-breaking and costs would not match the GDD — source: ADR-0015
- **Never allocate arrays per search or per record, never exceed `MAX_PARTIAL_SEARCHES` partly done searches, and never use flow fields or hierarchical pathfinding unless measurements demand it** — source: ADR-0015
- **Never import 3D models (glTF from AI image-to-3D) or hand-authored `.vox` files for world models** — project art direction; code-first approach decided by the owner — source: ADR-0018
- **Never keep nodes in model scripts** — they must run headless — source: ADR-0018
- **Never use a `GridMap` or `VoxelTools` addon for the world** — dependency risk on 4.7 and it does not match the shared-palette and AO rules; own meshes are simple enough and under control — source: ADR-0010
- **Never use GPU instancing with one instance per cube** — huge instance counts, no face culling — source: ADR-0010
- **Never allocate meshes or materials per frame** — source: ADR-0010

### Performance Guardrails

- **A* search**: at most 16,384 expansions per search; route service at most 400 expansions per tick (about 1.5 ms, measured on a stress machine below the Minimum tier), at most 4 partly done searches and about 3 MB of scratch arrays (4 slots); load-time replay at most about 0.25 to 0.3 s — source: ADR-0015
- **Picking** runs only on input frames; the snapshot is built every frame — source: ADR-0011
- **Models** are built once and cached — source: ADR-0018
- **Units rendering**: both modes fit 16.6 ms at 1,000 units x 8 parts in the spike (stress machine, 8-box units, no AO, shadows or HUD). One `MeshInstance3D` per part took 12.05 ms mean at 720p and 14.70 ms at 1080p with p99 16.67 ms (no margin at 1080p). Still to verify with `/perf-profile` on the Recommended tier: draw calls, triangles, memory and frame time with real cube-grid parts, the whole-map ground and the simulation in the same frame; chunk size chosen from numbers — source: ADR-0010
- **Presentation (render update, snapshot, picking, camera)**: 6 ms, a budget share to be measured (the spike measured units plus ground only) — source: ADR-0017
- **Ground** is built once at game start; unit transforms are the only per-frame update, ground and buildings are static — source: ADR-0010

---

## Feature Layer Rules

*Applies to: secondary mechanics, AI systems, secondary features*

No Accepted ADR governs the Feature layer yet (jobs, gathering, construction, workplaces, housing and rival AI follow the Foundation and Core rules above). Add rules here when a Feature-layer ADR is Accepted.

---

## Presentation Layer Rules

*Applies to: rendering, audio, UI, VFX, shaders, animations*

### Required Patterns

**Overlays (ADR-0009)**
- **Overlays are built into batched meshes in an overlay layer above the world: rings and outlines as thick-line quad strips in one `ArrayMesh` (rebuilt only when inputs change); markers and ghosts from a fixed pool of 32 slots with oldest-creation eviction; danger outlines as a separate batched surface.** — source: ADR-0009
- **Strokes are quads with an explicit pixel-derived width (not engine line primitives).** — source: ADR-0009, engine reference (4.7 thinner CanvasItem lines)
- **Overlays use a depth test against ground and units; a second pass draws the always-visible chevron or icon. `Control`/`CanvasItem` drawing is only for screen-space elements (the HUD).** — source: ADR-0009
- **One draw call per pass kind regardless of the selected-unit count; set stroke widths explicitly and scale minimum sizes by `interface_scale`.** — source: ADR-0009

**HUD (ADR-0014)**
- **View models are plain objects (`TopBarVM`, `EraPanelVM`, `SelectionPanelVM`, `BuildMenuVM`, `MessageLineVM`) built from simulation queries and frame events once per frame; widgets only bind to them; view models are unit-tested headless.** — source: ADR-0014
- **`interface_scale` is an integer percent in {100, 125, 150} saved in `user://settings.cfg`; theme font size 16, 20 or 24 px; hit targets at least 32 px at 100 percent and scaled; the same value scales `CLICK_RADIUS_PX`, `DRAG_PX` and overlay minimums.** — source: ADR-0014
- **Set `display/window/stretch/mode` and `aspect` explicitly in project settings and document them (not inherited from the Godot 4.7 new-project defaults).** — source: ADR-0014, engine reference
- **Messages: a bounded real-time queue (3 visible, 4 s information, 6 s warning, folding within 5 s), continuing during pause; every visible event or reason must exist in the message catalog (a test checks it).** — source: ADR-0014
- **Panels are at most one third of the width; narrow screens stack. `advance_era`, `unassign`, build placement entry and `select_idle` go through the same functions as keyboard actions.** — source: ADR-0014
- **Do not rebuild widgets when a view model is unchanged.** — source: ADR-0014

### Forbidden Approaches

- **Never draw overlays with `ImmediateMesh` per unit ring** — fails the 1,000-selected budget — source: ADR-0009
- **Never project 3D shapes through `CanvasItem` lines for world-anchored overlays** — contrast and depth rules are hard to meet — source: ADR-0009
- **Never write simulation state from overlays or widgets (only submit commands)** — source: ADR-0009, ADR-0014
- **Never let HUD widgets read the simulation directly or use an immediate-mode drawn HUD** — loses data contract, focus and accessibility support — source: ADR-0014

### Performance Guardrails

- **Overlays**: under 1 ms for 1,000 selected units (provisional `OVERLAY_MS`) — source: ADR-0009, ADR-0017
- **HUD**: view models once per frame; 1 ms per frame (new figure, still to be measured) — source: ADR-0014, ADR-0017
- Rendering of ground, buildings, nodes and units (ADR-0010) is listed under the Core layer, the ADR's layer.

---

## Global Rules (All Layers)

### Naming Conventions

`naming.*` is not set in `project.yaml` and `.claude/docs/technical-preferences.md` is still unconfigured, so no project-wide convention is recorded here. The ADRs use these forms, which new code should follow until the owner sets them with `/setup-engine` or `/project-settings`:

| Element | Convention seen in the ADRs | Example | Source |
|---------|-----------|---------|--------|
| Classes | PascalCase | `TimeControls`, `VoxelModel`, `DrawSnapshot` | ADR-0008, ADR-0011, ADR-0018 |
| Variables and functions | snake_case | `frame_events`, `queue_route` | ADR-0005, ADR-0015 |
| Constants | UPPER_SNAKE_CASE | `TICK_SLOTS`, `MAX_TICKS_PER_FRAME` | ADR-0004, ADR-0008 |
| Files | snake_case `.gd` | `frame_driver.gd`, `slots.gd` | ADR-0004, ADR-0008 |
| Signals (presentation only) | not set; use snake_case | `selection_changed` | none (never a signal for simulation facts, ADR-0005) |
| Content ids | `StringName`, snake_case | `&"movement"` | ADR-0004, ADR-0007 |

### Performance Budgets

`performance.*` is not set in `project.yaml` or technical preferences, so the budgets come from ADR-0017 (Accepted). Per rendered frame at the 60 fps target (16.6 ms). The ADR labels the envelope "provisional" in its Decision heading; its own explicit marks are noted per row. Budgets are checked on the Recommended tier; the owner laptop is a stress check below Minimum.

| Part | Budget | Note | Source |
|---|---|---|---|
| Framerate | 60 fps, 16.6 ms per frame (Recommended); Minimum tier must reach 30 fps | full map, 1,000 villagers | ADR-0017 |
| Simulation ticks at 1x | 4 ms per tick (gate: p99; the mean is lower) | 10 ticks per second: 0 or 1 tick per frame at 60 fps, worst frame 12 ms, mean 8.7 ms; includes route service and the A* share | ADR-0017 |
| Simulation at 3x | 30 ticks per second: 0 or 1 tick per frame at 60 fps; worst frame 4 + 8 = 12 ms (same pass line as 1x), mean 10 ms | 1 tick per frame at 30 fps: 12 ms of 33.3 ms | ADR-0017, ADR-0008 |
| Catch-up after a stall | at most 8 ticks: 8 x 4 + 8 = 40 ms for that frame | not held to 16.6 ms; the next frame is back on the normal line; backlog beyond 8 is discarded, the game slows rather than stutters | ADR-0017, ADR-0008 |
| Route search service | 400 expansions per tick, about 1.5 ms (up to 1.8 ms at the spike's worst case) | not additive; pool raise needs a revised tick row | ADR-0017, ADR-0015 |
| Presentation (render update, snapshot, picking, camera) | 6 ms | a budget share, not a measurement (the spike measured units plus ground only) | ADR-0017 |
| Overlays | 1 ms | provisional (`OVERLAY_MS`) | ADR-0017 |
| HUD | 1 ms | new figure, to be measured | ADR-0017 |
| Save snapshot (export + hash) | 50 ms p99, main thread, between ticks | once per save | ADR-0017 |
| Sum at 1x | 4 + 6 + 1 + 1 = 12 ms, must stay under 16.6 ms | | ADR-0017 |

Hardware tiers (owner decision 2026-12-02): Minimum = i5-7500 / Ryzen 5 1600, GTX 970 / RX 470, 8 GB, 30 fps, full map, 1,000 villagers. Recommended = i5-11400 / Ryzen 5 5600, RTX 3060 / RX 6600 XT, 16 GB, 60 fps, full map, 1,000 villagers. The owner laptop (i5-1235U, integrated UHD) is below Minimum: it should at least start there, and players must be told it is unsupported. — source: ADR-0017 (Hardware Tiers)

Not yet measured (ADR-0017 Engine Compatibility): save snapshot, overlays, HUD, the integrated frame, the 3x case, memory. Each row is checked on the Recommended tier when its story closes. No memory ceiling or draw-call limit is set anywhere (NOT SOURCEABLE: `performance.draw_call_limit` and `performance.memory_ceiling_mb` are unset and no ADR states them).

### Approved Libraries / Addons
- **gdUnit4** — approved for tests — source: ADR-0016 (installed in `addons/gdUnit4`)

### Forbidden APIs (Godot 4.7.2)
Taken from `docs/engine-reference/godot/deprecated-apis.md`, only the entries that apply to this project (3D, no physics, no TileMap, no animation player in M1):
- `yield()` — use `await signal`
- `connect("signal", obj, "method")` — use `signal.connect(callable)`; string-based connections are forbidden
- `instance()` / `PackedScene.instance()` — use `instantiate()`
- `get_world()` — use `get_world_3d()`
- `OS.get_ticks_msec()` — use `Time.get_ticks_msec()` (and `Time.get_ticks_usec()` in the frame driver); never inside `sim/`
- `duplicate()` for nested resources — use `duplicate_deep()` (4.5)
- `event.device == 0` to detect mouse or keyboard — use `event is InputEventMouse` / `InputEventKey` (4.7)
- `DisplayServer.AccessibilityLiveMode` for `Control.accessibility_live` — use `AccessibilityServer.AccessibilityLiveMode` (4.7), when Accessibility is implemented
- `$NodePath` lookups in `_process()` — cache with `@onready`; untyped `Array` / `Dictionary` — use typed
- Installing addons from the editor's AssetLib tab — use the Asset Store workspace (4.7+)
- When using 3D physics (this project does not): Jolt is the default since 4.6
- Source: `docs/engine-reference/godot/deprecated-apis.md`

Left out as not applicable (2D-only, editor-only, or subsystems this project does not use): `TileMap`, `VisibilityNotifier2D` (and `VisibilityNotifier3D`, which becomes `VisibleOnScreenNotifier3D` if 3D visibility notifications are ever added), `YSort`, `Navigation2D/3D`, FBX importer, `EditorSceneFormatImporter.IMPORT_*` constants, `Skeleton3D.bone_pose_updated`, `AnimationPlayer` properties, `RichTextLabel` inline-image API changes (`UPDATE_WIDTH_IN_PERCENT`, `width_in_percent` and `height_in_percent`), `AudioEffectSpectrumAnalyzer.tap_back_pos`, shader default-texture parameters, Compositor chains. Re-check them if the project starts using those features.

### Cross-Cutting Constraints
- **Public APIs have doc comments; all public methods are unit-testable (dependency injection over singletons); commit messages use Conventional Commits** — source: `.claude/docs/coding-standards.md`
- **Before any engine API use, check `docs/engine-reference/godot/`** — the model's training data covers Godot only up to about 4.3 — source: `docs/engine-reference/godot/VERSION.md`
- **Godot dual focus (4.6) and stretch defaults (4.7) must be tested explicitly** — source: ADR-0013, ADR-0014
- **GDScript lambdas capture local variables by value: share state through a Dictionary, Array or object and mutate its contents.** — source: `docs/engine-reference/godot/current-best-practices.md`
- **Filter GDScript files in searches with `rg --glob "*.gd"`; `rg --type gdscript` is an error.** — source: `docs/engine-reference/godot/current-best-practices.md`
- **On a fresh clone run `godot --headless --path . --import` before the gdUnit4 suite, or the run exits 1 having run nothing.** — source: `docs/engine-reference/godot/current-best-practices.md`
