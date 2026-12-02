# Voxelonia: Eras of Blocks — Master Architecture

## Document Status
- Version: 1
- Last Updated: 2026-12-02
- Engine: Godot 4.7.2, GDScript (typed), Forward Plus, Jolt not used (no engine physics)
- Mode: autonomous, standard workflow, balanced density (decisions below were picked by the recommended option and logged in `production/session-state/active.md`; the owner may reopen any of them through the matching ADR)
- GDDs Covered: all 20 approved MVP GDDs (simulation-core, content-database, voxel-rendering-models, resources-goods, terrain-biomes-modifiers, world-map-generation, pathfinding-movement, camera-input, time-controls, save-load, selection-commands, villager-jobs, gathering-carrying, storage-stockpiles, construction, housing-population, workplaces-workers, era-progression, hud-era-panel, selection-danger-overlays). Cross-GDD verdict at the time of writing: CONCERNS, 0 blocking (`design/gdd/gdd-cross-review-2026-12-02.md`).
- Technical Requirements Baseline: 240 requirements, all provisional (`docs/architecture/tr-baseline-provisional.md`, extracted by Codex and spot-checked by Claude). `/architecture-review` turns them into permanent TR-IDs in `tr-registry.yaml`.
- ADRs Referenced: ADR-0001 to ADR-0018 written 2026-12-02 (all 18 Accepted by the owner on 2026-12-02; ADR-A0N in this document = ADR-000N, same numbering for A09 to A18: ADR-0009 to ADR-0018); ADR-0009 to ADR-0018 written the same day. Accepted by the owner (2026-12-02): 0001, 0002, 0004 to 0009, 0011, 0013 to 0016, 0018, then 0003, 0010, 0012 and 0017 after the performance and save spikes. Nothing is Proposed.
- TD-ARCHITECTURE: 2026-12-02 — skipped — lean mode
- LP-FEASIBILITY: 2026-12-02 — skipped — lean mode

---

## Engine Knowledge Gap Summary

Godot 4.7.2 is newer than the model's knowledge (about 4.3). Everything below was checked against `docs/engine-reference/godot/`.

| Domain | Risk | What it means for Voxelonia |
|---|---|---|
| GDScript | HIGH (4.5 to 4.7) | **4.7: writing one element of a packed array no longer calls the property setter** — state stored in `PackedInt32Array` must not rely on setters for invariants. **4.7: an override of a typed method must return explicitly.** 4.5 adds `@abstract` and variadic arguments (usable for module interfaces). Lambdas capture locals by value. |
| UI (Control) | HIGH | 4.6 dual focus (mouse focus is separate from keyboard focus: the HUD keyboard traversal and the mouse hover must both be tested); 4.7 new-project stretch defaults (`canvas_items`, `expand`) — this project must set its own stretch and interface-scale policy explicitly; AccessKit screen-reader support exists (relevant to the later Accessibility system). |
| Input | HIGH | 4.7: mouse and keyboard events no longer report device 0; identify by event type. The `InputMap` stays the rebinding mechanism. |
| Rendering | HIGH | Forward Plus on Vulkan (Windows default, D3D12 opt-in). 4.7: `CanvasItem` lines lose their antialiasing feather (overlay strokes drawn with `draw_*` look thinner: widen them). `MultiMesh`, `ArrayMesh`, `RenderingServer` are the tools for voxel meshes. Compositor/post-processing available if needed later. |
| Physics | HIGH, **not used** | The simulation never uses engine physics. Picking is own ray traversal (Camera GDD Rules 15 to 17). Jolt changes in 4.6/4.7 do not touch this project. |
| Navigation | MEDIUM, **not used** | Pathfinding is the GDD's own A* over tile arrays (Pathfinding GDD). `NavigationServer` is not used. |
| Animation | HIGH | Characters are procedural voxel parts animated by code (walk angle formula); `AnimationPlayer` is not required for M1. IK nodes exist if wanted later. |
| Audio | MEDIUM | Alpha tier; only the 4.7 `area_mask` default change matters, and only later. |
| Networking | MEDIUM, **not used in M1** | Co-op is Full Vision; determinism and the single command API keep it possible. |

Systems touching HIGH risk domains: Voxel Rendering & Models (Rendering), Selection & Danger Overlays (Rendering, CanvasItem), Camera & Input (Input), HUD & Era Panel (UI), Selection & Commands (Input, UI), Save/Load (GDScript packed arrays, file IO on a worker thread).

**NOT SOURCEABLE** (not covered by the engine reference, so no claim is made here): exact behaviour of `DirAccess.rename` when the target exists — measured on Windows 11 in the spike (it replaces the target; atomicity and other systems untested), see ADR-A12 and Open Question OQ-4; GDScript execution speed for 1,000 villagers at 10 Hz (answered for a toy loop by the 2026-12-02 spike, OQ-1; the full tick is still to be measured); `WorkerThreadPool` memory model details for handing a detached snapshot to a worker (verify in the ADR for saves).

---

## Architecture Principles

