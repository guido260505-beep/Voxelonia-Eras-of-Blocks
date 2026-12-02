Verdict: APPROVED
Blocking: 0   Advisory: 6

## Blocking

None.

## Advisory

1. **`docs/architecture/control-manifest.md` (Core Layer Rules — Pathfinding, line 141):** The manifest summarizes ADR-0015 Decision 5d without mentioning the same-tick repeat pass when budget remains after records were skipped:
   > "the service skips starting a new record while the pool is full and keeps spending the budget on partly done records in order; a slot is freed when its record ends or is cancelled"
   It does not contradict ADR-0015 (and the manifest directs readers to the ADR for full rules), but adding the repeat-pass clause ("if budget remains after a pass and records were skipped, repeat from the front until budget is spent or a pass makes no progress") would prevent a programmer reading only the manifest from missing same-tick slot reuse.

2. **`docs/architecture/tr-registry.yaml` (`TR-pathfinding-movement-016`) and `docs/architecture/requirements-traceability.md` (Full Matrix, line 106):** Both cite ADR-0015 Decision 5d but omit the same-tick repeat-pass clause:
   > "At most `MAX_PARTIAL_SEARCHES` (4, provisional, 1 to 16) search records shall be partly done at once, using a pool of that many scratch slots allocated once; the service shall skip starting a record while the pool is full and a restart shall keep its slot (ADR-0015 Decision 5d)."
   Adding the repeat-pass clause would make the TR self-contained.

3. **`design/gdd/villager-jobs.md` (Core Rule 10, line 83):** Wording still says "owning a slot":
   > "The number of partly done searches is bounded by `MAX_PARTIAL_SEARCHES` = 4 (provisional, safe range 1 to 16), each owning a slot of scratch arrays"
   Prefer "each holding one slot index of the scratch-array pool" to match ADR-0015 Decision 6 ("A search record does not own arrays; it holds a slot index while it is partly done") and `design/gdd/pathfinding-movement.md` Core Rule 13.

4. **`design/gdd/pathfinding-movement.md` (header line 5, Core Rule 13 line 74, Cross-References line 228) and `design/gdd/villager-jobs.md` (header line 5):** Citations still say "items 4 to 5c" even though Decision 5d (`MAX_PARTIAL_SEARCHES`) is now adopted in both GDDs:
   > "**Last Updated**: 2026-12-02 (amended for time-sliced searches, ADR-0015 items 4 to 5c; figures marked provisional until the first profile)"
   Update to "items 4 to 5d" at the next edit.

5. **`docs/architecture/requirements-traceability.md` (Coverage Summary line 13; Full Matrix lines 57 and 78) and `docs/architecture/control-manifest.md` (header line 7):** Minor editorial cleanups:
   - `requirements-traceability.md` lines 57 and 78 have double-prefix typos:
     > `GDD-rule (ADR-ADR-0005 single door)` and `no terrain budget in ADR-ADR-0017 (Proposed)`
   - `requirements-traceability.md` line 13 notes "ten requirements revised to the sliced-search GDDs", while `tr-registry.yaml` has 13 entries with `revised: 2026-12-02` (the 10 sliced-search revisions plus `TR-simulation-core-001`, `TR-simulation-core-012` and `TR-save-load-012`).
   - `control-manifest.md` line 7 still describes ADR-0003 and ADR-0010 as waiting on the spike:
     > `ADR-0003 entity and state storage (Proposed, needs the performance spike), ADR-0010 voxel rendering strategy (Proposed, spike)`
     Update to match ADR-0012 ("spike done; waits for the owner") so it reflects the 2026-12-02 spike evidence.

6. **`design/gdd/save-load.md` (Acceptance Criteria AC 15, line 206; Open Questions, line 216):** Still refers to naming a single reference machine in the performance ADR:
   > "WHEN 20 snapshots are sampled on the reference machine that must be named in the performance ADR"
   > "The performance ADR must name the reference machine before AC 15 can be confirmed."
   ADR-0017 now defines the Minimum and Recommended hardware tiers (and `TR-save-load-012` already says "checked on the Recommended tier of ADR-0017"); align AC 15 and the Open Question wording at the next revision.

## Checked and correct

