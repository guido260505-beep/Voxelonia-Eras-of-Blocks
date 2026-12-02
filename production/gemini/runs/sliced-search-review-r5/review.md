Verdict: APPROVED
Blocking: 0   Advisory: 7

## Blocking

None.

## Advisory

1. **`design/gdd/hud-era-panel.md` — Core Rule 11 (Message catalog), line 53 (found via full `design/gdd/*.md` grep):**
   > `| Command rejected, "not walkable" / "blocked" / "unreachable" / "target gone" / "not owner" | "Cannot go there: not walkable", "…: blocked", "…: no way there", "That is gone", "Not yours" | W |`
   Under ADR-0015 Decision 5a and the amended `pathfinding-movement.md`, `selection-commands.md`, `gathering-carrying.md`, and `construction.md`, `"unreachable"` is no longer emitted as a `"command rejected"` reason; it arrives when the search ends via `"villager idle"` (`unreachable`, already covered on line 61: `"A villager is idle: no way there"`). Keeping `"unreachable"` in the `"Command rejected"` formatting row is harmless dead mapping (and AC 5 tests synthetic rows), but removing it would eliminate the last leftover reference to command-level `"unreachable"` across `design/gdd/*.md`.

2. **`design/gdd/workplaces-workers.md` — Core Rule 4 (line 45) and Cross-References (line 224) (found via full `design/gdd/*.md` grep):**
   > `The unit does **not** walk to the building first and no synchronous route is computed at the command: it starts working where it stands in the next workplaces slot`
   > `no synchronous assign route, first non-adjacent node route queued in workplaces`
   The rule itself is still true (`assign` requests no command route), but the adjective "synchronous" is a minor phrasing leftover from before command routes became time-sliced. Replacing "synchronous route" with "command route" would align the wording with `villager-jobs.md` Overview (line 19) and AC 21 (line 271).

3. **`design/gdd/selection-commands.md` — Core Rule 13 (line 71) and Open Questions (line 259):**
   > `This diverges from the exact-match pre-check rule of Simulation Core Core Rule 4 for unreachable (**proposed refinement pending adoption**, Open Questions).`
   Because apply-time validation also no longer answers `"unreachable"` (Core Rule 12: "whether a unit can reach the target is **not known at the command**"), the pre-check and apply-time checks now match on `"unreachable"` (neither answers it). Describing this as a divergence from Simulation Core Core Rule 4's exact-match rule is slightly stale wording.

4. **`design/gdd/gathering-carrying.md` — Core Rule 2 (lines 47–49) and `design/gdd/construction.md` — Core Rule 6 (lines 49–51):**
   > `Every valid unit is accepted at the command: there is no whole-command "unreachable" rejection. Each unit that needed a phase-0 first route has the job gather and its own pending command-route search` (`gathering-carrying.md`, line 48)
   > `For each other valid villager, Construction calls set_job(villager, build, site, none) and requests the first route to a tile orthogonally adjacent to the site's footprint as a command route in step (b)` (`construction.md`, line 49)
   Note a subtle interaction with `pathfinding-movement.md` Core Rule 10 (lines 62, 68) and Core Rule 13 (line 80): for a stand-next-to request whose goal set of walkable, unoccupied orthogonal neighbours is empty, Pathfinding returns immediate `"unreachable"` as a return value (spending 0 expansions, no search record created). Clarifying that the caller immediately calls `end_job(villager, "unreachable")` for that unit in step (b) when the goal set is empty would make the contract completely explicit.

5. **`design/gdd/construction.md` — Open Questions, line 236:**
   > `The The group-build per-unit unreachable rule (end_job("unreachable") when each villager's own search ends) and the no-search pre-check of Core Rule 6 refine Selection & Commands Core Rules 12 and 13 for non-move commands`
   Minor duplicate word typo (`The The`).

6. **Stale `Last Updated` / `Status` metadata headers in amended files:**
   - `design/gdd/simulation-core.md` (lines 3, 5): `> **Status**: Designed (revised 2026-11-30 ...; needs a re-review)` and `> **Last Updated**: 2026-11-30`
   - `design/gdd/save-load.md` (line 5): `> **Last Updated**: 2026-12-01`
   - `design/gdd/selection-commands.md` (line 5): `> **Last Updated**: 2026-12-01`
   - `design/gdd/gathering-carrying.md` (line 5): `> **Last Updated**: 2026-12-01`
   - `design/gdd/systems-index.md` (line 5): `> **Last Updated**: 2026-11-30 (...)`
   Updating these metadata lines to reflect the 2026-12-02 sliced-search amendments will keep document headers accurate.

7. **`design/gdd/gdd-cross-review-2026-12-02.md` — lines 20 and 37 (found via full `design/gdd/*.md` grep):**
   > `| C1 | assign first leg: synchronous route (Jobs) vs queued route (Workplaces) | ...`
   > `- W-C5: performance budgets (4 ms tick, 5 ms search) are not yet one shared envelope.`
   This is a dated historical cross-review report rather than a live system GDD, so leaving it untouched is expected; noted here only for completeness of the full `design/gdd/*.md` grep.

## Checked and correct

1. **Round 4 blocking issue 1 fixed — `design/gdd/gathering-carrying.md` Core Rule 2 (lines 40–49):**
   > `Validation runs in the exact check order target gone, not owner (unreachable is not a check at the command: it arrives per villager when its own search ends)`
   > `request the first route (to stand next to node) as a command route in step (b) of the tick (a search record served in the jobs slot of that tick, sharing the 400-expansion pool; Pathfinding & Movement, Core Rules 5, 10 and 13; Villager Jobs, Core Rules 3 and 9).`
   > `Every valid unit is accepted at the command: there is no whole-command "unreachable" rejection.`
   > `Pre-check (read-only): ... runs checks (a) and (b) (target gone, not owner) only; it runs no route search and never answers "unreachable"`
   Matches ADR-0015 Decision 5–5a, `pathfinding-movement.md` Core Rule 13, and `villager-jobs.md` Core Rules 3 and 9.

