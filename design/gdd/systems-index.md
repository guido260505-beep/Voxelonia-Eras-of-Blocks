# Systems Index: Voxelonia: Eras of Blocks

> **Status**: Draft
> **Created**: 2026-11-29
> **Last Updated**: 2026-11-30 (Terrain, Biomes & Modifiers added at the owner's request and approved; World & Map Generation revised for mountains and biomes and approved again)
> **Source Concept**: design/gdd/game-concept.md

---

## Overview

Voxelonia is a slow, calm voxel strategy-management game: the player directs villagers by
hand, then hands work to carts, mills and belts across six eras, on a shared map with rival
tribes. Its mechanical scope is a deterministic simulation (a fixed 10 Hz tick with seeded
randomness, integer positions and a command queue) wrapped by a gameplay layer (jobs,
gathering, construction, housing) and an economy layer (physical goods, recipes,
automation). Era progression gates new content, which lives in a data-driven content
database. The pillars shape priority: *direct control, then delegation* and *physical
logistics* put selection, jobs, gathering and goods in the MVP; *a living shared map* puts
the rival AI and combat in the Vertical Slice; *slow progression* keeps automation for the
Alpha. Co-op is a future goal, kept possible by the deterministic simulation and a single
command API shared by the player, the rival AI and, later, other players.

Systems marked "(inferred)" are not named in the concept; they are implied by it.

---

## Systems Enumeration

| # | System Name | Category | Priority | Status | Design Doc | Depends On |
|---|-------------|----------|----------|--------|------------|------------|
| 1 | Simulation Core | Core | MVP | Approved | design/gdd/simulation-core.md | — |
| 2 | World & Map Generation | Core | MVP | Approved | design/gdd/world-map-generation.md | Simulation Core, Content Database, Terrain, Biomes & Modifiers |
| 3 | Pathfinding & Movement (inferred) | Core | MVP | Approved | design/gdd/pathfinding-movement.md | Simulation Core, World & Map Generation, Terrain, Biomes & Modifiers, Villager Jobs (its `jobs` slot runs the sliced search service) |
| 4 | Camera & Input | Core | MVP | Approved | design/gdd/camera-input.md | Voxel Rendering & Models |
| 5 | Voxel Rendering & Models (inferred) | Core | MVP | Approved | design/gdd/voxel-rendering-models.md | Simulation Core, Content Database, Resources & Goods, World & Map Generation, Terrain, Biomes & Modifiers |
| 6 | Time Controls | Core | MVP | Approved | design/gdd/time-controls.md | Simulation Core |
| 7 | Selection & Commands | Gameplay | MVP | Approved | design/gdd/selection-commands.md | Simulation Core, Camera & Input |
| 8 | Villager Jobs | Gameplay | MVP | Approved | design/gdd/villager-jobs.md | Pathfinding & Movement, Selection & Commands, Resources & Goods, Content Database |
| 9 | Gathering & Carrying | Gameplay | MVP | Approved | design/gdd/gathering-carrying.md | World & Map Generation, Terrain, Biomes & Modifiers, Villager Jobs, Resources & Goods, Content Database |
| 10 | Construction | Gameplay | MVP | Approved | design/gdd/construction.md | Villager Jobs, Storage & Stockpiles, Resources & Goods, World & Map Generation, Terrain, Biomes & Modifiers, Content Database |
| 11 | Storage & Stockpiles | Gameplay | MVP | Approved | design/gdd/storage-stockpiles.md | Resources & Goods, Content Database |
| 12 | Housing & Population Growth | Gameplay | MVP | Approved | design/gdd/housing-population.md | Construction, Storage & Stockpiles, Resources & Goods, Content Database |
| 13 | Workplaces & Assigned Workers | Gameplay | MVP | Approved | design/gdd/workplaces-workers.md | Villager Jobs, Construction, Resources & Goods, Content Database |
| 14 | Resources & Goods (inferred) | Economy | MVP | Approved | design/gdd/resources-goods.md | Simulation Core, Content Database |
| 15 | Production & Recipes | Economy | Vertical Slice | Not Started | — | Workplaces & Assigned Workers, Resources & Goods, Content Database |
| 16 | Transport & Automation | Economy | Alpha | Not Started | — | Pathfinding & Movement, Resources & Goods, Production & Recipes |
| 17 | Era Progression | Progression | MVP | Approved | design/gdd/era-progression.md | Construction, Resources & Goods, Content Database |
| 18 | Content Database (inferred) | Progression | MVP | Approved | design/gdd/content-database.md | — |
| 19 | Rival Village AI | Gameplay | Vertical Slice | Not Started | — | Simulation Core, Selection & Commands, Era Progression |
| 20 | Combat | Gameplay | Vertical Slice | Not Started | — | Villager Jobs, Rival Village AI, Terrain, Biomes & Modifiers |
| 21 | Trade, Expeditions & Diplomacy | Gameplay | Alpha | Not Started | — | Resources & Goods, Rival Village AI |
| 22 | Save/Load | Persistence | MVP | Approved | design/gdd/save-load.md | Simulation Core, Content Database |
| 23 | HUD & Era Panel | UI | MVP | Approved | design/gdd/hud-era-panel.md | Housing & Population Growth, Resources & Goods, Era Progression, Content Database |
| 24 | Selection & Danger Overlays (inferred) | UI | MVP | Approved | design/gdd/selection-danger-overlays.md | Voxel Rendering & Models, Selection & Commands |
| 25 | Menus & Settings (inferred) | UI | Vertical Slice | Not Started | — | Save/Load |
| 26 | Audio (inferred) | Audio | Alpha | Not Started | — | — |
| 27 | Tutorial & Onboarding (inferred) | Meta | Vertical Slice | Not Started | — | Selection & Commands, HUD & Era Panel |
| 28 | Accessibility (inferred) | Meta | Alpha | Not Started | — | Voxel Rendering & Models, HUD & Era Panel, Selection & Danger Overlays |
| 29 | Co-op Networking | Core | Full Vision | Not Started | — | Simulation Core, Selection & Commands, Content Database |
| 30 | Terrain, Biomes & Modifiers | Core | MVP | Approved | design/gdd/terrain-biomes-modifiers.md | Simulation Core, Content Database |
| 31 | Minimap | UI | Vertical Slice | Not Started | — | Camera & Input, World & Map Generation |

---

## Categories

| Category | Description | Systems |
|----------|-------------|---------|
| **Core** | Foundation systems everything depends on | Simulation Core, Terrain, Biomes & Modifiers, World & Map Generation, Pathfinding & Movement, Camera & Input, Voxel Rendering & Models, Time Controls, Co-op Networking |
| **Gameplay** | The systems that make the game fun | Selection & Commands, Villager Jobs, Gathering & Carrying, Construction, Storage & Stockpiles, Housing & Population Growth, Workplaces & Assigned Workers, Rival Village AI, Combat, Trade/Expeditions/Diplomacy |
| **Progression** | How the player grows over time | Era Progression, Content Database |
| **Economy** | Resource creation and consumption | Resources & Goods, Production & Recipes, Transport & Automation |
| **Persistence** | Save state and continuity | Save/Load |
| **UI** | Player-facing information displays | HUD & Era Panel, Selection & Danger Overlays, Menus & Settings, Minimap |
| **Audio** | Sound and music systems | Audio |
| **Meta** | Systems outside the core game loop | Tutorial & Onboarding, Accessibility |

---

## Priority Tiers

| Tier | Definition | Target Milestone | Design Urgency |
|------|------------|------------------|----------------|
| **MVP** | Required for the core loop to function. Without these, you can't test "is this fun?" | First playable (M1: Stone Age village in Godot) | Design FIRST |
| **Vertical Slice** | Required for one complete, polished area. Demonstrates the full experience. | M2-M3 (rival village, Bronze Age) | Design SECOND |
| **Alpha** | All features present in rough form. Complete mechanical scope, placeholder content OK. | M4-M6 | Design THIRD |
| **Full Vision** | Polish, edge cases, nice-to-haves, and content-complete features. | M7 and later | Design as needed |

---

## Dependency Map

### Foundation Layer (no dependencies)

1. Simulation Core: every other system reads or changes simulation state.
2. Content Database: costs, rates, eras and buildings live here as data, so no system hardcodes numbers.
3. Voxel Rendering & Models: the engine-side drawing of every model; nothing in the simulation depends on it, but it reads Simulation Core, Content Database, (for goods) Resources & Goods and (for the ground height under models) World & Map Generation, and (for the ground colours) Terrain, Biomes & Modifiers.

### Core Layer (depends on foundation)

1. Terrain, Biomes & Modifiers: depends on Simulation Core, Content Database (the terrain types, the biome rules and their modifiers; read by World & Map Generation, Pathfinding & Movement, Gathering & Carrying, Construction and, later, Combat)
2. World & Map Generation: depends on Simulation Core, Content Database, Terrain, Biomes & Modifiers
3. Pathfinding & Movement: depends on Simulation Core, World & Map Generation, Terrain, Biomes & Modifiers, Villager Jobs (mutual: the `jobs` slot runs its sliced search service)
4. Camera & Input: depends on Voxel Rendering & Models
5. Time Controls: depends on Simulation Core
6. Resources & Goods: depends on Simulation Core, Content Database
7. Save/Load: depends on Simulation Core, Content Database

### Feature Layer (depends on core)

1. Selection & Commands: depends on Simulation Core, Camera & Input
2. Villager Jobs: depends on Pathfinding & Movement, Selection & Commands, Resources & Goods, Content Database
3. Gathering & Carrying: depends on World & Map Generation, Villager Jobs, Resources & Goods, Content Database
4. Storage & Stockpiles: depends on Resources & Goods, Content Database
5. Construction: depends on Villager Jobs, Storage & Stockpiles, Resources & Goods, World & Map Generation, Terrain, Biomes & Modifiers, Content Database
6. Housing & Population Growth: depends on Construction, Storage & Stockpiles, Resources & Goods, Content Database
7. Workplaces & Assigned Workers: depends on Villager Jobs, Construction, Resources & Goods, Content Database
8. Era Progression: depends on Construction, Resources & Goods, Content Database
9. Production & Recipes: depends on Workplaces & Assigned Workers, Resources & Goods, Content Database
10. Transport & Automation: depends on Pathfinding & Movement, Resources & Goods, Production & Recipes
11. Rival Village AI: depends on Simulation Core, Selection & Commands, Era Progression
12. Combat: depends on Villager Jobs, Rival Village AI
13. Trade, Expeditions & Diplomacy: depends on Resources & Goods, Rival Village AI

### Presentation Layer (depends on features)

1. HUD & Era Panel: depends on Housing & Population Growth, Resources & Goods, Era Progression, Content Database
2. Selection & Danger Overlays: depends on Voxel Rendering & Models, Selection & Commands
3. Menus & Settings: depends on Save/Load
4. Minimap: depends on Camera & Input, World & Map Generation (Vertical Slice; no GDD yet)

### Polish Layer (depends on everything)

1. Audio: no hard dependency (reacts to game events)
2. Tutorial & Onboarding: depends on Selection & Commands, HUD & Era Panel
3. Accessibility: depends on Voxel Rendering & Models, HUD & Era Panel, Selection & Danger Overlays
4. Co-op Networking: depends on Simulation Core, Selection & Commands, Content Database

---

## Recommended Design Order

Minimap is a Vertical Slice presentation system, scheduled after Camera & Input and World & Map Generation, alongside Menus & Settings before Tutorial & Onboarding; the stable system number is 31. Agent and effort are not decided.

| Order | System | Priority | Layer | Agent(s) | Est. Effort |
|-------|--------|----------|-------|----------|-------------|
| 1 | Simulation Core | MVP | Foundation | game-designer, technical-director | L |
| 2 | Content Database | MVP | Foundation | systems-designer | M |
| 3 | Voxel Rendering & Models | MVP | Foundation | technical-artist, art-director | M |
| 4 | Resources & Goods | MVP | Core | economy-designer | M |
| 5 | Terrain, Biomes & Modifiers | MVP | Core | world-builder, systems-designer | M |
| 6 | World & Map Generation | MVP | Core | world-builder | M |
| 7 | Pathfinding & Movement | MVP | Core | systems-designer | M |
| 8 | Camera & Input | MVP | Core | ux-designer | S |
| 9 | Time Controls | MVP | Core | game-designer | S |
| 10 | Save/Load | MVP | Core | engine-programmer | S |
| 11 | Selection & Commands | MVP | Feature | game-designer | M |
| 12 | Villager Jobs | MVP | Feature | systems-designer | L |
| 13 | Gathering & Carrying | MVP | Feature | systems-designer | M |
| 14 | Storage & Stockpiles | MVP | Feature | economy-designer | S |
| 15 | Construction | MVP | Feature | systems-designer | M |
| 16 | Housing & Population Growth | MVP | Feature | economy-designer | M |
| 17 | Workplaces & Assigned Workers | MVP | Feature | systems-designer | M |
| 18 | Era Progression | MVP | Feature | game-designer | M |
| 19 | HUD & Era Panel | MVP | Presentation | ux-designer | M |
| 20 | Selection & Danger Overlays | MVP | Presentation | ux-designer, art-director | S |
| 21 | Production & Recipes | Vertical Slice | Feature | economy-designer | M |
| 22 | Rival Village AI | Vertical Slice | Feature | ai-programmer, game-designer | L |
| 23 | Combat | Vertical Slice | Feature | systems-designer | L |
| 24 | Menus & Settings | Vertical Slice | Presentation | ux-designer | S |
| 25 | Minimap | Vertical Slice | Presentation | Undecided | Undecided |
| 26 | Tutorial & Onboarding | Vertical Slice | Polish | ux-designer | M |
| 27 | Transport & Automation | Alpha | Feature | economy-designer, systems-designer | L |
| 28 | Trade, Expeditions & Diplomacy | Alpha | Feature | game-designer | L |
| 29 | Audio | Alpha | Polish | audio-director | M |
| 30 | Accessibility | Alpha | Polish | accessibility-specialist | M |
| 31 | Co-op Networking | Full Vision | Polish | network-programmer | L |

---

## Circular Dependencies

- Construction <-> Era Progression: eras unlock buildings, and building needs to know what is unlocked.
  Proposed resolution: era requirements and unlocks are data in the Content Database; Construction reads
  the unlocked set through a one-way query, and Era Progression only reads the state of Construction.
- Pathfinding & Movement <-> Villager Jobs: Villager Jobs requests routes and reads the movement record; the
  sliced search service (Pathfinding & Movement Core Rule 13) runs in the `jobs` slot that Villager Jobs owns,
  with the budget `ROUTE_BUDGET_EXPANSIONS` as a Villager Jobs knob. Proposed resolution: one-way at code level
  (Villager Jobs calls the search service once per tick and passes the budget; Pathfinding & Movement never
  calls Villager Jobs), so the mutual entry is a scheduling dependency on the slot, not a data cycle.

---

## High-Risk Systems

| System | Risk Type | Risk Description | Mitigation |
|--------|-----------|-----------------|------------|
| Simulation Core | Technical | Port a deterministic 10 Hz sim from TypeScript to GDScript without losing its guarantees (seeded RNG, integer positions, ID-ordered iteration) | Port and test it against the web sim's results early; keep it free of scene nodes |
| Voxel Rendering & Models | Technical | Per-part unit meshes (8-19 draw calls each) will not reach about 1000 units at 60 fps (Recommended tier; 30 fps on Minimum, ADR-0017) | Profile (`/perf-profile`); move to about one draw call per unit or shared batches |
| Transport & Automation | Design | The hook of the game (hand-carried goods turning into belts) is unproven | Prototype one hand-to-cart step early |
| Rival Village AI | Design | Utility-score AI must feel alive without an LLM | Prototype a minimal rival in the Vertical Slice |
| Co-op Networking | Scope | Network co-op is the hardest feature for a first game | Keep single-player first; rely on determinism and the shared command API |

---

## Progress Tracker

| Metric | Count |
|--------|-------|
| Total systems identified | 31 |
| Design docs started | 20 |
| Design docs reviewed | 20 |
| Design docs approved | 20 |
| MVP systems designed | 20/20 |
| Vertical Slice systems designed | 0/6 |

---

## Next Steps

- [x] Review and approve this systems enumeration
- [ ] Design MVP-tier systems first (use `/design-system [system-name]`)
- [ ] Run `/design-review` on each completed GDD
- [ ] Run `/gate-check technical-setup` when MVP systems are designed
- [ ] Validate the highest-risk systems with `/vertical-slice` before committing to Production
