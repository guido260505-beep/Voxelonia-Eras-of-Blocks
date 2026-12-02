## Architecture Review Report
Date: 2026-12-02
Mode: full
Workflow: standard
Engine: Godot 4.7.2
GDDs Reviewed: 20 (MVP set; plus systems-index.md and the cross-review)
ADRs Reviewed: 18 (14 Accepted, 4 Proposed)

Reviewed-Content-Hash: docs/architecture/adr-0001-simulation-presentation-split.md 553b9390e41a63f39d497c31b52c20d04c7b9c8b
Reviewed-Content-Hash: docs/architecture/adr-0002-determinism-rules.md 3e11ad0942a3a4f2219838c4e71831b0527f186a
Reviewed-Content-Hash: docs/architecture/adr-0003-entity-and-state-storage.md d4e90747b40cd60a36430ad97635e5ccd738325c
Reviewed-Content-Hash: docs/architecture/adr-0004-tick-scheduler-and-slot-order.md 14dbbdb35773e60d3c4bcf749c86165d5312cae4
Reviewed-Content-Hash: docs/architecture/adr-0005-command-queue-and-frame-events.md a557d14a7c4ab3a2b5667b7328a7f43fb51f0181
Reviewed-Content-Hash: docs/architecture/adr-0006-state-hash-and-hash32.md bede3434b097dcca3d371a63107eb477a0dd09f4
Reviewed-Content-Hash: docs/architecture/adr-0007-content-data-format-and-loader.md 7cc596a47921290aad204ac6dedc39337ffa68ab
Reviewed-Content-Hash: docs/architecture/adr-0008-frame-driver-and-time-scaling.md e29511d8815c4f3b44ebda9a972248a16777dce1
Reviewed-Content-Hash: docs/architecture/adr-0009-overlay-drawing-technique.md feb3a6ca897bba5dc3f0533a3a54a0102ad35226
Reviewed-Content-Hash: docs/architecture/adr-0010-voxel-rendering-strategy.md be79f7965af318e39fca1fc7983672593e4e5cbb
Reviewed-Content-Hash: docs/architecture/adr-0011-picking-and-draw-snapshot.md d7df1cfab8f293ace4e6a88b583d8998ed0be403
Reviewed-Content-Hash: docs/architecture/adr-0012-save-format-io-and-threading.md a35a20d357033521465bbe1ad2bd38d2913b98ff
Reviewed-Content-Hash: docs/architecture/adr-0013-input-map-and-ui-layering.md cee97a5362b22e1a5dd600c0d8700b0803fd2bb3
Reviewed-Content-Hash: docs/architecture/adr-0014-hud-architecture-and-interface-scale.md 02753225ae09822e80c4706b11f460393d50dc94
Reviewed-Content-Hash: docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md 8df80446856b4404e6a958543d23f5423db71c34
Reviewed-Content-Hash: docs/architecture/adr-0016-test-strategy-and-fixtures.md 67a1edf0231d6a6690c13d728e10ef7ac1ab140c
Reviewed-Content-Hash: docs/architecture/adr-0017-performance-envelope.md d6986942334a3e78aac15df0571ed0dd3ccaf587
Reviewed-Content-Hash: docs/architecture/adr-0018-procedural-model-scripts.md 551ba99551a2abb8e8932b48c01dfcc1c48fd6cc
Reviewed-Content-Hash: design/gdd/camera-input.md 037daf61905e394e2b6337d7e40b7b7207c9ef18
Reviewed-Content-Hash: design/gdd/construction.md a40ccb78d439c6956030bdadea753bad2e1d74cd
Reviewed-Content-Hash: design/gdd/content-database.md 37a0bf4a63cc0709f71c869b27ac73bc28d65309
Reviewed-Content-Hash: design/gdd/era-progression.md 5a9421d30081c25e44313062d27e61e0eedb58d3
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/gathering-carrying.md 2fe11b71ce5742c93949899b0e06c22a81012c11
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-02.md f8b6f352d3916740f425471b9082decb973c6f9e
Reviewed-Content-Hash: design/gdd/housing-population.md 487efb5496f4aa8e4bc6040f5edd2c6a80987f4b
Reviewed-Content-Hash: design/gdd/hud-era-panel.md ca56f4c2043d6cc4dcefffcdcc7f506ce7724238
Reviewed-Content-Hash: design/gdd/pathfinding-movement.md 6ad6cf2d0beb424cf7159e9aca51c662f9170511
Reviewed-Content-Hash: design/gdd/resources-goods.md 9db729c32a54052acf5b9c16ea693b85e76ec457
Reviewed-Content-Hash: design/gdd/save-load.md 8099ea1db84d0e87723c744a29fe26e6da4203ca
Reviewed-Content-Hash: design/gdd/selection-commands.md 02cb05c13df63e2611bf78e1a7d00ccd7a4b33fa
Reviewed-Content-Hash: design/gdd/selection-danger-overlays.md 5f9828347b5edf8caa53c0723103b6f262764318
Reviewed-Content-Hash: design/gdd/simulation-core.md 9a9741fb8a82bf81f1be2098f6f5b3fd016eb619
Reviewed-Content-Hash: design/gdd/storage-stockpiles.md 77523cfcf2f871b3dc03d5ca0cce4f40bba560d5
Reviewed-Content-Hash: design/gdd/systems-index.md 39bd6bb79a9b9cf1a58f1014704cd0b2e5d05ef1
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md b6205e32a4a76dbf59aa079a54b1efa25f169a98
Reviewed-Content-Hash: design/gdd/time-controls.md caa278c05db0b8931ca2f833a91a8b2aa3e20acc
Reviewed-Content-Hash: design/gdd/villager-jobs.md baada46da3160ada4a53e081d8093743e65469af
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md c8c0c627c069b66b657f41bd8efc120ed93f87cf
Reviewed-Content-Hash: design/gdd/workplaces-workers.md 531911dde3a2b9765a14245e6ca7dd77ec8387f6
Reviewed-Content-Hash: design/gdd/world-map-generation.md fbb4bacbbafe3803a59aa3843b25057c887739d8
Reviewed-Content-Hash: docs/architecture/tr-registry.yaml a3b95492ea4bac093451497a478f32ce6cff8a55
Reviewed-Content-Hash: docs/architecture/architecture.md e39d6b99ff0d1df21ca84c46b0073ffaf53f1403
Reviewed-Content-Hash: docs/engine-reference/godot/VERSION.md e3e20bcc829fc13b5d88b03572bac1a0cc7ce689
Reviewed-Content-Hash: docs/engine-reference/godot/breaking-changes.md c01fad937ab444eeb872a94549355eeb4f4ee216
Reviewed-Content-Hash: docs/engine-reference/godot/current-best-practices.md f8813a42751708fc57825b3c48db1af3c215ec8f
Reviewed-Content-Hash: docs/engine-reference/godot/deprecated-apis.md 6a1353983e1db0d7bc0cc41a568b039495b5413c
Reviewed-Content-Hash: docs/engine-reference/godot/modules/animation.md ee51f50a46f8c63b771f62fe438947d4d84c59e3
Reviewed-Content-Hash: docs/engine-reference/godot/modules/audio.md c72af247505908a04f84a1dd3e765939efe700bd
Reviewed-Content-Hash: docs/engine-reference/godot/modules/input.md 3406b1b813858898696e510ea0accfcc7df98af8
Reviewed-Content-Hash: docs/engine-reference/godot/modules/navigation.md 7ae18ffbd2c3230cb19d610373225bfba187a472
Reviewed-Content-Hash: docs/engine-reference/godot/modules/networking.md 6606880462a2241014f77feb9610c5611e659ec6
Reviewed-Content-Hash: docs/engine-reference/godot/modules/physics.md 3b6ac8947f3f3e8c9ac9e6e0ff6cac06fdb8d805
Reviewed-Content-Hash: docs/engine-reference/godot/modules/rendering.md 37e29e3eb4e0ca5aba4e8f3600800d0d183890f9
Reviewed-Content-Hash: docs/engine-reference/godot/modules/ui.md 30ad166ab8c4e92c15aa37ed3464483b92b7845b
Reviewed-Content-Hash: project.yaml d50d1ea31c8dea2523fae3bb7bc72f5a98dd1dc1
Reviewed-Content-Hash: .claude/docs/technical-preferences.md 405658044f5eea733789e232808d963416897112
Reviewed-Content-Hash: .claude/skills/architecture-review/SKILL.md 8c1dd9d6f27f396e3b769b939de27d780d7c486a
Reviewed-Content-Hash: .claude/skills/architecture-review/references/1-load.md 9a65759ebdbb2cb1f9744775bfed18cb25e76347
Reviewed-Content-Hash: .claude/skills/architecture-review/references/2-extract-requirements.md d08ea0b0e9ab9760b0d8bfe0cd9115f0bc40f8e2
Reviewed-Content-Hash: .claude/skills/architecture-review/references/3-traceability.md bb7b6b65c5e5e5b8869fa692413aa831615dede7
Reviewed-Content-Hash: .claude/skills/architecture-review/references/4-conflicts.md 0d30f8173b23248a32523a365b606dd1ce9642ab
Reviewed-Content-Hash: .claude/skills/architecture-review/references/5-engine.md 9a0de3ccca214e473e9433450462e0c6e57f9de2
Reviewed-Content-Hash: .claude/skills/architecture-review/references/6-document-coverage.md dcce78482ec2ce60048989b6f9d1f797dd0a9a0e
Reviewed-Content-Hash: .claude/skills/architecture-review/references/7-report.md a43e17378df952791974dab5f10d7a98c16156fe
Reviewed-Content-Hash: .claude/skills/architecture-review/references/8-write.md bf6d8946fc7b9e19eda7f65503a5c8f593a0d2b1
Reviewed-Content-Hash: .claude/skills/architecture-review/references/9-handoff.md ade419da14b200ae3bc8d00ed3f2c04707a6275b
Reviewed-Content-Hash: .claude/skills/architecture-review/references/lens-engine.md d7770f2737d185cf51a338aaf550fa01b773fb07