2. **Round 4 blocking issue 2 fixed — `design/gdd/gathering-carrying.md` Edge Cases (line 167) and AC 17 (line 262):**
   > `If a group gather order has some reachable and some unreachable units: every valid unit gets the job gather at the command (units starting in phase 2 or already on the same node need no search); each phase-0 unit has its own pending command-route search, the reachable ones walk when their searches finish, and each unreachable unit stops with result = "unreachable" and ends its job with end_job("unreachable") when its own search ends. The command is never rejected "unreachable" as a whole (Core Rule 2).`
   Consistent with Core Rule 2 and AC 17.

3. **Round 4 blocking issue 3 fixed — `design/gdd/construction.md` AC 6 (line 214):**
   > `GIVEN a builder away from the site, WHEN it is ordered to build, THEN it walks beside the site (the route is a command route requested in step (b) and served in the jobs slot of that tick, Pathfinding & Movement Core Rule 13), enters phase 1 on arrival and adds no progress while walking or waiting for a route.`
   Matches `construction.md` Core Rule 6 (line 49) and `villager-jobs.md` Core Rule 9.

4. **Round 4 blocking issue 4 fixed — `design/gdd/selection-commands.md` Game Feel (line 205):**
   > `An order feels instant: the marker is there in the same frame; the villager reacts within 2 ticks (the route is set in the command's tick when its search finishes in the first slice and the first step follows in the next tick: at most 200 ms at 1x, about 67 ms at 3x, plus one frame; a longer search keeps the villager standing for the extra ticks; Simulation Core, Game Feel and AC 26).`
   Matches `simulation-core.md` Game Feel (line 223) and AC 26 (line 273).

5. **No leftover old rules presented as current in any amended or approved GDD (full `design/gdd/*.md` grep):**
   All references to the old `20,000` budget, `36,383` bound, `5 ms` per-search p99 ceiling, `a started search always finishes`, and `representative-unit route search` in `pathfinding-movement.md`, `villager-jobs.md`, `selection-commands.md`, and `construction.md` are explicitly marked as removed/replaced. `content-database.md` line 319 ("Simulation Core sets the latency floor of 1 tick") matches Simulation Core Game Feel's 1-tick command-application floor (before the 2-tick movement reaction).

6. **Names, numbers, and slot order agree with ADR-0015 Decision 5–5c and `pathfinding-movement.md` Core Rule 13:**
   - `ROUTE_BUDGET_EXPANSIONS = 400` (provisional, safe range `100` to `2,000`), per-search cap `16,384` (`MAP_SIZE²`), per-tick cost `400 × 3.85 µs = 1.54 ms` ("about 1.5 ms").
   - Service classes: 1 blocked-path replan, 2 command route, 3 queued automatic trip, then `(requested_at, villager_id)` ascending.
   - Tick slot order: `movement`, `jobs`, `gathering`, `construction`, `workplaces`, `population` (`simulation-core.md` Core Rule 3, `villager-jobs.md` Core Rule 2, `gathering-carrying.md` Core Rule 1).
   - Pending record tuple `(villager, route_goal, class, requested_at, expansions_done, started_version)` and `occupancy_version` (saved and hashed) agree across `simulation-core.md`, `save-load.md`, `pathfinding-movement.md`, and `villager-jobs.md`.
   - `systems-index.md` (row 3 line 34, Core Layer line 104, Circular Dependencies lines 187–191) accurately documents the mutual `Pathfinding & Movement <-> Villager Jobs` slot dependency and its one-way code-level resolution.

7. **Arithmetic verified:**
   - Simulation Core AC 26 (line 273): command submitted after tick `T` -> applied in tick `T+1` step (b) -> route of `<= 400` expansions finishes in tick `T+1` `jobs` slot -> first movement step in tick `T+2` (`curr_pos != prev_pos`), giving 2 ticks (`200 ms` at 1x, `66.7 ms` ≈ `67 ms` at 3x).
   - Worst-case `unreachable`: `ceil(16,384 / 400) = ceil(40.96) = 41` ticks (`4.1 s` at 1x).
   - Uniform burst (`e = 300`, `B = 400`): `400 / 300 = 1.33` per tick; per-tick completion pattern `1, 1, 2, 1, 1, 2, ...`; `ceil(300 × 1,000 / 400) = 750` service ticks (`75.0 s` until last path set, `75.1 s` until last first step); with an interrupting 300-expansion command in tick 502, `ceil(300,300 / 400) = 751` service ticks (finishing in tick 1251).

8. **Save/Load validation agrees 1:1 with `pathfinding-movement.md` Core Rule 13 (line 84) and AC 21 (line 253):**
   `save-load.md` Core Rule 7 step 7 (line 43), State integer domains table (line 71), and AC 18 (line 209) match every single condition: nonnegative `occupancy_version`; existing `villager`; `class` in `1..3`; `requested_at` in `0..saved_tick`; `expansions_done` in `0..MAP_SIZE² − 1` (`16,383` in M1); `started_version` in `0..occupancy_version`; valid `route_goal` (walkable in-bounds tile or well-formed entity id `< next_id`, stale removed id allowed); at most one record per villager; exact biconditional equality between a class-3 record and the villager's job `(route_goal, requested_at)`; `move` with empty `path` and `result = none` requiring a pending search record; and refusal when a matching-version replay ends at or before `expansions_done`.
