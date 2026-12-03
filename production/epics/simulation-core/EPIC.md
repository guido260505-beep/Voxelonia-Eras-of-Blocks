# Epic: Simulation Core

> **Layer**: Foundation
> **GDD**: design/gdd/simulation-core.md
> **Architecture Module**: sim_core (`src/sim/core/`)
> **Status**: Ready
> **Stories**: 12 stories, see the Stories table

## Overview

Simulation Core is the deterministic engine that advances the game world in fixed 10 Hz steps. It owns the whole plain-data state and changes it only through timestamped commands, so the same seed and commands always give the same game. Saving, automated tests, rival AI and later co-op rely on it. This epic builds the state tables, the tick loop and slot order, the command queue, the frame event buffer, the state hash and the seeded generator.

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0001 | Simulation and presentation are split; the simulation reads no scene nodes | HIGH |
| ADR-0002 | Determinism rules: integers, one saved mulberry32, id-ordered iteration | HIGH |
| ADR-0003 | Plain-data record layout for the whole state; export order | HIGH |
| ADR-0004 | Fixed tick scheduler and central slot order, game start order | LOW |
| ADR-0005 | Command queue and per-frame event buffer | LOW |
| ADR-0006 | State hash and hash32 (golden hashes depend on it) | MEDIUM |
| ADR-0012 | Load path: staged validation refuses damaged saves (story 010) | MEDIUM |
| ADR-0016 | Test strategy and fixtures (headless, hash comparison) | MEDIUM |
| ADR-0017 | Performance envelope: 4 ms p99 tick, hardware tiers | MEDIUM |

All listed ADRs are Accepted.

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-simulation-core-001 | Simulation Core shall own the complete plain-data state, including seed, tick, generator state, next entity id, factions, villagers (with their movement records), nodes, buildings, the command queue, the pending route-search records and the occupancy version, while other systems own logic over slices of that state. | ADR-0001 ✅ |
| TR-simulation-core-002 | The simulation shall use fixed 10 Hz ticks with increment, due-command application in issue order, then the centrally declared system order, independently of presentation speed. | ADR-0004 ✅ |
| TR-simulation-core-003 | External changes shall enter as `{tick, faction, type, payload}` commands with read-only submit pre-checks and apply-time validation, including ownership checks and acceptance while paused. | ADR-0005 ✅ |
| TR-simulation-core-004 | State calculations shall use integers, 256 sub-tile units per tile, ascending entity ids and one saved seeded `mulberry32` generator with explicit 32-bit masking in GDScript. | ADR-0002 ✅ |
| TR-simulation-core-005 | Simulation logic and read-only queries shall avoid scene nodes, engine physics, real clocks, unordered iteration and random draws from queries. | ADR-0001,ADR-0002 ✅ |
| TR-simulation-core-006 | The state shall support exact serialization and a full hash plus a `world hash` excluding tick and queue; GAP: the at-least-64-bit hash algorithm awaits an ADR. | ADR-0006 ✅ |
| TR-simulation-core-007 | The core shall derive `prev_pos` by copying `curr_pos` before movement and initialize both equally after creation or load, excluding `prev_pos` from saves and hashes. | ADR-0003, ADR-0010 (prev_pos copy not decided by an Accepted ADR) ⚠️ Partial |
| TR-simulation-core-008 | `clear_events` shall clear a read-only per-frame event buffer once before scheduled ticks, with tick-stamped events appended across all ticks and excluded from saves and hashes. | ADR-0005,ADR-0008 ✅ |
| TR-simulation-core-009 | Creation and loading shall synchronously call `build_map(seed)` outside ticks and keep immutable map arrays outside saves and hashes, creating state nodes from `initial_nodes` only for a new game. | ADR-0004 (game start and replacement order),ADR-0012 ✅ |
| TR-simulation-core-010 | Movement shall derive each step through `move_cost_pct_from` and `effective_speed`, use cost 100 without a next tile and introduce no stored speed-cost field. | ADR-0015 (`move_cost_pct_from` only; `effective_speed` and the cost-100 rule are in no ADR) ⚠️ Partial |
| TR-simulation-core-011 | Entity lifecycle handling shall defer new-entity updates until the following tick and removals until tick end while never reusing entity ids. | ADR-0003 ✅ |
| TR-simulation-core-012 | Headless tests shall compare hashes across batching and replay, and profiling shall record mean and p99 tick cost for 1,000 villagers against the provisional 4 ms ceiling, checked on the Recommended tier of ADR-0017 (the owner laptop is a stress check). | ADR-0016,ADR-0017,ADR-0003 ✅ |
| TR-simulation-core-013 | The export and hash order shall place `occupancy_version` right after `next_id` in the scalar header and the pending search records, ascending by villager id, after the villager table and before the command queue; the search heap and scratch arrays shall never be saved or hashed. | ADR-0003,ADR-0006 ✅ |
| TR-simulation-core-014 | At tick end, removing a resource node or a building shall raise `occupancy_version` by 1 per removal, and a tick that removes nothing that changes occupancy shall leave it unchanged; the value is part of the state hash. | ADR-0003,ADR-0006 ✅ |

Requirements covered by Accepted ADRs: 12 / 14. Partial rows are listed above; they are not gaps, but their story must settle what the ADRs leave open.

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | State records and entity lifecycle | Logic | Ready | ADR-0003 |
| 002 | Deterministic helpers: mulberry32, tile, position and time formulas | Logic | Ready | ADR-0002 |
| 003 | State hash, world hash and occupancy version in the hash | Logic | Ready | ADR-0006 |
| 004 | Previous position and drawing interpolation formula | Logic | Ready | ADR-0003 |
| 005 | State export, import and per-tile map separation | Logic | Ready | ADR-0003 |
| 006 | Tick scheduler, slot order and game lifecycle | Logic | Ready | ADR-0004 |
| 007 | Command queue, submit pre-check, rejection and the event buffer | Logic | Ready | ADR-0005 |
| 008 | Faction ownership checks and player/rival parity | Logic | Ready | ADR-0005 |
| 009 | Frame event buffer lifecycle and schema enforcement | Logic | Ready | ADR-0005 |
| 010 | Import validation: unknown version, bad ids and damaged values | Logic | Ready | ADR-0012 |
| 011 | Replay determinism test suite | Integration | Ready | ADR-0016 |
| 012 | Tick cost and hash export profiling at 1,000 villagers | Integration | Ready | ADR-0017 |

Acceptance criteria not covered here, with their owner: AC 19 (Time Controls epic); AC 26, 34, 36, 39 (Pathfinding & Movement); AC 37 (World & Map Generation and Save/Load); AC 38 (Pathfinding & Movement with Terrain); AC 40 (Save/Load).

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/simulation-core.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/` (a lead sign-off too for Visual/Feel)