---

### Traceability Summary
Total requirements: 240 (provisional baseline IDs, now registered permanently in `docs/architecture/tr-registry.yaml`; 25 cross-system contracts and the slot order are assessed separately below)
- Covered (Accepted ADR): 105
- Covered (Proposed ADR only, `🟡`, not a pass state): 37
- Partial: 92 (of which 54 are pure gameplay rules that the GDD specifies completely and that need no ADR of their own, constrained only by ADR-0001 to ADR-0006)
- Gap (no ADR addresses it): 6

Per-system counts:

| System | Covered | Covered (Proposed) | Partial |
|---|---|---|---|
| simulation-core | 8 | 2 | 1 |
| content-database | 11 | 0 | 1 |
| voxel-rendering-models | 5 | 6 | 1 |
| resources-goods | 2 | 1 | 9 |
| terrain-biomes-modifiers | 5 | 0 | 7 |
| world-map-generation | 3 | 3 | 6 |
| pathfinding-movement | 8 | 2 | 2 |
| camera-input | 9 | 0 | 1 |
| time-controls | 12 | 0 | 0 |
| save-load | 0 | 12 | 0 |
| selection-commands | 5 | 0 | 6 |
| villager-jobs | 5 | 1 | 6 |
| gathering-carrying | 2 | 2 | 8 |
| storage-stockpiles | 3 | 1 | 8 |
| construction | 2 | 2 | 8 |
| housing-population | 3 | 2 | 7 |
| workplaces-workers | 1 | 2 | 9 |
| era-progression | 2 | 1 | 9 |
| hud-era-panel | 12 | 0 | 0 |
| selection-danger-overlays | 7 | 0 | 3 |

