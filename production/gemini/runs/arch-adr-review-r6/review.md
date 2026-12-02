Verdict: NEEDS REVISION
Blocking: 3   Advisory: 5

## Blocking

1. **Contradiction on same-tick repeat pass vs skip-for-this-tick when the `MAX_PARTIAL_SEARCHES` pool is full (`ADR-0015` vs `pathfinding-movement.md` and `villager-jobs.md`).**
   - `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md`, Decision 5d (line 63):
     > "The service **skips starting** a record with `expansions_done == 0` while the pool is full (it keeps its place in the order) and spends the budget on the partly done records in service order. If budget remains after a pass and records were skipped, the pass repeats from the front until the budget is spent or a pass makes no progress."
   - `design/gdd/pathfinding-movement.md`, Core Rule 13, "Partly done searches are bounded" (line 77):
     > "When the service reaches a record with `expansions_done == 0` while every slot is held, it **skips** that record for this tick (it keeps its place in the order) and goes on spending the budget on the partly done records in order, so the 400-expansion budget is still spent in full"
   - `design/gdd/pathfinding-movement.md`, Acceptance Criteria, AC 23 (line 260):
     > "THEN the fifth is skipped in every tick (it holds no arrays and keeps its place), the whole budget of 400 is spent on the four, and it starts in the tick after a slot is freed (a record ended, cancelled, or ended without searching)"
   - `design/gdd/villager-jobs.md`, Core Rule 9 (line 77):
     > "when the service would start a record that has not started while all slots are held, it skips that record this tick and keeps spending the budget on the partly done ones (Pathfinding & Movement Core Rule 13)."
   - Why blocking: when a partly done search finishes or is dropped mid-tick with budget remaining, `ADR-0015` Decision 5d repeats from the front and starts a previously skipped record in the **same tick**, whereas both GDDs and AC 23 say the skipped record is skipped **for this tick** and starts **in the tick after** a slot is freed. Two implementations following the ADR vs the GDDs will produce different `expansions_done` values and different state hashes.

2. **Stale self-contradiction on scratch-array ownership in `design/gdd/pathfinding-movement.md` Core Rule 13.**
   - `design/gdd/pathfinding-movement.md`, Core Rule 13, "Search records" (line 75):
     > "All the state of the search (heap, `g`, parent, open flags, generation counter) is owned by the record, never held in locals, so that the search can resume."
   - Contradicts `design/gdd/pathfinding-movement.md`, Core Rule 13, "Partly done searches are bounded" (line 77):
     > "Each partly done record owns one slot of a pool of that many sets of scratch arrays (heap, `g`, parent, open flags, generation), allocated once; a record that has not started (`expansions_done == 0`) holds no arrays."
   - Contradicts `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md`, Decision 6 (line 69):
     > "**Scratch arrays belong to the pool slots of Decision 5d.** They are allocated once at start (never per search, never per record) and cleared by a per-slot generation counter, not by refilling. A search record does not own arrays; it holds a slot index while it is partly done."
   - Why blocking: line 75 still presents the pre-B2 rule (every record owns scratch arrays) as current, directly contradicting line 77 and `ADR-0015` Decision 6.

3. **`TR-villager-jobs-011` in `docs/architecture/requirements-traceability.md` still shows the stale 20,000-expansion rule.**
   - `docs/architecture/requirements-traceability.md`, Full Matrix (line 167):
     > "| TR-villager-jobs-011 | villager-jobs.md | `ROUTE_BUDGET_EXPANSIONS` shall default to 20,000, start searches only below the used budget and finish each started search, allowing at ... | ADR-0015 | ✅ Covered |"
   - Contradicts `docs/architecture/tr-registry.yaml`, `TR-villager-jobs-011` (line 1090):
     > `requirement: "`ROUTE_BUDGET_EXPANSIONS` shall default to 400 expansions per tick, spent by one sliced search service that suspends and resumes searches (revised 2026-12-02 from 20,000 after the spike)."`
   - Why blocking: wrong number (`20,000` vs `400`) and removed rule ("finish each started search") shown as current in the traceability matrix, contradicting `tr-registry.yaml`, `ADR-0015` Decision 5, and `design/gdd/villager-jobs.md` Core Rule 10 (this exact row was flagged in B3 of `docs/architecture/architecture-review-2026-12-02-r2.md` line 41 and remains unupdated).

