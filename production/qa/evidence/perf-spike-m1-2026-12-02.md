# Spike results: simulation, pathfinding, rendering, save (2026-12-02)

Code: `prototypes/perf-spike-m1/` (throwaway). Engine: Godot 4.7.2 stable, Windows 11.
**Machine (OQ-3 answered by ADR-0017 Hardware Tiers):** the owner's laptop, Intel Core i5-1235U, Intel UHD (integrated) graphics. It is below the Minimum tier, so these numbers are a stress check, not a reference machine; budgets are checked on the Recommended tier.

## 1. Simulation tick, 1,000 villagers (`sim_spike.gd`, headless)

| Layout | mean ms | p99 ms | Budget (ADR-0017) |
|---|---|---|---|
| Records (`RefCounted` objects, ADR-0003 default) | 0.96 | 1.90 | 4 ms mean |
| Struct of arrays (packed arrays) | 0.59 | 0.92 | 4 ms mean |

Verdict: the default record layout already fits with a 4x margin. The SoA upgrade is NOT needed.

## 2. A* on a 128 x 128 map (`sim_spike.gd`)

- About 1,300 expansions cost about 5 ms in GDScript on this machine.
- Typical searches: p99 14.5 ms. Worst case, 14,377 expansions: 65.7 ms.
- Conclusion: ADR-0015's 16,384-expansion cap and 20,000 expansions per tick **cannot** be met in GDScript here. A single worst-case search is four frames long.

## 3. Rendering, 1,000 units x 8 parts plus ground (`render_spike.gd`, windowed, vsync off)

| Mode | Resolution | frame mean ms | p99 ms | draw calls |
|---|---|---|---|---|
| One node per part | 1280x720 | 12.05 | 12.96 | 78-80 |
| One node per part | 1920x1080 | 14.70 | 16.67 | 78-80 |
| MultiMesh per part kind | 1280x720 | 3.85 | 4.17 | 54-56 |
| MultiMesh per part kind | 1920x1080 | 6.82 | 7.59 | 54-56 |

Verdict: both fit 16.6 ms mean; the plain node-per-part route has almost no margin at 1080p (p99 equals the frame), MultiMesh has a wide margin. Most of the cost is the per-frame transform updates in GDScript, not the GPU.

## 4. Save file replace and JSON (`save_spike.gd`, NTFS)

- `DirAccess.rename(tmp, live)` over an existing file **succeeds and replaces it** on Windows (error 0, tmp gone). The planned sequence live to .bak, tmp to live also works (the spike deleted the .bak afterwards; the approved GDD and ADR-0012 keep the .bak until the next save of that slot, which the spike did not test with an existing .bak). Simulated crash between the two renames leaves live missing and .bak intact; restoring .bak recovers the old save.
- JSON numbers come back as **floats**: a 64-bit hash 9223372036854772003 returned 9223372036854772736.0 (wrong). A decimal string round trips exactly. Small ints also come back as float (123456789.0). Rule: 64-bit values are stored as strings; small ints are cast with a checked int cast.
- Opening a file named `CON.json` fails (error 31): reserved Windows device names must be refused in slot names.
- `Slot2.json` and `slot2.json` are the same file (case-insensitive): slot names must be compared case-folded.

## Decisions this evidence supports

| ADR | Measured result | Proposed outcome |
|---|---|---|
| 0003 | Records fit (0.96 / 1.90 ms) | Accept the record layout; SoA stays an allowed later upgrade |
| 0010 | Both modes fit; MultiMesh has margin | Accept; MultiMesh recommended when unit count nears 1,000 |
| 0012 | Rename replaces; hashes need strings; reserved names and case rules | Accept with the three rules above written in |
| 0015 | A* budgets infeasible in GDScript | Owner decision: lower caps, spread a search across ticks, or a native extension later |
| 0017 | Envelope holds for sim and render; search budget needs 0015 outcome | Accept; the laptop is a stress check below the Minimum tier, budgets are checked on the Recommended tier (ADR-0017 Hardware Tiers), after 0015 is amended |
