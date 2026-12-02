Verdict: NEEDS REVISION
Blocking: 5   Advisory: 8

## Blocking

1. **Save/load replay breaks determinism when occupancy changes while a search is pending** — `design/gdd/pathfinding-movement.md` (Core Rule 13, line 83; Edge Cases, lines 156–157; AC 10, line 238; AC 21, line 249) and `design/gdd/villager-jobs.md` (Core Rule 12, line 87; Edge Cases, line 185; AC 12, line 260); also originates in `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md` (Decision 5b, line 60).
   - Quoted (`pathfinding-movement.md`, Edge Cases, lines 156–157):
     > `If occupancy changes while a search is pending (a building is placed on a tile the partly done search has already passed): the search keeps going on the live occupancy, deterministically; the path it returns may contain a tile that is now occupied, which step 0 of Core Rule 7 catches with one replan when that tile becomes path[0].`
     > `If a game is loaded with a search pending: the saved records (villager, route_goal, class, requested_at, expansions_done) are restored and the first expansions_done expansions are replayed from the villager's tile, so the paths found and the state hash equal those of an uninterrupted game (Core Rule 13).`
   - Why blocking: In tick `T`, the `jobs` slot runs *before* `gathering` and `construction`. If a search executes 400 expansions in tick `T`'s `jobs` slot against occupancy `O1`, and then in tick `T`'s `construction` or `gathering` slot a building is placed or a resource node is depleted (changing occupancy to `O2`), the uninterrupted run continues from its in-memory heap/arrays built under `O1`. Saving at the end of tick `T` and reloading replays the first `expansions_done` expansions against `O2`, which can expand different tiles, finish in fewer than `expansions_done` expansions, return a different path, and diverge in state hash from the uninterrupted run. This breaks determinism and causes AC 10 and AC 21 to fail whenever a save falls between an occupancy change and the end of a pending search.

2. **Leftover old rule contradicting Core Rule 2 and AC 13 on `move` with empty `path` and `result = none`** — `design/gdd/villager-jobs.md` (Open Questions, line 285 vs Core Rule 2, line 44 and AC 13, line 261).
   - Quoted (`villager-jobs.md`, Open Questions, line 285):
     > `Save/Load validation (adopted). ... move with empty path requires result != none.`
   - Quoted (`villager-jobs.md`, Core Rule 2, line 44):
     > `A move job with an empty path and result = none is waiting on its pending search record and is left alone.`
   - Quoted (`villager-jobs.md`, AC 13, line 261):
     > `or kind = move with empty path and result = none and no pending search record for the villager`
   - Why blocking: Under sliced search, a `move` job whose command-route search did not finish in its first slice legitimately has an empty `path` and `result = none` at a tick boundary. Line 285 is a leftover synchronous-search rule presented as adopted Save/Load validation and directly contradicts Core Rule 2 and AC 13.