1. **The simulation is headless plain data.** All game state and all game rules live in scene-free `RefCounted` objects and typed arrays. No `Node`, no engine physics, no real clock, no `randf()`, no signals carry simulation truth. A test can run 100,000 ticks without a window (Simulation Core Rules 6 and 9).
2. **Determinism is a feature to protect with tests.** Integers only (256 sub-tile units per tile), one saved `mulberry32` generator with explicit 32-bit masking, ascending entity id iteration, explicit ordering wherever a `Dictionary` is walked. Every system is covered by a "same hash at every tick across save/load, frame batching and speed changes" test.
3. **One door for every change.** Anything that changes the world from outside the tick (player, rival AI, later network peers) is a command `{tick, faction, type, payload}` through the command queue. There is no privileged setter.
4. **Presentation only reads.** Rendering, picking, overlays, HUD and camera read state through queries and frame events and own only presentation state (poses, ghosts, markers, camera). They never write simulation state and run on real time, not tick time.
5. **Data decides numbers.** Costs, rates, eras, buildings, terrain and map parameters are Content Database rows validated atomically at load; code holds only algorithm constants named by the GDDs (noise cell sizes, `mulberry32`, generator version).
6. **Measure before optimizing, but design the seams now.** The hot paths (movement, A*, picking, ground and unit meshes) have named budgets and profiling stories; the data layout is chosen so that a later move to batched meshes or a native extension does not change the simulation contract.

---

## System Layer Map

The 31 indexed systems fall on two axes: the **layer** (what may depend on what) and the **side** (S = headless simulation, P = presentation with scene nodes). A system may only depend on its own layer or lower, and an S-side system may never depend on a P-side system.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ PRESENTATION LAYER (P)   HUD & Era Panel · Selection & Danger Overlays ·  │
│                          Menus & Settings* · Minimap* · Tutorial* ·       │
│                          Accessibility* · Audio*                          │
├──────────────────────────────────────────────────────────────────────────┤
│ FEATURE LAYER (S)        Selection & Commands (command half) · Villager   │
│                          Jobs · Gathering & Carrying · Storage &          │
│                          Stockpiles · Construction · Housing & Population │
│                          Workplaces & Assigned Workers · Era Progression  │
│                          Production*· Transport*· Rival AI*· Combat*·     │
│                          Trade*                                           │
├──────────────────────────────────────────────────────────────────────────┤
│ CORE LAYER               S: Terrain, Biomes & Modifiers · World & Map     │
│                          Generation · Pathfinding & Movement · Resources  │
│                          & Goods                                          │
│                          P: Voxel Rendering & Models · Camera & Input ·   │
│                          Selection & Commands (selection/ghost half)      │
├──────────────────────────────────────────────────────────────────────────┤
│ FOUNDATION LAYER         S: Simulation Core · Content Database · Save/Load│
│                          P: Time Controls (frame scheduler, owns no state │
│                          of the simulation)                               │
├──────────────────────────────────────────────────────────────────────────┤
│ PLATFORM LAYER           Godot 4.7.2 · Windows · GDScript · gdUnit4       │
└──────────────────────────────────────────────────────────────────────────┘
* = not designed yet (Vertical Slice and later); only the slot in the layer map is reserved.
```

Departures from the systems-index dependency map (decided here, nothing in the GDDs changes):
- **Voxel Rendering & Models** is a Core-layer **presentation** module, not Foundation: nothing in the simulation may depend on it. The index lists it in Foundation because of its read dependencies; that dependency direction (renderer reads simulation) is kept.
- **Selection & Commands** is split: the command catalog, validation and effect dispatch belong to the simulation side (one module, `commands`), the selection set, click/box/ghost logic and feedback belong to the presentation side. The GDD is one document; the code has two modules, one file boundary.
- **Time Controls** sits in Foundation as the one place that turns real frame time into ticks; it owns no simulation state (speed and pause are outside state and hashes, Time Controls Rule 1).
- **Resources & Goods** is Core, a callee-only module with no tick slot (Resources Rule 12).
- **Production, Transport, Rival AI, Combat, Trade** keep their index tier; they reuse the same layer rules, the command path and the slot mechanism. Combat and Rival AI will be the first systems to need a new tick slot after `population`.

### Engine awareness for Foundation and Core

| System | Engine surface | Risk |
|---|---|---|
| Simulation Core | none directly (plain GDScript; `RefCounted`) | GDScript HIGH: typed returns in overrides; packed-array element writes |
| Content Database | `FileAccess`, `JSON` (parse), `ResourceLoader` not needed | LOW |
| Save/Load | `FileAccess`, `DirAccess`, `JSON`, `WorkerThreadPool`, `user://` | MEDIUM (atomic rename, thread handoff: OQ-4) |
| Time Controls | `Node._process` of one driver node, `Time.get_ticks_usec()` | LOW |
| World & Map Generation | none for logic; ground mesh through Rendering | LOW (logic) / HIGH (mesh) |
| Pathfinding & Movement | none | LOW; performance MEDIUM (A*, 16,384 expansions) |
| Voxel Rendering & Models | `ArrayMesh`, `MeshInstance3D`, `MultiMesh`, `StandardMaterial3D`, `RenderingServer` | HIGH |
| Camera & Input | `Camera3D`, `InputMap`, `InputEvent*` | HIGH (device ids, 4.7) |

