Verdict: NEEDS REVISION
Blocking: 1   Advisory: 4

## Blocking

1. **Wrong source path (`docs/CLAUDE.md`) on Cross-Cutting Constraint (line 251).**
   - Manifest (`docs/architecture/control-manifest.md`, line 251):
     > `- **Before any engine API use, check docs/engine-reference/godot/** — the model's training data covers Godot only up to about 4.3 — source: docs/engine-reference/godot/VERSION.md, docs/CLAUDE.md`
   - Actual sources: `docs/CLAUDE.md` does not exist (`CLAUDE.md` lives at the repository root and only imports `@docs/engine-reference/godot/VERSION.md` at line 110; it does not state the 4.3 training-data cutoff). The rule comes solely from `docs/engine-reference/godot/VERSION.md` (lines 16–19):
     > `The LLM's training data likely covers Godot up to ~4.3. ... Always cross-reference this directory before suggesting Godot API calls.`
   - Fix: remove `docs/CLAUDE.md` from the source list on line 251 (leaving `docs/engine-reference/godot/VERSION.md`).

## Advisory

1. **Several Forbidden Approaches omit the brief rejection reason (and line 154 pairs `event.device == 0` with the wrong reason).**
   - Manifest lines 89, 96, 97, 100, 101, 103, 105, 155, 158 list rejected alternatives with the right source ADR but without the `— [brief reason]` clause shown in `.claude/skills/create-control-manifest/SKILL.md` (line 216: `Never [anti-pattern] — [brief reason] — source: [ADR-NNNN]`). For example:
     - Line 96: `Never use fixed-point objects — source: ADR-0002` (ADR-0002 Alternative 1: `Not needed by any approved GDD`).
     - Line 97: `Never fold route service into movement or run a seventh slot without amending ADR-0004; never make tick order event-driven — source: ADR-0004` (ADR-0004 Alternatives 1–2: `Contradicts an approved GDD` / `Violates determinism`).
     - Line 100: `... never hash the saved JSON text or use HashingContext/SHA-256 for the state hash — source: ADR-0006` (ADR-0006 Alternatives 1–2: `Fragile and slow` / `Not needed; overkill`).
     - Line 101: `Never use Godot .tres Resources or GDScript dictionaries in code for content tables — source: ADR-0007` (ADR-0007 Alternatives 1–2: `Worse for review and for delegated edits` / `Violates the "data decides numbers" principle and the coding standards`).
     - Line 105: `Never use a custom GDScript test runner or rely on manual playtests only — source: ADR-0016` (ADR-0016 Alternatives 1–2: `gdUnit4 is the project standard` / `Determinism needs automated hashes`).
     - Line 155: `Never rely on per-node _unhandled_input alone for priority — source: ADR-0013` (ADR-0013 Alternative 2: `Priority must be explicit`).
     - Line 158: `Never import 3D models (glTF from AI image-to-3D) or hand-authored .vox files for world models — source: ADR-0018` (ADR-0018 Alternatives 1–2: `Project art direction` / `Code-first approach decided by the owner`).
   - Line 154: `Never call Input.is_key_pressed or hardcode keys in gameplay code (use action names only), and never use event.device == 0 — rebinding is required — source: ADR-0013`. Rebinding is the reason for banning `Input.is_key_pressed` / hardcoded keys, whereas `event.device == 0` is banned because Godot 4.7 mouse and keyboard events no longer report device `0` (already stated accurately at lines 130 and 240).

2. **ADR-0006 signed 64-bit return format and `hash32` cross-citation.**
   - ADR-0006 Decision 1 states: `The result is a signed 64-bit int; tests print it as unsigned hex.` and Decision 3 states: `hash32(x, y, z, seed): exactly as World & Map Generation defines it (32-bit masked); pinned by golden values.`
   - Manifest lines 55–58 omit the signed-int / unsigned-hex detail and do not mention `hash32` under ADR-0006 (though `hash32` masking and golden pinning are already captured at lines 39 and 81 under ADR-0002 and ADR-0016). Adding a short note or citing `ADR-0006` on line 39 would make the traceability complete.

3. **Unescaped dots in the lint regex on line 28.**
   - Manifest line 28 quotes `randi|randf|RandomNumberGenerator|shuffle|pick_random|Time.|OS.`, whereas ADR-0002 Decision 7 writes `randi|randf|RandomNumberGenerator|shuffle|pick_random|Time\.|OS\.| / | % `. Escaping `\.` prevents regex wildcard matching if copied directly into a test.

