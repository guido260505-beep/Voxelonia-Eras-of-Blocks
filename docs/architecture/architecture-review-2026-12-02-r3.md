Verdict: CONCERNS
Blocking: 2  Advisory: 18

# Architecture Review, round 3 (2026-12-02)

Date: 2026-12-02
Mode: full, fresh re-derivation (r1 and r2 read only to see what was found before)
Workflow: standard
Engine: Godot 4.7.2 (docs/engine-reference/godot/, VERSION.md pinned 2026-10-17)
GDDs Reviewed: 20 (plus systems-index, game-concept, cross-review)
ADRs Reviewed: 18 (all Accepted)
Freshness check: review-receipts.sh reported every ADR, GDD, registry and architecture.md as NEW against the r2 report (r2 carries no receipt), so nothing stood in for this run. Run in full.
Scripts: `registry.sh validate`: 248 TRs, 0 duplicate, 0 tr_unknown, 0 path_missing, 0 status, 0 layout. `adr-dep-graph.sh`: 18 ADRs, no CYCLE, no BLOCKED_BY_CYCLE, no NO_DEPS_SECTION, no UNFILLED_DEPS.
Why CONCERNS and not PASS: 6 requirements have no ADR (unchanged since r1; none is a Foundation rule that is really unowned) and two status-of-record problems below. Why not FAIL: no Foundation or Core requirement is uncovered in substance and there is no conflict between two Accepted decisions. All five blockers of r2 (B1 to B5) are fixed; none came back.

## Blocking