---

## Module Ownership

Every module is one folder under `src/` and one class family. "Owns" means sole writer. Names below are the contract names used by the GDDs.

### Foundation

| Module | Owns | Exposes | Consumes | Engine APIs |
|---|---|---|---|---|
| **sim_core** (`src/sim/core/`) | The whole plain-data state (seed, tick, generator state, `next_id`, `occupancy_version`, factions, villagers with their movement records, nodes, buildings, the pending search-record table (logic belongs to pathfinding, ADR-0003 Decision 8), command queue); the tick loop; command application; the id-ordered entity tables; `mulberry32`; state hash and world hash; frame event buffer (`clear_events`); `prev_pos` copy; entity create/remove lifecycle | `submit(command)` with pre-checks, `tick()` (single tick entry), `export_state()`/`import_state()`, `hash()`/`world_hash()`, read-only state queries, `frame_events` | content (read), world (immutable map), slot callbacks from each system | none (RefCounted, typed arrays) |
| **content** (`src/sim/content/`, data in `data/content/`) | The twelve immutable definition tables, `content_version`, load-time validation V1 to V13 and W1 to W17 | `entry(table, id)`, `table(name)`, `tuning(name)`, `era(id)`, `unlock(...)`, `has_id(table, id)`, `content_version()` | files only | `FileAccess`, `JSON` |
| **save_load** (`src/sim/save/`) | Save slots in `user://saves/`, header and `STATE` format, validation order, `.bak` rotation, `autosave_seq` and high-water mark (outside simulation state), dirty tracking | `save(slot)`, `load(slot)`, `list_slots()`, `quick_save/quick_load`, events `save ok/failed` to HUD | sim_core export/import, content `content_version`/`has_id`, world `generator_version()` | `FileAccess`, `DirAccess`, `WorkerThreadPool`, `JSON` |
| **time_controls** (`src/frame/time/`) | Speed (1x/2x/3x), pause reason set, micro-tick accumulator, `alpha`, presentation speed multiplier (0 while paused) | `time_pause_toggle`, `time_speed_1/2/3` actions, `alpha`, `presentation_speed`, `advance(frame_dt_usec)` | sim_core `tick()` and `clear_events` | `Node._process`, `Time.get_ticks_usec()` |

### Core

| Module | Owns | Exposes | Consumes | Engine APIs |
|---|---|---|---|---|
| **terrain** (`sim/terrain/`) | Pure climate and terrain functions (no state) | `move_cost_pct_from(terrain_id_entered, delta)`, `effective_speed(speed, move_cost_pct)`, `gather_ticks(base_ticks, terrain_id, band_id)`, biome and ground rules | content rows | none |
| **world** (`sim/world/`) | The immutable map (tile kinds, heights, temperature, humidity, band, biome, terrain type), `initial_nodes`, `start_tile`, generator version | `build_map(seed)`, `terrain_of`, `biome_of`, `band_of`, `is_walkable`, `is_buildable`, `in_bounds`, `ground_height_at(position)`, `generator_version()` | terrain functions, content rows, `hash32` | none |
| **pathfinding** (`sim/movement/`) | Per-unit `dest`, `path`, `result`; the pending search records and `occupancy_version` (read; the occupancy owner bumps it); the `movement` slot; A* | `request_route(...)`, `queue_route`, `serve_routes(sim)`, `cancel_route(...)` (ADR-0015), `move` effect, `result` | world `is_walkable`, live building/node occupancy, terrain `move_cost_pct_from`/`effective_speed` | none |
| **goods** (`sim/goods/`) | No state of its own: operations over node `amount`, carrier load, faction stock | `take_unit(carrier, node)`, `deposit(carrier)` → `full`/`partial`/`refused`, `spend(faction, cost)`, `can_afford`, stock/load/total queries | storage `free_space`, content | none |
| **render** (`src/present/render/`) | Presentation: ground meshes, building and unit models, palette (144 colours), materials, per-frame poses, walk-angle state, the **draw snapshot** (proposed contract) | `DRAW SNAPSHOT` (identity, pose, presentation height, bounds, posed filled-cube access), `presentation_height(entity)`, model request API (including a non-entity translucent ghost) | sim_core state/events (read), content, world, goods queries, time `alpha`/presentation speed | `ArrayMesh`, `MeshInstance3D`, `MultiMesh`, materials |
| **camera_input** (`present/camera/`) | Camera pose (target, yaw, pitch, distance), the `InputMap` actions and contexts, picking | `pick_ground_hit`, `pick_ground`, `pick_entities`, `pick_box`, `consume_right_drag`, `focus`, `near/far` | draw snapshot, world `ground_height_at` | `Camera3D`, `InputMap`, `InputEvent*` |

### Feature