Contracts (25): 9 covered by Accepted ADRs (1, 3, 5, 6, 11, 18, 19, 20, 21), 16 partial (adoption by the owner GDD still pending, or owned by a GDD rule). Tick slot order: covered by ADR-0004 (Accepted); `simulation-core.md` Core Rule 3 already lists the six slots, so OQ-2 is closed in the GDD.

The full matrix is in `docs/architecture/requirements-traceability.md`.

### Coverage Gaps (no ADR exists)
All six are GDD-specified designs or proposals, not undecided architecture. None is Foundation layer. Recommendation: no new ADR; record the decision in the GDD that owns it, or add one line to an existing ADR.
- ❌ TR-simulation-core-009: `build_map(seed)` outside ticks, immutable map not saved. Only the `architecture.md` "Initialisation order" states it. Domain Data, Engine Risk LOW. Suggested home: one decision line in ADR-0012 or a short ADR "Game start and replacement order".
- ❌ TR-camera-input-001: orbit camera state, fixed FOV, constrained pitch and distance. Domain Input, LOW. GDD-owned.
- ❌ TR-camera-input-003: camera ground following and clearance. Domain Rendering, LOW. GDD-owned.
- ❌ TR-selection-commands-008: group-move representative pre-check (an intentional approximation). Domain Navigation, LOW. Needs adoption in the Pathfinding and Commands GDDs, not an ADR.
- ❌ TR-selection-danger-overlays-006: `can_place_detail` and the non-entity translucent ghost model. Domain Rendering, MEDIUM. Needs Construction GDD adoption (OQ-5) and a render-API line in ADR-0010.
- ❌ TR-selection-danger-overlays-008: danger feed (`watch`/`attack` per entity id), reduced-motion pulse. Domain Rendering, LOW. The feed owner is a later system (Combat, Rival AI); adopt when that GDD exists.

