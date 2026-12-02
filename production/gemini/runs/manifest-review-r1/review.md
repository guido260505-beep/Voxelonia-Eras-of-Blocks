Verdict: NEEDS REVISION
Blocking: 5   Advisory: 7

## Blocking

1. **Wrong source (and manifest-authoring meta-rule) on Cross-Cutting Constraint (line 247)**
   - Manifest (`docs/architecture/control-manifest.md`, line 247):
     > `- **Every rule traces to an ADR, a technical preference or an engine reference file** — source: .claude/docs/coding-standards.md`
   - Source check: `.claude/docs/coding-standards.md` does not contain this rule. The text comes from `.claude/skills/create-control-manifest/SKILL.md` line 300 (`Every rule traces to an ADR, a technical preference or an engine reference doc`), which is a rule for authoring the manifest itself rather than a programmer coding standard. Remove it from Cross-Cutting Constraints or cite its true origin if kept.

2. **Wrong source path on Cross-Cutting Constraint (line 249)**
   - Manifest (`docs/architecture/control-manifest.md`, line 249):
     > `- **Before any engine API use, check docs/engine-reference/godot/** — the model's knowledge ends near Godot 4.3 — source: docs/CLAUDE.md`
   - Source check: `docs/CLAUDE.md` is a wrong/non-existent path. This rule and the Godot ~4.3 knowledge cutoff come from `docs/engine-reference/godot/VERSION.md` lines 16–19:
     > `The LLM's training data likely covers Godot up to ~4.3. ... Always cross-reference this directory before suggesting Godot API calls.`

3. **Missing mandatory Implementation Guideline from ADR-0007 (validator boundary)**
   - ADR (`docs/architecture/adr-0007-content-data-format-and-loader.md`, line 76, `### Implementation Guidelines`):
     > `- Must not call World or Terrain functions inside validators beyond what the GDD owner-checks name.`
   - Manifest (`docs/architecture/control-manifest.md`, lines 60–66 and 100–101): this mandatory constraint is missing from both `Required Patterns` and `Forbidden Approaches`.

4. **Missing mandatory number from ADR-0014 (`within 5 s` folding window)**
   - ADR (`docs/architecture/adr-0014-hud-architecture-and-interface-scale.md`, line 56, `## Decision` item 4):
     > `4. **Messages:** bounded queue in real time (3 visible, 4 s information, 6 s warning, folding within 5 s), continuing during pause; every visible event or reason must exist in the message catalog (test).`
   - Manifest (`docs/architecture/control-manifest.md`, line 190):
     > `- **Messages: a bounded real-time queue (3 visible, 4 s information, 6 s warning, folding), continuing during pause; every visible event or reason must exist in the message catalog (a test checks it).** — source: ADR-0014`
   - The `within 5 s` folding window number is dropped.

5. **Missing mandatory Implementation Guideline from ADR-0016 (test naming rule)**
   - ADR (`docs/architecture/adr-0016-test-strategy-and-fixtures.md`, line 69, `### Implementation Guidelines`):
     > `- Must name tests per the engine rule.`
   - Manifest (`docs/architecture/control-manifest.md`, line 83): captures the first two Implementation Guidelines bullets from ADR-0016 (lines 67–68) but omits the third (`Must name tests per the engine rule`, referring to `.claude/rules/test-standards.md`).

## Advisory

1. **Backwards parenthetical in Forbidden APIs "Left out" note (line 244)**
   - Manifest (`docs/architecture/control-manifest.md`, line 244):
     > `Left out as not applicable (3D-only or 2D-only or editor-only): TileMap, VisibilityNotifier2D/3D, YSort, Navigation2D/3D, FBX importer, Skeleton3D.bone_pose_updated, AnimationPlayer properties, RichTextLabel image-mask changes, AudioEffectSpectrumAnalyzer.tap_back_pos, shader default-texture parameters, Compositor chains.`
   - This project *is* 3D (line 230), so saying `3D-only` as a reason for leaving entries out is inverted wording (should be e.g. `2D-only, editor-only, or unused subsystems`). Also `EditorSceneFormatImporter.IMPORT_*` (`deprecated-apis.md`, line 41) is not mentioned in either list.

2. **Several Forbidden Approaches omit the brief rejection reason**
   - Standard (`.claude/skills/create-control-manifest/SKILL.md`, lines 97–98, 216): `"never use X because Y"` / `- **Never [anti-pattern]** — [brief reason] — source: [ADR-NNNN]`.
   - Manifest lines 88, 95, 96, 99, 100, 104, 152, and 155 list the rejected alternative and source ADR accurately, but omit the brief rejection reason from the corresponding ADR's `Alternatives Considered` section.