| Module | Owns | Exposes | Consumes | Engine APIs |
|---|---|---|---|---|
| **commands** (`sim/commands/`) | The command catalog (`move`, `gather`, `place_building`, `build`, `assign`, `unassign`, `advance_era`) and the dispatch to effect owners | `validate(cmd)`, `apply(cmd)` hooked into sim_core step (b) | each effect owner | none |
| **selection** (`present/selection/`) | Selection set, placement mode (ghost, rotation), double-click/box/context orders, submit-time feedback, interface scale for thresholds | selection queries to HUD and overlays; submits commands | camera_input picking, commands pre-checks, construction `can_place`, content | `Input` actions |
| **jobs** (`sim/jobs/`) | Job record schema (`kind, target, goal, resource, phase, timer, route_goal, requested_at`), `set_job`, `end_job`, the `jobs` slot that runs the route service and its budget `ROUTE_BUDGET_EXPANSIONS` (the search records themselves belong to pathfinding), activity derivation | `set_job(villager, kind, target, goal)`, `end_job(villager, reason)`, `queue_route(villager, route_goal)`, `is_idle`, `idle_count(faction)` | pathfinding `queue_route`/`serve_routes` (ADR-0015), goods | none |
| **gathering** (`sim/gathering/`) | Phases of the `gather` kind; the `gathering` slot | `gather` effect | jobs, goods (`take_unit`, `deposit`), storage, terrain `gather_ticks`, world | none |
| **storage** (`sim/storage/`) | No saved state (derived): stores, capacity, free space, deposit branch rules | `stores_of(faction)`, `capacity`, `free_space`, `stack_level(k)` | content `is_store`/`store_capacity` | none |
| **construction** (`sim/construction/`) | Building records (id, faction, type, anchor, rotation, progress, `built`); placement validation 1 to 4(h); the `construction` slot | `can_place(f, T, c, r)`, `can_place_detail` (proposed), `place_building`, `build` effects, `building completed` event | world, terrain, goods, content, jobs, storage | none |
| **housing** (`sim/housing/`) | Per-faction `birth_timer`; derived `population(f)` and `housing(f)`; the `population` slot | `population(f)`, `housing(f)` | construction (built buildings), goods, content | none |
| **workplaces** (`sim/workplaces/`) | Worker list inside each building; the `assigned` kind; the `workplaces` slot | `assign`, `unassign` effects | jobs, goods, storage, construction, terrain | none |
| **era** (`sim/era/`) | Per-faction `era` field | `era_requirements_met(f)`, `advance_era` effect, `era advanced` event | content (one-way), goods, housing, construction | none |

### Presentation

| Module | Owns | Exposes | Consumes | Engine APIs |
|---|---|---|---|---|
| **hud** (`present/hud/`) | UI view models, message queue (real time), interface scale, focus order | HUD actions (`hud_toggle_era/build/help`, `hud_focus`) | sim queries, frame events, selection, time, save | `Control`, `Theme`, `RichTextLabel`, `InputMap` |
| **overlays** (`present/overlays/`) | Stateless overlay passes, marker pool (`MARKERS_MAX` 32), ghost/refusal drawing | none (draw only) | draw snapshot, selection, camera, construction `can_place_detail`, events | `MultiMesh`/`ImmediateMesh` (or `CanvasItem` draw: ADR-A09), `RenderingServer` |
| **settings** (`frame/settings.gd`, autoload, ADR-0008 Decision 6) | The settings file `user://settings.cfg` (interface scale, rebinds, presentation settings); owning system: Menus & Settings (Not Started), until then the frame driver | read-only getters; `interface_scale`, `action_bound_text` | none from `sim/` | `ConfigFile` |
| **co-op networking** (not in M1) | none; the single `submit()` door and the deterministic hash keep it possible (ADR-A05, A06) | none yet | `sim.submit`, `hash()` | not used |

### Dependency diagram (S side drawn left, P side right)

```
                        ┌───────────── frame driver (Time Controls) ─────────────┐
                        │ real frame dt → ticks (≤ 8 per frame) → alpha          │
                        ▼                                                        │
  content ─► sim_core ◄─── commands ◄── selection (P) ◄── camera_input (P)       │
     ▲          │  ▲          │                              ▲                   │
     │          │  │   effects▼                              │ draw snapshot     │
     │          │  └─ jobs ─ gathering ─ construction ─ workplaces ─ housing ─ era
     │          │        │        │            │             │
     │          │   pathfinding   │          storage ─── goods
     │          │        │        │            │
     │          └────── world ◄── terrain      │
     │                  ▲                      │
     └──────────────────┴──── save_load ◄─────┘
  render (P) ──reads──► sim_core, world, goods, content        hud (P), overlays (P) ──read──► everything above
```

Forbidden edges (enforced by a dependency test in `/test-setup`): any `sim/` file referencing `present/`, `Node`, `SceneTree`, `Time` (real clock), `randf*`, `OS`.

---

## Data Flow

### 1. Frame update path

