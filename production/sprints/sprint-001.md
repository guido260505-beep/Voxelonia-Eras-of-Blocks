# Sprint 001 — 2026-12-04 to 2026-12-17

## Sprint Goal

Build the deterministic core of the game (state records, deterministic helpers, state hash) and the first half of the Content Database (loader, schemas and validation), all proven by headless gdUnit4 tests.

## Goal Prerequisites

| Needed to show the goal | Status |
|-------------------------|--------|
| None: the goal has nothing to run or show (logic and tests only; the test framework gdUnit4 already exists in `addons/` and `tests/`) | exists |

## Capacity

- Total days: 10 (two working weeks, 2026-12-04 to 2026-12-17)
- Buffer (20%): 2 days reserved for unplanned work
- Available: 8 days
- Sizes used: S = 0.5 day, M = 1 day, L = 3 days (create-stories sizes). This is the first sprint, so velocity is not measured yet: the estimates are proposals.
- Owner rule: stop all work near 80 percent plan usage and resume later; prefer sequential work.

## Tasks

### Must Have (Critical Path)

| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| SC-1 | State records and entity lifecycle (`production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md`) | Claude + owner | 1 | none | see story file |
| SC-2 | Deterministic helpers (`production/epics/simulation-core/story-002-deterministic-helpers.md`) | Claude + owner | 1 | none | see story file |
| SC-3 | State hash, world hash and occupancy version (`production/epics/simulation-core/story-003-state-hash-and-world-hash.md`) | Claude + owner | 1 | SC-1 | see story file |
| CDB-1 | Content loader: Loaded and Rejected states, file errors, load once (`production/epics/content-database/story-001-loader-states-and-file-errors.md`) | Claude + owner | 1 | none | see story file |

### Should Have

| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| SC-5 | State export and import (`production/epics/simulation-core/story-005-state-export-and-import.md`) | Claude + owner | 1 | SC-1 | see story file |
| CDB-2 | Table schemas, id format, ranges and references (`production/epics/content-database/story-002-schemas-ids-and-validation.md`) | Claude + owner | 3 | CDB-1 | see story file |

### Nice to Have

| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| SC-4 | Previous position and interpolation (`production/epics/simulation-core/story-004-previous-position-and-interpolation.md`) | Claude + owner | 0.5 | SC-1 | see story file |
| SC-6 | Tick scheduler and game lifecycle (`production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`) | Claude + owner | 1 | SC-1 | see story file |
| VR-1 | Palette and shade colours (`production/epics/voxel-rendering-models/story-001-palette-and-shade-colours.md`) | Claude + owner | 0.5 | none | see story file |

Planned total: Must 4 days, plus Should 4 days = 8 days (the whole available capacity); Nice to Have adds 2 days and is taken only if the sprint runs ahead.

## Carryover from Previous Sprint

| Task | Reason | New Estimate |
|------|--------|-------------|
| none (first sprint) | | |

## Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Velocity unknown: S/M/L sizes are untested | High | Medium | Measure real days in this sprint and rescale the next one; keep Nice to Have as the first thing dropped |
| CDB-2 (size L, 3 days) overruns | Medium | Medium | It is Should Have; CDB-1 and the Simulation Core stories do not depend on it |
| Route-search throughput and save hash cost (gate-check CONCERNS) | Low (save hash) / Medium (route search) | Medium | Spiked on 2026-12-03 (`production/qa/evidence/spike-search-and-hash-2026-12-03.md`): save hash 16 ms p99 vs 50 ms, risk retired for now; route search is fine up to about 100 villagers but saturates at 1,000 with trips of 12+ tiles. A decision on the A* heuristic belongs with the Pathfinding epic; repeat both spikes on the desktop |
| No QA plan yet | High | Medium | Run `/qa-plan sprint` before implementation begins |
| Plan usage limit (80 percent) interrupts work | Medium | Low | Work sequentially, finish and push one story at a time (CLAUDE.md step 7), resume later |

## Dependencies on External Factors

- None for the code. The remote benchmark desktop (Tailscale/OpenSSH) is not needed this sprint.

## Definition of Done for this Sprint

- [ ] All Must Have tasks completed
- [ ] All tasks pass acceptance criteria
- [ ] QA plan exists (`production/qa/qa-plan-sprint-001-2026-12-03.md`, from `/qa-plan sprint`)
- [ ] All Logic/Integration stories have passing unit/integration tests
- [ ] Smoke check passed (`/smoke-check sprint`)
- [ ] QA sign-off report: APPROVED or APPROVED WITH CONDITIONS (`/team-qa sprint`)
- [ ] No S1 or S2 bugs in delivered features
- [ ] Design documents updated for any deviations
- [ ] Code reviewed, committed and pushed to `origin/main` after each APPROVED story

> QA plan: `production/qa/qa-plan-sprint-001-2026-12-03.md`

Producer review: PR-SPRINT skipped — Lean mode.
