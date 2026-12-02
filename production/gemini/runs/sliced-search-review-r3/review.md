Verdict: APPROVED
Blocking: 0   Advisory: 3

## Blocking

None.

## Advisory

1. **Replay completion boundary (`<=` vs `<`) and `expansions_done == 0` wording** — `design/gdd/pathfinding-movement.md`, Detailed Design, Core Rule 13 (Saving, line 84):
   > "or when a replayed search (matching versions) ends in fewer than `expansions_done` expansions."
   A real search that finishes on its `expansions_done`-th expansion is removed from pending records immediately, so it can never be saved as pending with that `expansions_done`. Tightening "fewer than" to "at or before" (`<= expansions_done`) closes that 1-expansion boundary case for tampered saves. In the same paragraph, `"A record with expansions_done == 0 is saved with started_version equal to the occupancy_version of its creation or of its last service visit"` is slightly loose because a record visited by the service either finishes/drops or advances to `expansions_done >= 1`.

2. **Minor redundant parenthetical in activity label prose** — `design/gdd/villager-jobs.md`, Detailed Design, Core Rule 8 (line 70):
   > "`idle` (waiting) first of all when the villager has a pending search record of any class, whatever its route and load ... `idle` otherwise (including waiting for a route)."
   Because the first clause now handles all pending search records regardless of class, the trailing parenthetical `(including waiting for a route)` is redundant (though harmless).

3. **Unamended references in context ADRs (outside the two GDDs)** — `docs/architecture/adr-0017-performance-envelope.md` (Decision table line 59 and GDD Requirements Addressed line 112) still cites `"A* single search | 5 ms p99"`, and `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md` line 138 still reads `"Status stays Proposed until the owner accepts"` while line 4 says `"Accepted"`. (Also noted: `docs/architecture/adr-0008-simulation-tick-and-time.md` listed in the read allowlist does not exist in the repository.)

## Checked and correct

1. **No leftover old rules or numbers presented as current** — Both GDDs remove the old 20,000 budget, the 36,383 overrun bound, the 5 ms per-search ceiling, `"a started search always finishes"`, and synchronous command routes finishing in step (b). Every remaining mention of `36,383`, `5 ms`, or `"a started search always finishes"` is an explicit removal note:
   - `design/gdd/pathfinding-movement.md`, Core Rule 13 (line 76): `"The old rules \"a started search always finishes\" and \"budget plus one search\" no longer exist."`
   - `design/gdd/pathfinding-movement.md`, Tuning Knobs (line 197) and AC 15 (line 247): `"replaces the old 5 ms per-search p99 ceiling"` / `"the old 5 ms per-search p99 ceiling no longer applies"`.
   - `design/gdd/villager-jobs.md`, Core Rule 10 (line 83) and Formulas (line 128): `"The old rule \"a started search always finishes\" and the bound \"budget plus one search (36,383)\" are removed: a tick spends at most 400 expansions."`

2. **Round 1 blocking issues confirmed fixed**:
   - *Replay under changed occupancy*: `design/gdd/pathfinding-movement.md` Core Rule 13 (lines 77, 84), Edge Cases (lines 159–160), AC 21 (line 253); `design/gdd/villager-jobs.md` Core Rule 12 (line 87), Edge Cases (lines 186–187), AC 12 (line 262) all match `ADR-0015` Decision 5b: `occupancy_version` and `started_version` are saved and hashed, replay runs only when versions match, and mismatched partly done records restart from zero at the next service visit in both loaded and uninterrupted games.
   - *Leftover `result != none` save rule*: `design/gdd/villager-jobs.md` AC 13 (line 263) and Open Questions (line 287) now permit `kind = move` with empty `path` and `result = none` when a pending search record exists for that villager (`"a move with empty path requires result != none, or a pending search record for that villager"`).
   - *Movement-slot unreachable fixture and step order*: `design/gdd/villager-jobs.md` Core Rule 2 step 1 (line 44) and AC 7 (line 257), and `design/gdd/pathfinding-movement.md` Core Rule 7 step 0 (line 49) and Core Rule 13 (line 83) consistently state that only `dest`-occupied stops happen in `movement` (reconciled in `jobs` step 1), while all search-ended refusals (`unreachable` and search-ended `blocked`) are delivered in `jobs` step 2 where the service sets `result` and calls `end_job` in the same step.
   - *AC 23 workplace release*: `design/gdd/villager-jobs.md` AC 23 (line 273) correctly states `"(a villager that was assigned before the command lost its workplace place at the command, when set_job replaced its job, Core Rule 3, so no place is released at this later end_job)"`.
   - *Villager Jobs dependency*: `design/gdd/pathfinding-movement.md` Quick reference (line 13) and Dependencies (lines 176, 183, 186) consistently describe the mutual `Hard (mutual)` dependency and note the follow-up edit for systems index row 3, matching `design/gdd/villager-jobs.md` Dependencies (line 201).