```
 _process(dt)  [frame_driver.gd, the only Node of the simulation side]
   1. handle input actions (pause/speed)            Time Controls
   2. sim.clear_events()                            once per frame, before ticks
   3. n = scheduler(dt_usec, speed, paused)  ≤ MAX_TICKS_PER_FRAME (8)
   4. repeat n: sim.tick()
        (a) tick += 1
        (b) apply commands with tick ≤ now, in issue order  → commands → effect owners
        (c) slots: movement, jobs*, gathering, construction, workplaces, population
        (d) end of tick: remove entities marked for removal
   5. alpha = remainder / tick_length
   6. presentation in this order: camera update → render (poses from prev_pos/curr_pos, events) →
      draw snapshot built → picking/selection → overlays → HUD
```
Synchronous, single thread. The draw snapshot is created by `render` once per frame and handed read-only to camera picking, selection and overlays (same-frame, no copies across threads). `*` the `jobs` slot comes from Villager Jobs Rule 2; the six-slot order (movement, jobs, gathering, construction, workplaces, population) is adopted and Simulation Core Rule 3 lists it (OQ-2 answered).

### 2. Command and event path

| Data | Producer → consumer | Kind |
|---|---|---|
| Command `{tick, faction, type, payload}` | selection/HUD (later AI, network) → `sim.submit()` → queue → applied in step (b) | synchronous call + queued state |
| Submit-time pre-check result | commands (read-only) → selection feedback | synchronous query |
| Frame events (`entity created`, `entity removed`, `building completed`, `goods deposited`, `goods spent`, `node depleted`, `villager born`, `birth skipped`, `villager idle`, `arrived`, `move stopped`, `era advanced`, `workers skipped`, `storage full`, apply-time rejections) | simulation systems append to the event buffer in tick order → render, HUD, overlays, later audio read once per frame | shared append-only buffer, tick-stamped, cleared once per frame, not saved, not hashed |

No Godot `signal` carries simulation facts. Presentation modules may use signals among themselves (HUD widgets). Rationale: signals are unordered with respect to the tick, cannot be replayed and cannot be hashed; the buffer can.

### 3. Save/load path

```
 save:  [main thread, between ticks]  sim.export_state() → canonical dict (integers only)
        + sim.hash() → header {format, generator_version, content_version, tick, hash}
        [worker thread]  JSON encode → write temp file in the same folder → verify → rename live → .bak
 load:  [worker or main]  read → parse → stage candidate state + rebuild map from seed
        validate in the documented order (format, schema, ids, versions, domains, integrity)
        [main thread, between frames]  replace the active game only if all checks pass,
        restore jobs and routes, clear events, equalize prev_pos/curr_pos, add `player` pause
```
State that is saved: everything in `sim_core` plus faction era, `birth_timer`, job records, worker lists, buildings. Not saved: the map arrays (rebuilt from seed), events, `prev_pos`, speed, pause reasons, selection, camera (an optional camera `view` block in the file header only), presentation state. Thread boundary: only the detached snapshot crosses it; the simulation itself never runs on a worker thread.

### 4. Initialisation order

```
 1. content.load()          (atomic validation; fail → stop, show diagnostics)
 2. world.build_map(seed)   (synchronous, outside ticks; needs content)
 3. sim_core.new_game(seed) (state from initial_nodes, start setup, starting villagers; needs 1, 2)
 4. time_controls           (new game gets `player` pause, accumulator 0)
 5. render.build_ground()   (static columns) and model library; camera focuses start tile
 6. selection, overlays, hud (read-only on the finished state)
```
Load replaces steps 2 to 3 with `import_state` after staging; steps 4 to 6 re-run on the new game. Autoloads are limited to `frame_driver` and `settings`; everything else is created by the driver.

### 5. Cross-thread flows (all of them)

| Flow | Direction | Guard |
|---|---|---|
| Save snapshot encode/write | main → worker | detached copy; main never touches it after handoff |
| Load read/parse/stage | worker → main | candidate state is immutable until the commit on the main thread |
| Profiling and tests | none | headless single-thread |

---

## API Boundaries

These are the contracts programmers implement against (GDScript, typed). Only names and semantics already in approved GDDs are listed; proposals are marked **(proposed)** and are tracked as Open Questions.

### sim_core

```gdscript
class_name Sim extends RefCounted
func tick() -> void                               # single tick entry; atomic
func submit(cmd: Dictionary) -> Dictionary        # {ok: bool, reason: StringName, ...}: read-only pre-check, then enqueue
func clear_events() -> void                       # once per frame, called by the frame driver
func export_state() -> Dictionary                 # canonical, integers only
func import_state(d: Dictionary) -> bool          # called only on a staged candidate
func hash() -> int                                # >= 64 bits (ADR-A06)
func world_hash() -> int                          # excludes tick and queue
var frame_events: Array                           # read-only for consumers
```
Invariants: callers never mutate state fields; ids only increase and are never reused; a rejected command leaves the world hash unchanged; queries consume no randomness.

### commands and effect owners

```gdscript
# One validator and one applier per command type, each owned by its effect owner:
func can_place(f: int, building_type: StringName, tile: Vector2i, rotation: int) -> bool   # Construction
func can_place_detail(f: int, building_type: StringName, tile: Vector2i, rotation: int) -> Dictionary  # (proposed) {ok, reason, offending_tiles}
func era_requirements_met(f: int) -> bool                                                   # Era
```
Refusal order and reason strings are the GDD catalog (for example `target gone`, `not owner`, `not walkable`, `blocked`, `unreachable`, `it would block the Chief's Hut`). The HUD message catalog must cover every visible reason (test).

