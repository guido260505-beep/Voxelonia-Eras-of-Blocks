# Cross-GDD Review Report

Date: 2026-12-02
GDDs Reviewed: 20 of 20 present
Not read: none
Focus: full (consistency and design theory both ran)
Systems Covered: Simulation Core, Content Database, Voxel Rendering & Models, Resources & Goods, Terrain Biomes & Modifiers, World & Map Generation, Pathfinding & Movement, Camera & Input, Time Controls, Save/Load, Selection & Commands, Villager Jobs, Gathering & Carrying, Storage & Stockpiles, Construction, Housing & Population, Workplaces & Assigned Workers, Era Progression, HUD & Era Panel, Selection & Danger Overlays.

Method: both passes were run by Codex (`codex:gpt-6.1-sol:low`) through `tools/delegate.py` (the Gemini quota was out). Raw reports: `production/gemini/runs/xgdd-consistency/review.md` and `production/gemini/runs/xgdd-design/review.md` (they hold the full quotes, the 20-row dependency table and the 50-row proposed-contract table). Claude checked B-items C7, C8, C9, C11 and D2 by grep against the documents: all confirmed. The reviewer could not run Python (`py` has no interpreter), so it re-ran its checks with PowerShell and Node. The entity registry was loaded and used as baseline. Pillars were read from `game-concept.md`.

Verdict: **FAIL** (blocking items must be resolved before architecture begins)

---

## Consistency Issues

### Blocking
| ID | Issue | GDDs | Recommended resolution (autonomous pick, to be logged) |
|---|---|---|---|
| C1 | `assign` first leg: synchronous route (Jobs) vs queued route (Workplaces) | villager-jobs, workplaces-workers | Workplaces rule wins (the worker starts where it stands, route queued); Jobs Rule 9 drops `assign` from the synchronous list |
| C2 | Proposed `assigned` job schema: `goal = none` vs `goal` = node tile | villager-jobs, workplaces-workers, save-load | Jobs adopts one per-kind schema: `assigned` keeps the node tile in `goal` in phases 1 and 2; load checks follow |
| C3 | `gather` target must be a node (Jobs) vs a store in phase 4 and a saved `resource` id (Gathering) | villager-jobs, gathering-carrying, save-load | Jobs adopts the `resource` field and the phase 4 store target; Save/Load validates both |
| C4 | `can_place` signature: `(type, tile, rotation)` vs `(f, type, tile, rotation)` | selection-commands, construction, selection-danger-overlays | The four-argument form (Construction) is the contract; Selection and Commands adopts it |
| C5 | Resource minimum W1: computed in World, fixed 9/2/14 in Content Database (AC 3, AC 31) | world-map-generation, content-database | World's computed rule is authoritative; the database fixtures are rewritten to it |
| C6 | Noise cell sizes: "data file" (World) vs fixed in code (Content Database) | world-map-generation, content-database | Fixed algorithm constants in code; World's Source column is corrected |
| C7 | Lower-id arbitration across two slots (gathering, workplaces) | resources-goods, gathering-carrying, workplaces-workers, storage-stockpiles | Scope AC 13 and Storage Rule 8 to "lower id within the slot" |
| C8 | A completed store is active at the moment of completion (Construction) vs end of tick (Storage) | construction, storage-stockpiles, workplaces-workers | Construction wins (at completion, in the construction slot); Storage wording and AC 1 change |
| C9 | Walk-angle fixtures 6.63 and 19.9 rad/s exceed real routed movement (1.6 m/s gives 6.283 and 18.85) | voxel-rendering-models, pathfinding-movement | Renderer fixtures use the actual path displacement (the formula stays) |
| C10 | Accepted climate data can break the snow-free start (`ARCTIC_TEMP`, `SNOW_TEMP` above 1023) | terrain-biomes-modifiers, content-database, world-map-generation | Content Database adds upper bounds (at most 1023) as load checks |
| C11 | Minimap is a declared consumer but has no GDD and no systems-index row | world-map-generation, camera-input, systems-index | Add Minimap to the index as a planned later system (Vertical Slice, Not Started) |

### Warnings
- W-C1: 20 one-directional dependency or interaction rows (table in the raw report).
- W-C2: Simulation Core has no Cross-References table (bullets only).
- W-C3: several cross-reference notes describe old sibling revisions (palette base 0 to 15, "not yet designed", old seeded generator row).
- W-C4: Stone Age balance totals omit the Stockpile (420 wood, 120 stone, 400 food gross; 10 trees; margin 30/6/42).
- W-C5: performance budgets (4 ms tick, 5 ms search) are not yet one shared envelope.
- W-C6: Content Database "the save loads with a warning" needs the state-validity qualification.
- W-C7: "shorter steps" in Terrain are not supplied by the renderer (cadence only).
- W-C8: dependencies on future indexed systems (Menus and Settings, Combat, Accessibility, Audio, Production, Trade, Co-op) cannot be checked yet.

---

## Game Design Issues

