# Story 002: Deterministic helpers: mulberry32, tile, position and time formulas

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-004`, `TR-simulation-core-005`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0002: Determinism rules
**ADR Decision Summary**: All simulation arithmetic is integer; one saved mulberry32 generator masked to 32 bits is the only random source; entities are processed in ascending id; signed division and modulo go through shared helpers.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: HIGH
**Engine Notes**: GDScript integers are 64-bit signed and `/` on ints truncates toward zero: use floor_div and posmod; mask after every multiplication.

**Control Manifest Rules (Foundation layer)**:
- Required: Only int, bool, StringName, Vector2i and typed arrays in sim/; mask every mulberry32 step with & 0xFFFFFFFF; iterate entities in ascending id.
- Forbidden: Never use floats, int(f) or the engine RandomNumberGenerator in sim/.
- Guardrail: No per-tick allocation of floats or random draws from queries.

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 11**: GIVEN the tile formulas, WHEN tile 0, tile 127, position 255 and position 256 are converted, THEN the results are centre 128, centre 32,640, tile 0 and tile 1; WHEN a negative position, position 32,768 (MAP_SIZE × SUB in M1) or a tile outside 0 to 127 is converted in a test build, THEN each reports a programming error (assertion) instead of returning a value.
- [ ] **AC 12**: GIVEN the time formula, WHEN tick 0 and tick 36,000 are converted, THEN the results are 0 s and 3,600 s.
- [ ] **AC 13**: GIVEN seed 1, WHEN `next_int(6)` is called three times, THEN the results are 1, 1, 4, the raw outputs are 814,657,751, 1,364,887,502 and 3,363,306,467, and the state after the first call is 191,034,285. `next_int(1)` always returns 0; GIVEN seeds 1, 2^31 and 2^32 − 1, WHEN each generates its first 1,000 raw outputs, THEN they equal the outputs the web prototype's `rng.ts` gives for the same seeds (stored as a fixture file generated from the prototype), which exercises the 32-bit masking in GDScript's 64-bit integers.
- [ ] **AC 31**: GIVEN `next_int(0)` or `next_int(-1)`, WHEN called in a test build, THEN it reports a programming error (assertion) instead of returning a value.

---

## Implementation Notes

*Derived from ADR-0002 and the control manifest:*

Implement `mulberry32`/`next_int` with every operation masked to 32 bits, the shared `floor_div` and `posmod` helpers, and the tile, position and time conversions (256 sub-tile units per tile). Out-of-domain inputs assert in test builds. AC 13 compares the first 1,000 raw outputs of seeds 1, 2^31 and 2^32 - 1 against the web prototype `rng.ts`: store the expected values as the fixture `tests/fixtures/rng_web_prototype_outputs.json`. Also add the dependency test required by ADR-0001/ADR-0002/ADR-0016: a gdUnit4 test that scans `src/sim/**/*.gd` for forbidden identifiers (`Node`, `SceneTree`, `Viewport`, `Input`, `Time`, `OS`, `DisplayServer`, `randf*`, `randi*`, `RandomNumberGenerator`, `PhysicsServer*`, `NavigationServer*`, `shuffle`, `pick_random`) and for `preload`/`load` paths into `present/`, and greps for `/` and `%` on signed values; a hit fails the test.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 001: the state that stores the generator state
- Story 003: hash32 golden values (with hashing)

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/rng.gd
- src/sim/core/units.gd
- tests/fixtures/rng_web_prototype_outputs.json
- tests/unit/simulation_core/simulation_core_dependency_test.gd
- tests/unit/simulation_core/simulation_core_helpers_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/simulation_core/simulation_core_helpers_test.gd`; `tests/unit/simulation_core/simulation_core_dependency_test.gd`; `tests/fixtures/rng_web_prototype_outputs.json (fixture data, not a test)`

**What to test**:
- AC 11: tile 0, tile 127, position 255 and position 256 convert to centre 128, centre 32,640, tile 0 and tile 1; the invalid inputs of the criterion (negative position, position 32,768) are refused
- AC 12: tick 0 and tick 36,000 convert to 0 s and 3,600 s
- AC 13: seed 1 and `next_int(6)` three times gives 1, 1, 4, raw outputs 814,657,751, 1,364,887,502, 3,363,306,467, state 191,034,285 after the first call; `next_int(1)` always returns 0
- AC 31: `next_int(0)` and `next_int(-1)` report a programming error (assertion) in a test build
- Lint test of the story: a scan of `sim/` that fails on forbidden identifiers (random, clock, float division on signed values; manifest rule of ADR-0001 and ADR-0002)

**Edge cases to cover**:
- negative numbers in floor division and modulo (rounding toward minus infinity)
- the last valid tile and the first invalid position
- seed 0 and a very large seed
- a deliberately forbidden identifier planted in a temporary file must make the lint test fail

**Estimated test count**: ~10 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_helpers_test.gd` and `tests/unit/simulation_core/simulation_core_dependency_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: none (first story of the epic)
- Unlocks: `production/epics/simulation-core/story-003-state-hash-and-world-hash.md`, `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`