4. **`VisibilityNotifier3D` in the excluded list (line 247).**
   - Manifest line 247 leaves `VisibilityNotifier2D/3D` out as unused subsystems with a note to re-check if adopted. Because this is a 3D project, `VisibilityNotifier3D` → `VisibleOnScreenNotifier3D` (Godot 4.0) could optionally be listed as a scoped entry if 3D visibility notifications are ever added.

## Checked and correct

1. **ADR status filtering and header (lines 3–8):** Confirmed all 18 files under `docs/architecture/adr-*.md`. Exactly 14 are `Accepted` (`0001, 0002, 0004, 0005, 0006, 0007, 0008, 0009, 0011, 0013, 0014, 0015, 0016, 0018`) and 4 are `Proposed` (`0003, 0010, 0012, 0017`). Engine `Godot 4.7.2 (GDScript)` matches `project.yaml`.
2. **No Proposed-ADR leakage:** Checked ADR-0003 (entity storage layout), ADR-0010 (voxel meshing/chunking/MultiMesh), ADR-0012 (save file format, WorkerThreadPool, `.bak` rename) and ADR-0017 (performance envelope). No binding rules from these four ADRs leaked into the manifest. The `header, factions, nodes, buildings, villagers, queue` export order (line 56) and `50 ms save snapshot budget` (line 111) come directly from Accepted ADR-0006; the `HUD frame-time ceiling` note (line 207) comes from Accepted ADR-0014; line 227 explicitly marks ADR-0017 as NOT binding.
3. **Layer placement:** Every Accepted ADR is placed in the exact layer declared in its `Engine Compatibility -> Layer` field: Foundation (`0001, 0002, 0004, 0005, 0006, 0007, 0008, 0016`), Core (`0011, 0013, 0015, 0018`), Presentation (`0009, 0014`), Feature (none yet).
4. **Foundation Layer rules (lines 18–112):**
   - ADR-0001 (lines 24–31, 88–91): `src/sim/` vs `src/present/`, `RefCounted`, `sim.submit()`, `frame/frame_driver.gd`, gdUnit4 dependency test, no node refs/signals as truth, explicit `return` on typed overrides (4.7), rejected alternatives (nodes, GDExtension) all match.
   - ADR-0002 (lines 33–40, 90, 92–96): integer/bool/`StringName`/`Vector2i` types, `mulberry32` with `& 0xFFFFFFFF`, ascending id and sorted `Dictionary.keys()`, `floor_div`/`posmod`, packed-array setter rule (4.7), golden `hash32`/`rng_next`, rejected alternatives (fixed-point, `RandomNumberGenerator`) all match.
   - ADR-0004 (lines 42–46, 97): tick steps (a)–(d), `TICK_SLOTS` in `sim/core/slots.gd` (`movement, jobs, gathering, construction, workplaces, population`), append-only/amendment rule, ascending id in slots, rejected alternatives (folding into `movement`, event-driven) all match.
   - ADR-0005 (lines 48–53, 89, 98–99, 110): command queue, `submit(cmd)` returning `{ok, reason}`, 7-command catalog (`move`, `gather`, `place_building`, `build`, `assign`, `unassign`, `advance_era`), 4,096 ceiling with `queue full`, `frame_events: Array[Dictionary]` and `sim/core/events.gd` schema table, `clear_events()`, rejected alternatives (direct UI calls, Godot signals) all match.
   - ADR-0006 (lines 55–58, 100, 111): FNV-1a 64-bit constants (`0xcbf29ce484222325`, `0x100000001b3`), 8-byte little-endian canonical stream, world hash without `tick`/queue, `content_version`, shared canonical writer, rejected alternatives (hashing JSON text, `HashingContext`/SHA-256) all match.
   - ADR-0007 (lines 60–67, 101–102): 12 JSON tables in `data/content/`, `Content.load_from(dir_path)` atomic load and checked integer cast, V1–V13 and W1–W17 in `sim/content/validate_*.gd`, `StringName` ids and `has_id`, `data/presentation_settings.json`, rejected alternatives (`.tres` Resources, GDScript dictionaries) all match.
   - ADR-0008 (lines 69–75, 103–104, 109): `_process(delta)` order, `MAX_TICKS_PER_FRAME` (8), `Time.get_ticks_usec()` with injected fake clock, pause reasons with ref-counted `menu` tokens and initial `player` pause, `paused_since_last_frame`, autoloads limited to `frame_driver` and `settings`, presentation `update(dt)`, rejected alternatives (`_physics_process`, simulation thread) all match.
   - ADR-0016 (lines 77–84, 105, 112): gdUnit4 in `addons/gdUnit4`, 4 test layers, `tests/fixtures/` and `tests/helpers/` (`make_sim`, `run_ticks`, `assert_same_hash`), golden values, per-slot replay tests, AC-to-test mapping, profiling advisory until reference machine named, rejected alternatives (custom runner, manual playtests) all match.