1. **Round 6 blocking issue 1 fixed — same-tick repeat pass for `MAX_PARTIAL_SEARCHES`:** ADR-0015 Decision 5d and both GDDs now agree exactly on skipping unstarted records while the pool is full and repeating the pass from the front in the same tick if budget remains:
   - `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md` (Decision 5d, line 63):
     > "The service **skips starting** a record with `expansions_done == 0` while the pool is full (it keeps its place in the order) and spends the budget on the partly done records in service order. If budget remains after a pass and records were skipped, the pass repeats from the front until the budget is spent or a pass makes no progress."
   - `design/gdd/pathfinding-movement.md` (Core Rule 13, line 77; Formulas, line 121; Edge Cases, line 162; AC 23, line 260):
     > "**If budget remains after a pass over the queue and records were skipped, the pass repeats from the front** until the budget is spent or a pass makes no progress (no expansion is spent), so a slot freed during the pass is reused in the **same tick** and no budget is wasted."
   - `design/gdd/villager-jobs.md` (Core Rule 9, line 77; Edge Cases, line 184):
     > "if budget remains after a pass and records were skipped, the pass repeats from the front until the budget is spent or a pass makes no progress, so a slot freed in the pass is reused in the same tick (Pathfinding & Movement Core Rule 13)."

2. **Round 6 blocking issue 2 fixed — scratch-array ownership in `design/gdd/pathfinding-movement.md` Core Rule 13:** Stale per-record array ownership is gone; Core Rule 13 matches ADR-0015 Decision 6:
   - `design/gdd/pathfinding-movement.md` (Core Rule 13, line 75):
     > "a partly done record holds the **index of one slot** of a fixed pool of array sets (see the next bullet), and a record that has not started owns no arrays (ADR-0015 Decision 6)."
   - `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md` (Decision 6, line 69):
     > "Scratch arrays belong to the pool slots of Decision 5d. They are allocated once at start (never per search, never per record) and cleared by a per-slot generation counter, not by refilling. A search record does not own arrays; it holds a slot index while it is partly done."

3. **Round 6 blocking issue 3 fixed — stale `20,000` row in `docs/architecture/requirements-traceability.md`:**
   - `docs/architecture/requirements-traceability.md` (Full Matrix, line 167, `TR-villager-jobs-011`):
     > "`ROUTE_BUDGET_EXPANSIONS` shall default to 400 expansions per tick, spent by one sliced search service that suspends and resumes searches (r..."
   - No stale `20,000` appears anywhere in `requirements-traceability.md`.

4. **AC 23 example recomputed (`design/gdd/pathfinding-movement.md`, Core Rule 13 line 77 and AC 23 line 260):** Verified by script (`scratch/verify.py`) with queue order `E, A, B, C, D` (`E` unstarted needing 300; `A, B, C, D` partly done needing 50 each; budget 400; `MAX_PARTIAL_SEARCHES` = 4):
   - Tick 1, Pass 1: `E` skipped (4/4 slots full); `A`, `B`, `C`, `D` each spend 50 and finish, spending `4 × 50 = 200` and freeing all 4 slots (budget remaining = 200).
   - Tick 1, Pass 2 (repeat from front because records were skipped and progress was made): `E` takes 1 slot and spends the remaining `400 − 200 = 200` expansions (`expansions_done = 200`, 100 left; total tick spend = 400).
   - Tick 2, Pass 1: `E` spends its remaining `300 − 200 = 100` expansions and finishes, freeing its slot.
   - Matches the GDD text verbatim:
     > "Pass 1 skips E and ends A to D (200 expansions), the pass repeats, E starts in the same tick and spends the remaining 200 (`expansions_done = 200`, the whole 400 spent), and E ends in the next tick after 100 more"

5. **Traceability matrix vs `tr-registry.yaml` and counts = 248:** Verified programmatically across all 248 rows (`scratch/verify.py` and `scratch/verify2.py`):
   - `tr-registry.yaml` has 248 active requirements; `requirements-traceability.md` has 248 data rows; ID sets and GDD filenames match 1:1 with 0 missing and 0 extra.
   - Every row's requirement text in `requirements-traceability.md` matches its corresponding `requirement` string in `tr-registry.yaml` (0 mismatches across all 248 rows, including all 13 revised and 8 newly added TRs).
   - Status counts sum to 248: `108 ✅ Covered (43.5%) + 42 🟡 Covered (Proposed) (16.9%) + 92 ⚠️ Partial (37.1%, of which 54 GDD-rule) + 6 ❌ GAP (2.4%) = 248`.

