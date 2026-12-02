Verdict: NEEDS REVISION
Blocking: 4   Advisory: 7

## Blocking

1. **`design/gdd/gathering-carrying.md` — Detailed Design, Core Rule 2 (lines 40 and 48): leftover synchronous command-route refusal and whole-command `"unreachable"` rejection.**
   - Line 40: `"Validation runs in the exact check order target gone, not owner, unreachable:"`
   - Line 48: `"If **no** valid unit was accepted (every valid unit needed a phase-0 first route and every one was refused \"unreachable\"), reject the **whole** command with \"unreachable\", changing nothing. Otherwise (at least one valid unit was accepted), for each valid unit whose phase-0 first route was refused \"unreachable\", clear its movement record (path empty, dest = none, result = \"unreachable\", emitting \"move stopped\" with \"unreachable\") and end its previous job with end_job(villager, \"unreachable\") (releasing any workplace place and emitting \"villager idle\" with \"unreachable\"; if already idle, it stays idle with result = \"unreachable\" and no \"villager idle\" event, Villager Jobs, Core Rule 3)."`
   - Problem: This directly contradicts line 47 immediately above it (which states that phase 0 calls `set_job` and requests a sliced command route in step (b) served in the `jobs` slot, with `unreachable` arriving when the search ends), contradicts `gathering-carrying.md` AC 17 (line 262: `"every valid unit gets the job and a pending command-route search... and the command is never rejected \"unreachable\" as a whole"`), and contradicts ADR-0015 Decision 5a (`"unreachable and blocked refusals arrive when the search ends, not at the command"`) and `pathfinding-movement.md` Core Rule 13.

2. **`design/gdd/gathering-carrying.md` — Edge Cases (line 167): leftover synchronous group-`gather` whole-command `"unreachable"` rejection.**
   - Line 167: `"- **If a group gather order has some reachable and some unreachable units**: reachable units (and any unit starting in phase 2 or already on the same node) get the job; each unreachable phase-0 unit has its movement record cleared (result = \"unreachable\") and ends its previous job with end_job(\"unreachable\"). The whole command is rejected \"unreachable\" only if no valid unit was accepted (Core Rule 2)."`
   - Problem: Leftover old rule presented as current. Under sliced search, all valid units get the `gather` job and a pending command-route search at the command, each unreachable unit ends its `gather` job when its own search ends, and the whole command is never rejected `"unreachable"`. Contradicts `gathering-carrying.md` AC 17 (line 262), ADR-0015 Decision 5a, and `pathfinding-movement.md` Core Rule 13.

3. **`design/gdd/construction.md` — Acceptance Criteria, AC 6 (line 214): leftover statement that a command route is computed in step (b).**
   - Line 214: `"GIVEN a builder away from the site, WHEN it is ordered to build, THEN it walks beside the site (the route computed in step (b)), enters phase 1 on arrival and adds no progress while walking or waiting for a route."`
   - Problem: Presents synchronous route computation in step (b) as current, contradicting `construction.md` Core Rule 6(c) (line 49: `"requests the first route to a tile orthogonally adjacent to the site's footprint as a **command route** in step (b) (a search record served in the jobs slot of that tick; Pathfinding & Movement, Core Rules 5 and 13; Villager Jobs, Core Rule 9)"`), ADR-0015 Decision 5, and `villager-jobs.md` Core Rule 9 (`"Command routes... are **no longer required to finish in step (b)**: the search is served in the jobs slot of the same tick"`).

4. **`design/gdd/selection-commands.md` — Game Feel (line 205): leftover 1-tick (100 ms / 33 ms) reaction latency contradicting Simulation Core Game Feel and AC 26.**
   - Line 205: `"An order feels instant: the marker is there in the same frame; the villager reacts on the next tick (at most 100 ms at 1x, about 33 ms at 3x, plus one frame; Simulation Core, Game Feel)."`
   - Problem: Wrong latency numbers for sliced search and direct contradiction with the cited `simulation-core.md` Game Feel (line 223: `"the drawn motion between the previous and the current position (Core Rule 10) follows the new order from the second tick (at most 2 ticks: 200 ms at 1x, about 67 ms at 3x), plus at most one 60 fps frame (about 17 ms); a longer search keeps the villager standing for the extra ticks (provisional)"`) and `simulation-core.md` AC 26 (line 273: command applied in `T+1`, path set in `jobs` slot of `T+1`, first movement in `T+2`).

## Advisory

