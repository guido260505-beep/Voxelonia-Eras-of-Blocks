# Spike results: route-search demand and save hash cost (2026-12-03)

Code: `prototypes/spike-search-and-hash-2026-12-03/` (throwaway). Answers items 1 and 2 of the Pre-Production gate-check CONCERNS (`production/gate-checks/gate-check-pre-production-2026-12-02.md`).

**Machine:** the owner laptop (i5-1235U, integrated UHD, Windows 11), headless, Godot 4.7.2. This is the stress machine *below* the Minimum tier of ADR-0017, so a pass here is a conservative pass. The power mode (battery or plugged in) was not recorded: repeat on the desktop and plugged in before treating the timings as final. Not a Recommended-tier measurement.

## 1. Save snapshot: export + hash (ADR-0017 row: 50 ms p99)

Stream per ADR-0006 Decision 1 (counts first, ascending ids, integers as 8 bytes little-endian, no floats, no previous positions), 30 runs per size, main-thread work only.

| Villagers | Integers hashed | Export | Hash (best variant) | Detach copy | Main-thread total, mean | p99 |
|---|---|---|---|---|---|---|
| 15 | 3,335 | 0.48 ms | 0.82 ms | 0.04 ms | 1.34 ms | 3.09 ms |
| 100 | 7,011 | 0.64 ms | 1.53 ms | 0.02 ms | 2.19 ms | 4.10 ms |
| 1,000 | 43,144 (345 KB) | 3.22 ms | 8.57 ms | 0.17 ms | **11.96 ms** | **16.17 ms** |

- The best hash variant lets the engine produce the bytes (`PackedInt64Array.to_byte_array()`) and loops once over them; the shift-per-byte variant was about twice as slow (15.6 ms mean at 1,000 villagers).
- JSON encoding (done on the worker thread, not counted above): 6.9 ms mean, 11.6 ms p99 at 1,000 villagers.
- **ADR-0006 verification done:** GDScript 64-bit signed multiplication wraps modulo 2^64 and gives the published FNV-1a 64 test vectors for "", "a" and "foobar".
- **Verdict:** 16.2 ms p99 against 50 ms, with the estimate of 160 to 320 ms about ten times too pessimistic. The risk is retired for the 1,000-villager Milestone 1 stress case on this machine. Limits: synthetic state shaped like the ADR-0003 records, 30 runs, one machine; simulation-core story 012 re-measures it on the real state and on the Recommended tier.

## 2. Route-search demand (ADR-0015: 400 expansions per tick, about 4,000 per second)

Counts, not times, so the machine does not matter. A* as in ADR-0015 (4 neighbours N, W, E, S; ties by (f, h, tile index); Manhattan heuristic with the minimum step cost; several goal tiles beside the node). Map: **synthetic** (128 x 128, gentle hills, 6 percent scattered obstacles), because the real generator is not built. Villager: speed 27, carry 5, 8 ticks per unit (so 40 ticks to gather), each cycle has two searches (to the node and back to the store).

Expansions per search, by distance, with the heuristic step cost of the rules lower bound (50):

| Distance (tiles) | 5 | 8 | 12 | 16 | 20 | 30 | 40 |
|---|---|---|---|---|---|---|---|
| Mean expansions | 11 | 30 | 71 | 127 | 206 | 475 | 856 |

Queue at 400 expansions per tick, 6,000 ticks (10 minutes at 1x), mean wait for a route:

| Villagers | Nodes 5-12 tiles away | Nodes 12-20 tiles | Nodes 20-40 tiles |
|---|---|---|---|
| 15 (about the Stone Age goal) | 1 tick | 1 tick | 2 ticks |
| 100 | 1 tick | 1 tick | 4 ticks (p99 53) |
| 300 | 1 tick | 1.8 ticks (p99 29) | **74 ticks** (p99 267) |
| 1,000 | 1.5 ticks (p99 16) | **152 ticks** (p99 228; half of the time is waiting) | **874 ticks** (a backlog that never clears) |

Findings:
1. The planned budget is **enough for Milestone 1 sizes** (15 to 100 villagers) at any distance. It saturates at about 300 villagers with far nodes, and at 1,000 villagers with nodes 12 tiles or more away. The gate-check demand estimate (about 10,000 per second) was the right order of magnitude (mid-distance demand here is about 410 per tick, 4,100 per second, against 4,000 supplied).
2. Cost grows roughly with the square of the distance (the heuristic is weak: cost 50 per tile against 100 real on grass), so the problem is **long trips**, not the number of villagers alone.
3. Raising the budget works but costs time: the earlier spike measured about 1,300 expansions in 5 ms, so 800 per tick is about 3 ms of the 4 ms tick p99 and is not affordable.
4. **The strong lever is the heuristic step cost.** With 70 the expansions drop by about 35 percent, with 100 by about 80 to 90 percent (mean 27 instead of 206 at 20 tiles); at 1,000 villagers and mid distance the wait goes from 152 ticks to 1 tick, with 104 expansions per tick of demand. On the same synthetic map **0 of 240 paths were dearer** than the exact ones. This is only an indication: the map has no sand, rock or sharp slopes, and with a heuristic above the real lower bound (the rules allow steps cheaper than 100, such as `earth` or steep downhill) the exactness promised by ADR-0015 is no longer guaranteed. It must be checked on the real terrain before any decision. Note: the Pathfinding GDD (Open Questions, Heuristic tightness) says the lowest cost reachable on real data is 75, so a heuristic step cost of **70 stays a true lower bound (exact paths) on the current data** and already saves about 35 percent of the expansions; only values above 75 risk non-cheapest paths.

## Decisions needed (not taken here)

- Owner/ADR: whether the A* heuristic may use a higher step cost than `MIN_COST_PCT` (faster, probably still cheapest on most maps, not provably exact), or whether exactness stays and the budget, trip length or destination sharing are tuned instead. Amends ADR-0015 and the Pathfinding GDD (exactness rule); belongs with the Pathfinding epic, not decided now.
- Re-run both spikes on the desktop (Ryzen 5 3600, RTX 2060 Super) and on the real generator's terrain once it exists.
