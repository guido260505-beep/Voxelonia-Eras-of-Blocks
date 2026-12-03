# Story 013: Content queries cost at most 5 percent of the tick

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-012`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0017: Performance envelope ; also ADR-0016: Test strategy and fixtures ; also ADR-0006: State hash and hash32
**ADR Decision Summary**: Budgets are per rendered frame at 60 fps checked on the Recommended tier (tick p99 4 ms); each hot path gets a profiling story that records mean and p99 and the machine in `production/qa/evidence/`. ADR-0016: Small fixture content databases live in `tests/fixtures/` and are loaded through `Content.load_from` (the same validation); each GDD acceptance criterion maps to a test or an evidence file; tests do not depend on real time, files outside a `user://` temp folder or unfixed seeds; profiling tests are advisory until the first Recommended-tier profile exists. ADR-0006: `content_version` is FNV-1a 64-bit over the canonical, ordered, JSON-normalised content tables of ADR-0007, computed at load; the integer writer is the one used by the state hash (each integer as 8 bytes little-endian, strings as UTF-8 preceded by an 8-byte length).
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: Measure in a release-like headless run and record the machine description.

**Control Manifest Rules (content data and tests)**:
- Required: Run `/perf-profile` for each hot path and record mean, p99, machine and build in `production/qa/evidence/`.
- Forbidden: Never accept a failed budget silently: open a performance bug and an ADR amendment.
- Guardrail: Tick p99 4 ms (provisional ceiling); the content queries are at most 5% of it. Memory, triangle and draw-call ceilings are not set until the first profile.

---

## Acceptance Criteria

*From GDD `design/gdd/content-database.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 22**: GIVEN the Milestone 1 content and 1,000 villagers (the same run as Simulation Core's AC 21), WHEN 1,000 ticks are timed headless on the Recommended tier of ADR-0017 Hardware Tiers (i5-11400 or Ryzen 5 5600, RTX 3060 or RX 6600 XT, 16 GB, 60 fps) and, as a second check, the Minimum tier (i5-7500 or Ryzen 5 1600, GTX 970 or RX 470, 8 GB, 30 fps); the owner laptop (i5-1235U, integrated UHD) is only a stress check below Minimum and is unsupported (ADR-0017; `design/art/art-bible.md`, "Reference hardware"), THEN the Content Database queries (including the land table reads that Terrain's functions make) take at most 5% of the 99th-percentile tick cost of that run, and the figure is written to the profiling report. The 5% is relative, so it holds whatever the absolute ceiling is; the absolute figure (previously 0.2 ms of a 4 ms ceiling) is provisional until the profiling runs on the ADR-0017 tiers exist, and is revisited with `/perf-profile`.
- [ ] **AC-ADR (load and hash time)**: GIVEN the Milestone 1 data files, WHEN `Content.load_from` runs (read, validation and the content version), THEN the load time is recorded in milliseconds in the profiling report next to the ADR-0006 Performance Implications expectation that hashing the content tables at startup takes milliseconds; a figure well above that is reported as a finding, not accepted silently. *(Source: ADR-0006 Performance Implications, not a GDD criterion.)*

---

## Implementation Notes

*Derived from ADR-0017, the GDD Core Rules and the control manifest:*

Time the Milestone 1 run of 1,000 villagers for 1,000 ticks headless (the same run as Simulation Core's AC 21) with the content queries counted separately, including the land table reads that Terrain's functions make, and record in a profiling report that the content queries take at most 5 percent of the 99th-percentile tick cost. Run on the Recommended tier of ADR-0017 (i5-11400 or Ryzen 5 5600, RTX 3060 or RX 6600 XT, 16 GB, 60 fps) and, as a second check, the Minimum tier (i5-7500 or Ryzen 5 1600, GTX 970 or RX 470, 8 GB, 30 fps); the owner laptop (i5-1235U, integrated UHD) is only a stress check below Minimum and unsupported (ADR-0017). The 5 percent is relative, so it holds whatever the absolute ceiling is; the absolute figure (earlier 0.2 ms of 4 ms) is provisional until the first Recommended-tier profile exists. AC 22 is a review criterion (type R): write the profiling file in `production/qa/evidence/` with mean, p99, machine description and build, and the test that records the numbers is advisory under ADR-0016 Decision 9. When Simulation Core story 012 runs the same 1,000-villager scenario, share its harness instead of building another.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- The tick cost ceiling itself: Simulation Core story 012
- Fixing a slow query: open a performance bug and an ADR amendment if the 5 percent is missed

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- tests/integration/content_database/content_database_profile_test.gd
- production/qa/evidence/content-database-profile.md

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration (performance)
**Required evidence**: profiling file `production/qa/evidence/content-database-profile.md` with the content share of the p99 tick, machine and build, and the test `tests/integration/content_database/content_database_profile_test.gd` which records the numbers (advisory per ADR-0016 Decision 9 until the first Recommended-tier profile sets the ceilings)
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-003-query-api-and-immutability.md`
- Depends on: `production/epics/content-database/story-005-milestone-1-data-file.md`
- Depends on: `production/epics/content-database/story-007-land-and-map-tables-and-queries.md`
- Depends on: `production/epics/content-database/story-010-world-checks-and-additions.md`
- Depends on: `production/epics/content-database/story-011-content-version.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-012-tick-cost-profiling.md` (the 1,000-villager run and its harness)
- Unlocks: none (leaf story)