1. **`design/gdd/simulation-core.md` — Detailed Design, Core Rule 3 (line 29): incomplete summary of the `jobs` slot.**
   - Line 29: `"(the jobs slot is owned by Villager Jobs, Core Rule 2: it reconciles move results and serves the queued automatic routes; adopted by ADR-0004)"`
   - Note: With sliced search, the `jobs` slot serves all three search classes (blocked-path replans, command routes, and queued automatic trips), not only queued automatic routes.

2. **`design/gdd/simulation-core.md` — Acceptance Criteria, AC 1 (line 248) and AC 35 (line 282): state field list omits the newly added sliced-search state.**
   - AC 1 (line 248): `"THEN it holds seed, tick, generator state, next id, factions, villagers (current positions only, no previous positions), nodes, buildings and queue"`
   - AC 35 (line 282): `"(only the fields of AC 1, with the nodes created from initial_nodes)"`
   - Note: Core Rule 1 (line 27) was updated to add `the pending route-search records and the occupancy version`, so AC 1 and AC 35 should reflect those fields (or avoid `"only the fields of AC 1"` excluding them).

3. **`design/gdd/gathering-carrying.md` — Edge Cases (line 172) and Acceptance Criteria, AC 4 (line 249): stale word `"synchronous"`.**
   - Line 172: `"the job starts in phase 2 with **no synchronous route computed at step (b)**"`
   - Line 249: `"**no synchronous route to the node** is computed in step (b)"`
   - Note: True for phase 2, but `"synchronous"` is leftover phrasing from when phase 0 computed a synchronous route in step (b); reword to `"no command route is requested in step (b)"` to match Core Rule 2 (line 46).

4. **`design/gdd/selection-commands.md` — Overview (line 19) and Core Rule 13 (line 71): minor leftover phrasing.**
   - Line 19: `"using the same rules except that unreachable is never answered by the pre-check, because route searches are time-sliced (Core Rule 13)."` (Apply time does not answer `unreachable` either.)
   - Line 71: `"using the same rules as apply time as far as the group-move approximation below allows."` (There is no longer a group-move approximation below; Formulas line 127 notes the representative-unit route search was removed.)

5. **`design/gdd/systems-index.md` — Dependency Map, Core Layer item 3 (line 104) and Circular Dependencies (lines 182–186): secondary lists not updated to match row 3.**
   - Line 34 (updated): `"Pathfinding & Movement (inferred) ... Simulation Core, World & Map Generation, Terrain, Biomes & Modifiers, Villager Jobs (its jobs slot runs the sliced search service)"`
   - Line 104 (not updated): `"3. Pathfinding & Movement: depends on Simulation Core, World & Map Generation, Terrain, Biomes & Modifiers"`
   - Note: Dependency Map Core Layer item 3 omits `Villager Jobs`, and Circular Dependencies (lines 182–186) does not note the mutual dependency between Pathfinding & Movement and Villager Jobs.

6. **`design/gdd/save-load.md` — Core Rule 7 step 7 (line 43) and Acceptance Criteria, AC 18 (line 209): minor test/domain detail on `route_goal` and lower bounds.**
   - Line 43: `"a valid route_goal (a tile inside the map or a well-formed entity id lower than the next id)"` (compare `villager-jobs.md` Formulas line 165: `"a walkable tile inside the map, or a well-formed entity id lower than the state's next entity id"`).
   - Line 209 (AC 18): explicitly tests `requested_at` above saved tick and `expansions_done` above `MAP_SIZE² − 1`, but does not explicitly list negative `requested_at`, negative `expansions_done`, or an invalid `route_goal` in its refusal list. Also Overview (line 17) and Core Rule 1(b) (line 31) do not explicitly name pending search records and `occupancy_version` (though Core Rule 1(b) delegates to Simulation Core Core Rule 1).

7. **Stale "needs a follow-up" notes in already-approved reference docs.**
   - `design/gdd/pathfinding-movement.md` Dependencies (line 186): `"the systems index row 3 needs a follow-up edit to add Villager Jobs (not made here)."` (Already done in `systems-index.md` line 34.)
   - `design/gdd/pathfinding-movement.md` Open Questions (line 263): `"Simulation Core (AC 26, command timing) and Selection & Commands (Core Rule 12, partial-unreachable group move) still assume synchronous command routes and need a follow-up amendment"` (Already amended.)
   - `design/gdd/villager-jobs.md` Core Rule 3 (line 52) and Open Questions (lines 287–288): still say Save/Load Core Rule 7, Selection & Commands Core Rule 12, and Simulation Core AC 26 `"need a follow-up"` (Already amended.)
   - `docs/architecture/adr-0015-pathfinding-implementation-and-budgets.md` GDD Requirements Addressed (lines 112–113): still say `"GDD to be amended"` while Spike Results (line 136) says `"GDDs amended and independently reviewed"`.