### goods and storage

```gdscript
func take_unit(carrier: int, node: int) -> bool
func deposit(carrier: int) -> StringName          # &"full" | &"partial" | &"refused"; remainder stays in the load
func spend(faction: int, cost: Dictionary) -> bool  # all-or-nothing
func can_afford(faction: int, cost: Dictionary) -> Dictionary   # shortfall per kind, content declaration order
func free_space(faction: int, kind: StringName) -> int
func capacity(faction: int, kind: StringName) -> int
```
Argument spelling of `can_afford` (stock versus faction) is not unified in the GDDs: the architecture fixes `(faction, cost)` (OQ-6).

### jobs

```gdscript
func set_job(villager: int, kind: StringName, target: int, goal: Vector2i) -> void
func end_job(villager: int, reason: StringName) -> void
func queue_route(villager: int, route_goal: Vector2i) -> void   # served in the jobs slot by (requested_at, villager_id), budget ROUTE_BUDGET_EXPANSIONS
func is_idle(villager: int) -> bool
func idle_count(faction: int) -> int
```
Per-kind job schema is Villager Jobs Core Rule 1 (authoritative); `gather` phases 0, 1, 2 and 4 are savable, 3 is transient; `assigned` phases 0 to 3; `build` phases 0 `to_site`, 1 `building`.

### world and terrain (all pure, read-only)

```gdscript
func build_map(seed: int) -> void                 # synchronous, outside ticks
func is_walkable(tile: Vector2i) -> bool          # false outside bounds
func is_buildable(tile: Vector2i) -> bool
func ground_height_at(position: Vector2i) -> int  # cube heights, sub-tile position
func move_cost_pct_from(terrain_id_entered: StringName, delta: int) -> int
func effective_speed(speed: int, move_cost_pct: int) -> int
func gather_ticks(base_ticks: int, terrain_id: StringName, band_id: StringName) -> int
```

### render, camera and picking (presentation only)

```gdscript
# DRAW SNAPSHOT (proposed, produced once per frame by render, consumed read-only):
#   per entity: id, kind, interpolated pose, presentation height, bounds, posed filled-cube access
func pick_ground_hit(screen_pos: Vector2) -> Dictionary   # {tile, point(x,y,z metres), distance} or {}
func pick_entities(screen_pos: Vector2) -> Array           # (proposed) + radius_px variant for click tolerance
func pick_box(rect: Rect2) -> Array                        # ascending ids
func consume_right_drag() -> bool
func focus(target: Vector2i) -> void
```
Engine types in these signatures (`Vector2`, `Vector2i`, `Rect2`, `StringName`, `Dictionary`) are stable across 4.3 to 4.7. The `Dictionary`-based command payloads are typed by schema at the boundary and validated (ADR-A03 decides whether hot-path records use typed classes instead).

### Interfaces that remain proposals (tracked)

`DRAW SNAPSHOT`, `can_place_detail`, `pick_entities(screen_pos, radius_px)`, game-replacement notification, the danger feed (`watch`/`attack` level per entity id), non-entity translucent preview model, `hud_focus` context, `advance_era` in the command catalog, event payload additions. Each becomes adopted by the owner GDD when its ADR is accepted.

---

## ADR Audit

Audit at the time this document was first written: no ADR existed. Since then ADR-0001 to ADR-0018 were written and reviewed; see `architecture-review-2026-12-02.md` for the engine-compatibility and conflict audit.

| Check | Result |
|---|---|
| ADRs found | 0 at the first writing (18 now, all Accepted) |
| Engine Compatibility sections | n/a |
| Conflicts with this document | none (nothing to conflict) |

### Traceability coverage (provisional baseline vs ADRs)

At the time of first writing: 240 requirements, 0 covered by an accepted ADR, 240 gaps (current coverage: `requirements-traceability.md`). The gaps are grouped by the ADR that must cover them; the full per-requirement mapping is made by `/architecture-review`.

