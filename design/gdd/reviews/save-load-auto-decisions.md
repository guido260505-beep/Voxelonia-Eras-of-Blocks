# Save/Load automatic decisions

## 2026-12-01 — sl-fix-r1

Addressed the supplied review's 12 blocking and 3 recommended items in save-load.md only; approved siblings and registry were not edited.

1. Loading holds ticks stopped. Refusal preserves old state, accumulator and existing pause reasons and adds player; AC 5 includes nonzero-accumulator fixtures (Time Controls AC 18).
2. Separate quit autosave from dirty menu/load/new-game confirmation, including failures and all dialog branches.
3. Replace last_saved_tick with current-game dirty. Snapshot clears the baseline; later mutations remain dirty through write completion. A failed write restores dirty for the current game so failed storage cannot hide unsaved progress. AC 10 includes paused queue, older load, new game and delayed-write cases.
4. Positive periodic interval guard and reset after success, clean skip or failure; retry only next interval.
5. Rotation uses monotonic sequence, persistent allocation high-water mark, deterministic ties and resizing; clock rollback fixture added.
6. Reserve all supported automatic names; normalize Windows filenames and device names, and confirm overwrite by resolved identity.
7. Preserve manual/quick FIFO; drop competing autosaves; queue exit save behind protected pending requests; refuse busy load/save combinations.
8. STATE seed/tick authoritative; reject mismatched header duplicates with valid state hash and invalid seed before map build.
9. Match Pathfinding & Movement Core Rule 6 and States, including optional dest, idle/walking consistency, route adjacency, own-tile singleton and occupancy replanning.
10. Ignore unknown header/view fields only; refuse unknown STATE fields without filtering canonical hash input.
11. Correct Simulation Core AC coverage (five hash variations; generator AC 40, unknown format AC 16, invalid state AC 17). Acknowledge registry tick_hz usage and deferred referenced_by update.
12. Bound AC 15 by 1,000 villagers, paths up to 64 tiles, 4,300 nodes, 300 buildings and 200 queued commands. Keep size estimate UNVERIFIED; 50 ms ceiling and under-one-frame target remain provisional.
13. Specify temp verification, backup rename, live rename, rollback/recovery and failure injection. Deletion covers backup; list exposes previous versions. Backend power-loss guarantees remain an Open Question.
14. Specify finite camera pose and units; save current target/height/distance, reset transient smoothing and wanted distance on restore. Invalid pose snaps to Chief's Hut with the supplied defaults; test each component.
15. Preserve Dependencies note; mark Villager Jobs hook pending. Keep proposed interface follow-ups.

Verification: inspected relevant sections of all seven allowed sibling/registry files and the supplied review; updated all 16 acceptance criteria and Coverage; searched the edited document for stale last_saved_tick, latest-request-wins and clock-date rotation wording. No implementation tests, serialization, map generation, timing, file-size measurement or fresh independent review ran. The reference machine cannot be identified from the allowed sources; it must be named in the performance ADR before profiling. No zero-blocker independent verdict is claimed.

## 2026-12-01 — sl-fix-r2

- B1: Dirty clears only on committed replacement for the snapshot baseline; later changes and failures stay dirty. All leaving intents wait for pending writes with a cancellable saving message and retain the old game. Added delayed manual-write failure/success/cancel and new-game/load/quit fixtures; reconciled queue and exit policies.
- B2: Validate every content reference in its correct current table on every load; version equality only suppresses the warning. Added equal-version valid-hash unknown stock/load and wrong-table fixtures, plus payload/era/building/node coverage.
- B3: Validate all unit position tiles, node terrain and provisional building footprints. Added valid-hash idle-deep-water, walking-peak, node-water and occupied-but-walkable fixtures. Construction owns exact placement rules.
- R1: Fixed profiling to Milestone 1 seed 1 and existing bounded counts, 20 samples and nearest-rank 99th percentile; time main-thread export plus hash only, excluding background JSON/write. Hardware and measurement remain pending the performance ADR; size remains unverified.
- R2: Distinguished immediate camera restore/reset from existing 0.4 s focus; require focus cancellation, smoothing reset and Camera Rule 2 defaults. Camera adoption and F5/F9 remain pending.
- R3: Added Resources & Goods as a hard state-slice dependency with load, stock-ceiling and goods-id invariants. Kept pending owners and index/registry tracking.
- Preserved numbering (16 criteria) and updated Coverage. No sibling files edited. Documentation review only; implementation fixtures and performance measurements were not run.