3. **Round 2 blocking issues confirmed fixed**:
   - *Workplace place release wording in Villager Jobs Core Rule 3*: `design/gdd/villager-jobs.md` Core Rule 3 (line 52) now reads `"a villager that was assigned before the command already lost its workplace place when set_job replaced its job at the command"`, matching Core Rule 3 (line 50), Core Rule 9 (line 74), and AC 23 (line 273).
   - *Activity label while waiting on any pending search*: `design/gdd/villager-jobs.md` Core Rule 8 (line 70), Formulas table (lines 140–147), Edge Cases (line 183), AC 9 (line 259), and `design/gdd/pathfinding-movement.md` Core Rule 13 (line 79) all make a pending search record of any class (including a replan that retains its old `path`) yield activity `idle` (waiting).
   - *`started_version` for unstarted records*: `design/gdd/pathfinding-movement.md` Core Rule 13 (lines 77, 84), Formulas Variables table (line 128), Edge Cases (lines 159–160), and AC 21 (line 253) specify that `started_version` is set to `occupancy_version` at creation and again at the first service visit with `expansions_done == 0`, while restart and replay apply only when `expansions_done > 0`.

4. **Round 3 additions verified consistent and deterministic**:
   - *Cross-field save validation for class-3 records*: `design/gdd/pathfinding-movement.md` Core Rule 13 (line 84) and AC 21 (line 253) match `design/gdd/villager-jobs.md` Core Rule 9 (line 81), AC 13 (line 263), and Open Questions (line 287): a villager's job `route_goal` and `requested_at` must be non-none and equal to the class-3 pending record's values if and only if a class-3 record exists for that villager; class-2 command routes keep job `route_goal = none` and `requested_at = none`.
   - *`expansions_done` upper bound*: `0` to `MAP_SIZE² − 1` (`16,383` in Milestone 1) is stated consistently in `design/gdd/pathfinding-movement.md` Core Rule 13 (line 84), AC 21 (line 253), and `design/gdd/villager-jobs.md` AC 13 (line 263), Open Questions (line 287); this matches the 16,384-expansion cap because a search completing its 16,384th expansion finishes and is no longer pending.

5. **All budget formulas and worked examples recomputed and verified**:
   - `400 × 3.85 µs = 1,540 µs = 1.54 ms` ("about 1.5 ms"); `2,000 × 3.85 µs = 7.7 ms` (`pathfinding-movement.md` lines 119, 195; `villager-jobs.md` lines 128, 216).
   - Alone search: `ceil(300 / 400) = 1` tick; cap `ceil(16,384 / 400) = ceil(40.96) = 41` ticks (`4.1 s` at 1x) (`pathfinding-movement.md` line 120; `villager-jobs.md` line 133).
   - Command route applied in tick `T`: `T + ceil(e / 400) − 1` gives tick `T` for `e = 300` and tick `T + 2` for `e = 1,000`, walking on the tick after (`villager-jobs.md` AC 23 line 273).
   - Uniform burst of 1,000 searches of `e = 300` with `B = 400`: `400 / 300 = 1.33` per tick; `n(1..8) = 1, 2, 3, 3, 4, 5, 6, 6`; per-tick completions `1, 1, 2, 1, 1, 2, ...`; `completed(749) = floor(299,600 / 300) = 998`, `completed(750) = 1,000`; `n(999) = ceil(299,700 / 400) = 750`, `n(1,000) = ceil(300,000 / 400) = 750` ticks (`75.0 s` to last path set in tick `1250`, `75.1 s` to first movement step in tick `1251` when queued at tick `500`) (`pathfinding-movement.md` line 121; `villager-jobs.md` lines 134, 168, AC 10 line 260).
   - Interrupted burst with a 300-expansion `move` command in tick 502: command finishes in tick 502 leaving 100 expansions for villager 2 (which reaches 200/300 and finishes in tick 503 instead of 502); total `300,300` expansions take `ceil(300,300 / 400) = 751` ticks, so villager 1,000 finishes in tick `1251` instead of `1250` (`villager-jobs.md` line 168, AC 10 line 260).
   - Steady-state risk: `400 × 10 = 4,000` expansions/s vs `1,000 × 300 / 30 = 10,000` expansions/s (`2.5×` pool) (`pathfinding-movement.md` line 262; `villager-jobs.md` line 288).

6. **Edge cases and acceptance criteria verified testable and aligned**:
   - Pending search + new order (cancels immediately; repeated identical order is a no-op), target entity removed (dropped spending 0 expansions, owner handles target-gone in its slot), goal tile occupied / empty stand-next-to goal set (ends `blocked` / `unreachable` spending 0 expansions), group `move` (per-villager search and refusal), save/load determinism and replay, and `pathfinding-movement.md` ACs 1–22 and `villager-jobs.md` ACs 1–24 are all consistent and testable as written.
