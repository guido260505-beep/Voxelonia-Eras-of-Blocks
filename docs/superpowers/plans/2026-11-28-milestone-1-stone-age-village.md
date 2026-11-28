# Milestone 1 — Stone Age Village Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the AI Studio prototype with a modular, deterministic game core and a playable Stone Age village. You select villagers, they gather, carry and build, and the village grows.

**Architecture:**
- Task 0 runs alone and lays down every shared contract: types, commands, store, render and UI entry points.
- Tasks 1–4 then run **in parallel**, each in its own folders. A task never edits a file owned by another task.
- `sim/` and `world/` are pure TypeScript, deterministic and unit-tested.
- `render/`, `input/` and `ui/` read the state through `app/store.ts` and write only through commands.

**Tech Stack:** TypeScript, Vite 8, three.js 0.187, React 19, Tailwind 4, vitest.

**Spec:** `docs/superpowers/specs/2026-11-28-voxelonia-game-design.md`

## Global Constraints

- `src/sim/**` and `src/world/**` must not import `three`, `react` or DOM APIs. `Math.random`, `Date.now`, `performance.now` and `Math.sin/cos/atan2` are also banned in `src/sim/**`.
- Randomness in the sim comes only from `nextRandom(state)` in `src/sim/rng.ts` (mulberry32, state kept in `GameState.rng`).
- Positions in the sim are integers in sub-tile units, `SUB = 256` per tile. Ticks are fixed at `TICK_HZ = 10`.
- Entity arrays in `GameState` are kept sorted by `id`. Systems iterate them in that order.
- Every player action is a `Command` sent through `store.dispatch`. Render and UI never mutate `GameState`.
- Code, comments, UI text and commits are in English.
- Before each commit, `npm run lint`, `npm test` and `npm run build` must pass.
- **Every visual asset comes from Google Flow**: units, buildings, trees, rocks, bushes, and the terrain palette (from a material swatch sheet). They are converted with `tools/png_to_voxels.py` into `VoxelModelData`. Procedural or code-made visuals are placeholders only, kept in data-driven registries (`NODE_MODELS`, `TERRAIN_PALETTE`) so a Flow model replaces them with a one-line change.
- Keep `lab.html` and `src/lab/**` working. `src/game/voxel/**` may be imported but must not be modified (except by Task 3 if strictly needed, and then reported).

## Review Focus

1. **A node is depleted while villagers walk to it.** They retarget the nearest node of the same resource within 12 tiles; otherwise they go idle. → Task 1 test `retargets when node depleted`.
2. **No reachable store, or the store is gone.** The villager keeps its load and goes idle without crashing. → Task 1 test `idles holding load when no store`.
3. **Unreachable target (across the river).** A* gives up after 4000 expanded nodes and returns `null`; the villager goes idle. → Task 1 test `unreachable goal returns null quickly`.
4. **Placing a building on water, on another building or node, out of bounds, or without enough resources.** The command is rejected and nothing is spent. → Task 1 test `rejects invalid placement without spending`.
5. **Loading a corrupted save, or one from another version.** `load()` returns `false` and the current game keeps running. → Task 0 test `deserialize rejects bad input`.

---

## File map

```
src/main.tsx                 T0  entry: builds world+state+store, starts render, mounts <Hud>
src/app/store.ts             T0  AppStore (state, world, selection, placement, dispatch, save/load)
src/app/loop.ts              T0  fixed-step loop: accumulator → step(); exposes alpha
src/sim/types.ts             T0  all sim types
src/sim/rng.ts               T0  mulberry32 nextRandom/nextInt
src/sim/state.ts             T0  createGame, enqueue, serialize/deserialize, hashState
src/sim/step.ts              T0  step(): applies due commands, then runs systems in fixed order
src/sim/systems/*.ts         T0 stubs → T1 fills (commands, movement, gather, build, population, camp)
src/sim/path.ts              T1  A* on tiles
src/sim/queries.ts           T1  canPlace, eraProgress, nearest* helpers
src/content/*.ts             T0  resources, nodes, buildings, villager, eras (data)
src/world/types.ts           T0  WorldMap
src/world/generate.ts        T0 flat stub → T2 real generator
src/render/index.ts          T0 stub → T3  startRender(canvas, store, loop)
src/render/terrain.ts        T0 stub → T2  createTerrainMesh(world)
src/render/nodes.ts          T0 stub → T2  NodeViews
src/render/{scene,units,buildings,selection,placement}.ts   T3
src/input/{camera,select,commands}.ts                      T3
src/ui/**                    T0 stub Hud.tsx → T4
tests: src/**/__tests__/*.test.ts (vitest)
```