### Cross-ADR Conflicts
Known conflict-prone areas: `docs/consistency-failures.md` does not exist, so nothing was logged before. This review does not create it (the skill only appends to an existing file).

## Conflict: ADR-0002 vs ADR-0007 (and ADR-0012)
Type: Pattern / Integration
ADR-0002 claims (Implementation Guidelines): "Must never convert float to int in `sim/` (no `int(f)`, `floori`)."
ADR-0007 claims (Decision 2 and Verification Required): the loader in `src/sim/content/` (per `architecture.md`) parses with `JSON.parse_string`, which returns numbers as `float`, and "converts numbers with a checked integer cast". ADR-0012 Decision 5 loads saves through the same JSON path.
Impact: the loader cannot be written without breaking ADR-0002's literal rule and its lint test (ADR-0002 Decision 7, ADR-0016 Decision 7). The first Content Database story hits it.
Resolution options:
  1. Amend ADR-0002 to name one exemption: a checked float-to-int cast at the JSON boundary, only in the content and save loaders, rejecting non-integral values, with those files excluded from the lint.
  2. Move JSON parsing and the checked cast out of `sim/` (for example a `src/io/` boundary module); `sim/` then receives only `int`.
Severity: blocking (see Blocking Issues).

Other pairs checked and found consistent: state ownership (registry `state_ownership` has one owner per state), command door (ADR-0005 vs ADR-0001 and ADR-0014), slot order (ADR-0004 vs ADR-0008, ADR-0015 and the GDD), no `_physics_process` (ADR-0008 vs ADR-0011 and ADR-0015), floats only in presentation (ADR-0002 vs ADR-0008 `alpha`; TimeControls lives in `src/frame/`), hash inputs (ADR-0006 vs ADR-0012), interface scale (ADR-0009, ADR-0011, ADR-0013, ADR-0014), autoload count (ADR-0008 vs ADR-0001: `frame_driver` and `settings`).

Performance budget check (registry and ADR-0017): a 1x frame is 4 (tick) + 6 (presentation) + 1 (overlays) + 1 (HUD) = 12 ms of 16.6 ms, consistent. At 3x the budget says up to 3 ticks x 4 ms = 12 ms plus 8 ms presentation = 20 ms, over 16.6; ADR-0017 Rule 1 handles it with "the game slows rather than stutters", acceptable but unproven. Unreconciled: ADR-0015 (Accepted) sets `ROUTE_BUDGET_EXPANSIONS` 20,000 per tick and a 5 ms p99 single search against a 4 ms mean tick (ADR-0003 and ADR-0017, both Proposed). In GDScript this is unverified and likely not to fit; ADR-0015 points to ADR-0017 for the reconciliation without a `Depends On` edge (Blocking Issue 4).

### ADR Dependency Order
`adr-dep-graph.sh`: 18 ADRs, 43 edges, no cycles, no `NO_DEPS_SECTION`, no `UNFILLED_DEPS`, nothing blocked by a cycle.

Recommended implementation order (as emitted):
- Foundation: ADR-0001, ADR-0002, ADR-0011 (needs only ADR-0001)
- Then: ADR-0003 (Proposed), ADR-0004, ADR-0006, ADR-0009
- Then: ADR-0005, ADR-0007, ADR-0008, ADR-0015
- Then: ADR-0012 (Proposed), ADR-0013, ADR-0016, ADR-0018
- Then: ADR-0010 (Proposed), ADR-0014, ADR-0017 (Proposed)

