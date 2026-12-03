# Epic: Content Database

> **Layer**: Foundation
> **GDD**: design/gdd/content-database.md
> **Architecture Module**: content (`src/sim/content/`, data in `data/content/`)
> **Status**: Ready
> **Stories**: 13 stories, see the Stories table

## Overview

Content Database holds the game numbers and definitions as immutable data (resources, nodes, buildings, eras, villager tuning, land and generation data), loaded once and validated atomically. No other system hardcodes a number. This epic builds the loader, the validation rules, the query API and `content_version`.

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0007 | Content data format, loader and validation V1 to V13, W1 to W17 | LOW |
| ADR-0006 | `content_version` is FNV-1a 64 over the canonical ordered content tables, computed at load (Decision 4); it is not part of the state hash | MEDIUM |
| ADR-0012 | Save compatibility uses `content_version` and `has_id` | MEDIUM |
| ADR-0017 | Content query cost is at most 5% of the tick p99 (story 013) | MEDIUM |
| ADR-0016 | Fixture databases injected for tests | MEDIUM |

All listed ADRs are Accepted.

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-content-database-001 | A single Content Database shall supply the twelve definition tables covering resources, nodes, buildings, eras, villager tuning, start setup, terrain types, biomes, altitude bands, climate bands, terrain rules and map generation parameters. | ADR-0007 ✅ |
| TR-content-database-002 | Content references in state shall use stable table-scoped ids matching `[a-z][a-z0-9_]*`; GAP: text versus numeric in-memory representation awaits an ADR. | ADR-0007 ✅ |
| TR-content-database-003 | Simulation-facing content shall contain integer quantities with declared units and range checks, allowing negative modifier points only where specified. | ADR-0007 ✅ |
| TR-content-database-004 | Loaded tables shall be immutable and queried in declaration order through entry, table, tuning, era, unlock, `has_id(table, id)` and `content_version` queries. | ADR-0007 ✅ |
| TR-content-database-005 | Loading shall validate the whole database atomically and reject duplicate ids, missing or unknown fields, wrong types, invalid ranges and broken references with table, entry and problem diagnostics. | ADR-0007 ✅ |
| TR-content-database-006 | Era validation shall distinguish absent or null `requirements` from an invalid all-zero record, prohibit last-era requirements and reject requirements referring to later-unlocked buildings. | ADR-0007 (era rules not enumerated) ⚠️ Partial |
| TR-content-database-007 | The database shall load once at application start and be supplied to new simulations so tests can inject small fixture databases through the same validation path. | ADR-0007,ADR-0016 ✅ |
| TR-content-database-008 | A deterministic `content_version` shall include ordered land and generation data and be available to Save/Load with id-existence queries; GAP: its computation algorithm awaits an ADR. | ADR-0006,ADR-0007 ✅ |
| TR-content-database-009 | The database shall provide content compatibility data without owning the separately code-maintained generator version or calling terrain and world generation systems to perform its validations. | ADR-0007,ADR-0012 ✅ |
| TR-content-database-010 | Land and map loading shall implement owner checks `V1`–`V12`, adopted `V13` and `W1`–`W17`, retaining the documented qualifications around computed `W1` and the nine database additions. | ADR-0007 ✅ |
| TR-content-database-011 | Definition schemas shall include `store_capacity`, `unlock_era_id`, building footprints, node roles and node minimums; GAP: exact on-disk serialization and content-file path await the data-format ADR. | ADR-0007 ✅ |
| TR-content-database-012 | Automated checks shall validate the complete Milestone 1 fixture and query immutability, while tuning changes remain data changes checked against owner constraints. | ADR-0016 ✅ |

Requirements covered by Accepted ADRs: 11 / 12. Partial rows are listed above; they are not gaps, but their story must settle what the ADRs leave open.

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | The loader: Loaded and Rejected states, file errors, load once | Logic | Ready | ADR-0007, ADR-0016 |
| 002 | Table schemas, id format, ranges and references | Logic | Ready | ADR-0007 |
| 003 | The query API: declaration order, id guard, immutability | Logic | Ready | ADR-0007 |
| 004 | Era requirements: the rule, no-requirement eras and the last era | Logic | Ready | ADR-0007 |
| 005 | The Milestone 1 data files and the link to a new game | Integration | Ready | ADR-0007, ADR-0016 |
| 006 | Derived figures: speed in tiles per second, seconds from ticks, totals to leave the Stone Age | Logic | Ready | ADR-0007, ADR-0016 |
| 007 | Land and map tables: owner values and table queries | Logic | Ready | ADR-0007 |
| 008 | Terrain load checks V1 to V13 | Logic | Ready | ADR-0007 |
| 009 | Computed W1: minimum node counts recomputed from the data | Logic | Ready | ADR-0007, ADR-0016 |
| 010 | World load checks W2 to W17, additions (a) to (m) and the defect fixtures | Logic | Ready | ADR-0007 |
| 011 | The content version: deterministic, covers every table, no generator version | Logic | Ready | ADR-0006, ADR-0007 |
| 012 | Save compatibility: same version, changed content, missing id | Logic | Ready | ADR-0007, ADR-0012 |
| 013 | Content queries cost at most 5 percent of the tick | Integration | Ready | ADR-0006, ADR-0016, ADR-0017 |

All 33 acceptance criteria of the GDD are covered, each in exactly one story.

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/content-database.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/` (a lead sign-off too for Visual/Feel)