## Checked and correct

1. **No leftover old budgets or ceilings presented as current across all 9 files.**
   - All occurrences of `5 ms`, `20,000`, `36,383`, and `"a started search always finishes"` in `adr-0015-pathfinding-implementation-and-budgets.md` (lines 37, 42, 58, 112–113, 136), `pathfinding-movement.md` (lines 76, 197, 247), and `villager-jobs.md` (lines 83, 128) are explicitly marked as historical / replaced / removed.

2. **Arithmetic verified across ADR-0015, Pathfinding & Movement, Villager Jobs, and Simulation Core.**
   - **T+2 latency (`simulation-core.md` Game Feel line 223 and AC 26 line 273):** `"WHEN a move command whose route needs at most 400 expansions is submitted right after tick T, THEN it is applied in tick T+1, its path is set in the jobs slot of tick T+1 (first slice of the search service), and in tick T+2 the villager's current position differs from its previous position"`. Verified: tick order is `movement`, `jobs`, `gathering`, `construction`, `workplaces`, `population`; command applied in step (b) of `T+1` creates the search record; `movement` in `T+1` skips the pending unit; `jobs` step 2 in `T+1` completes the `<= 400`-expansion search and sets `path`; `movement` in `T+2` takes the first step so `curr_pos != prev_pos` (at most 2 ticks: 200 ms at 1x, ~67 ms at 3x). Consistent with `villager-jobs.md` AC 23 (line 273, applied in `T` -> path set in `T + ceil(e / 400) - 1`, first step next tick).
   - **Worst-case cap (`adr-0015` Decision 5c line 61; `pathfinding-movement.md` Formulas line 120; `villager-jobs.md` Core Rule 10 line 83 & Formulas line 133):** `ceil(16,384 / 400) = ceil(40.96) = 41` ticks (`4.1 s` at 1x). Exact.
   - **Per-tick cost and burst math (`pathfinding-movement.md` Formulas lines 119–121; `villager-jobs.md` Formulas lines 128–134 & AC 10 line 260):** `400 × 3.85 µs = 1,540 µs = 1.54 ms` ("about 1.5 ms"); `1,000 × 300 / 400 = 750` service ticks (`75.0 s` at 1x, first step at `T + 751 = 75.1 s`); `400 / 300 = 1.33` searches/tick (`1, 1, 2, 1, 1, 2...`). Exact.

3. **Save/Load validation rules match Pathfinding Core Rule 13 and AC 21.**
   - `save-load.md` Core Rule 7 step 7 (line 43), State integer domains table (line 71), and AC 18 (line 209) match `pathfinding-movement.md` Core Rule 13 (line 84) and AC 21 (line 253) and `villager-jobs.md` Core Rule 9 (line 81) and AC 13 (line 263) on:
     - Saved tuple `(villager, route_goal, class, requested_at, expansions_done, started_version)` and `occupancy_version` (saved and hashed);
     - Domains: `occupancy_version >= 0`, existing `villager`, `class` in `1..3`, `requested_at` in `0..saved_tick`, `expansions_done` in `0..MAP_SIZE² − 1` (`16,383` in M1), `started_version` in `0..occupancy_version`, at most one record per villager;
     - Cross-field invariants: job `route_goal` and `requested_at` non-none iff a matching class-3 record exists; `move` with empty `path` requires `result != none` or a pending search record;
     - Replay/restart rule: matching `started_version == occupancy_version` replays `expansions_done` expansions and refuses load if the search ends at or before the `expansions_done`-th expansion; differing `started_version` restarts from zero at next service visit.

4. **Selection & Commands core command/pre-check rules and ACs 11, 13, 18 match sliced search.**
   - `selection-commands.md` Core Rule 11 (lines 60–63), Core Rule 12 (line 69), Core Rule 13 (line 71), Formulas (line 127), Edge Cases (lines 154–156), and ACs 11, 13, 18 (lines 240, 242, 247) all agree: pre-check evaluates target tile once (`not walkable`, `blocked`) and never runs a route search or answers `unreachable`; group `move` never rejects `"unreachable"` as a whole; each valid unit gets a pending search (clearing any old route on a walking unit) and ends `"unreachable"` when its own search ends.

5. **Construction Core Rule 6, Formulas, and AC 9 match sliced search.**
   - `construction.md` Core Rule 6(c) (lines 49–51), Formulas (line 103), and AC 9 (line 217) agree: pre-check runs checks (a) and (b) only with no route search; `build` creates a command-route search record in step (b) served in the `jobs` slot; group `build` never rejects `"unreachable"` as a whole and each unreachable unit ends with `end_job("unreachable")` when its own search ends.