**Deleted by Task 0:**
- `src/App.tsx`
- `src/components/`
- `src/game/{simulation,types,VoxelScene,voxelModels,mapGenerator,pathfinding,audio}.ts`

---

### Task 0: Scaffold and contracts (sequential, Opus)

**Files:** all `T0` entries above. Also modify `package.json` (add vitest and the `"test": "vitest run"` script) and `index.html` (entry `/src/main.tsx`).

**Interfaces (Produces, used by every other task):**

```ts
// sim/types.ts
export const SUB = 256; export const TICK_HZ = 10;
export type EntityId = number; export type FactionId = number;
export type ResourceKind = 'wood' | 'stone' | 'food';
export type Stock = Record<ResourceKind, number>;
export interface Tile { x: number; z: number }            // tile coords
export interface Vec2i { x: number; z: number }           // sub-tile units
export type NodeKind = 'tree' | 'rock' | 'bush';
export type BuildingType = 'chief_hut' | 'hut' | 'stockpile' | 'gatherers_camp';
export type Rotation = 0 | 1 | 2 | 3;
export type Speed = 0 | 1 | 2 | 3;
export type Task =
  | { kind: 'idle' }
  | { kind: 'move'; goal: Tile }
  | { kind: 'gather'; node: EntityId; resource: ResourceKind }
  | { kind: 'build'; site: EntityId }
  | { kind: 'assigned'; building: EntityId };
export type Activity = 'idle' | 'walking' | 'working' | 'carrying';
export interface Villager { id: EntityId; faction: FactionId; pos: Vec2i; path: Tile[];
  task: Task; activity: Activity; carry: { kind: ResourceKind; amount: number } | null; timer: number }
export interface ResourceNode { id: EntityId; kind: NodeKind; tile: Tile; amount: number }
export interface Building { id: EntityId; faction: FactionId; type: BuildingType; tile: Tile;
  rotation: Rotation; progress: number; built: boolean; workers: EntityId[] }
export interface Faction { id: FactionId; isPlayer: boolean; stock: Stock; birthTimer: number }
export interface GameState { version: 1; seed: number; tick: number; rng: number; nextId: number;
  speed: Speed; factions: Faction[]; villagers: Villager[]; nodes: ResourceNode[];
  buildings: Building[]; queue: QueuedCommand[] }
export type Command =
  | { type: 'move'; units: EntityId[]; tile: Tile }
  | { type: 'gather'; units: EntityId[]; node: EntityId }
  | { type: 'build'; units: EntityId[]; site: EntityId }
  | { type: 'placeBuilding'; faction: FactionId; building: BuildingType; tile: Tile; rotation: Rotation }
  | { type: 'assign'; units: EntityId[]; building: EntityId }
  | { type: 'unassign'; units: EntityId[] }
  | { type: 'setSpeed'; speed: Speed };
export interface QueuedCommand { tick: number; cmd: Command }

// world/types.ts — regenerated from the seed, never saved
export interface WorldMap { seed: number; size: number;           // tiles per side (128)
  voxelsPerTile: 4; voxelHeights: Int16Array;                     // (size*4)^2 terrain levels, 1 level = 0.25 world
  water: Uint8Array;                                              // size*size, 1 = water tile
  spawn: Tile; initialNodes: Array<{ kind: NodeKind; tile: Tile }>;
  heightAt(x: number, z: number): number;                         // world units, 1 tile = 1 world unit
  isWater(t: Tile): boolean }
export function generateWorld(seed: number, size?: number): WorldMap   // world/generate.ts

// sim/state.ts
export function createGame(seed: number, world: WorldMap): GameState
export function enqueue(state: GameState, cmd: Command): void   // due at state.tick + 1
export function serialize(state: GameState): string
export function deserialize(json: string): GameState | null     // null on bad JSON / wrong version / missing fields
export function hashState(state: GameState): string             // FNV-1a over serialize()
// sim/step.ts
export function step(state: GameState, world: WorldMap): void    // one tick
// sim/rng.ts
export function nextRandom(state: GameState): number             // [0,1)
export function nextInt(state: GameState, maxExclusive: number): number
// systems (stubs by T0, filled by T1), all (state, world) => void, called in this order:
// applyCommands, updateMovement, updateGathering, updateConstruction, updateCamps, updatePopulation

// app/loop.ts
export interface Loop { alpha: number; start(): void; stop(): void; onBeforeTick(fn: () => void): void }  // onBeforeTick: snapshot previous positions
export function createLoop(store: AppStore): Loop               // ticks = realDt * TICK_HZ * state.speed, max 10 per frame
// app/store.ts
export interface AppStore { world: WorldMap; getState(): GameState;
  selection: EntityId[]; placement: BuildingType | null;
  dispatch(cmd: Command): void; setSelection(ids: EntityId[]): void; setPlacement(t: BuildingType | null): void;
  subscribe(fn: () => void): () => void;     // fires after each tick batch and after selection/placement changes
  save(): void; load(): boolean }            // localStorage key 'voxelonia_save_m1'
export function createStore(seed: number): AppStore
// render/index.ts
export function startRender(canvas: HTMLCanvasElement, store: AppStore, loop: Loop): void
// render/terrain.ts
export function createTerrainMesh(world: WorldMap): THREE.Group
// render/nodes.ts
export class NodeViews { constructor(world: WorldMap, parent: THREE.Object3D); sync(state: GameState): void;
  pick(ray: THREE.Raycaster): EntityId | null }
// ui/Hud.tsx
export function Hud(props: { store: AppStore }): JSX.Element
```

