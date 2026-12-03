# spike-search-and-hash-2026-12-03: PROTOTYPE, NOT FOR PRODUCTION

Throwaway measuring programs written on 2026-12-03 for the two open risks of the Pre-Production gate-check (`production/gate-checks/gate-check-pre-production-2026-12-02.md`, CONCERNS items 1 and 2). Nothing here may be copied into `src/`. The findings live in `production/qa/evidence/spike-search-and-hash-2026-12-03.md`.

## Hypotheses

| Script | Hypothesis | ADR |
|---|---|---|
| `search_demand.py` | With a service budget of 400 expansions per tick, 1,000 villagers on the gather loop do not wait long for their routes. | 0015, 0017 |
| `heuristic_tradeoff.py` | A higher heuristic step cost cuts the expansions a lot without making paths dearer. | 0015 |
| `hash_spike.gd` | Exporting the state of 1,000 villagers and hashing it (FNV-1a 64) fits the 50 ms p99 row of ADR-0017; GDScript 64-bit multiplication wraps correctly. | 0006, 0012, 0017 |

## How to run (from the repo root)

```
py prototypes/spike-search-and-hash-2026-12-03/search_demand.py
py prototypes/spike-search-and-hash-2026-12-03/search_demand.py 100
py prototypes/spike-search-and-hash-2026-12-03/heuristic_tradeoff.py
godot --headless --path . -s prototypes/spike-search-and-hash-2026-12-03/hash_spike.gd
```

## Status

Concluded for the first measurement (reference laptop, headless). To repeat on the owner desktop (Ryzen 5 3600, RTX 2060 Super) once remote access exists. Delete this folder when the real systems have their own benchmarks (simulation-core story 012 and the Pathfinding epic).
