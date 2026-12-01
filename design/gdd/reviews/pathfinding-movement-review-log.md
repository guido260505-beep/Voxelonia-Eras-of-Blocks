# Review Log: Pathfinding & Movement

## Review — 2026-12-01 — Verdict: APPROVED
Review mode: lean · Workflow: standard · Author: Claude (autonomous mode); reviewer: Gemini gemini-4-neon-medium via tools/delegate.py
Runs: pfm-review-r1 (329 s) NEEDS REVISION, 7 blocking (verified true by Claude: a 21 versus 2.1 minute error, a false claim about the Content Database, a false claim about Voxel Rendering; plus event-buffer determinism, node ownership, own-tile goal, replan timing); pfm-fix-r1 (320 s); pfm-review-r2 (260 s) APPROVED, 0 blocking, 5 recommended.
Blocking items: 0 | Recommended: 5
Summary: Movement records (dest, path, result) are state; the movement slot never reads the per-frame events; examples and acceptance criteria were recomputed with production/pathfinding-ref/ref.py and by the reviewer (Dijkstra comparison on 200 random maps, 0 mismatches). Claude final check: registry clean, no "To be designed", the false claims are gone (grep), the 2.1 minute figure is in place. Left open (recommended): stand-next-to target gone in Core Rule 10(a); MIN_COST_PCT getter on Terrain; route_query when unreachable; Coverage citing Simulation Core AC 36 and Terrain AC 18; add this document to referenced_by of tile_centre, effective_speed, move_cost_pct, tick_hz, sub_tile_units, map_size_tiles in the registry.
