Verdict: APPROVED
Blocking: 0   Advisory: 3

## Blocking

None.

## Advisory

1. **Stale row index in ADR-0017 GDD Requirements Addressed.** In `docs/architecture/adr-0017-performance-envelope.md` (section `GDD Requirements Addressed`, line 114): `| pathfinding-movement.md | 16,384 expansion cap; per-tick search service 400 expansions (about 1.5 ms), replacing the 5 ms single-search ceiling | Envelope row 3 |`. After splitting out `Catch-up after a stall` as row 3 of the Decision table (line 59), `Route search service` is row 4 (line 60).
2. **Residual "4 ms mean" wording in two summary lines.** ADR-0017 Decision row 1 (line 57) and `docs/architecture/control-manifest.md` Performance Budgets (line 309) now specify `4 ms per tick (gate: p99; the mean is lower)`, matching `simulation-core.md` AC 21. However, `docs/architecture/control-manifest.md` (`Foundation Layer Rules -> Performance Guardrails`, line 161) still reads `Simulation tick: 4 ms mean per tick at 1x`, and `docs/architecture/architecture.md` (`Required ADRs` item 18, line 389) still reads `sim ticks ≤ 4 ms mean per tick at 1,000 villagers`. Align both lines to `p99` for consistency.
3. **ADR-0004 summary table does not yet mention the new-game/load order.** `docs/architecture/adr-0004-tick-scheduler-and-slot-order.md` (`Decision`, line 64) explicitly covers `TR-simulation-core-009`, but its `GDD Requirements Addressed` table (lines 111–116) only cites `simulation-core.md` Core Rules 2 and 3, and `docs/architecture/architecture.md` (Required ADRs table, line 340) does not yet list `TR-simulation-core-009` on ADR-A04's row.

## Checked and correct

1. **B1 — 3x frame arithmetic in ADR-0017 (`docs/architecture/adr-0017-performance-envelope.md`, `Context` line 42, `Decision` lines 57–67, `Spike Results` line 135).** All pass lines and numbers recompute cleanly:
   - 1x row (line 57): `10 ticks per second, so 1/6 tick per frame at 60 fps (a frame runs 0 or 1 tick)` -> worst normal frame `1 × 4 + (6 + 1 + 1) = 12 ms <= 16.6 ms`; mean frame `(10 / 60) × 4 + 8 = 8.667 ms ≈ 8.7 ms`.
   - 3x row (line 58): `30 ticks per second, so 1/2 tick per frame at 60 fps (a frame runs 0 or 1 tick) and 1 tick per frame at 30 fps` -> worst normal frame `1 × 4 + 8 = 12 ms <= 16.6 ms`; mean frame at 60 fps `(30 / 60) × 4 + 8 = 10 ms`; at 30 fps Minimum tier, `1 × 4 + 8 = 12 ms <= 33.3 ms`.
   - Catch-up row (line 59) and Rule 1 (line 67): at 3x one tick interval is `1000 / 30 = 33.3 ms`, so a `100 ms` hitch owes `3` ticks; cap `MAX_TICKS_PER_FRAME = 8` gives `8 × 4 + 8 = 40 ms` for that one frame; 8 ticks/frame sustain 30 ticks/s down to `30 / 8 = 3.75 fps`.
   - Route search service row (line 60) and Spike Results (line 135): `5 ms / 1,300 = 3.85 µs` mean -> `400 × 3.85 µs = 1.54 ms` (`about 1.5 ms`); worst case `65.7 ms / 14,377 = 4.57 µs` -> `400 × 4.57 µs = 1.83 ms` (`1.5 to 1.8 ms`); safe max pool `2,000 × 3.85 µs = 7.7 ms > 4 ms`; spike sums `0.96 + 1.54 = 2.50 ms` mean and `1.90 + 1.54 = 3.44 ms` (`3.4 ms`) p99, both under `4 ms`.
2. **B1 — Control manifest and ADR-0008 agreement.**
   - `docs/architecture/control-manifest.md` (`Foundation Layer Rules -> Performance envelope` line 120, `Performance Guardrails` lines 162–163, `Global Rules -> Performance Budgets` lines 309–317) matches ADR-0017: 0 or 1 tick/frame at 1x and 3x, worst normal frame `4 + 8 = 12 ms <= 16.6 ms`, mean `8.7 ms` (1x) / `10 ms` (3x), 30 fps 3x frame `12 ms of 33.3 ms`, stall catch-up `8 × 4 + 8 = 40 ms`.
   - `docs/architecture/adr-0008-frame-driver-and-time-scaling.md` (`Summary` line 16, `Constraints` line 45, `Performance Implications` line 120) agrees on fixed 10 Hz ticks, `MAX_TICKS_PER_FRAME` default 8, 0 or 1 tick per frame at 3x/60 fps, and `8 x 4 + 8 = 40 ms` catch-up frame.