| Planned ADR | Covers (baseline IDs, provisional) |
|---|---|
| ADR-A01 Simulation/presentation split | TR-simulation-core-001, 005, 009; TR-voxel-rendering-models-001; TR-selection-danger-overlays-001 |
| ADR-A02 Determinism rules | TR-simulation-core-002, 004, 011; TR-housing-population-010; TR-pathfinding-movement-003, 006; TR-storage-stockpiles-008 |
| ADR-A03 Entity and state storage | TR-simulation-core-001, 011, 013; TR-villager-jobs-001; TR-construction-001; TR-resources-goods-001, 011 |
| ADR-A04 Tick scheduler and slot order | TR-simulation-core-002; TR-villager-jobs-003; TR-time-controls-005 to 009; TR-construction-008, 009; TR-workplaces-workers-006 |
| ADR-A05 Command queue and frame events | TR-simulation-core-003, 008; TR-selection-commands-006, 009; TR-era-progression-005; every event TR |
| ADR-A06 State hash and hash32 | TR-simulation-core-006; TR-world-map-generation-002, 008 |
| ADR-A07 Content data format and loader | TR-content-database-001 to 012; TR-terrain-biomes-modifiers-001, 010; TR-world-map-generation-011 |
| ADR-A08 Frame driver and time scaling | TR-time-controls-001 to 012 |
| ADR-A09 Overlay and 2D/3D drawing technique | TR-selection-danger-overlays-002, 003, 004, 011; TR-hud-era-panel-011 |
| ADR-A10 Voxel rendering strategy (ground, buildings, units) | TR-voxel-rendering-models-002 to 012; TR-world-map-generation-007, 010, 012 |
| ADR-A11 Picking and the draw snapshot | TR-camera-input-008 to 011; TR-selection-commands-002, 003 |
| ADR-A12 Save format, IO and threading | TR-save-load-001 to 014 |
| ADR-A13 Input map and UI layering | TR-camera-input-006, 007; TR-hud-era-panel-007, 010; TR-selection-commands-011 |
| ADR-A14 HUD architecture and interface scale | TR-hud-era-panel-001 to 012 |
| ADR-A15 Pathfinding implementation and budgets | TR-pathfinding-movement-001 to 016; TR-villager-jobs-009 to 011, 013 |
| ADR-A16 Test strategy and fixtures | every "Tests shall..." requirement; TR-simulation-core-012 |
| ADR-A17 Performance envelope | TR-simulation-core-012; TR-pathfinding-movement-012; TR-save-load-012; TR-voxel-rendering-models-012; TR-selection-danger-overlays-011 |
| ADR-A18 Procedural model scripts | TR-voxel-rendering-models-003 to 006, 011 |

Gameplay-rule requirements (jobs, gathering, storage, construction, housing, workplaces, era, goods, terrain functions, world generation algorithm) are implemented from their GDDs and need no ADR of their own; they are covered by their acceptance criteria and the stories made by `/create-epics` and `/create-stories`, constrained by ADR-A01 to A06 and A15 to A17.

---

## Required ADRs

Group by when they are needed. Decisions below are the **recommended options picked in this session** and are the starting position of each ADR; the ADR may revise them with evidence.

**Foundation (must exist before any code):**

1. **ADR-A01 Simulation/presentation split.** Decision: `sim/` is scene-free (`RefCounted`, typed arrays), `present/` holds nodes; one `frame_driver` autoload is the only bridge; a dependency test enforces it. Unblocks everything.
2. **ADR-A02 Determinism rules.** Decision: integers only, `mulberry32` with explicit 32-bit masks, `hash32` as the GDDs define, ascending id iteration, sort before iterating any `Dictionary` that feeds state, no `randf*`/real clock in `sim/`. Packed arrays are written by whole-array assignment where a setter matters (4.7 change).
3. **ADR-A03 Entity and state storage.** Decided by the 2026-12-02 spike: typed `RefCounted` record classes in id-ordered arrays (0.96 ms mean, 1.90 ms p99 at 1,000 villagers); struct-of-arrays is an optional later upgrade behind the same accessors; ids monotonic. The ADR also fixes the export order, `occupancy_version` and the pending search records.
4. **ADR-A04 Tick scheduler and slot order.** Decision: six slots (movement, jobs, gathering, construction, workplaces, population) after command application; slot list is data in one place; new systems add slots after `population` only through an ADR amendment.
5. **ADR-A05 Command queue and frame events.** Decision: queue and event buffer as specified in Data Flow; event names and payloads become a single schema table in the Simulation Core module.
6. **ADR-A06 State hash and `hash32`.** Decision: FNV-1a 64-bit over the canonical integer stream for `hash()`/`world_hash()`; `hash32` per World GDD. Pins golden values in tests.
7. **ADR-A07 Content data format and loader.** Decision: one JSON file per definition table under `data/content/`, loaded once with `JSON`, validated atomically (V1 to V13, W1 to W17), ids are `StringName` at the boundary and interned to ints inside hot arrays when ADR-A03 needs it. `content_version` = hash of the canonical ordered data.
8. **ADR-A08 Frame driver and time scaling.** Decision: integer micro-tick accumulator as in the Time Controls GDD, `Time.get_ticks_usec()`, `MAX_TICKS_PER_FRAME` 8, no use of `_physics_process`.

**Core (before the relevant system is built):**

9. **ADR-A15 Pathfinding implementation and budgets.** Decision: tile-array A* with a binary heap keyed `(f, h, tile_index)`; time-sliced searches served from one per-tick pool of 400 expansions with at most 4 partly done searches (Decisions 5 to 5d); the 5 ms single-search ceiling is gone and the pool fits the 4 ms whole-tick figure (see A17).
10. **ADR-A10 Voxel rendering strategy.** Decision to prove by spike: ground as chunked `ArrayMesh` (static, built once, column-merged faces); buildings as one merged `ArrayMesh` per model instance cached by model id and rotation; units as `MultiMesh` per part kind near 1,000 units (the spike showed that and a node per part both fit 16.6 ms; `MultiMesh` has the margin). Shared 144-colour palette material, vertex-colour AO, no textures.
11. **ADR-A11 Picking and the draw snapshot.** Decision: own ray traversal over columns and filled cubes (no engine physics); the snapshot is a lightweight struct-of-arrays built by `render` per frame.
12. **ADR-A18 Procedural model scripts.** Decision: models are GDScript shape functions over a voxel grid (art-bible rule); placeholders are provided outside tests.
13. **ADR-A13 Input map and UI layering.** Decision: named `InputMap` actions in contexts, priority modal → HUD → camera/world; test with both mouse and keyboard focus (4.6 dual focus).
14. **ADR-A12 Save format, IO and threading.** Decision: JSON as in the Save/Load GDD, `WorkerThreadPool` for encode/write of a detached snapshot, temporary file plus `.bak` rename kept until the next save, startup recovery; rename over an existing file replaces it on Windows (spike, OQ-4 answered).

