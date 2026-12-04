# Design change plan — owner gameplay review (2026-12-03)

Source: owner review of the autonomous gameplay choices (decision log entry 2026-12-03,
`production/session-logs/decision-log.md`). Work from this file, not from memory: update the
Status column as each step finishes. Every GDD revision goes through the review loop
(CLAUDE.md, until APPROVED, max 5 rounds) before the next step.

## Owner decisions

| # | Decision | Touches (GDD) | Touches (ADR / stories) |
|---|----------|---------------|-------------------------|
| D1 | Infinite map like Factorio (about 2,000,000 x 2,000,000 tiles), generated in 32 x 32 chunks as explored; replaces fixed 128 x 128 | World & Map Generation, Terrain, Content Database, Simulation Core, Pathfinding, Save/Load, Camera, Voxel Rendering, Villager Jobs | ADR-0003 (state storage), ADR-0006 (state/world hash), ADR-0012 (save format), ADR-0015 (route search), control manifest; stories SC-1, SC-2, SC-3, SC-5, CDB-7, CDB-10, VR-12 |
| D2 | Demolish mode (red), 50 percent refund; Move mode (blue), built buildings move free and instant, workers step out and return | Construction, Resources & Goods, Selection & Commands, Selection & Danger Overlays, HUD, Workplaces | none known |
| D3 | Manual births from the Chief's Hut menu: pay food, wait, born if free housing | Housing & Population, HUD, Content Database | none known |
| D4 | Natural walking: 8 directions plus path smoothing | Pathfinding & Movement, Simulation Core (movement contract), Voxel Rendering (facing) | ADR-0015 |
| D5 | Several fords per river; buildable bridges | World & Map Generation, Construction, Terrain, Content Database | — |
| D6 | World creation: start zone + difficulty presets (Easy plains/near, Intermediate less forest, Expert desert/far, Master mountain/far), mixable; resources follow difficulty | World & Map Generation, Terrain, Content Database, Menus & Settings (new game screen) | — |
| D7 | All numbers stay data; era requirements may later scale with difficulty | Era Progression, Content Database (later design) | — |
| D8 | Camera free movement: already designed, no change | — | — |
| D9 | Only explorers open new chunks: player picks a fog chunk next to the explored area, one chunk at a time per explorer, max explorers per era, cost food (water later; vehicles + fuel for far land in later eras); ordinary villagers stop at the fog | World & Map Generation (Core Rule 18, re-review), Simulation Core, new GDD Exploration, Content Database, Era Progression | ADR-0003, 0004 (step 4b) |
| D10 | Units walk naturally at any angle (8-neighbour route straightened into straight segments, integer only) | Pathfinding & Movement, Simulation Core | ADR-0015 (step 4b) |
| D11 | Idle villagers (no job, not assigned) walk back near their home settlement and wander or stand there with pauses; from a later era the player can found secondary settlements (outposts with their own houses) where villagers are assigned and return when idle | Villager Jobs (idle behaviour, step 5), Housing & Population, Era Progression, new system Settlements (later era) | — |

## Claude defaults (autonomous, logged; owner may veto)

- Demolishing an unfinished site refunds 50 percent of what was paid (same rule as a finished building).
- The Chief's Hut can be moved but not demolished (births and eras depend on it).
- On an infinite map, start-zone selection searches outward from the origin for a spawn that matches the chosen zone.

## Order

| Step | Work | Status |
|------|------|--------|
| 0 | Owner scope answer: does Milestone 1 ship the infinite world, or a chunked design with a bounded tested radius? | done 2026-12-03: infinite chunked world from M1, but performance and save tests in M1 cover a bounded radius around the start (about 1,000 tiles); far-distance hardening later |
| 1 | Revise World & Map Generation (chunk-local generation as pure function of seed + chunk coords; rivers with fords; presets; bridges hook) + review loop | done 2026-12-03: GDD rewritten (infinite chunked world, two-layer terrain with ~100 m mountains, cliffs and passes, edit overlay for earthworks/tunnels); APPROVED in review round 6 by Sonnet and external (codex) reviewers; advisories applied |
| 2 | `/propagate-design-change design/gdd/world-map-generation.md` -> ADR-0003, 0006, 0012, 0015 | done 2026-12-03: impact report docs/architecture/change-impact-2026-12-03-world-map-generation.md; 9 ADRs Needs Review (0003, 0004, 0006, 0007, 0010, 0012, 0015, 0016, 0017), 0002 and 0011 still valid; traceability Superseded Requirements filled; ADR rewrites moved to step 4b (owner) |
| 3 | Simulation Core + Pathfinding (8 directions, hierarchical search, redo spike) + review loops. Simulation Core revised and World & Map Generation re-reviewed for D9: both APPROVED 2026-12-04 (6 rounds, owner approved the extra round 6; runs `production/gemini/runs/sc-review-r1` to `r6`). Pathfinding & Movement (D4, D10) still to do in this step | in progress |
| 4 | Save/Load + Terrain + Content Database + Resources & Goods (goods created by chunk generation in play: conservation formula and tests, added 2026-12-04) + review loops | pending |
| 4b | Rewrite the 9 stale ADRs from the impact report after steps 3 and 4 (owner rule: update in place when coherent, else new ADR and mark old Superseded; an edited ADR goes back to Proposed and through `/architecture-decision accept`); then `/propagate-design-change` again for the GDDs of steps 3 and 4 | pending |
| 5 | Construction (demolish/move, bridges), Housing (manual births), Camera, Voxel Rendering, Villager Jobs, HUD, Selection + review loops | pending |
| 6 | `/architecture-review`; update stories; `/sprint-plan update` | pending |

## Sprint 001 effect

Map-dependent: SC-1 (ADR-0003), SC-2 (MAP_SIZE), SC-3 (ADR-0006, world hash), SC-5 (ADR-0003, world hash).
Not map-dependent: CDB-1, CDB-2. Sprint 001 needs `/sprint-plan update` before work starts.

## Reference games for villagers and combat (owner, 2026-12-03)

For villagers, unit control, combat and similar systems, look at how Minecraft Legends works (and other
strategy/management games of that kind) before designing or revising: Villager Jobs, Pathfinding &
Movement (group orders, hitboxes), Selection & Commands, and the later Combat and Rival AI GDDs.
Research with sources, then design.