3. **Leftover old rule and untestable fixture ("`move` stopped in `movement` with `result = 'unreachable'`") plus `jobs`-slot step-order contradiction for failed replans and occupied `move` tile goals** — `design/gdd/villager-jobs.md` (Core Rule 2, lines 44–45; Core Rule 9, lines 78–79; Edge Cases, line 177; AC 7, line 255) and `design/gdd/pathfinding-movement.md` (Core Rule 7 step 0, line 49; Core Rule 9, line 60; Core Rule 13, line 81).
   - Quoted (`villager-jobs.md`, Edge Cases, line 177):
     > `on a move stopped in the movement slot, the jobs slot reconciles result with end_job("blocked") or end_job("unreachable").`
   - Quoted (`villager-jobs.md`, AC 7, line 255):
     > `OR a move stopped in movement with result = "blocked" or "unreachable"`
   - Quoted (`pathfinding-movement.md`, Core Rule 9, line 60):
     > `If dest itself is now occupied (or not walkable, in a future version with dynamic terrain), the unit stops where it is at once, without a search (path and dest cleared, result set to "blocked"). If dest is still walkable and unoccupied but the search ends with no route, the unit stops when the search ends (path and dest cleared, result set to "unreachable").`
   - Quoted (`pathfinding-movement.md`, Core Rule 13, line 81):
     > `On refusal (blocked or unreachable) result is set when the search ends; a replan stops the unit (Core Rule 9), other requesters are told through result (Villager Jobs Core Rule 9).`
   - Quoted (`villager-jobs.md`, Core Rule 9, lines 78–79):
     > `If route_goal names a target entity that no longer exists (or a tile goal that is no longer walkable or is occupied), the request is dropped (spending 0 expansions, even if some expansions were already done): route_goal and requested_at are cleared to none (and a tile goal ends the search with blocked), and the villager is left to the owner's own target-gone handling in its slot later in the same tick (Core Rule 6).`
     > `on refusal (blocked or unreachable), it sets result to the reason and calls end_job(villager, reason)`
   - Why blocking:
     - Under sliced search, `movement` never stops a unit with `"unreachable"` (it only stops immediately with `"blocked"` when `dest` itself is occupied; an `"unreachable"` replan only finishes in step 2 of the `jobs` slot). Thus the AC 7 fixture `"a move stopped in movement with result = 'unreachable'"` is a leftover old rule and cannot occur.
     - In `villager-jobs.md` Core Rule 2 (lines 44–45), step 1 (**Reconcile `move` jobs**) runs *before* step 2 (**Run the route-search service**). `pathfinding-movement.md` line 81 says a failed replan only stops the unit (without calling `end_job`), whereas `villager-jobs.md` line 79 says the service calls `end_job` on refusal; and `villager-jobs.md` line 78 lumps an occupied tile goal into leaving the villager to `"the owner's own target-gone handling in its slot later in the same tick"`, which `kind = move` does not have (step 1 already ran). As written, it is contradictory whether failed replans and occupied `move` tile goals call `end_job` in step 2 of the same tick or remain unreconciled until tick `T + 1` step 1.

4. **Direct contradiction in AC 23 on when an `assigned` villager's workplace place is released on an unreachable `move`** — `design/gdd/villager-jobs.md` (AC 23, line 271 vs Core Rule 3, line 50; also misleading phrasing in Core Rule 3, line 52 and Core Rule 9, line 74).
   - Quoted (`villager-jobs.md`, Core Rule 3, line 50):
     > `Otherwise set_job replaces the previous job at once: if the villager was assigned to a building, it releases its place`
   - Quoted (`villager-jobs.md`, AC 23, line 271):
     > `GIVEN a move command whose route needs e expansions ... GIVEN the search ends unreachable, THEN only then result = "unreachable" is set and end_job("unreachable") runs (releasing any workplace place), never at the command`
   - Why blocking: For a `move` command applied to an `assigned` villager, `set_job` already changes `kind` to `move` and releases the workplace place in step (b) at the command. By the time the `move` search ends `unreachable`, the villager is no longer `assigned` and holds no workplace place. Stating `"only then ... (releasing any workplace place), never at the command"` contradicts Core Rule 3 (line 50) and fails if tested with an `assigned` villager.

5. **Internal contradiction in `pathfinding-movement.md` Dependencies on `Villager Jobs` and the systems index** — `design/gdd/pathfinding-movement.md` (Quick reference, line 13; Dependencies table, line 172; prose, line 182).
   - Quoted (`pathfinding-movement.md`, Dependencies table, line 172):
     > `| Villager Jobs | Hard (mutual) | Owns the jobs slot that runs the single sliced-search service, the budget ROUTE_BUDGET_EXPANSIONS and the queue of automatic trips; this system owns the search, its records and the refusals (Core Rule 13; Villager Jobs Core Rules 9 and 10). |`
   - Quoted (`pathfinding-movement.md`, Dependencies prose, line 182):
     > `The systems index lists this system (row 3) as depending on Simulation Core, World & Map Generation and Terrain, Biomes & Modifiers. This matches the design: this system has no direct dependency on the Content Database, so no index change is needed.`
   - Why blocking: Line 172 adds `Villager Jobs` as a `Hard (mutual)` dependency, directly contradicting line 182 (`"This matches the design ... so no index change is needed"`) and Quick reference line 13 (which omits `Villager Jobs`).

## Advisory

1. **Class priority misstatement in Game Feel** — `design/gdd/villager-jobs.md` (Game Feel, line 225):
   - Quoted: `"the command route of move and of the initial node/site legs of gather and build is served first in the jobs slot (ahead of automatic trips)"`
   - Note: Blocked-path replans (class 1) are served first, ahead of command routes (class 2). Reword to `"ahead of automatic trips (after blocked-path replans)"`.