Unresolved dependencies by edge: no Accepted ADR has a `Depends On` edge to a Proposed ADR. Proposed ADRs that depend on Proposed ones: ADR-0012 on ADR-0003; ADR-0017 on ADR-0003 and ADR-0010. Hidden dependencies without an edge (found by reading): ADR-0006 on ADR-0003 Decision 6 (export order); ADR-0015 on ADR-0017 (budget reconciliation).

### GDD Revision Flags
No GDD assumption contradicts verified engine behaviour. Pending adoption debts (the GDDs themselves call these proposals; not contradictions, so no `Needs Revision` status was set and no GDD or `systems-index.md` was touched; owner action if wanted): `DRAW SNAPSHOT` (camera-input, voxel-rendering-models), `pick_entities(screen_pos, radius_px)` (camera-input), `can_place_detail` (construction), non-entity ghost model (voxel-rendering-models), danger feed (selection-danger-overlays), game-replacement notification (save-load, selection-commands), `hud_focus` context (camera-input, hud-era-panel), `advance_era` catalog entry (selection-commands), event payload additions (OQ-5).

### Engine Compatibility Issues
Engine: Godot 4.7.2. ADRs with an Engine Compatibility section: 18 / 18.

Audit:
- Deprecated API references: none. ADR-0008 explicitly prefers `Time.get_ticks_usec()` over `OS.get_ticks_msec()` (`deprecated-apis.md`).
- Stale version references: none; all ADRs say 4.7.2.
- Post-cutoff API conflicts: none. Claims checked against the reference and found sourced: typed-return override needs explicit `return`, and a packed-array element write skips the setter (`breaking-changes.md`, `current-best-practices.md`); device ids (`deprecated-apis.md`); thinner `CanvasItem` lines; stretch defaults; dual focus (`modules/input.md`); `FileAccess.store_*` returns bool.
- Unverified (marked in the ADRs): `JSON.parse` returns floats (ADR-0007), `DirAccess.rename` atomicity on NTFS (ADR-0012, NOT SOURCEABLE), 64-bit signed wrap on multiply (ADR-0006), gdUnit4 on 4.7.2 (ADR-0016).

### Engine Specialist Findings (Godot lens)
- ADR-0010 Decision 4: one `MeshInstance3D` per body part for 1,000 units is on the order of thousands of nodes and draw calls; the ADR already gates it with a measured fallback to merged meshes or `MultiMesh` (`modules/rendering.md`). Confirmed as the right gate; stays Proposed until measured.
- ADR-0005: `Array[Dictionary]` events allocate per event; fine at M1 volumes, revisit if the spike shows GC cost (unverified).
- ADR-0003 default `Array[RefCounted]` records for 1,000 villagers: correctly a measurement gate; no engine-reference claim either way (unverified).
- ADR-0009 builds overlays as batched `ArrayMesh` with explicit quad widths instead of `CanvasItem` lines: correct given the 4.7 line change (`breaking-changes.md`).
- ADR-0015 avoids `NavigationServer` and `AStarGrid2D` deliberately: correct for determinism.
- ADR-0008 avoids `_physics_process` and uses one driver node: matches "call down, signal up" and the autoload rule.
- ADR-0012 `WorkerThreadPool` with a detached dictionary: sound pattern; thread-safety details of the handoff are marked NOT SOURCEABLE in `architecture.md`.
No new anti-pattern beyond the above. Blocking Issue 2 is the only engine-adjacent defect.

### Architecture Document Coverage
- All 20 MVP systems appear in Module Ownership; the layer map and data flow cover all cross-system communication in the GDDs; no orphaned architecture (the `commands`/`selection` split of Selection & Commands is deliberate).
- Stale content: "ADR Audit" and "Traceability coverage" (about lines 319 to 355 of `architecture.md`) still say "No ADR exists" and "0 covered, 240 gaps", and Document Status says the ADRs are "status Proposed" before listing the Accepted ones. This contradicts the 18 ADRs on disk (advisory A1).

---

### Verdict: CONCERNS

