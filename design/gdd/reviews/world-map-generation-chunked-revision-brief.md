# World & Map Generation — chunked infinite world: revision brief (2026-12-03)

Working brief for the revision of `design/gdd/world-map-generation.md` after the owner decisions
D1, D5 and D6 (`production/design-change-plan-2026-12-03.md`). It fixes the hard constraint first
(every pass a pure function of the inputs and the tile coordinates, with a bounded halo, never of
other chunks or of the order chunks are made), so the GDD sections can be rewritten against it.
Claude's technical choices are logged here (autonomous mode); the one schema question for the
owner is marked **OWNER**.

## Inputs of the world

`world = f(seed, world settings, generator version, Content Database)`. World settings (new, chosen
on the new-game screen, saved): `start_zone` (plains, light_forest, desert, mountain), `difficulty`
(easy, intermediate, expert, master). Presets: easy = plains, intermediate = light_forest,
expert = desert, master = mountain; the player may change the zone independently (D6). The
resource rules near the start follow the difficulty, not the zone.

## Coordinates and size

- Tiles are signed integers, world extent `|tx|, |tz| <= WORLD_HALF_EXTENT = 1,000,000` (about
  2,000,000 x 2,000,000 tiles, like Factorio). Tiles outside are not walkable (the world border).
- Arithmetic check: sub-tile units = tile x 256, so at most 256,000,000 + 255 in magnitude, inside
  int32 (2,147,483,647); cubes = tile x 16, at most 16,000,015. Squared distances must use int64
  (GDScript int is 64-bit). Tile keys for sets and tie-breaks: the pair (tz, tx), compared z first,
  never `z * W + x` (there is no W).
- Chunks: 32 x 32 tiles, chunk coordinates `floor_div(t, 32)`. A chunk is a cache unit of the
  presentation and of the queries, never a unit of state.

## Rule 1: every tile value is a pure function with a bounded halo

Each layer below gives the value of a tile from the seed, the settings and the coordinates of tiles
within a fixed radius. Computing a chunk needs at most a halo of 32 tiles (one chunk ring) of the
earlier layers. Order of generation and which chunks exist never change any value.

1. **Target height `T(t)`** (land 9..96, water beds 4 and 7): hills, foothills and mountain mask from
   value noise (pure), as today, with the start-valley rule replaced by the start-site rule (below).
2. **Step limiter, kept exactly:** `h(t) = min over s of (T(s) + 3 x d1(t, s))` (d1 = 4-neighbour
   steps). Because every `T` is in 4..96, a source more than `(96 - 4) / 3 = 30` steps away can never
   win (`T(s) + 3 x 31 >= 97 > 96 >= T(t)`), so the min over the 30-tile window is exact, and the
   two-pass transform over a chunk plus a 32-tile halo equals the global result (an L1 shortest path
   between two window tiles stays in their bounding box). The max-step-3 invariant and its proofs
   carry over unchanged. Water beds are fixed sources as today.
3. **Rivers (D5):** a river network from noise instead of one west-east river: a tile is river where
   a domain-warped noise `n` is within a band of its zero line (deep core plus `SHALLOW_BAND` 2 of
   shallow water on each side). **Fords:** where a second, coarse noise is above a threshold, the deep
   core becomes shallow over at least 7 tiles along the river, so most rivers have several fords.
   **Bridges** are buildings (Construction) placed on shallow or deep water; the map only reports
   `kind` and height.
4. **Climate and biomes:** temperature and humidity from large-scale noise (cells of hundreds of
   tiles) plus height, instead of "warmer to the south" (an infinite world has no south edge);
   biome, band and ground rules of Terrain unchanged.
5. **Nodes:** natural placement per tile, as today (lanes, shore margin, biome growth), a pure
   function of the tile and its 4 neighbours. The global reachability prune becomes a local rule:
   a node needs at least one walkable neighbour without a node.

## Rule 2: no global guarantees outside the start area

Connectivity of the whole world, the peak repair and the global top-up cannot exist on an infinite
world. They are replaced by guarantees **inside the start area only** (a bounded radius around the
start tile, computed once at world creation and saved as settings-derived data):
- every walkable tile within `START_AREA_RADIUS` (64 tiles, provisional) of the start tile is reachable
  from it, through fords if a river crosses the area; a start site that fails this is skipped by the
  start-site search;
- the start pad (17 x 17 flat) and the node-free clearing (15 x 15) as today;
- the node minimums near the start follow the difficulty (difficulty table, Content Database):
  easy = today's minimums within 20/32 tiles; intermediate = lower forest density and minimums;
  expert and master = minimums only beyond a larger radius (resources farther), master the fewest.
  Top-up is kept, bounded to the start area, with its exact test over the bounded `R`.
Outside the start area: peaks and water can enclose regions; bridges cross water; mountains may
need a route around. This is accepted (an explorer's world, not a fair arena).

## Rule 3: the start site

Search outward from the origin over candidate sites on a 64-tile grid in a fixed spiral order; the
first candidate whose centre biome and band match `start_zone` and that passes the start-area
checks is the start tile. Pure and deterministic; the search is bounded (refuse after
`START_SEARCH_MAX` candidates, a generator bug if a real seed hits it). The start pad is flattened at
the local height (the pad cap and the low-valley rule apply only to plains; a mountain start stands
on a flat shelf in the mountains, still below the peak band).

## Rule 4: what becomes state — DECIDED by owner 2026-12-03: "like Factorio"

Decision: a chunk is **generated by the game, never by the camera**: when a villager (later an
explorer or a building with a view radius) comes within `GENERATE_RADIUS` of it, the chunk is queued
for generation in the simulation (deterministic, part of the state, a bounded number per tick).
On generation its nodes become real node entities in the state (saved and hashed), in tile order
(tz, tx), so ids are deterministic. Ungenerated chunks are fog; charted (seen) chunks are a separate
presentation flag. Far, idle entities "sleep" (no per-tick work) as in Factorio. The save grows with
explored area (accepted). The text below was the earlier proposal, kept for the record.

### Earlier proposal (not chosen)

Today Simulation Core creates every node as an entity at game creation. On an infinite world that is
impossible, and creating nodes when a chunk is first looked at would make the game state depend on
where the camera went. Recommended: **a node is part of the map until it is touched**. The map says
"a fir with 40 units stands at (tx, tz)"; the state stores only the changes (units left, or gone), keyed
by the tile. The node id is derived from its tile. The state hash covers the changes only. Alternative:
create node entities for a chunk when a villager first needs it (more state, and the camera never
triggers it). Recommended option: map node + state changes.

## Effects on other documents (for /propagate-design-change)

- Simulation Core / ADR-0003: no fixed tile arrays; occupancy sparse per chunk; node changes keyed by
  tile; entity ids for nodes derived from tiles.
- ADR-0006: world hash = hash of (seed, settings, generator version); no hash over the whole map.
- ADR-0012 / Save/Load: save stores settings, start tile and the node change set.
- ADR-0015 / Pathfinding: tie-break by (f, h, tz, tx); 8 directions plus smoothing (D4); bounded
  search radius in M1, hierarchical (chunk graph) search later.
- Content Database: table (l) map params lose `MAP_SIZE` and the single-river params; new
  `world_settings`, `start_zone` and `difficulty` tables; W checks reworked.
- Camera: no map-edge clamp except the world border; Voxel Rendering: chunk meshes within the far plane.
- Milestone 1 scope (owner, 2026-12-03): infinite from the start, tests and budgets within about
  1,000 tiles of the start.