2. **Owner-approval status mismatch with ADR-0015** — `design/gdd/pathfinding-movement.md` (Cross-References, line 219) vs `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md` (Decision Makers, line 13; Ordering Note, line 37).
   - Quoted (`pathfinding-movement.md`, line 219): `"Sliced search: 400 expansions per tick, service order, pending records, save and replay (owner-approved 2026-12-02)"`
   - Quoted (`adr-0015`, line 13): `"Claude (author, autonomous mode); owner approval pending."`
   - Note: ADR-0015 itself has mixed status text (`Status: Accepted` on line 4 vs `owner approval pending` on line 13 and `Status stays Proposed` on line 138). Align the attribution once ADR-0015 is finalized.

3. **AC 10 combines two incompatible scenarios in one `GIVEN/WHEN/THEN` block** — `design/gdd/villager-jobs.md` (AC 10, line 258).
   - Quoted: `"villager 1 in tick 501, villager 2 in tick 502, villagers 3 and 4 in tick 503, 998 villagers by tick 1249 and the last two in tick 1250 ...; a move command (command class) given in tick 502 with a 300-expansion route is served ahead of the burst, finishes in tick 502, and moves the burst's last villager to tick 1251"`
   - Note: The arithmetic for both cases is correct separately, but if the tick-502 `move` command is injected into the same run, villager 2 only reaches 200/300 expansions in tick 502 and finishes in tick 503 (not 502). Split the tick-502 `move` command into a second `GIVEN` clause so a literal test implementation does not fail.

4. **States and Transitions tables omit pending-search transitions** — `design/gdd/pathfinding-movement.md` (States and Transitions, lines 89–90) and `design/gdd/villager-jobs.md` (States and Transitions, line 106).
   - Quoted (`pathfinding-movement.md`, line 90): `"Leaves when: ... or gets a new route (stays Walking with result = none...)"` — omits that a Walking unit receiving a new command/automatic order has its `path` cleared immediately (Core Rule 13, line 79), entering `Idle` until the search finishes.
   - Quoted (`villager-jobs.md`, line 106): `"or waiting for a queued route (route_goal and requested_at set)"` — omits waiting on a pending command route or replan, where the job record's `route_goal` and `requested_at` are `none`.

5. **Provisional performance machine wording vs ADR-0017 Hardware Tiers** — `design/gdd/pathfinding-movement.md` (AC 15, line 243) and `design/gdd/villager-jobs.md` (AC 17, line 265) vs `docs/architecture/adr-0017-performance-envelope.md` (Decision rule 3, line 68; Hardware Tiers, line 146).
   - Quoted (`pathfinding-movement.md`, AC 15, line 243): `"at most about 1.5 ms in GDScript on the owner laptop, measured by /perf-profile"`
   - Quoted (`adr-0017`, line 146): `"The owner's laptop (i5-1235U, integrated UHD) is below Minimum. It stays a stress check ... Spike numbers measured on it are a worst case, not the budget base."`
   - Note: Both ceilings are marked provisional until `/perf-profile`; note that formal budget gates run on the Recommended tier per ADR-0017.

6. **Missing edge case: stand-next-to target whose last free neighbour becomes occupied while search is pending** — `design/gdd/pathfinding-movement.md` (Edge Cases, line 155) and `design/gdd/villager-jobs.md` (Edge Cases, line 184).
   - Note: Both GDDs cover target entity removal and tile-goal occupation, but do not state whether a resumed stand-next-to search whose target still exists yet has zero free neighbours left is dropped/ended `unreachable` immediately (0 further expansions) or runs up to the 16,384 cap.

7. **Missing edge case: Save/Load validation of pending search records** — `design/gdd/villager-jobs.md` (AC 13, line 261) and `design/gdd/pathfinding-movement.md` (Core Rule 13, line 83).
   - Note: `villager-jobs.md` AC 13 checks the cross-invariant with pending search records, but neither GDD states load-refusal invariants for the saved pending search records themselves (`class` domain, `0 <= requested_at <= current_tick`, `0 <= expansions_done < 16,384`, at most one record per villager, valid `villager` id and `route_goal`).

8. **Redundant/partial Edge Case bullets and un-updated `"not yet designed"` label** — `design/gdd/villager-jobs.md` (Interactions, line 118; Edge Cases, lines 180 and 190).
   - Note: Edge Cases line 180 overlaps line 183 without mentioning cancelling the search record, and line 190 overlaps line 185 without mentioning `expansions_done` replay. Also, `docs/architecture/adr-0008-simulation-tick-and-time.md` listed in the review prompt does not exist in the repository and could not be checked.

