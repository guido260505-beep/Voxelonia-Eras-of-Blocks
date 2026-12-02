# perf-spike-m1 — PROTOTYPE, NOT FOR PRODUCTION

Throwaway measuring programs (a "spike") written on 2026-12-02. They exist to answer the measurement gates of ADR-0003, ADR-0010, ADR-0012 and ADR-0017. Nothing here may be copied into `src/` as is; the findings live in `production/qa/evidence/perf-spike-m1-2026-12-02.md`.

## Hypotheses

| Script | Hypothesis | ADR |
|---|---|---|
| `sim_spike.gd` | 1,000 villagers tick in under 4 ms mean (records and SoA layouts), and one A* search on a 128x128 map fits the 5 ms p99 / 16,384 expansion budget in GDScript. | 0003, 0015, 0017 |
| `render_spike.gd` | 1,000 units of 8 parts plus ground chunks fit the 16.6 ms frame on the reference machine, with one node per part or with MultiMesh. | 0010, 0017 |
| `save_spike.gd` | `DirAccess.rename` can replace a live save file on Windows; 64-bit hashes survive JSON only as strings. | 0012 |

## How to run (from the repo root, Godot 4.7.2)

```
godot --headless --path . -s prototypes/perf-spike-m1/sim_spike.gd
godot --headless --path . -s prototypes/perf-spike-m1/save_spike.gd
godot --path . --windowed --resolution 1280x720 res://prototypes/perf-spike-m1/render_spike.tscn -- mode=parts
godot --path . --windowed --resolution 1280x720 res://prototypes/perf-spike-m1/render_spike.tscn -- mode=multimesh
```

## Status

Run once on the reference laptop (see the evidence file). Results recorded. The code is kept only so the measurement can be repeated; delete it when the ADRs are accepted and the real systems have their own benchmarks.