### Blocking
| ID | Issue | Recommended resolution |
|---|---|---|
| D1 | Full-store deposit: Storage's partial deposit (`put_down = min(load, free)`, ends `no store`) is not adopted by Resources (whole load, no capacity limit), Gathering (phase 4 ends `target gone`) or Villager Jobs; `store_capacity` is missing from the Content Database schema | One deposit result and its caller branches, adopted together in Resources, Gathering, Villager Jobs, Workplaces and Content Database (`store_capacity` field) |
| D2 | A legal layout (twelve 2x2 Stockpiles) can wall off the Chief's Hut ring; there is no cancel or demolish, so births stop for ever and the population 15 threshold is unreachable | Construction refuses a placement that would leave the ring with no free tile reachable from outside (new check 4(h)); Housing AC 5 and Open Questions are updated |
| D3 | Save/load schema of a valid carrying job (same as C2 and C3) | Resolved by C2 and C3 |

### Warnings
- W-D1: the exit budget omits the Stockpile, and "births, not gathering, set the pace" ignores travel time (same data as W-C4).
- W-D2: storage saturation releases camp worker places and idle carriers are not restarted; consider keeping the assignment while storage-blocked, and playtest.
- W-D3: an unreachable nearest store ends the job although another store is reachable; prefer a reachable-store fallback.
- W-D4: the visible work (swing, shrinking nodes) has no adopted rendering contract.

---

## Cross-System Scenario Issues
Scenarios walked: 5 (complete a building, assign workers and reach the era threshold; carry goods, pause, save and load; node depletion with a full store; birth beat without housing or place; command while changing speed).

#### Blockers
- Scenario 2 (save and load a carrying job): C2 and C3.
- Scenario 3 (depletion, full store): D1.
- Scenario 4 (birth without a free place): D2.

#### Warnings
- Scenario 3: W-D2 and W-D3.

#### Info
- Scenarios 1 and 5 pass. One progression spine (the Stone exit), about three routine decision streams (below the four-system limit), no dominant strategy, no infinite source in the economy table.

---

## GDDs Flagged for Revision
| GDD | Reason | Type | Priority |
|---|---|---|---|
| villager-jobs.md | C1, C2, C3, D1 | Consistency | Blocking |
| workplaces-workers.md | C1, C2, C7, C8, D1 | Consistency | Blocking |
| gathering-carrying.md | C3, C7, D1 | Consistency | Blocking |
| storage-stockpiles.md | C7, C8, D1 | Consistency | Blocking |
| resources-goods.md | C7, D1 | Consistency | Blocking |
| construction.md | C4, C8, D2 | Consistency | Blocking |
| housing-population.md | D2 | Design | Blocking |
| selection-commands.md | C4 | Consistency | Blocking |
| content-database.md | C5, C6, C10, D1 | Consistency | Blocking |
| world-map-generation.md | C5, C6, C10, C11 | Consistency | Blocking |
| terrain-biomes-modifiers.md | C10 | Consistency | Blocking |
| voxel-rendering-models.md | C9 | Consistency | Blocking |
| save-load.md | C2, C3 | Consistency | Blocking |
| systems-index.md | C11 | Consistency | Blocking |

---

## Verdict: FAIL

### Required actions before re-running
Apply the resolutions above through one coordinated "contract alignment" pass over these documents, grouped by theme and not by file, then re-run `/review-all-gdds since-last-review`. The three themes:
1. The job record schema (C1, C2, C3, D3).
2. Goods, storage and capacity (C7, C8, D1, W-C4).
3. The independent fixes (C4, C5, C6, C9, C10, C11, D2).

---

## Resolution — 2026-12-02 (same day)

Three fixing runs (Codex low, `production/gemini/runs/align-1-jobs`, `align-2-storage`, `align-3-misc`; decisions in `design/gdd/reviews/contract-alignment-2026-12-02.md`) resolved C1 to C11 and D1 to D3. A re-check (`production/gemini/runs/xgdd-recheck/review.md`, Codex low) returned **CONCERNS, 0 blocking, 14 of 14 findings RESOLVED**, with scripted evidence (the twelve-Stockpile layout is refused at the twelfth placement; 80 normal first-Hut placements are accepted; the exit budget 420/120/400 gross and 370/120/350 net; walk angle 6.283 and 18.850 rad/s).
Warnings of the re-check and what was done (Claude, small edits): W1 the `build` phases 0 `to_site` and 1 `building` are now written in Villager Jobs and Save/Load; W2 the stale "proposed" in the Workplaces interaction row is now "adopted"; W3 Construction's dependency table now lists Housing as a shared read-only rule; W4 the birth spot is now the first free ring tile reachable from outside (Housing Rule 4 and the new AC 14); W5 (category counts in the index) could not be reproduced and was not changed.
Open warnings from the first pass stay open as written (W-C1 to W-C8, W-D2 to W-D4). Index: the 13 flagged GDDs are Approved again (20 of 20 approved).
Updated verdict: **CONCERNS** (no blocking issue). `/create-architecture` may begin.