**Presentation and process (before the relevant system or the first story):**

15. **ADR-A09 Overlay and 2D/3D drawing technique.** Decision: overlays as batched passes (`MultiMesh` or a single `ImmediateMesh`-class draw per kind) so cost does not grow per selected unit; stroke widths set explicitly because 4.7 lines are thinner.
16. **ADR-A14 HUD architecture and interface scale.** Decision: `Control` tree with view-model objects, one scale factor 100/125/150, stretch mode set explicitly (not the 4.7 default).
17. **ADR-A16 Test strategy and fixtures.** Decision: gdUnit4 headless; fake clock; small fixture databases through the real validation path; golden world hashes; the "same hash across batching, speed and save/load" replay test for every slot; the sim-has-no-Node dependency test.
18. **ADR-A17 Performance envelope.** Decision: one envelope per frame checked on the Recommended hardware tier (owner decision, ADR-A17 Hardware Tiers; the owner laptop is a stress check): sim ticks ≤ 4 ms per tick (gate: p99) at 1,000 villagers, search budget inside that figure, the frame at 16.6 ms at 60 fps with 1,000 on-screen units (presentation share 6 ms), save snapshot p99 50 ms; recorded with `/perf-profile`.

Priority order for writing: A01, A02, A03, A04, A05, A06, A07, A08 (Foundation) then A15, A10, A11, A12, A13, A18, then A09, A14, A16, A17. A03, A10 and A17 were decided after the measurement spike of 2026-12-02.

---

## Open Questions

| ID | Question | Priority | Resolution path |
|---|---|---|---|
| OQ-1 | Can GDScript run 1,000 villagers at 10 Hz inside 4 ms per tick (movement, jobs, gathering, workplaces)? | High | ANSWERED for a toy movement loop (2026-12-02 spike: 0.96 ms mean, 1.90 ms p99 with records; the A* finding led to sliced searches, ADR-A15). The full tick is measured by `/perf-profile` in production; fallback options: dense arrays, batched work, native extension |
| OQ-2 | Simulation Core Rule 3 still lists five slots; Villager Jobs needs `jobs` after `movement`. | High | ANSWERED: Simulation Core Rule 3 now lists the `jobs` slot; ADR-A04 records the six-slot order |
| OQ-3 | Reference hardware for every provisional ms budget is not named. | High | ANSWERED by the owner on 2026-12-02: two tiers (Minimum, Recommended), budgets checked on the Recommended tier, the owner laptop is a stress check below Minimum (ADR-A17 Hardware Tiers) |
| OQ-4 | Is `DirAccess.rename` over an existing file atomic on Windows/NTFS in Godot 4.7.2? | Medium | ANSWERED in part (spike): it replaces the target; atomicity and power-loss durability are not claimed, the `.bak` startup recovery is the guarantee (ADR-A12 Decision 7). Other operating systems untested |
| OQ-5 | Draw snapshot, `pick_entities` radius variant, `can_place_detail`, non-entity ghost model, danger feed, game-replacement notification, `hud_focus` context, `advance_era` catalog entry: adoption by owner GDDs. | Medium | One change per owner GDD after ADR-A11, A09, A13; `/propagate-design-change` |
| OQ-6 | `can_afford` argument spelling (stock vs faction). | Low | Fixed to `(faction, cost)` here; align Resources & Goods and Housing wording |
| OQ-7 | Groups of 1,000 selected units and the command queue size: no ceiling in Selection & Commands. | Medium | ADR-A05 sets a ceiling and a refusal reason |
| OQ-8 | Open design warnings from the cross-GDD review stay open (W-C1 to W-C8, W-D2 to W-D4). | Low | Next `/review-all-gdds since-last-review` after the first GDD revisions |
| OQ-9 | The existing `src` trial scripts (units, hut) predate this architecture. | Low | They become reference only; production code goes in the folders named above, nothing is deleted without the owner |

---

## Planned Source Layout (repository root)

```
/ (repository root, Godot project)
  data/content/            JSON definition tables (ADR-A07)
  src/sim/                 headless: core/ content/ world/ terrain/ goods/ storage/ movement/ jobs/
                           gathering/ construction/ housing/ workplaces/ era/ commands/ save/
  src/frame/               frame_driver.gd (autoload), time/
  src/present/             render/ camera/ selection/ hud/ overlays/
  tests/unit/<system>/     gdUnit4 per system (headless)
  tests/integration/       replay and cross-system hash tests
```
This follows `.claude/docs/directory-structure.md` (Godot code root `src`, tests `tests`).