**B1. The status-of-record documents still say four ADRs are Proposed.**
- `docs/architecture/requirements-traceability.md`: the Coverage Summary lists "Covered (Proposed ADR only): 42 (16.9%)" and 49 rows carry "(Proposed)" next to ADR-0003, 0010, 0012 or 0017. All four are Accepted today (the control manifest correctly says "all 18 Accepted").
- `docs/architecture/architecture.md` line 10 says "status Proposed ... Still Proposed: 0003, 0010, 0017 ..., 0012 (needs the rename test)".
- `docs/registry/architecture.yaml` (the simulation_tick note) still says "reference hardware not yet named (OQ-3)", which the owner answered today.
- Impact: `/create-epics`, `/create-stories` and `/gate-check` read the matrix. They would see 42 requirements resting on unaccepted ADRs and cap the verdict at CONCERNS (the skill's own rule for the "Covered (Proposed)" status), contradicting the ADR files.
- Fix: regenerate the matrix after this review (re-grade the 42 as Covered, numbers below), correct line 10 of architecture.md, update the registry note.

**B2. ADR-0015 is Accepted, but its own text says part of its Decision waits for the owner.**
- Spike Results, last sentence: "Decision 5d and the rewrite of Decision 6 are later amendments that wait for the owner's confirmation." Decision Makers still says "owner approval pending". No note in `production/session-state/active.md` records the owner confirming 5d (the note of the same day records acceptance of 0003, 0010, 0012 and 0017 only).
- The control manifest (lines 154, 156, 186, 195) turns 5d and Decision 6 into binding rules, and `TR-pathfinding-movement-016`, `TR-save-load-014` and ADR-0012 Decision 5 step 7 depend on `MAX_PARTIAL_SEARCHES`.
- Impact: a binding rule rests on a decision the ADR itself calls unconfirmed. The fix is one owner sentence (confirm 5d and Decision 6, or reopen them) and then correcting the two lines in the ADR. No redesign needed.

## Advisory

1. **Search throughput (ADR-0015, ADR-0017), still open.** Demand is about 10,000 expansions per second for 1,000 gatherers against a supply of 4,000 at 1x. Raising the pool to 1,000 costs 1,000 x 3.85 microseconds = 3.85 ms, which with the 0.96 ms tick is already above the 4 ms tick row on the stress machine. The acceptable wait time and the restart count per finished search are "set by the owner after the first profile" (no number), so that acceptance criterion cannot be run yet. Needs the gather-loop profile and an owner number before Pre-Production exit.
2. **Starvation by restart** (`occupancy_version` changes restart any partly done search; ADR-0015 5b). No measurable limit. Same profile as item 1.
3. **Hardware tiers are written, but no Recommended-tier machine is named as available.** ADR-0017 Rule 3 and the manifest say budgets are checked on the Recommended tier, yet the only measured machine is the owner laptop (below Minimum). The claim "a budget that fits there fits Recommended with margin" holds for the GPU; for single-thread CPU, i5-1235U versus i5-11400 is not sourced and the laptop is not obviously the harsher case. Say where the Recommended numbers will come from.
4. **ADR-0017 presentation row "6 ms, measured with 1,000 units"** is not a measurement: the laptop gave 3.85 to 6.82 ms (MultiMesh) and 12.05 to 14.70 ms (node per part) for units plus ground only, without snapshot or picking. It is a budget share; reword. At 3x the table sums to about 20 ms (3 x 4 + 6 + 1 + 1) against 16.6 ms and relies on "slows rather than stutters"; there is no testable pass line for 3x.
5. **ADR-0012 threading and snapshot are untested.** `FileAccess` and `JSON` from a `WorkerThreadPool` task, and the 50 ms p99 export plus hash at 1,000 villagers, are NOT SOURCEABLE in the engine reference and NOT TESTED (ADR and manifest say so). Accepting with a stated fallback (encode on the main thread in slices) is fine, but the Risks line still says "spike before acceptance". A 50 ms main-thread export is also a visible 3-frame hitch while the Summary says saves must "not stutter the game": state it as an accepted once-per-save hitch.
6. **ADR-0012 and the sim lint.** `architecture.md` places Save/Load in `src/sim/save/` (side S), but the header has `saved_at` (real clock) and ADR-0001 and ADR-0002 forbid `Time` and `OS` in `sim/` and lint it. State that the timestamp is injected by the frame side. The rule "any other integer above 2^53 is a string" leaves the encoding of `content_version` (64-bit) unspecified (hex or decimal, signed or unsigned); only `hash` is fixed as 16 hex digits.
7. **ADR-0012 Decision 5 step 7** states "a class-3 record agrees with the job's `route_goal` and `requested_at`" but not the reverse direction that save-load.md Core Rule 7 and `TR-villager-jobs-013` require (a job with those fields and no class-3 record is refused). Add it to the ADR.
8. **ADR-0006 row fields.** Decision 1 fixes the table order and the movement and search records, but the per-row field order for factions, nodes, buildings and the job part of villager rows is "defined in code and pinned by golden tests" (Ordering Note) and in ADR-0003 only by reference to the job record definition. Two correct implementations could differ before the first golden file exists. Name the authoritative field list.
9. **The obligation to bump `occupancy_version` is in no building or node GDD.** ADR-0003 Decision 7 and the manifest say the building and node owners call `bump_occupancy_version()`. `construction.md`, `gathering-carrying.md` and the core tick-end node removal (ADR-0004 step d) do not mention it; only pathfinding, villager-jobs, save-load and simulation-core do. A missed bump silently breaks the replay-on-load equality. Add one line and one acceptance criterion to Construction and to the node-depletion owner.
10. **Ownership of search records is stated three ways.** ADR-0003: a table in Simulation Core state with accessors. `architecture.md`: Pathfinding "Owns" them and Jobs "Owns ... route service queue (the pending search records ...)". GDDs: Pathfinding owns the record, Jobs owns the service and budget. Pick one owner row. `docs/registry/architecture.yaml` has no entry for search records, `occupancy_version` or the envelope rows, only `simulation_tick`.
11. **Stale ADR text.** Decision Makers says "owner approval pending" in ADR-0001, 0002, 0004, 0005, 0006, 0007, 0008, 0009, 0011, 0013, 0014, 0015, 0016 and 0018 (architecture.md records their acceptance); ADR-0006 Related says "ADR-0012 (planned)"; ADR-0004 Summary and Ordering Note still say Simulation Core Rule 3 "does not yet list" `jobs` (it does, simulation-core.md line 29); ADR-0016 Decision 9 says profiling tests are advisory "until ADR-0017 is Accepted" (it is now).
12. **"Enables" and "Depends On" columns disagree.** ADR-0010 says it enables ADR-0009 and ADR-0011, but ADR-0009 depends on ADR-0011 and ADR-0011 on ADR-0001 only (dependency removed at acceptance). ADR-0001 Enables omits most later ADRs. No effect on the order.
13. **ADR-0005 table row** "pathfinding Rule 10 refusal order": `unreachable` now arrives as `result` when the search ends, not as a command rejection (the GDD and `TR-pathfinding-movement-009` say so). Update the row. ADR-0008 lacks the test line that a sliced search gives the same result under any frame batching (ADR-0015 Validation has it).
14. **ADR-0009 cost claim.** "One draw call per pass" does not bound CPU cost: 1,000 selected moving units change the ring geometry every frame, so a rebuilt `ArrayMesh` in GDScript is likely above `OVERLAY_MS` 1 ms. The Summary allows "MultiMesh or rebuilt ArrayMesh"; the Decision picks the rebuilt strip. Prefer an instanced ring (as ADR-0010 did for units) or add a measured gate. The spike did not measure overlays.
15. **ADR-0010 versus the spike wording.** Decision 4 says "MultiMesh per model with per-instance transform arrays"; the spike measured MultiMesh per part kind (8 boxes). Chunk size from numbers is still open (only 16 x 16 tried). Both are in Verification Required, so this is only a label to align.
16. **Six requirements have no ADR** (matrix Known Gaps, re-checked): `TR-simulation-core-009` (new-game `build_map(seed)` outside ticks: only the `architecture.md` init order, plus ADR-0012 step 6 for loads and ADR-0003 and ADR-0006 for the map being out of state; in substance Partial, one line in ADR-0012 or ADR-0004 would close it); `TR-camera-input-001` and `-003` (GDD-owned); `TR-selection-commands-008` (needs owner GDD adoption); `TR-selection-danger-overlays-006` (`can_place_detail` and the non-entity ghost: a render-API line in ADR-0010) and `-008` (danger feed, with Combat or Rival AI). OQ-5 tracks them.
17. **GDD file headers disagree with the systems-index.** The index and the cross-review say 20 of 20 are Approved. The file headers say: content-database "Designed ... re-review pending"; resources-goods "Designed"; simulation-core "Designed ... needs a re-review" (Last Updated 2026-11-30, although it holds the 2026-12-02 sliced-search text); voxel-rendering-models "Designed ... needs re-review"; selection-danger-overlays, terrain-biomes-modifiers and world-map-generation "In Design". Their review logs say APPROVED. Update the headers or the index so one status is true. Related: `content-database-review-log.md` keeps Approved while a Codex review still lists 6 blocking hardening items for the Terrain and World owner documents (ARCTIC_TEMP bound, deep-core minimum, PAD_LEVEL_MAX, non-walkable band, ford fit); that is an owner decision about GDDs, not an architecture defect, and is recorded there.
18. **Architecture document coverage (Phase 6).** 30 of the 31 indexed systems appear in the layer map; Co-op Networking (index 29) is missing there (it is only named in the Engine table). The `settings` autoload (ADR-0008 Decision 6, `user://settings.cfg` in ADR-0013 and ADR-0014) has no module row and no owning system (Menus & Settings is Not Started). Stale text in architecture.md: Required ADRs A10 (units "shared part meshes first", now MultiMesh first), A17 ("presentation <= 16.6 ms") and A03 (struct-of-arrays first; records chosen).

## Checked and correct

- **r2 blockers.** B1 (storage, export order, hash of search state): ADR-0003 Decisions 6 to 8 and ADR-0006 Decision 1 give the same seven-part order (five scalars, factions, nodes, buildings, villagers with movement record, search records ascending by villager id, queue), the `route_goal` code (`MAP_SIZE^2 + id`), the accessors `occupancy_version()`, `bump_occupancy_version()`, `search_record*`, and say heap and scratch arrays are never saved or hashed; ADR-0012 Decision 1 and the manifest repeat it. B2 (scratch ownership): ADR-0015 Decisions 5d and 6 give a pool of `MAX_PARTIAL_SEARCHES` = 4 slots (768 KB each, 3 MB), skip-while-full rule, same-tick repeat pass, restart keeps slot, load refuses more than 4; slot identity is not state. B3 (registry): ten TRs revised with `revised: 2026-12-02`, eight new TRs (`pathfinding-movement-013` to `016`, `villager-jobs-013`, `save-load-013` and `014`, `simulation-core-013`); total 248 = 240 + 8. B4 (save): ADR-0012 keeps the `.bak` after success and replaces an older one, startup recovery is Decision 7, the hash is 16 lowercase hex digits (same as save-load.md Core Rule 2), atomicity is "not claimed; recovery is the guarantee". B5 (reference machine): wording withdrawn in all four Spike Results; the ADR-0017 Hardware Tiers (Minimum and Recommended, laptop as stress check) are used by the ADR-0003, 0010, 0012 and 0015 notes and by the manifest.
- **Sliced-search arithmetic, re-computed.** 5 ms / 1,300 = 3.85 microseconds; 400 x 3.85 = 1.54 ms; 16,384 / 400 = 40.96, so 41 ticks; 16,383 x 3.85 = 63.1 ms, x 4 = 252 ms; 0.96 + 1.54 = 2.50 ms mean and 1.90 + 1.54 = 3.44 ms p99, both under 4 ms; 2,000 x 3.85 = 7.7 ms; 4 + 6 + 1 + 1 = 12 ms; slot memory 4 x 64 KB + 65,536 x 8 B = 768 KB. All agree across ADR-0015, ADR-0017, the manifest, the registry texts and the GDDs (`pathfinding-movement.md` lines 74 to 82, villager-jobs, save-load, simulation-core, selection-commands, gathering-carrying, construction, systems-index). No `20,000` or `5 ms` ceiling remains in any GDD or ADR except as history.
- **Determinism of the sliced design.** The restart check applies only when `expansions_done > 0`; `started_version` is re-set at the first visit; replay happens only when versions match; a restarted record always expands in its visit (a visit needs budget), so no state persists with a slot held and `expansions_done == 0`; a loaded game and an uninterrupted game therefore allocate slots the same way wherever it changes a result. ADR-0012 step 7 ranges equal the save-load.md table (class 1 to 3, `requested_at` 0 to tick, `expansions_done` 0 to 16,383, `started_version` 0 to `occupancy_version`).
- **Dependencies.** ORDER from the script: 0001, 0002, 0011, 0003, 0004, 0006, 0009, 0005, 0007, 0008, 0015, 0012, 0013, 0016, 0018, 0010, 0014, 0017. No Accepted ADR depends on a non-Accepted one (all 18 are Accepted). No cycle; the 0006 and 0007 pair is one-way (0007 depends on 0006).
- **Cross-ADR conflicts (Phase 4).** None between two Accepted decisions: one owner of the tick order (ADR-0004), of the command door (ADR-0005), of the hash stream (ADR-0006), of the export order (ADR-0003, mirrored), of the frame order (ADR-0008); the `jobs` slot after `movement` matches ADR-0015 5a and the GDD "walks the next tick"; the 8-tick cap and the expansion-counted pool give frame-batching independence; performance rows do not double count (the search is inside the tick row). `docs/consistency-failures.md`: not present, so no known conflict-prone areas to add.
- **Engine compatibility (Phase 5, Godot 4.7.2).** 18 of 18 ADRs have an Engine Compatibility section and all agree on 4.7.2. No deprecated API in any ADR (`Time.get_ticks_*` used, not `OS.get_ticks_msec`; `NavigationServer`, `AStarGrid2D`, `PhysicsServer`, `RayCast3D` and `HashingContext` are all rejected by decision). Claims matched to the reference: packed-array element writes no longer call the setter (ADR-0002, 0003, manifest); typed override return needs explicit `return` (ADR-0001); `FileAccess.store_*` returns `bool` (ADR-0007, 0012); `CanvasItem` lines are thinner (ADR-0009, 0014); device ids `DEVICE_ID_MOUSE` and `DEVICE_ID_KEYBOARD` (ADR-0011, 0013); stretch defaults for new projects (ADR-0014); `Control.accessibility_live` type (ADR-0014); Vulkan as Windows default (ADR-0010). Specialist look (Godot lens): no `RigidBody` or physics node, MultiMesh for repeated meshes, no Timer per entity, state in `RefCounted` records and not nodes, two autoloads only, `_process` and not `_physics_process`. Engine Specialist Findings: none beyond advisory 5, 6 and 14.
- **Engine, NOT SOURCEABLE in `docs/engine-reference/godot/`.** `DirAccess.rename` over an existing file (measured on Windows 11 NTFS only; ADR-0012 says so); `JSON.parse_string` number typing (measured: floats); `WorkerThreadPool` with `FileAccess` and `JSON` (not tested); `NOTIFICATION_APPLICATION_FOCUS_OUT` and `Time.get_ticks_usec` (ADR-0013 and ADR-0008 use them; not listed in the reference, treated as unverified); atomicity and power-loss durability; other operating systems. No ADR asserts any of these as fact.
- **GDD revision consistency (Phase 5b).** No GDD assumption conflicts with a verified engine behaviour or an Accepted ADR. The sliced-search figures are the same in the eight GDDs that mention them. `save-load.md` (`.bak` kept, hash in hex, recovery at start) matches ADR-0012.
- **TR registry integrity.** 248 active entries, unique; per-system sequences 001 to N without gaps (pathfinding 16, save-load 14, simulation-core 13, villager-jobs 13, 12 each for the other 16 systems); every `gdd` path exists and matches its system; every TR cited in ADRs, manifest and architecture.md exists; matrix ids equal registry ids (248); all 240 baseline ids are in the registry. No story files exist (`production/epics` is empty), so no story cites a stale text.
- **Control manifest.** "ADRs Covered: all 18, Left Out: None"; it carries rules from ADR-0003, 0010, 0012, 0015 and 0017 consistent with the ADR texts (export order, hex hash, `.bak` rule, tiers, MultiMesh first) and lists the unverified items as unverified.
- **Spike evidence.** The four Spike Results notes match `production/qa/evidence/perf-spike-m1-2026-12-02.md` (0.96 and 1.90 ms; 0.59 and 0.92 ms SoA; 3.85 and 6.82 ms; 12.05 and 14.70 ms; 65.7 ms worst search; hash as string; `CON`; case folding).

## Not assessed

- Real performance on the Minimum and Recommended tiers; the integrated frame (sim, render and search together), the 3x case, memory, overlays and HUD (not measured by anyone; ADR-0017 says so).
- Whether `FileAccess` and `JSON` are safe on a worker thread; rename behaviour on other operating systems; power-loss durability.
- Phase 3b (story and test linkage, RTM): not run, because no stories or tests exist for the systems (`production/epics` has 0 stories); `rtm` mode applies in Production.
- Re-derivation of the 248 coverage grades was by full reading of the 6 gaps, the 44 Partial rows that are not pure GDD rules, the 18 amended or new TRs and about 20 sampled Covered rows, not by re-reading all 20 GDDs line by line. Grades outside that set rest on the earlier matrix.

## Coverage numbers

Requirements: 248 (240 baseline plus 8 added today).
Matrix as written: Covered (Accepted ADR) 108, Covered (Proposed ADR only) 42, Partial 92 (of which 54 are pure GDD rules that need no ADR), Gaps 6, Contracts 25 (9 covered, 16 partial).
This review, with all 18 ADRs Accepted: **Covered 150 (60.5%)**, **Partial 92 (37.1%)**, **Gaps 6 (2.4%)**, Not assessed 0, sum 248. Four Partial rows cite an ADR that is now Accepted but stay Partial on my read: `TR-simulation-core-007` (the `prev_pos` copy step is in no tick-order ADR), `TR-terrain-biomes-modifiers-012` (no terrain row in the envelope), `TR-camera-input-012` and `TR-villager-jobs-012` (profiling rows still to measure). The matrix needs regeneration (B1); the counts above are what it should show.
TR changes today: 10 revised, 8 new; the old 20,000 and 5 ms requirement texts are gone (0 left).
ADRs: 18 of 18 Accepted. GDDs: 20 of 20 designed; 13 Approved by file header, 7 with another header (advisory 17).

## Required ADRs

None new. Optional one-line amendments: new-game order (TR-simulation-core-009) and a render-API line for the ghost and `can_place_detail` (TR-selection-danger-overlays-006).

## Review receipt

Reviewed-Content-Hash: docs/architecture/adr-0001-simulation-presentation-split.md 553b9390e41a63f39d497c31b52c20d04c7b9c8b
Reviewed-Content-Hash: docs/architecture/adr-0002-determinism-rules.md 45ae7d4e0cc116b1e29241bc689f266f98891d3a
Reviewed-Content-Hash: docs/architecture/adr-0003-entity-and-state-storage.md 938072acc62fc2931a66b1f56cc5c3ca208f6c76
Reviewed-Content-Hash: docs/architecture/adr-0004-tick-scheduler-and-slot-order.md 14dbbdb35773e60d3c4bcf749c86165d5312cae4
Reviewed-Content-Hash: docs/architecture/adr-0005-command-queue-and-frame-events.md a557d14a7c4ab3a2b5667b7328a7f43fb51f0181
Reviewed-Content-Hash: docs/architecture/adr-0006-state-hash-and-hash32.md de8914aaabf2354920355710d140505f5111add5
Reviewed-Content-Hash: docs/architecture/adr-0007-content-data-format-and-loader.md 7cc596a47921290aad204ac6dedc39337ffa68ab
Reviewed-Content-Hash: docs/architecture/adr-0008-frame-driver-and-time-scaling.md e29511d8815c4f3b44ebda9a972248a16777dce1
Reviewed-Content-Hash: docs/architecture/adr-0009-overlay-drawing-technique.md feb3a6ca897bba5dc3f0533a3a54a0102ad35226
Reviewed-Content-Hash: docs/architecture/adr-0010-voxel-rendering-strategy.md b3647802c035dd32ba668cf6d13cd94b892c136e
Reviewed-Content-Hash: docs/architecture/adr-0011-picking-and-draw-snapshot.md d7df1cfab8f293ace4e6a88b583d8998ed0be403
Reviewed-Content-Hash: docs/architecture/adr-0012-save-format-io-and-threading.md 536172e5ca30c1bf1e0bf5d4278f8225a305c516
Reviewed-Content-Hash: docs/architecture/adr-0013-input-map-and-ui-layering.md cee97a5362b22e1a5dd600c0d8700b0803fd2bb3
Reviewed-Content-Hash: docs/architecture/adr-0014-hud-architecture-and-interface-scale.md 02753225ae09822e80c4706b11f460393d50dc94
Reviewed-Content-Hash: docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md 86a8822aaa34a803a9730a0487f5fbc8e85c3398
Reviewed-Content-Hash: docs/architecture/adr-0016-test-strategy-and-fixtures.md baad9ba3da30e023db8819850d5b387a32eadbfa
Reviewed-Content-Hash: docs/architecture/adr-0017-performance-envelope.md 2f6083b6f599e17afb56e7787468a5d17c87c782
Reviewed-Content-Hash: docs/architecture/adr-0018-procedural-model-scripts.md 551ba99551a2abb8e8932b48c01dfcc1c48fd6cc
Reviewed-Content-Hash: design/gdd/camera-input.md 037daf61905e394e2b6337d7e40b7b7207c9ef18
Reviewed-Content-Hash: design/gdd/construction.md 1f20b6811acaa2ad431898251061e9dee7af1e5b
Reviewed-Content-Hash: design/gdd/content-database.md 37a0bf4a63cc0709f71c869b27ac73bc28d65309
Reviewed-Content-Hash: design/gdd/era-progression.md 5a9421d30081c25e44313062d27e61e0eedb58d3
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/gathering-carrying.md 59e51c2d94c3fc0f7fec880e83adcd75edb3d249
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-02.md f8b6f352d3916740f425471b9082decb973c6f9e
Reviewed-Content-Hash: design/gdd/housing-population.md 487efb5496f4aa8e4bc6040f5edd2c6a80987f4b
Reviewed-Content-Hash: design/gdd/hud-era-panel.md ca56f4c2043d6cc4dcefffcdcc7f506ce7724238
Reviewed-Content-Hash: design/gdd/pathfinding-movement.md d253110cad35e75a2a0910c9dfd27eb2cbd4ad5c
Reviewed-Content-Hash: design/gdd/resources-goods.md 9db729c32a54052acf5b9c16ea693b85e76ec457
Reviewed-Content-Hash: design/gdd/save-load.md 1663efbc447097e3c5684927cf65ece3e49eb0f5
Reviewed-Content-Hash: design/gdd/selection-commands.md 3b8544caf282192ab2a28c53c9ef7929d7be161b
Reviewed-Content-Hash: design/gdd/selection-danger-overlays.md 5f9828347b5edf8caa53c0723103b6f262764318
Reviewed-Content-Hash: design/gdd/simulation-core.md a3ca389e8f496222aad82833a3a20a64ff538a22
Reviewed-Content-Hash: design/gdd/storage-stockpiles.md 77523cfcf2f871b3dc03d5ca0cce4f40bba560d5
Reviewed-Content-Hash: design/gdd/systems-index.md 59e421dac6cccdfaafff37ae0d3dc21e0424bb50
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md b6205e32a4a76dbf59aa079a54b1efa25f169a98
Reviewed-Content-Hash: design/gdd/time-controls.md caa278c05db0b8931ca2f833a91a8b2aa3e20acc
Reviewed-Content-Hash: design/gdd/villager-jobs.md 6a3966a31212b5a792748eda6a616fc2c6c7fea6
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md c8c0c627c069b66b657f41bd8efc120ed93f87cf
Reviewed-Content-Hash: design/gdd/workplaces-workers.md ab864d1505568d2ef58f62176ad7989dd810fdeb
Reviewed-Content-Hash: design/gdd/world-map-generation.md fbb4bacbbafe3803a59aa3843b25057c887739d8
Reviewed-Content-Hash: docs/architecture/tr-registry.yaml 97a86496673c7619c8d2ee567b633c4b66c30dd9
Reviewed-Content-Hash: docs/architecture/architecture.md d6ec7cc101d277acc905b0f596ca5b738c5e5727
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
review-receipts: not stamped, no such file: docs/consistency-failures.md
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