3. **B2 — Hardware tier wording across art bible and GDDs.** All six target files now match ADR-0017 Hardware Tiers (Recommended = i5-11400 / Ryzen 5 5600, RTX 3060 / RX 6600 XT, 16 GB, 60 fps; Minimum = i5-7500 / Ryzen 5 1600, GTX 970 / RX 470, 8 GB, 30 fps; owner laptop = i5-1235U, integrated UHD, unsupported stress check below Minimum):
   - `design/art/art-bible.md` (`8. Asset Standards -> Technical view`, lines 511–514 and 540): `60 fps on the Recommended tier; 30 fps on the Minimum tier (ADR-0017 Hardware Tiers)` and `The owner laptop (i5-1235U, integrated UHD) is only a stress check below Minimum and is unsupported (ADR-0017 Hardware Tiers)`.
   - `design/gdd/voxel-rendering-models.md` (`Core Rules` Rule 14 line 36, `Acceptance Criteria` AC 17 line 336 and AC 34 line 353, `Open Questions` line 360).
   - `design/gdd/content-database.md` (`Acceptance Criteria` AC 22, line 375).
   - `design/gdd/simulation-core.md` (`Acceptance Criteria` AC 21, line 268).
   - `design/gdd/selection-danger-overlays.md` (`Acceptance Criteria` AC 10, line 234).
   - `design/gdd/systems-index.md` (`High-Risk Systems`, line 200).
4. **TR registry and traceability matrix integrity.**
   - `docs/architecture/tr-registry.yaml`: 251 entries, 251 unique IDs, 0 duplicates.
   - `docs/architecture/requirements-traceability.md`: 251 matrix rows, 251 unique IDs matching `tr-registry.yaml` 1-to-1 (0 missing, 0 extra). Row counts equal the `Coverage Summary` (lines 6–10): 152 Covered (`60.6%`), 0 Proposed-only (`0.0%`), 94 Partial (`37.5%`), 5 Gaps (`2.0%`); sum `152 + 94 + 5 = 251`. `Known Gaps` (lines 270–274) lists the exact 5 Gap IDs.
5. **TR-simulation-core-009 closure by ADR-0004.** `docs/architecture/adr-0004-tick-scheduler-and-slot-order.md` (`Decision`, line 64) explicitly states: `Game start and replacement order (outside ticks): content is loaded and validated; build_map(seed) runs synchronously and outside any tick; then the state is built (new_game(seed), or the staged import on a load, ADR-0012 Decision 5 step 6); then Time Controls starts paused with the player reason and a zero accumulator. The map arrays are immutable, rebuilt from the seed, and never saved or hashed (architecture.md, Data Flow 4).` Together with ADR-0012 Decision 5 step 6, this covers `TR-simulation-core-009`.
6. **Three new TRs and two regraded rows justified.**
   - New TRs: `TR-construction-013` (matches `design/gdd/construction.md` AC 18), `TR-gathering-carrying-013` (matches `design/gdd/gathering-carrying.md` AC 20), and `TR-simulation-core-014` (matches `design/gdd/simulation-core.md` AC 41). All three are genuinely covered by ADR-0003 Decision 7 (`bump_occupancy_version()`), ADR-0006 Decision 1 (hashed in scalar header), and ADR-0015 (restarting partly done searches on `occupancy_version` change).
   - Regraded rows: `TR-simulation-core-010` (`requirements-traceability.md`, line 27) and `TR-gathering-carrying-002` (line 172) are rightly regraded to Partial because ADR-0015 covers only `move_cost_pct_from` (not `effective_speed` or the cost-100 rule) and ADR-0012 contains no gather-phase 0/1/2/4 vs 3 rule.
7. **Repo-wide grep for stale wording (`docs/` and `design/`, excluding `design/gdd/reviews/` and historical review reports).**
   - `integrated GPU, 60 fps`: 0 hits.
   - `3 ticks per frame` / `three ticks per frame`: 0 hits.
   - `minimum-spec` / `minimum spec`: 0 hits.
   - `reference machine`: 7 hits (ADR-0003 line 159, ADR-0010 line 137, ADR-0012 line 150, ADR-0015 line 155, ADR-0017 line 137, `save-load.md` line 216, `voxel-rendering-models.md` line 360), all explicitly stating that the owner laptop is **not** a reference machine or pointing to ADR-0017 Hardware Tiers.
   - `integrated GPU`: 1 hit in `design/art/art-bible.md` line 534, which is a historical note about an unmeasured prototype parade rather than a current hardware target.