Reason: no Foundation or Core requirement is left without an ADR, but (a) 37 requirements rest only on Proposed ADRs (0003, 0010, 0012, 0017), (b) there is one narrow contradiction between two Accepted ADRs, (c) two Accepted ADRs lean on Proposed ones without a dependency edge. Under the owner's rule this is not APPROVED.

### Blocking Issues (must resolve before PASS)
1. Proposed ADRs. Files: `docs/architecture/adr-0003-entity-and-state-storage.md`, `adr-0010-voxel-rendering-strategy.md`, `adr-0012-save-format-io-and-threading.md`, `adr-0017-performance-envelope.md`. Quote: "Status: Proposed" (37 TRs are `🟡`). Why: Accepted status is required by create-epics, create-stories and gate-check. Fix: run the performance spike (1,000 villagers, 1,000 units), run the `DirAccess.rename` test, owner names the reference machine (OQ-3), then `/architecture-decision accept ADR-NNNN` for each.
2. ADR-0002 vs ADR-0007 and ADR-0012 float conversion (see Conflict above). Files: `adr-0002-determinism-rules.md` ("Must never convert float to int in `sim/`"), `adr-0007-content-data-format-and-loader.md` ("converts numbers with a checked integer cast"). Fix: add the single boundary exemption to ADR-0002, or move the JSON loader outside `sim/`.
3. Hidden dependency of ADR-0006 on ADR-0003. File: `adr-0006-state-hash-and-hash32.md`, "in the order of ADR-0003 export order" while `Depends On` lists ADR-0002 only and ADR-0003 is Proposed. Fix: copy the export order (ADR-0003 Decision 6) into ADR-0006, or add the edge and accept ADR-0003's interface part first.
4. ADR-0015 budget rests on Proposed ADR-0017. File: `adr-0015-pathfinding-implementation-and-budgets.md`, "Reconciles the 5 ms search p99 with the 4 ms whole-tick figure (see ADR-0017)" with no `Depends On` edge; 20,000 expansions per tick is unproven for GDScript. Fix: add ADR-0017 to `Depends On` and label the budget numbers provisional until the spike, or measure and accept ADR-0017 first.

### Required ADRs
No new ADR is required. Optional: one decision line for game start and replacement order (TR-simulation-core-009). Existing ADRs to finish, in order: 0003, 0010, 0017, 0012.

### Advisory (12, none holds the loop)
- A1 `architecture.md` stale ADR Audit and Document Status text.
- A2 Stale `Enables` lines (ADR-0010 lists ADR-0009 and ADR-0011 while ADR-0011 says it is independent; ADR-0003 lists ADR-0004 and ADR-0006 whose dependency was removed).
- A3 The 6 gaps above.
- A4 54 rule-only partials need stories with acceptance-criteria tests (ADR-0016 Decision 8).
- A5 OQ-5 interface adoptions pending in owner GDDs.
- A6 ADR-0010 per-part unit meshes (spike).
- A7 `Array[Dictionary]` events (ADR-0005).
- A8 `JSON.parse` float claim unsourced (ADR-0007).
- A9 gdUnit4 on 4.7.2 unverified: `addons/gdUnit4` is present and `project.yaml commands.test` exists; run it once.
- A10 "Decision Makers: owner approval pending" text in Accepted ADRs contradicts Status Accepted.
- A11 Save export on the main thread targets 50 ms p99, about three frames of hitch (ADR-0012, ADR-0017).
- A12 ADR-0002 lint by grep of ` / ` and ` % ` will be noisy; prefer a helper-use test.

### Handoff
Pre-gate checklist: `tests/unit/` and `tests/integration/` exist ✅; `.github/workflows/tests.yml` ✅; `design/accessibility-requirements.md` ✅; `design/ux/interaction-patterns.md` ✅.
Next: fix blocking 2, 3, 4 (text edits to ADRs by the owner or a new author pass), run the spike for blocking 1, then re-run `/architecture-review`.
Files written by this run: `docs/architecture/tr-registry.yaml` (240 entries, validated by `registry.sh`), `docs/architecture/requirements-traceability.md`, this report, and an append to `production/session-state/active.md`. Not touched: GDDs, ADRs, `systems-index.md`, `consistency-failures.md`.
