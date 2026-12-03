Verdict: NEEDS REVISION
Blocking: 8   Recommended: 9

## Blocking

1. **Forward dependencies on `hash.gd` (Story 007), `events.gd` (Story 006) and `export.gd` (Story 008) in Stories 001, 004, 005, 006 and 007.**
   - `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md` (`Depends on: none`): AC 41 asserts "`occupancy_version` is v + 1 for each such removal (v + 2 for two) and is part of the state hash", but the state hash is built in Story 007 (which depends on Story 001). Story 001 cannot verify the hash clause without creating a cycle; the hash part of AC 41 must be verified in Story 007 (or AC 41 moved there).
   - `production/epics/simulation-core/story-004-command-queue-and-validation.md` (`Depends on: story-001, story-003`): AC 4 and AC 28 assert `"command rejected"` entries in the frame event buffer (built in Story 006, which Story 004 marks Out of Scope) and equal `world hashes` (built in Story 007); AC 29 asserts `state hash` is unchanged (Story 007). Neither Story 006 nor Story 007 is listed in `Depends on:`.
   - `production/epics/simulation-core/story-005-faction-ownership-and-parity.md` (`Depends on: story-004`): AC 33 asserts `the world hash equals that of an identical game without the command`, which needs Story 007 (not in Story 005's dependency chain).
   - `production/epics/simulation-core/story-006-frame-event-buffer.md` (`Depends on: story-003`): AC 23 asserts `reading the list leaves the state hash unchanged and the written-out state contains no events`, which needs Story 007 (`hash.gd`) and Story 008 (`export.gd`), neither of which is in `Depends on:`.
   - `production/epics/simulation-core/story-007-state-hash-and-world-hash.md` (`Depends on: story-001, story-002`): AC 7's first clause tests `GIVEN any state, WHEN it is written out and read back, THEN it is equal and has the same hash`, while Story 007 puts export/import Out of Scope in Story 008 (which depends on Story 007, so adding Story 008 would create a cycle). The round-trip clause of AC 7 belongs in Story 008 (or AC 7 moves to Story 008).

2. **Missing/forward dependencies in Stories 003, 008, 009, 011 and 012.**
   - `production/epics/simulation-core/story-003-tick-scheduler-and-game-lifecycle.md` (`Depends on: story-001`): `new_game(seed)` initializes `rng_state` from `seed` (built in Story 002, not listed), and AC 22 tests `GIVEN a Running game, WHEN a save is loaded, THEN the game is Paused at the saved tick`, which requires `import_state()` from Story 008 (later story, not listed).
   - `production/epics/simulation-core/story-008-state-export-and-import.md` (`Depends on: story-001, story-007`): AC 30 asserts `and drawing at any alpha gives the current position`, which requires the interpolation formula built in Story 010 (later story, not listed).
   - `production/epics/simulation-core/story-009-load-validation-and-refusal.md` (`Depends on: story-008`): AC 16, AC 17 and AC 25 all test keeping a `Running` game `Paused` (or staying `No game`), which requires the game lifecycle state from Story 003 (not in Story 009's dependency chain).
   - `production/epics/simulation-core/story-011-replay-determinism-tests.md` (`Depends on: story-003, story-008`): AC 2 and AC 6 run ticks with `a fixed command list`, which requires command submission/application from Story 004 (not in Story 011's dependency chain).
   - `production/epics/simulation-core/story-012-tick-cost-profiling.md` (`Depends on: story-007, story-008`): AC 21 times `1,000 ticks` headless, which requires `tick()` from Story 003 (not in Story 012's dependency chain).

3. **Story 009 cites the wrong governing ADR (`ADR-0003`) and wrong requirement (`TR-simulation-core-001`).**
   - `production/epics/simulation-core/story-009-load-validation-and-refusal.md` lines 14 and 17–18: `**Requirement**: TR-simulation-core-001` and `**ADR Governing Implementation**: ADR-0003: Entity and state storage`.
   - `TR-simulation-core-001` covers state ownership, not load validation or refusal. `ADR-0003` governs record storage, export order, `occupancy_version` and `SearchRecord` accessors; it says nothing about staged import validation, unknown save format versions (AC 16), negative position/stock refusal, or stored-hash verification (AC 25). Those rules are governed by `ADR-0012` (`Save format, IO and threading`, Decision 5: Load path steps 2, 7, 8) and `ADR-0006` (hash recomputation), and trace to `TR-simulation-core-006` (plus `TR-save-load-007`).

4. **Story 010 places floating-point interpolation (`interpolation.gd`) inside `src/sim/core/`, violating `ADR-0002` and Control Manifest Foundation Layer Rules.**
   - `production/epics/simulation-core/story-010-previous-position-and-interpolation.md` lines 44 and 61: `Provide the drawn-position formula prev + (curr - prev) * alpha for presentation` and `- src/sim/core/interpolation.gd`.
   - `docs/architecture/adr-0002-determinism-rules.md` (Decision 1) and `docs/architecture/control-manifest.md` (Foundation Layer Rules, Required & Forbidden) state: "Types in `sim/` are `int`, `bool`, `StringName`, `Vector2i` and typed arrays of them; floats only in `present/`" and "Never use floats, `int(f)` or `floori` conversions in `sim/`" (except the JSON checked-int cast in content/save loaders). The `prev_pos` copy belongs in `src/sim/core/`, whereas the floating-point `alpha` interpolation helper must live in `src/present/`.

5. **False claim against `ADR-0017`, `control-manifest.md` and `simulation-core.md`: the 4 ms tick gate is repeatedly called a "mean" budget instead of a "p99" budget.**
   - `production/epics/simulation-core/EPIC.md` line 24: `| ADR-0017 | Performance envelope: 4 ms mean tick, hardware tiers | MEDIUM |`
   - `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md` line 27: `(budget 4 ms mean)`
   - `production/epics/simulation-core/story-003-tick-scheduler-and-game-lifecycle.md` line 27: `The whole tick must fit the 4 ms mean budget (ADR-0017).`
   - `production/epics/simulation-core/story-008-state-export-and-import.md` line 27: `(budget 4 ms mean)`
   - `production/epics/simulation-core/story-009-load-validation-and-refusal.md` line 27: `(budget 4 ms mean)`
   - `production/epics/simulation-core/story-010-previous-position-and-interpolation.md` line 27: `(budget 4 ms mean)`
   - `production/epics/simulation-core/story-012-tick-cost-profiling.md` line 18: `(tick mean 4 ms)` (which also contradicts its own line 27: `Tick p99 at most 4 ms`).
   - `docs/architecture/adr-0017-performance-envelope.md` (Decision table, line 57), `docs/architecture/control-manifest.md` (line 165), and `design/gdd/simulation-core.md` (Tuning Knobs line 209 and AC 21) all specify that the 4 ms gate is **p99** (`4 ms per tick (the Simulation Core gate is the p99; the mean is lower)`).

6. **Story 012 has only 1 acceptance criterion, below the `story_granularity: balanced` minimum of 2 for `Integration` stories.**
   - `production/epics/simulation-core/story-012-tick-cost-profiling.md` lines 6 and 35: `> **Type**: Integration` with only `- [ ] **AC 21**: ...`.
   - Under `.claude/skills/story-readiness/SKILL.md` (Definition of Done -> Enough acceptance criteria, blocking at `standard` workflow), `balanced` granularity requires 2 to 4 acceptance criteria for `Logic` and `Integration` stories (`ac_below_min`). Note that line 43 also adds a second profiling task (timing `export_state()` + state hash against the 50 ms p99 row) with no matching AC.

7. **Story 012 contains an unsourced hardware reference and contradicts `ADR-0016` Decision 9 and `ADR-0017` Rule 3 on test failure.**
   - `production/epics/simulation-core/story-012-tick-cost-profiling.md` line 43: `the desktop Ryzen 5 3600 + RTX 2060 Super is the closest reference`. This machine does not exist in `docs/architecture/adr-0017-performance-envelope.md` (Hardware Tiers: Minimum `i5-7500 / Ryzen 5 1600, GTX 970 / RX 470`; Recommended `i5-11400 / Ryzen 5 5600, RTX 3060 / RX 6600 XT`; stress check: owner laptop `i5-1235U, integrated UHD`), `docs/architecture/control-manifest.md`, or `design/gdd/simulation-core.md`.
   - `production/epics/simulation-core/story-012-tick-cost-profiling.md` line 72: `plus a gdUnit4 check that fails above the budget.` This contradicts `ADR-0016` Decision 9 ("Profiling tests record mean and p99 and are advisory until the first profile on the Recommended tier of ADR-0017 (Accepted) exists; budgets are checked there") and `ADR-0017` Rule 3 ("The owner laptop numbers are a harsher stress case (it is below Minimum); a miss there is not by itself a failure").

8. **Story 012 test path violates `.claude/rules/test-standards.md` and `ADR-0016`, and `## Test Evidence` omits the test file path.**
   - `production/epics/simulation-core/story-012-tick-cost-profiling.md` line 59: `- tests/performance/simulation_core_tick_profile.gd`.
   - `.claude/rules/test-standards.md` line 12 requires Godot (gdUnit4) test files to follow `[system]_[feature]_test.gd` (`simulation_core_tick_profile.gd` is missing `_test.gd`), and `ADR-0016` line 46 sets test roots to `tests/unit` and `tests/integration` (for an `Integration` story, `tests/integration/simulation_core/simulation_core_tick_profile_test.gd`). Line 72 (`## Test Evidence`) also fails to name the test file path as required by `.claude/skills/story-readiness/SKILL.md` for Integration stories.

## Recommended

1. **`ADR-0001` is listed in `EPIC.md` Governing ADRs and covers `TR-simulation-core-001` and `TR-simulation-core-005`, but no story cites `ADR-0001` or schedules its forbidden-identifier dependency test.**
   - `EPIC.md` line 17 lists `ADR-0001`, and `docs/architecture/requirements-traceability.md` maps `TR-simulation-core-001` to `ADR-0001` and `TR-simulation-core-005` to `ADR-0001, ADR-0002`. Neither Story 001 nor Story 002 cites `ADR-0001` or includes the gdUnit4 dependency/lint test (`ADR-0001` Decision, `ADR-0002` Decision 7, `ADR-0016` Decision 7) that scans `src/sim/**/*.gd` for forbidden identifiers (`Node`, `SceneTree`, `randi`, `Time.`, etc.).

2. **`Unlocks:` is left as a generic placeholder in all 12 stories.**
   - `story-001` through `story-012` all write `- Unlocks: the stories that list it as a dependency` instead of listing the actual story paths (or `None` for leaf stories) per `.claude/docs/templates/story.md` line 110.

3. **Story 002 Implementation Notes asks to pin `hash32` while `Out of Scope` defers hashing to Story 007, and `Files` omits the AC 13 fixture.**
   - `production/epics/simulation-core/story-002-deterministic-helpers.md` line 46 says `Pin hash32 and a short rng_next sequence as golden values`, while line 55 says `- Story 007: hashing` and `hash32` is defined in `world-map-generation.md` / `ADR-0006` (not `simulation-core.md`). Also `Files` (lines 63–65) omits the fixture file under `tests/fixtures/` referenced by AC 13 and line 46.

4. **Story 006 Control Manifest Rules are copy-pasted from the command-queue stories instead of the event-buffer rules.**
   - `production/epics/simulation-core/story-006-frame-event-buffer.md` lines 25 and 27 repeat `submit(cmd)` and `Queue ceiling 4,096 commands` rather than the `control-manifest.md` event-buffer rules (`frame_events: Array[Dictionary]`, schema table in `sim/core/events.gd`, `clear_events()` once per frame before ticks, never read `frame_events` as authority).

5. **Story 007 attributes an architecture-review estimate to Control Manifest Guardrails.**
   - `production/epics/simulation-core/story-007-state-hash-and-world-hash.md` line 27 cites `Hash export is estimated at 160 to 320 ms against a 50 ms p99 row` under `Control Manifest Rules (Foundation layer) -> Guardrail`. That estimate comes from `docs/architecture/architecture-review-2026-12-02-r6.md` line 31, not `docs/architecture/control-manifest.md` (which states `State hash and save export: linear in state size; inside the 50 ms p99 save snapshot budget with the export`).

6. **Story 008 could also list `TR-simulation-core-013` and `TR-simulation-core-007` in its Requirements line.**
   - `production/epics/simulation-core/story-008-state-export-and-import.md` line 14 cites only `TR-simulation-core-001, TR-simulation-core-006`, though its export order implements `TR-simulation-core-013` and AC 30 implements `TR-simulation-core-007`.

7. **Story 011 Control Manifest Forbidden line does not match `control-manifest.md` wording.**
   - `production/epics/simulation-core/story-011-replay-determinism-tests.md` line 26 writes `Never skip or disable a failing test to make CI pass`, whereas `docs/architecture/control-manifest.md` line 149 lists `Never use a custom GDScript test runner or rely on manual playtests only` for `ADR-0016`.

8. **Story 012 should clarify Milestone 1 content and full-tick stubbing.**
   - `production/epics/simulation-core/story-012-tick-cost-profiling.md` AC 21 requires `Milestone 1 content` and `1,000 ticks`, while Content Database and the gameplay slot epics are not yet created (`production/epics/index.md`). Clarify whether Story 012 runs against a fixture and stub slots now as an early baseline and is re-run once Milestone 1 systems exist.

9. **`EPIC.md` should note `TR-simulation-core-010`'s owner alongside the 8 omitted ACs.**
   - `production/epics/simulation-core/EPIC.md` line 66 explains the 8 omitted ACs (which include AC 34, 36, 39), but does not explicitly note that `TR-simulation-core-010` (`effective_speed` / `move_cost_pct_from` in movement, `ADR-0015`) is therefore implemented in the Pathfinding & Movement epic rather than in Simulation Core stories.

## Checked and correct

1. All 33 acceptance criteria included across `story-001` through `story-012` match `design/gdd/simulation-core.md` (Acceptance Criteria table, rows 1–41) character-for-character, with no duplicates and no missing numbers among the 33 covered ACs.
2. The 8 omitted ACs (`19, 26, 34, 36, 37, 38, 39, 40`) genuinely belong to other systems (Time Controls, Pathfinding & Movement, World & Map Generation, Save/Load), and `production/epics/simulation-core/EPIC.md` line 66 attributes them accurately (33 + 8 = 41 total ACs).
3. Every `TR-simulation-core-*` ID in `EPIC.md` (001–014) and in all 12 stories exists in `docs/architecture/tr-registry.yaml` with `status: active`, and `EPIC.md`'s 12/14 Accepted ADR coverage summary matches `docs/architecture/requirements-traceability.md`.
4. All 8 ADRs named in `EPIC.md` and the stories (`ADR-0001`..`0006`, `ADR-0016`, `ADR-0017`) exist, have `## Status: Accepted`, `Layer: Foundation`, and `Last Verified: 2026-12-02` matching every story's `ADR Version: 2026-12-02`.
5. Every story has `Manifest Version: 2026-12-02`, matching `docs/architecture/control-manifest.md`.
6. The declared `Depends on:` graph across all 12 stories has no cycles and every referenced story path exists.
7. Every story has valid `Status: Ready`, `Layer: Foundation`, `Type` (`Logic` or `Integration`), non-blank `Estimate` (`S` or `M`), `Out of Scope`, `QA Test Cases` (`N/A` for lean mode), `Test Evidence`, and zero open markers (`TBD`, `TODO`, `UNRESOLVED`).
8. Stories 001–011 all have 2 to 4 acceptance criteria (meeting `story_granularity: balanced`) and all 11 test file paths follow `.claude/rules/test-standards.md` (`[system]_[feature]_test.gd` under `tests/unit/simulation_core/` or `tests/integration/simulation_core/`).
9. `production/epics/index.md` accurately lists Simulation Core (`Foundation`, `simulation-core`, `simulation-core.md`, `12 stories`, `Ready`, `Godot 4.7.2`, `Last Updated: 2026-12-03`).