## Advisory

1. **Stale "GDD adoption pending" status for `MAX_PARTIAL_SEARCHES`.**
   - `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md`, GDD Requirements Addressed (line 123):
     > "| pathfinding-movement.md | Bound on partly done searches (`MAX_PARTIAL_SEARCHES`, Decision 5d): GDD adoption pending | Decisions 5d, 6 |"
   - `docs/architecture/tr-registry.yaml`, `TR-pathfinding-movement-016` (line 663):
     > `"(ADR-0015 Decision 5d; GDD adoption pending)."`
   - `docs/architecture/requirements-traceability.md`, Full Matrix (line 106): marks `TR-pathfinding-movement-016` as `⚠️ Partial`. All three GDDs (`pathfinding-movement.md`, `villager-jobs.md`, `save-load.md`) have now adopted `MAX_PARTIAL_SEARCHES = 4`.

2. **`ADR-0015` Performance Implications omits the load-time replay cost.**
   - `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md`, Performance Implications (line 131):
     > "- **Load Time**: None."
   - Compare with Decision 5d (line 68: "load-time replay of at most 4 x 16,383 expansions, about 4 x 63 ms = 252 ms") and `ADR-0012` Performance Implications (line 126: "replay of at most 4 partly done searches").

3. **Stale "planned sequence ... delete .bak" wording in the spike evidence file.**
   - `production/qa/evidence/perf-spike-m1-2026-12-02.md`, Section 4 (line 34):
     > "The planned sequence live to .bak, tmp to live, delete .bak also works."
   - `ADR-0012` Decision 3 (line 59) and `design/gdd/save-load.md` Core Rule 5 (line 39) keep `.bak` until the next save (`ADR-0012` Spike Results line 147 clarifies this).

4. **Stale "reference machine / hardware unresolved" notes in older texts (none call the laptop the reference machine).**
   - `docs/architecture/adr-0016-test-strategy-and-fixtures.md`, Decision 9 (line 61): `"advisory until the reference machine is named (ADR-0017)."`; `design/gdd/save-load.md`, AC 15 (line 206) and Open Questions (line 216); `docs/architecture/tr-registry.yaml`, `TR-simulation-core-012` (line 124) and `TR-save-load-012` (line 915). `ADR-0017` Hardware Tiers now names the Recommended tier as the budget check target.

5. **Stale `find_route` and state-ownership references in `architecture.md` and `control-manifest.md`.**
   - `docs/architecture/architecture.md`, Module Ownership (lines 111, 122, 133) and Data Flow section 3 (line 210) still omit `occupancy_version` and pending search records and still reference `find_route(...)`; `docs/architecture/control-manifest.md`, Naming Conventions (line 224) also retains `find_route` as an example for `ADR-0015`.

## Checked and correct

1. **B1 and export order / hash stream / state shape / encodings (`ADR-0003` Decisions 6–8, `ADR-0006` Decisions 1–2, `ADR-0012` Decisions 1 & 5, `save-load.md` Rules 1, 2, 7 & AC 18, `control-manifest.md` line 56, `tr-registry.yaml` `TR-simulation-core-001`/`013`, `TR-save-load-009`/`013`/`014`).**
   - All agree on the exact table order (`seed`, `tick`, `rng_state`, `next_id`, `occupancy_version`, then counts + rows for `factions`, `nodes`, `buildings`, `villagers` ending with job record then movement record `dest`/`path`/`result`, `search_records` ascending by villager id with six integers `(villager, route_goal, class, requested_at, expansions_done, started_version)`, then `queue`), `none = -1`, exclusion of heap/scratch/generation arrays, `route_goal` coding (`tile_index` / `MAP_SIZE² + entity_id` / `-1`), and `occupancy_version()` / `bump_occupancy_version()` accessors.
   - `ADR-0012` Decision 1 (line 56) and `design/gdd/save-load.md` Core Rule 2 (line 33) both require the header `hash` as `"16 lowercase hexadecimal digits of the unsigned 64-bit value"`.