## 2026-12-01 — sl-fix-r3

- Addressed blocking item 1: build text is diagnostic only; newer-file-format refusal names the saved and supported numbers. AC 4 covers format 2 refused against 1 and a newer build using compatible format 1 loading normally.
- Addressed blocking item 2: Core Rule 7 step 7 validates every state integer before replacement, without silent normalization. Added a state-integer domain table, preserving Simulation Core's exact RNG/seed range 0 to 4,294,967,295 and nonnegative tick. AC 5 specifies independent valid recomputed-hash fixtures for accepted endpoints and rejected out-of-domain values.
- Addressed recommended item 1: camera target x/z bounds are inclusive 0 through MAP_SIZE × 1.6 metres (204.8 m in M1), distinct from simulation positions. AC 9 covers each endpoint and all four corners.
- Retained criteria numbers 1–16 and updated Coverage. Siblings were read only. Existing decision-log content was not read because the task permits writing but not reading it; this entry is appended.
- Verification: checked changes against the permitted Simulation Core and Camera & Input passages. No implementation tests, performance measurements or independent review were run; existing unresolved owner contracts and open questions remain unchanged.


## 2026-12-01 — sl-fix-r4 review fixes

- Resolved 2 blocking items: partitioned format diagnostics and independent newer/older/missing/malformed fixtures in AC 4 and Core Rule 7; corrected content-version attribution to Content Database Core Rule 9 and generator-version attribution to Simulation Core Edge Cases / World & Map Generation.
- Addressed 2 recommendations: staged candidate map and state until final replacement, with AC 5 seed-A map-query preservation after seed-B map construction and later state/hash refusal; AC 15 and Open Questions require a reproducible fixture file, fixed seed/entity placement/actual path lengths/queued payloads, a generator script kept with the test and a reference machine named in the performance ADR. Retained the 50 ms ceiling.
- Kept criteria 1–16 and updated Coverage. Hardware, fixture generation and profiling remain pending; no machine or measurement was invented. No sibling document was edited.
- Validation: 11 replacement targets checked for unique occurrence before writing. Document content and criterion numbering checked after writing; no implementation, storage, map or performance tests run.

## 2026-12-01 — Round 5 fixes (`sl-fix-r5`, from `sl-review-r5`)

1. **Blocking 1 — Building footprint terrain validation (`is_buildable`):** Updated Core Rule 7 step 7, Edge Cases, AC 5, the Coverage line, and the Construction Open Question to require every building footprint tile to be inside the map and `is_buildable(tile)` per World & Map Generation Core Rules 4 and 16 (grass, steppe, sand, earth; refusing deep water, shallow water, rock and snow). Kept the `PROVISIONAL` label only for additional placement conditions that Construction will add on top. Extended AC 5 with independently hashed refusals for out-of-map, deep water, shallow water, rock and snow footprints, plus acceptance of an independently hashed footprint on buildable terrain.
2. **Blocking 2 — Late queued-command timestamps:** Removed the rule refusing queued commands stamped before the saved tick from Core Rule 7 step 7, the State integer domains table, Edge Cases and AC 5, aligning with Simulation Core Core Rule 3 and Edge Cases. Queued commands still require an integer tick of 0 or greater and a known command type; late timestamps load unchanged without rewriting. Added the AC 5 fixture: at tick 500 a command stamped 499 is queued before the next tick, saved and loaded unchanged, and applied on tick 501 with the same state hash as an uninterrupted game.
3. **Recommended 1 — Isolated movement-field hash coverage:** Updated Formulas and AC 1 (and Coverage) so that, in addition to valid save/load movement variants, AC 1 separately tests the canonical hash function with a change isolated to each movement-record field (`dest`, `path`, `result`) without requiring the mutated record to pass load validation, and inspects that all three fields are included in the canonical hash input. No criteria were renumbered (AC 1–16 preserved).
