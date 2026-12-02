# Control Manifest

> **Engine**: Godot 4.7.2 (GDScript)
> **Last Updated**: 2026-12-02
> **Manifest Version**: 2026-12-02
> **ADRs Covered**: ADR-0001, ADR-0002, ADR-0004, ADR-0005, ADR-0006, ADR-0007, ADR-0008, ADR-0009, ADR-0011, ADR-0013, ADR-0014, ADR-0015, ADR-0016, ADR-0018
> **ADRs Left Out (not Accepted)**: ADR-0003 entity and state storage (Proposed, spike done, waits for the owner), ADR-0010 voxel rendering strategy (Proposed, spike done, waits for the owner), ADR-0012 save format, IO and threading (Proposed, rename test done; waits for ADR-0003 and the owner), ADR-0017 performance envelope (Proposed, rows still to be measured on the Recommended tier). Rules from these four ADRs are NOT in this manifest; regenerate it when each is Accepted.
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
- **Verify in a unit test that GDScript 64-bit signed int multiplication wraps modulo 2^64 and gives the published FNV-1a test vectors; if it does not, use two 32-bit halves.** — source: ADR-0006 (Engine Compatibility)
- **World hash is the same stream without `tick` and the command queue (the pending search records and `occupancy_version` are included). `content_version` is FNV-1a 64 over the canonical ordered JSON-normalised content tables, computed at load.** — source: ADR-0006
- **Use the same canonical writer for hashing and for save export field order; hash only fields the GDDs mark as saved and hashed. The search heap, scratch arrays and generation stamps are never hashed or saved. A golden-hash test pins a state with at least two pending records.** — source: ADR-0006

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

### Forbidden Approaches

- **Never put game logic or state on nodes (villagers and buildings as scenes with scripts)** — update order depends on the scene tree, hard to hash and save, needs a window to test — source: ADR-0001
- **Never hold a node reference in `sim/`, and never emit a Godot `signal` as simulation truth** — signal order depends on connections, is not hashable and is fragile across ticks in one frame — source: ADR-0001, ADR-0005
- **`sim/` must never reference `Node`, `SceneTree`, `Viewport`, `Input`, `Time`, `OS`, `DisplayServer`, `randf*`, `randi*`, `RandomNumberGenerator`, `PhysicsServer*`, `NavigationServer*`, `shuffle`, `pick_random`, or anything under `present/`** — source: ADR-0001, ADR-0002
- **Never start the simulation in a GDExtension from day one** — premature; the split keeps the option open — source: ADR-0001
- **Never use floats, `int(f)` or `floori` conversions in `sim/`** — source: ADR-0002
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

### Performance Guardrails

- **Ticks per frame**: at most `MAX_TICKS_PER_FRAME` = 8 (3x speed); the backlog is discarded beyond it — source: ADR-0008
- **Command queue**: at most 4,096 queued commands — source: ADR-0005
- **State hash and save export**: linear in state size; inside the 50 ms save snapshot budget with the export (provisional, ADR-0017 not yet Accepted) — source: ADR-0006
- **Profiling tests** record mean and p99 and are advisory until ADR-0017 is Accepted; budgets are checked on the Recommended tier (ADR-0017 Hardware Tiers), the owner laptop is only a stress check — source: ADR-0016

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
- **A single search expands at most 16,384 tiles, then returns `unreachable`. Searches are sliced: one service per tick in the `jobs` slot spends at most `ROUTE_BUDGET_EXPANSIONS` (400) expansions, counted in expansions never milliseconds, ordered by class (replan, command, automatic) then `(requested_at, villager_id)`; an unfinished search continues next tick, restarts from zero if `occupancy_version` changed, and is saved with `expansions_done` and `started_version`.** — source: ADR-0015
- **At most `MAX_PARTIAL_SEARCHES` (4, provisional, safe range 1 to 16) records may be partly done (`expansions_done > 0`) at once. A pool of that many scratch slots is allocated once; the service skips starting a new record while the pool is full and keeps spending the budget on partly done records in order; a slot is freed when its record ends or is cancelled; a restart on an `occupancy_version` change keeps the slot. A loaded state with more partly done records than the bound is refused.** — source: ADR-0015
- **Multi-goal (stand-next-to) searches seed a goal set; own-tile and off-centre cases follow the GDD rules.** — source: ADR-0015
- **Scratch arrays belong to the pool slots (not to records), are allocated once and cleared by a per-slot generation counter. Identical inputs must give identical paths on any machine; replan at most once per blocked step.** — source: ADR-0015

**Procedural model scripts (ADR-0018)**
- **`present/render/models/` holds one script per model with `static func build(seed: int) -> VoxelModel`; a registry maps content id (and unit kind) to its build function. An unknown id asserts in test builds and returns the placeholder elsewhere.** — source: ADR-0018
- **`VoxelModel` is plain data (cube grid as `PackedInt32Array` of palette indices with dimensions, occupied bounds, anchor, named parts with pivots), no engine nodes. Model scripts never touch `Mesh`, `Node` or `Material`; the renderer converts the cube list to a mesh.** — source: ADR-0018
- **Rotation is quarter turns of the cube grid (width and depth swap for odd turns; anchor at the north-west tile). Variation is a pure function of entity id and model seed. Use palette indices, never hardcoded colours.** — source: ADR-0018
- **Helper shape blocks (box, wall, roof, log, rock) are reused and parts are built once and shared.** — source: ADR-0018
- **Units animate named parts with code transforms (walk-angle formula); no `AnimationPlayer` in M1.** — source: ADR-0018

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

### Performance Guardrails

- **A* search**: at most 16,384 expansions per search; route service at most 400 expansions per tick (about 1.5 ms, measured on a stress machine below the Minimum tier), at most 4 partly done searches and about 3 MB of scratch arrays (4 slots); load-time replay at most about 0.25 s — source: ADR-0015
- **Picking** runs only on input frames; the snapshot is built every frame — source: ADR-0011
- **Models** are built once and cached — source: ADR-0018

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

- **Overlays**: under 1 ms for 1,000 selected units (provisional target) — source: ADR-0009
- **HUD**: view models once per frame; the HUD frame-time ceiling is set by ADR-0017 (not yet Accepted) — source: ADR-0014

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

Not set in `project.yaml` or technical preferences. The Proposed envelope (ADR-0017: 16.6 ms per frame, 4 ms mean per tick, checked on the Recommended tier) is NOT yet binding. Binding limits are only those listed per layer above.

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