2. **B4 (`.bak` lifecycle, startup recovery, rename verification, slot names) in `ADR-0012` Decisions 2, 3, 5, 7 and `design/gdd/save-load.md` Core Rules 5, 7, 12 and AC 6.**
   - `ADR-0012` Decision 3 (line 59) and `save-load.md` Core Rule 5 (line 39) agree: live is renamed to `.bak` (replacing older `.bak`), temp is renamed to live, `.bak` is kept until the next save of that slot; Decision 7 (line 63) and Core Rule 5 (line 39) / AC 6 (line 197) agree that the guarantee is startup recovery (`.tmp` removed, missing live restored from `.bak`, `.bak` next to live kept as previous version), not atomic rename. Slot-name rules (Windows device names `CON`–`LPT9`, case-folded comparison) match in `ADR-0012` Decision 2 (line 58) and `save-load.md` Core Rule 12 (line 53).

3. **B5 and hardware tiers / stress-check wording (`ADR-0017` Hardware Tiers & Spike Results, `ADR-0003`/`0010`/`0012`/`0015` Spike Results, `production/qa/evidence/perf-spike-m1-2026-12-02.md`).**
   - Every spike note and `production/qa/evidence/perf-spike-m1-2026-12-02.md` (lines 4, 47) now explicitly state: `"Measured on the owner laptop (Intel Core i5-1235U, integrated UHD graphics): a stress check below the Minimum tier, not a reference machine. Budgets are checked on the Recommended tier (see ADR-0017 Hardware Tiers)."`, matching `ADR-0017` Hardware Tiers (lines 138–147) and Rules 2–3 (lines 67–68).

4. **Spike numbers consistency across `perf-spike-m1-2026-12-02.md` and ADRs `0003`, `0010`, `0012`, `0015`, `0017`.**
   - Records `0.96 / 1.90 ms` (SoA `0.59 / 0.92 ms`), one node per part `12.05 ms` (720p) / `14.70 ms` (1080p, p99 `16.67 ms`), MultiMesh `3.85 ms` (720p) / `6.82 ms` (1080p), worst-case A* `14,377` expansions in `65.7 ms` (~`1,300` expansions ≈ `5 ms`, `3.85 µs`/expansion, `400 × 3.85 = 1.54 ms`, `0.96 + 1.54 = 2.5 ms` mean, `1.90 + 1.54 = 3.4 ms` p99) are consistent everywhere. Spike findings for `ADR-0003`, `ADR-0010`, and `ADR-0012` are now written into their Decision texts.

5. **`docs/architecture/tr-registry.yaml` validity and ID coverage in `docs/architecture/requirements-traceability.md`.**
   - `tr-registry.yaml` parses cleanly as YAML (`version: 1`, 248 entries, 0 duplicate IDs, 0 layout violations). All 10 formerly stale TRs from B3 are revised in `tr-registry.yaml` with `revised: "2026-12-02"`, and 8 new TRs (`TR-simulation-core-013`, `TR-pathfinding-movement-013` to `016`, `TR-villager-jobs-013`, `TR-save-load-013` and `014`) were added at the end of their systems' lists. Every one of the 248 IDs appears in `requirements-traceability.md` and the summary counts match (`107 + 42 + 93 + 6 = 248`); only `TR-villager-jobs-011` has stale text in the matrix (Blocking 3).

6. **ADR Status lines.**
   - Confirmed unchanged as `Proposed` on `adr-0003-entity-and-state-storage.md` (line 4), `adr-0010-voxel-rendering-strategy.md` (line 4), `adr-0012-save-format-io-and-threading.md` (line 4), and `adr-0017-performance-envelope.md` (line 4); `control-manifest.md` (line 7) still lists all four under `ADRs Left Out (not Accepted)`.