6. **Export order, hash stream, `occupancy_version` and pending search records (ADR-0003 Decisions 6–8, ADR-0006, ADR-0012, `save-load.md`, `pathfinding-movement.md`, `villager-jobs.md`, `control-manifest.md`):** All agree exactly on:
   - Scalar header order: `seed`, `tick`, `rng_state`, `next_id`, `occupancy_version`.
   - Table order: factions, nodes, buildings, villagers (job record then movement record `dest`, `path` length + tiles, `result` 0..3), pending search records (ascending by villager id, 6 integers `(villager, route_goal, class, requested_at, expansions_done, started_version)`), command queue (tick then arrival).
   - `route_goal` encoding: tile = `tile_index` (`z * MAP_SIZE + x`), entity = `MAP_SIZE * MAP_SIZE + entity_id`, none = `-1`.
   - Exclusions from save/hash: heap, `g`, parent, open-flag, generation stamps, slot indices, `prev_pos`, events, map arrays.
   - World hash excludes `tick` and command queue (including its count) and includes `occupancy_version` and pending search records (`docs/architecture/adr-0006-state-hash-and-hash32.md` Decision 2, line 63; `docs/architecture/control-manifest.md` line 59).
   - Load validation refusal cases for pending search records and `occupancy_version` match across ADR-0012 Decision 5, ADR-0015 Decision 5d, `save-load.md` Core Rule 7 & AC 18, `pathfinding-movement.md` Core Rule 13 & AC 21/23, and `villager-jobs.md` Core Rule 9 & AC 13.

7. **ADR-0015 Decisions 5–6 and ADR-0017 arithmetic:**
   - Memory per slot: `4 × 16,384 × 4 B = 256 KB` + heap `65,536 × 8 B = 512 KB` = `768 KB`; 4 slots = `3 MB` (ADR-0015 Decision 5d, line 68).
   - Load-time replay worst case: `16,383 × 3.85 µs ≈ 63.07 ms` per slot, `4 × 63 ms = 252 ms` (ADR-0015 Decision 5d, line 68; ADR-0012 Decision 5, line 61).
   - Worst-case single search: `ceil(16,384 / 400) = 41` ticks (4.1 s at 1x); burst of 1,000 × 300 expansions = 750 service ticks (75.0 s path set, 75.1 s first step).
   - Tick budget check: `400 × 3.85 µs = 1.54 ms`; `0.96 + 1.54 = 2.5 ms` mean, `1.90 + 1.54 = 3.44 ms` (~3.4 ms) p99, both under 4 ms; 1x frame `4 + 6 + 1 + 1 = 12 ms < 16.6 ms` (ADR-0017, lines 66 and 134).

8. **Owner laptop vs hardware tiers (ADR-0003, ADR-0010, ADR-0012, ADR-0015, ADR-0017, `control-manifest.md`, `perf-spike-m1-2026-12-02.md`, GDDs):**
   - `docs/architecture/adr-0017-performance-envelope.md` (Hardware Tiers, line 147):
     > "The owner's laptop (i5-1235U, integrated UHD) is below Minimum. It stays a stress check: the game should at least start there, and players must be told it is unsupported. Spike numbers measured on it are a worst case, not the budget base."
   - Consistently stated as a stress check below Minimum (never the reference machine) across ADR-0003 line 159, ADR-0010 line 137, ADR-0012 line 149, ADR-0015 line 155, ADR-0017 lines 28, 68, 136, `control-manifest.md` lines 114 and 167, `pathfinding-movement.md` lines 133 and 252, `villager-jobs.md` line 270, and `production/qa/evidence/perf-spike-m1-2026-12-02.md` line 4.

9. **Status of Proposed ADRs and control-manifest agreement:**
   - Verified in each ADR file: `ADR-0003`, `ADR-0010`, `ADR-0012`, `ADR-0017` all have `## Status` = `Proposed`. All other 14 ADRs (0001, 0002, 0004–0009, 0011, 0013–0016, 0018) are `Accepted`.
   - `docs/architecture/control-manifest.md` (lines 6–7) covers exactly the 14 Accepted ADRs and excludes exactly the 4 Proposed ADRs. Every occurrence of `ADR-0003`, `ADR-0010`, `ADR-0012`, `ADR-0017` in `requirements-traceability.md` is tagged `(Proposed)`, and no Accepted ADR is mis-tagged.