## Checked and correct

1. **Old numbers and rules explicitly removed** — `design/gdd/pathfinding-movement.md` (Core Rule 13, line 76; Tuning Knobs, line 193; AC 15, line 243) and `design/gdd/villager-jobs.md` (Core Rule 10, line 83; Formulas, lines 128 and 131).
   - Quoted (`villager-jobs.md`, line 83): `"The old rule 'a started search always finishes' and the bound 'budget plus one search (36,383)' are removed: a tick spends at most 400 expansions."`
   - Quoted (`pathfinding-movement.md`, line 193): `"replaces the old 5 ms per-search p99 ceiling"`
   - Verified: No leftover `20,000`, `36,383`, or `5 ms` ceiling presented as current in either GDD.

2. **All budget and throughput arithmetic** — `design/gdd/pathfinding-movement.md` (Formulas, lines 118–120; Tuning Knobs, line 191; Open Questions, line 258) and `design/gdd/villager-jobs.md` (Core Rule 10, line 83; Formulas, lines 128–134; Examples, line 167; Tuning Knobs, line 214; AC 10, line 258; AC 23, line 271; Open Questions, line 286).
   - Recomputed:
     - `400 × 3.85 µs = 1,540 µs = 1.54 ms` ("about 1.5 ms"); upper range `2,000 × 3.85 µs = 7.7 ms`.
     - Per-search cap: `128² = 16,384`; `ceil(16,384 / 400) = ceil(40.96) = 41` ticks (`4.1 s` at 1x).
     - Uniform `e = 300`, `B = 400`: `400 / 300 = 1.33` searches/tick; `n(1..8) = ceil(3k / 4) = 1, 2, 3, 3, 4, 5, 6, 6`; per-tick completions `1, 1, 2, 1, 1, 2, ...`; `completed(749) = floor(299,600 / 300) = 998`; `n(999) = ceil(299,700 / 400) = 750`; `n(1,000) = ceil(300,000 / 400) = 750` (`75.0 s` to last path set in tick `T + 750`, `75.1 s` to first movement step in tick `T + 751`).
     - Interrupted burst (tick-502 `move` command of 300 expansions): after 750 service ticks (tick 1250), burst received `750 × 400 − 300 = 299,700` expansions (999 searches done); 1,000th finishes in tick 1251.
     - Command-route finishing tick (AC 23): `T + ceil(e / 400) − 1` gives `T` for `e = 300` and `T + 2` for `e = 1,000`.
     - Steady-state risk: `400 × 10 = 4,000` expansions/s vs `1,000 × 300 / 30 = 10,000` expansions/s (`2.5×` the pool).

3. **Core sliced-search contract alignment with ADR-0015 (items 4, 5, 5a, 5c, Implementation Guidelines)** — `design/gdd/pathfinding-movement.md` (Core Rule 13, lines 74–81; AC 19–20, lines 247–248) and `design/gdd/villager-jobs.md` (Core Rules 9–10, lines 72–83).
   - Verified: Single service per tick in the `jobs` slot; `ROUTE_BUDGET_EXPANSIONS = 400` (provisional, safe range 100–2,000), counted in expansions never ms; class order (blocked-path replan, command, queued automatic trip) then `(requested_at, villager_id)`; per-search cap 16,384; resumable state owned by the search record (not locals); pending units stand still; own-tile goals and empty stand-next-to goal sets answered at once without a search; command routes finishing in the first slice set their path in the command tick and walk the next tick.

4. **Pending search cancellation on new order and no-op on repeated identical order** — `design/gdd/pathfinding-movement.md` (Core Rule 13, line 82; Edge Cases, line 154; AC 22, line 250) and `design/gdd/villager-jobs.md` (Core Rule 3, line 50; Edge Cases, line 183; AC 11, line 259).
   - Verified: Consistent across both GDDs and covered by automated acceptance criteria.

5. **Group `move` per-villager handling** — `design/gdd/villager-jobs.md` (Core Rule 3, line 52; Core Rule 4, line 54; Edge Cases, line 178) and `design/gdd/pathfinding-movement.md` (Open Questions, line 259).
   - Verified: Consistent across both GDDs, with follow-up amendment to Selection & Commands Core Rule 12 properly flagged in Open Questions.
