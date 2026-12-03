# Story 012: Tick cost and hash export profiling at 1,000 villagers

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-012`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0017: Performance envelope
**ADR Decision Summary**: Budgets are per rendered frame at 60 fps checked on the Recommended tier (tick p99 4 ms); each hot path gets a profiling story that records mean and p99 and the machine in production/qa/evidence/.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: Measure in a release-like headless run; record the machine description.

**Control Manifest Rules (Foundation layer)**:
- Required: Run /perf-profile for the hot path and record mean, p99, machine and build in production/qa/evidence/.
- Forbidden: Never accept a failed budget silently: open a performance bug and an ADR amendment.
- Guardrail: Tick p99 at most 4 ms with 1,000 villagers on the Recommended tier.

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 21**: GIVEN a game with the Milestone 1 content, and 1,000 villagers, WHEN 1,000 ticks are timed headless, THEN the 99th-percentile cost of one tick is at most 4 ms (provisional ceiling, so that a 3x game keeps about 12 ms of each 60 fps frame free, checked on the Recommended tier of ADR-0017 Hardware Tiers; the owner laptop is only a stress check below Minimum) and the mean and p99 are written to the profiling report; the ceiling is revisited with `/perf-profile` once real numbers exist.
- [ ] **AC-ADR (hash export cost)**: GIVEN a state of 1,000 villagers, WHEN `export_state()` and the state hash are timed, THEN mean and p99 are recorded next to the 50 ms p99 row of ADR-0017 and the result settles the open save-hash risk (a miss opens a performance bug and an ADR amendment). Source: the `Save snapshot (export + hash)` row (50 ms p99) of ADR-0017, ADR-0006 Performance Implications and TR-save-load-012, not the GDD table.

---

## Implementation Notes

*Derived from ADR-0017 and the control manifest:*

Time 1,000 ticks headless with 1,000 villagers and the Milestone 1 content: the 99th-percentile tick cost must be at most 4 ms, checked on the Recommended tier. Record the machine description, build and RAM speed; results from the owner laptop (below Minimum, stress check) and from the owner desktop may be added as extra reference rows but do not replace the Recommended-tier check. Also time one `export_state()` plus state hash on a 1,000-villager state to settle the open save-hash risk. Per ADR-0016 Decision 9 profiling tests record mean and p99 and stay advisory until the first profile on the Recommended tier exists; if a budget fails, open a performance bug and an ADR amendment instead of raising the budget.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- ADR-0015 route-search throughput profile: Pathfinding epic

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- tests/integration/simulation_core/simulation_core_tick_profile_test.gd
- production/qa/evidence/

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration
**Required evidence**: profiling file in `production/qa/evidence/` with mean, p99, machine and build, and the test `tests/integration/simulation_core/simulation_core_tick_profile_test.gd`, which records the numbers (advisory per ADR-0016 Decision 9 until the first Recommended-tier profile exists; once it exists, the 4 ms p99 gate applies on the Recommended tier only, never on the below-Minimum owner laptop).
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-003-state-hash-and-world-hash.md`
- Depends on: `production/epics/simulation-core/story-005-state-export-and-import.md`
- Depends on: `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`
- Unlocks: none (leaf story)