3. **ADR-0016 Decision 6 scope wording shift (`slot` -> `system`) and Decision 3 detail**
   - ADR (`docs/architecture/adr-0016-test-strategy-and-fixtures.md`, line 58): `6. **Replay test** for every slot: run N ticks in different frame batches...`
   - Manifest (`docs/architecture/control-manifest.md`, line 81): `Every system has a replay test: run N ticks in different frame batches...` — broadens from tick-slot owners to every system.
   - Also ADR-0016 Decision 3 (line 55) includes `no inline magic numbers except boundary tests`, which is omitted from manifest line 79.

4. **ADR-0002 lint test and source citation on the `sim/` scan (line 28)**
   - Manifest line 28 cites `ADR-0001, ADR-0016` for the `sim/` dependency scan, omitting `ADR-0002` (cited by ADR-0016 line 59) and omitting ADR-0002 Decision 7's lint grep for signed `/` and `%` patterns (`docs/architecture/adr-0002-determinism-rules.md`, line 61).

5. **Minor detail omissions from Accepted ADR Decisions**
   - ADR-0004 Decision (d) (`depleted nodes removed by the core`, line 59) omitted in manifest line 43.
   - ADR-0006 Decision 3 (`hash32(x, y, z, seed)` defined per World GDD, line 56) is covered under ADR-0002 (line 39) and ADR-0016 (line 80) without citing ADR-0006.
   - ADR-0007 Decision 1 (`array order is declaration order`, line 54) omitted in manifest line 61.
   - ADR-0015 Decision 3 (`Multi-goal (stand-next-to) by seeding a goal set; own-tile and off-centre cases as the GDD rules`, line 56) omitted in manifest lines 135–138.
   - ADR-0018 Decision 3 (`Shared blocks: helper functions (box, wall, roof, log, rock) are reused; parts are built once and shared`, line 55) omitted in manifest lines 141–144.

6. **Relevant `current-best-practices.md` items not surfaced in Global Rules**
   - `.claude/skills/create-control-manifest/SKILL.md` line 132 asks for required patterns from `docs/engine-reference/godot/current-best-practices.md`. While the ADR-cited 4.5–4.7 changes are included, three project-relevant items from `current-best-practices.md` are omitted: GDScript lambdas capture local variables by value (lines 19–30), `rg --glob "*.gd"` instead of `rg --type gdscript` (lines 174–176), and running `godot --headless --path . --import` on a fresh clone before gdUnit4 (lines 213–215).

7. **Extra header blockquote line `ADRs Left Out (not Accepted)` (line 7)**
   - Useful and clear, though the Phase 5 template in `SKILL.md` (lines 189–196) does not include that blockquote field.

## Checked and correct

1. **Accepted vs. Proposed ADR boundary (Zero Proposed ADR leaks)**
   - Verified `## Status` in all 18 ADR files under `docs/architecture/`: the 14 Accepted ADRs are `0001, 0002, 0004, 0005, 0006, 0007, 0008, 0009, 0011, 0013, 0014, 0015, 0016, 0018`, matching manifest line 6 (`ADRs Covered`).
   - Verified `0003, 0010, 0012, 0017` are `Proposed` and listed on line 7 as left out. No rules from ADR-0003 (record layout/SoA spike), ADR-0010 (chunked `ArrayMesh` ground, `MultiMesh` unit fallback, 144-colour material set), ADR-0012 (`user://saves/`, `WorkerThreadPool`, `.bak` swap), or ADR-0017 (binding frame/tick ms budgets) leaked into the manifest. Mentions of ADR-0017 on lines 110, 204, and 224 explicitly mark it as not yet Accepted / not binding.

2. **Layer placement (14/14 Accepted ADRs)**
   - Every Accepted ADR sits in the exact layer declared in its `## Engine Compatibility` table: Foundation (`0001, 0002, 0004, 0005, 0006, 0007, 0008, 0016`), Core (`0011, 0013, 0015, 0018`), Feature (none yet, noted on line 170), Presentation (`0009, 0014`).

3. **All 28 rejected alternatives captured**
   - Every `Alternatives Considered` entry across all 14 Accepted ADRs appears in `Forbidden Approaches` under the matching layer with the correct source ADR (lines 87–104, 148–156, 196–199).