5. **Core Layer rules (lines 116–165):**
   - ADR-0011 (lines 122–125, 151–153, 164): immutable per-frame struct-of-arrays `DrawSnapshot`, DDA ground picking with `World.ground_height_at`, entity broad phase + posed cube ray tests + ground-occlusion rejection, box pick ascending ids, `pick_entities(screen_pos, radius_px)` scaled by `interface_scale`, rejected alternatives (physics raycasts, colour-ID buffer) all match.
   - ADR-0013 (lines 127–133, 154–155): `input/actions.gd`, 4 contexts (`game`, `camera`, `hud`, `modal`), `user://settings.cfg`, priority order, class-based event identification (no `event.device == 0`), `NOTIFICATION_APPLICATION_FOCUS_OUT`, `consume_right_drag()`, `action_bound_text`, 4.6 dual-focus testing, rejected alternatives (`Input.is_key_pressed`, per-node `_unhandled_input`) all match.
   - ADR-0015 (lines 135–140, 156–157, 163): integer-array A* (`PackedInt32Array`), Manhattan heuristic, `move_cost_pct_from`, N/W/E/S expansion, binary heap `(f, h, tile_index)`, 16,384 cap, `queue_route` ordered by `(requested_at, villager_id)` with `ROUTE_BUDGET_EXPANSIONS` (20,000), generation-counter scratch arrays, single replan per blocked step, rejected alternatives (`NavigationServer`/`AStarGrid2D`, flow fields/hierarchical) all match.
   - ADR-0018 (lines 142–147, 158–159, 165): `present/render/models/` with `static func build(seed: int) -> VoxelModel`, plain-data `VoxelModel`, quarter-turn rotation with north-west anchor, pure variation from id/seed, palette indices, shared shape blocks, code-transform animation (no `AnimationPlayer` in M1), rejected alternatives (imported glTF, `.vox` files) all match.
6. **Presentation Layer rules (lines 177–207):**
   - ADR-0009 (lines 183–187, 199–201, 206): batched `ArrayMesh` quad strips, 32-slot marker pool with oldest-creation eviction, separate danger surface, explicit pixel-derived quad strokes (4.7 thinner lines), depth test + second pass chevron/icon, one draw call per pass kind, under 1 ms for 1,000 selected (provisional), rejected alternatives (`ImmediateMesh`, projected `CanvasItem` lines) all match.
   - ADR-0014 (lines 189–195, 201–202, 207): 5 plain view models (`TopBarVM`, `EraPanelVM`, `SelectionPanelVM`, `BuildMenuVM`, `MessageLineVM`), `interface_scale` in `{100, 125, 150}` in `user://settings.cfg`, 16/20/24 px fonts, 32 px minimum hit targets, explicit `display/window/stretch/mode` and `aspect`, bounded real-time message queue (3 visible, 4 s info, 6 s warning, 5 s fold), 1/3 width / narrow stacking, shared command functions, rejected alternatives (direct sim reads, immediate-mode HUD) all match.
7. **Global Rules & Forbidden APIs (lines 211–255, except line 251):**
   - Naming Conventions and Performance Budgets accurately report that `project.yaml` and `.claude/docs/technical-preferences.md` do not configure them yet.
   - Approved Libraries accurately lists `gdUnit4` from ADR-0016.
   - Forbidden APIs (lines 232–247) correctly filter `docs/engine-reference/godot/deprecated-apis.md` for a 3D Godot 4.7.2 project with no physics, no TileMap and no AnimationPlayer in M1, and explicitly list the excluded entries for future re-checks.
   - Cross-Cutting Constraints (lines 250, 252–255) accurately reflect `.claude/docs/coding-standards.md`, ADR-0013/0014, and `docs/engine-reference/godot/current-best-practices.md`.