**Content values** (`src/content/*.ts`; tune later):

| Thing | Values |
|---|---|
| villager | speed 27 sub/tick, carry 5, gather 8 ticks per unit, build adds 1 progress per tick per builder |
| tree / rock / bush | wood 40 / stone 60 / food 25 |
| chief_hut | 3×3, free, housing 5, store, prebuilt |
| hut | 2×2, wood 30, buildTicks 150, housing 3 |
| stockpile | 2×2, wood 20, buildTicks 80, store |
| gatherers_camp | 2×2, wood 40 stone 10, buildTicks 200, maxWorkers 4, radius 10 tiles |
| birth | 20 food every 300 ticks if housing is free |
| start | 5 villagers, stock wood 50 food 50 stone 0 |
| eras | 6 ids `stone, bronze, iron, medieval, industrial, modern`; to leave stone: food 200, wood 200, stone 100, population 15, 2 gatherers_camp |

- [ ] **Step 1:** Delete the AI Studio files listed above. Add vitest and the `test` script. Point `index.html` at `/src/main.tsx`. Remove now-unused dependencies only if nothing imports them (`lucide-react`).
- [ ] **Step 2:** Write the failing tests in `src/sim/__tests__/state.test.ts`:
  - `same seed and commands give same hash`: two games with seed 42 and the same 3 `move` commands, 200 ticks each → equal `hashState`.
  - `serialize round-trips`: `hashState(deserialize(serialize(s))!) === hashState(s)`.
  - `deserialize rejects bad input`: returns `null` for `'{'`, `'{}'` and `{...,version:2}`.
  - `command applies on next tick`: `enqueue` setSpeed 2 → after one `step`, `state.speed === 2`.
  - `rng is deterministic`: two states with the same seed → the same first 5 `nextRandom` values.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 4:** Implement the types, content, `rng`, `state`, `step` (system stubs plus `applyCommands` for `setSpeed` only), the flat `generateWorld` stub (all land, spawn at center, 30 trees, 10 rocks, 10 bushes, deterministic), `store`, `loop`, and stubs for `startRender` (renderer, the lab's lights, terrain, a plain orbit camera), `NodeViews` and `Hud`.
- [ ] **Step 5:** Run `npm test && npm run lint && npm run build`. Expected: all pass. `npm run dev` shows the stub world at `/` and the lab still works at `/lab.html`.
- [ ] **Step 6:** Commit: `feat: modular scaffold for the rebuild (sim, world, render, ui contracts)`.

---

### Task 1: Simulation systems (parallel, Sonnet)

**Files:**
- Owns: `src/sim/systems/*.ts`, `src/sim/path.ts`, `src/sim/queries.ts`
- Tests: `src/sim/__tests__/systems.test.ts`, `path.test.ts`

**Interfaces:**
- Consumes: Task 0 types, `step`, `rng`, content.
- Produces:
  - `findPath(world, state, from: Tile, to: Tile): Tile[] | null`. Uses 8-neighbour A*, blocks water, buildings and nodes, and gives up after 4000 expansions. The goal tile may be blocked if it is adjacent.
  - `canPlace(state, world, type: BuildingType, tile: Tile, rotation: Rotation): boolean`.
  - `eraProgress(state, faction: FactionId): { met: boolean; items: Array<{ label: string; have: number; need: number }> }`.
  - `population(state, faction): { used: number; cap: number }`.

- [ ] **Step 1:** Write the failing tests:
  - `path.test.ts`:
    - `straight path on open land`: length ≤ 11 for a 10-tile distance.
    - `avoids water`: no tile in the path is water.
    - `unreachable goal returns null quickly`: goal enclosed by water → `null` in < 50 ms.
  - `systems.test.ts`:
    - `move reaches goal`: villager tile == goal within 100 ticks for 5 tiles.
    - `gather then haul increases stock`: one villager on a tree 4 tiles from chief_hut → wood stock rises by ≥ 5 within 300 ticks.
    - `continues on same resource`: once the tree is depleted, `task.node` changes to another tree.
    - `retargets when node depleted`: two villagers on a node with amount 3 → both end on another node, or idle if none lies within 12 tiles.
    - `idles holding load when no store`: chief_hut removed → `activity === 'idle'` and `carry` not null.
    - `placeBuilding spends and creates site`: wood −30, `built === false`.
    - `rejects invalid placement without spending`: water, overlap, out of bounds and not enough wood each leave the stock unchanged and add no building.
    - `build completes`: 2 builders on a hut → `built` within 80 ticks.
    - `camp workers gather on their own`: 2 villagers assigned to a built camp near trees → stock rises with no further commands.
    - `birth needs food and housing`: food 20, cap > used → one more villager after 300 ticks; food 0 → none.
    - `eraProgress reports items`: 5 items, `met === false` at start.
- [ ] **Step 2:** Run `npx vitest run src/sim`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `findPath`, the systems and the queries.
  - Movement follows `path` at the content speed.
  - `gather` → walk next to the node → `working` for `gather ticks × units` until `carry = 5` or the node is empty → `carrying` to the nearest built store → deposit → repeat.
  - A camp worker uses the same loop, limited to nodes within the camp radius, and stores at the nearest store.
  - Nodes with `amount === 0` are removed from `state.nodes`.
- [ ] **Step 4:** Run `npm test && npm run lint`. Expected: PASS.
- [ ] **Step 5:** Do **not** commit. Report to the coordinator, who integrates.

### Task 2: World generation and terrain/node rendering (parallel, Sonnet)

**Files:**
- Owns: `src/world/generate.ts`, `src/render/terrain.ts`, `src/render/nodes.ts`
- Tests: `src/world/__tests__/generate.test.ts`

**Interfaces:**
- Consumes: `WorldMap`, `NodeKind`, `GameState.nodes`, `buildVoxelGeometry` (`src/game/voxel/mesher.ts`).
- Reuses the noise and terraced look of `src/lab/terrain.ts`. Copy the noise into `world/`; do not import from `lab/`.
- Produces: `generateWorld`, `createTerrainMesh`, `NodeViews` with the Task 0 signatures.

- [ ] **Step 1:** Write the failing tests:
  - `deterministic`: two `generateWorld(7)` calls give an equal `voxelHeights` and equal `initialNodes`.
  - `has a river`: at least 3% water tiles, forming a band that crosses the map.
  - `spawn is dry and open`: the spawn tile and every tile within 4 of it are dry, with no nodes.
  - `nodes not on water`: true for every node.
  - `node counts`: trees ≥ 600, rocks ≥ 80, bushes ≥ 80 on 128×128, with trees in clusters (forests).
- [ ] **Step 2:** Run `npx vitest run src/world`. Expected: FAIL.
- [ ] **Step 3:** Implement the generator: hills, one river with stepped banks, forest clusters, rock outcrops on slopes, bushes near forest edges, and spawn on a dry spot near the river.
- [ ] **Step 4:** Implement `createTerrainMesh`:
  - chunks of 32×32 tiles, one `buildVoxelGeometry` per chunk with top and side faces only;
  - palette as in `docs/art-direction.md`: grass, earth, water;
  - water as a flat translucent plane at the water level.
- [ ] **Step 5:** Implement `NodeViews`:
  - procedural voxel meshes: blocky fir (several sizes), grey rock, berry bush;
  - one geometry per kind/variant, drawn with `InstancedMesh`;
  - `sync` hides depleted nodes;
  - `pick` returns the node under the ray.
- [ ] **Step 6:** Run `npm test && npm run lint`. Expected: PASS. Do not commit; report with a screenshot.

### Task 3: Scene, units, buildings, camera and input (parallel, Sonnet)

**Files:**
- Owns: `src/render/{index,scene,units,buildings,selection,placement}.ts`, `src/input/{camera,select,commands}.ts`

**Interfaces:**
- Consumes:
  - `AppStore`, `Loop` (`alpha` for interpolation), `createTerrainMesh`, `NodeViews`;
  - `VoxelCharacter` and `VoxelBuilding` (`src/game/voxel/`);
  - the models in `src/assets/units/*/model.json` and `src/assets/buildings/house/model.json`;
  - the lighting values in `src/lab/main.ts` lines 53–98.
- Produces: the full `startRender`.

**Behaviour:**
- Villagers use the `spearman-red` model without equipment until the Flow villager exists. Animations: `walking`/`carrying` → `walk`, `working` → `attack`, `idle` → `idle`.
- Positions are interpolated between the last two ticks with `loop.alpha`. Facing comes from the direction of motion.
- Buildings:
  - `hut` and `chief_hut` use the house model (`cellSize 0.068`, `chief_hut` scaled ×1.3);
  - `stockpile` and `gatherers_camp` are simple voxel placeholders;
  - a site under construction is drawn at 40% opacity.
- Camera:
  - WASD or screen-edge pan;
  - wheel zoom between 6 and 60;
  - Q/E or middle-drag to rotate;
  - pitch clamped between 35° and 65°;
  - it starts looking at `world.spawn`.
- Selection:
  - left click on a villager selects it; left drag draws a screen box;
  - Shift adds;
  - Esc clears and cancels placement;
  - selected villagers get a ring.
- Right click with villagers selected:
  - on a node → `gather`;
  - on an unbuilt own building → `build`;
  - on a built `gatherers_camp` → `assign`;
  - on the ground → `move`.
- Placement mode (`store.placement`):
  - a ghost follows the mouse tile, green or red from `canPlace` (`src/sim/queries.ts`, Task 1; until it lands, treat placement as always allowed);
  - R rotates;
  - left click sends `placeBuilding` and keeps the mode on while Shift is held.

**Steps:**
- [ ] **Step 1:** Implement the scene and the camera. Check: `npm run dev` shows the terrain and nodes from Task 2 (or the stub), and the camera moves.
- [ ] **Step 2:** Implement units, buildings and interpolation. Check: 5 villagers stand at spawn, chief_hut is placed, no console errors.
- [ ] **Step 3:** Implement selection, commands and placement. Check: the box selects 3 villagers and a right click on a tree sends `gather` (log `store.getState().queue` once).
- [ ] **Step 4:** Run `npm run lint`. Expected: PASS. Do not commit; report with screenshots.

### Task 4: HUD (parallel, Sonnet)

**Files:**
- Owns: `src/ui/**`
- Tailwind is already configured via `@tailwindcss/vite`. Check `src/index.css` and keep using it.

**Interfaces:**
- Consumes: `AppStore` (subscribe/getState/dispatch/setPlacement/save/load), `BUILDINGS` and `ERAS` content, and `eraProgress`/`population` (`src/sim/queries.ts`, Task 1; until they land, show `—`).
- Produces: `Hud`.

**Panels** (style: dark parchment, leather and brass, *Cormorant Garamond* titles, *Inter* data, thin bars, panels open only when needed; see `docs/art-direction.md` → Interface):
- **Top bar:**
  - wood, stone and food counts;
  - population `used/cap`;
  - era name;
  - time controls (pause, 1×, 2×, 3×, plus the Space key for pause);
  - Save and Load buttons; Load shows "No valid save" when `load()` returns false.
- **Bottom left, selection panel:**
  - for villagers: count, plus activities grouped (e.g. "3 gathering wood, 1 idle");
  - for a selected building: name, construction progress, workers `n/max`, and Unassign.
- **Bottom right, build menu:** the 3 buildable types with costs. Unaffordable types are disabled. A click calls `setPlacement`.
- **Era panel:** a toggle button opens the requirements list from `eraProgress`, with each requirement ticked or not.
- Re-render on `subscribe`, throttled to at most 10 times per second.

**Steps:**
- [ ] **Step 1:** Implement the panels with the store stubs. Check: `npm run dev` shows the HUD over the canvas without blocking clicks on the map (`pointer-events` only on panels).
- [ ] **Step 2:** Run `npm run lint`. Expected: PASS. Do not commit; report with screenshots.

---

### Task 5: Integration and playtest (sequential, coordinator)

- [ ] **Step 1:** Merge the work of Tasks 1–4 (same checkout, disjoint files). Remove the Task 3/4 fallbacks for `canPlace` and `eraProgress`.
- [ ] **Step 2:** Run `npm test && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 3:** Playtest in the browser:
  - box-select 3 villagers → right click a tree → wood rises;
  - place a Hut → assign builders → it completes → population cap +3 → a birth follows;
  - place and staff a camp → stock rises by itself;
  - Save, reload the page, Load → same state;
  - the lab still works;
  - no console errors.
- [ ] **Step 4:** Update `docs/diario.md` with a block report. Commit: `feat: milestone 1 — playable Stone Age village`.