4. **Names, numbers, file paths, and order across Accepted ADRs**
   - `ADR-0001`: `src/sim/`, `src/present/`, `frame/frame_driver.gd`, `RefCounted`, `sim.submit()`, `clear_events()`, `tick()`, typed GDScript and 4.7 explicit `return` on typed overrides (lines 25–31, 87–90).
   - `ADR-0002`: `int`, `bool`, `StringName`, `Vector2i`, `mulberry32` `& 0xFFFFFFFF`, `floor_div(a, b)`, `posmod(a, b)`, sorted `keys()`, 4.7 packed-array setter rule, full union of forbidden `sim/` identifiers (lines 34–40, 89, 91–95).
   - `ADR-0004`: tick order `(a)..(d)`, `TICK_SLOTS` in `sim/core/slots.gd`, exact 6-slot order `movement, jobs, gathering, construction, workplaces, population`, `run(sim)`, append-only after `population` or ADR amendment (lines 43–46, 96).
   - `ADR-0005`: 7-command catalog (`move`, `gather`, `place_building`, `build`, `assign`, `unassign`, `advance_era`), queue ceiling `4,096` with `queue full`, `frame_events: Array[Dictionary]`, `sim/core/events.gd` (lines 49–53, 97–98, 109).
   - `ADR-0006`: FNV-1a 64-bit constants (`0xcbf29ce484222325`, `0x100000001b3`), 8-byte little-endian canonical order `(header, factions, nodes, buildings, villagers, queue)`, UTF-8 length-prefixed strings, world hash exclusion (`tick`, queue), `content_version`, 50 ms provisional save snapshot guardrail (lines 56–58, 99, 110).
   - `ADR-0007`: all 12 JSON table names under `data/content/`, `Content.load_from(dir_path)`, `FileAccess`, `JSON.parse_string`, V1–V13 and W1–W17 in `sim/content/validate_*.gd`, `has_id(table, id)`, `data/presentation_settings.json` (lines 61–66, 100–101).
   - `ADR-0008`: `_process(delta)`, integer microsecond accumulator, `MAX_TICKS_PER_FRAME` = 8, exact 6-step presentation order (`camera, render, draw snapshot, selection and picking, overlays, HUD`), `Time.get_ticks_usec()`, `menu` ref-counted tokens, `player` start pause, autoloads limited to `frame_driver` and `settings`, `paused_since_last_frame` (lines 69–74, 102–103, 108).
   - `ADR-0009`: batched `ArrayMesh` quad strips, 32-slot pool with oldest-creation eviction, separate danger surface, depth test + second pass chevron/icon, under 1 ms provisional target for 1,000 selected units (lines 181–184, 196–198, 203).
   - `ADR-0011`: `DrawSnapshot` SoA fields, DDA ground picking via `World.ground_height_at`, posed cube entity picking, box pick ascending ids, `pick_entities(screen_pos, radius_px)`, `CLICK_RADIUS_PX` scaled by `interface_scale` (lines 122–124, 148–150, 161).
   - `ADR-0013`: `input/actions.gd`, contexts `game, camera, hud, modal`, `user://settings.cfg`, priority order, class-based event identification (no `event.device == 0`), `NOTIFICATION_APPLICATION_FOCUS_OUT`, `consume_right_drag()`, `action_bound_text`, 4.6 dual-focus test (lines 127–132, 151–152).
   - `ADR-0014`: 5 view-model names (`TopBarVM`, `EraPanelVM`, `SelectionPanelVM`, `BuildMenuVM`, `MessageLineVM`), `interface_scale` in `{100, 125, 150}`, fonts `16, 20, 24 px`, hit targets `>= 32 px` at 100%, explicit `display/window/stretch/mode` and `aspect`, 1/3 width cap, shared command functions (lines 187–192, 198–199, 204).
   - `ADR-0015`: `PackedInt32Array`, Manhattan heuristic, `move_cost_pct_from`, N/W/E/S order, `(f, h, tile_index)` binary heap, `16,384` search cap, `ROUTE_BUDGET_EXPANSIONS` (`20,000`) ordered by `(requested_at, villager_id)`, generation-counter scratch arrays, single replan per blocked step (lines 135–138, 153–154, 160).
   - `ADR-0016`: gdUnit4 in `addons/gdUnit4`, `tests/fixtures/`, `tests/helpers/` (`make_sim`, `run_ticks`, `assert_same_hash`), golden values requiring generator-version bump, AC-to-test mapping, profiling tests advisory until reference machine is named (lines 77–83, 104, 111).
   - `ADR-0018`: `present/render/models/`, `static func build(seed: int) -> VoxelModel`, `VoxelModel` plain data (`PackedInt32Array`, bounds, anchor, named parts/pivots), quarter-turn rotation with NW anchor, pure id/seed variation, no `AnimationPlayer` in M1 (lines 141–144, 155–156, 162).

5. **Global sections (Naming, Budgets, Approved Addons, Forbidden APIs)**
   - `project.yaml` and `.claude/docs/technical-preferences.md` indeed leave `naming.*` and `performance.*` unset; the manifest states this accurately and cites verified ADR examples (lines 212–227).
   - All 10 included Forbidden APIs (lines 231–240) and the scoped 3D-physics note (line 241) accurately match `docs/engine-reference/godot/deprecated-apis.md` and apply to this 3D/no-physics/no-TileMap Godot 4.7.2 project.
   - Line 248 accurately summarizes `.claude/docs/coding-standards.md` lines 3, 9, and 11.
