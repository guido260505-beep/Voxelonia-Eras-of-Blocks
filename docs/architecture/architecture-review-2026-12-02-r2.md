Verdict: CONCERNS
Blocking: 5  Advisory: 10

# Architecture Review, round 2 (2026-12-02)

Mode: full, independent re-derivation (the older `architecture-review-2026-12-02.md` was not relied on).
Workflow: standard. Engine: Godot 4.7.2. Scope: 18 ADRs (14 Accepted, 4 Proposed: 0003, 0010, 0012, 0017), 20 GDDs plus systems-index, `tr-registry.yaml` (240 TRs), `requirements-traceability.md`, `control-manifest.md`, spike evidence and spike code.
Freshness check: not run as a stand-in. Every ADR, the registry and many GDDs changed after the first report, so the first report does not cover this run.
Dependency graph (`adr-dep-graph.sh`): 18 ADRs, no cycle, no `NO_DEPS_SECTION`, no `UNFILLED_DEPS`. `registry.sh validate`: 240 TRs, 0 duplicate, 0 unknown, 0 path_missing.

Why CONCERNS and not FAIL: the verdict is capped at CONCERNS anyway while four ADRs are Proposed. The five blocking items below are real inconsistencies or missing items, but each is a text-level amendment to an ADR, the registry or a GDD. None needs a new design decision, and none is a conflict between two Accepted decisions that cannot be settled by an amendment. If the owner reads "blocking cross-ADR conflict" strictly, B1 (ADR-0006 vs the amended GDDs) could be graded FAIL.

## Blocking

**B1. The sliced-search state (pending search records and `occupancy_version`) has no place in the storage, export order or hash stream.**
- The amended GDDs (pathfinding Core Rule 13, simulation-core line 27, save-load Core Rule 7 and AC 18, villager-jobs) say both are saved and hashed. ADR-0015 5b says the same.
- ADR-0003 Decision 6 fixes the export order as "header fields, factions, nodes, buildings, villagers, queue". ADR-0006 Decision 1 and `control-manifest.md` line 56 repeat that order and say it is "fixed here". Neither names the search records, `occupancy_version`, or the movement records (`dest`, `path` with variable length, `result`).
- ADR-0003 has no accessor for "bump `occupancy_version` on any walkability or occupancy change", no record kind for the search record, and no statement on whether the heap and scratch arrays are excluded (the GDD implies they are, since they are replayed on load).
- ADR-0012 Decision 1 (state shape) and Decision 5 ("restores jobs and routes") do not mention pending records either. `architecture.md` state ownership and `docs/registry/architecture.yaml` list no owner for them.
- Impact: the golden hash tests that ADR-0006 requires cannot be written for a state that contains pending records, and the save round-trip test (GDD AC 18) has no schema to check. Without a fixed position the hash differs between two correct implementations.
- Fix: one amendment to ADR-0006 and ADR-0003 Decision 6 giving a defined position for the movement records, the search records (ordered by villager id, one per villager) and `occupancy_version` (header or state), plus an accessor for the version in ADR-0003. Then regenerate the manifest line.

**B2. ADR-0015 contradicts itself on who owns the search scratch arrays, and nothing bounds the number of suspended searches.**
- Decision 6: "Scratch arrays are allocated once and cleared by a generation counter, not per search." Implementation Guidelines and the GDD: all search state (heap, `g`, parent, open flags) "lives in arrays owned by the search record".
- One shared scratch set can hold only one suspended search. Class order lets a replan or command preempt a half-done lower-class search, so several records can be partly done at once. They need separate arrays (about 64 KB each for `g` and parent on the 128 x 128 map, plus heap), or a rule that preemption restarts the search.
- The ADR states no bound on partly-done records, so memory, load-time replay cost (each replay can be up to 16,383 expansions, about 63 ms) and the "never allocate per search" rule cannot be tested.
- Fix: decide pool-of-N scratch sets with a stated preemption rule, or one resumable search at a time with preempted searches restarted. Write it into Decision 6 and the control manifest.

**B3. The TR registry and the traceability matrix still carry pre-amendment requirements, and the new sliced-search requirements have no TR.**
Stale entries that contradict the amended GDDs (stories embed these texts and `/story-done` checks against them):
- `TR-pathfinding-movement-007` ("synchronously replan once, continuing that tick");
- `TR-pathfinding-movement-009` (refusal order includes `unreachable` and "leave state unchanged on refusal"; now `unreachable` arrives when the search ends and the command is accepted);
- `TR-pathfinding-movement-012` ("target provisional p99 5 ms ... GAP: reconcile");
- `TR-villager-jobs-009` ("command routes and replans remain synchronous");
- `TR-villager-jobs-010` (queue reconstructed from saved job fields; now it is saved search records);
- `TR-villager-jobs-012` ("GAP: route wall-clock budgets");
- `TR-gathering-carrying-003` ("compute initial routes synchronously");
- `TR-construction-006` ("acquire the first route synchronously");
- `TR-save-load-009` ("restore saved jobs and routes": no pending records or replay);
- `TR-simulation-core-001` (state list omits pending records and `occupancy_version`).
- Only `TR-villager-jobs-011` was revised in the registry, and `requirements-traceability.md` row 160 still says 20,000.
- No TR exists for: the one-service-per-tick sliced search (class order, 400 pool), restart on `occupancy_version` change, replay on load, the load-refusal rules for records, and "pending means standing still".
- The matrix totals (240 requirements; 105 Covered) therefore describe the old GDDs. A requirement present in an amended GDD with no TR is a traceability gap by the skill's own rule.
- Fix: revise the ten texts (add `revised: 2026-12-02`), add TRs at the end of the pathfinding, villager-jobs, save-load and simulation-core lists, point them at ADR-0015, ADR-0006 and ADR-0012, and regenerate the matrix.

**B4. ADR-0012 contradicts `save-load.md` on file details, and parts of its Decision are conditional or missing.**
- `.bak` lifecycle: GDD Core Rule 5 renames live to `.bak` "replacing older `.bak`" and the Edge Case on overwriting says the previous file "is kept as `.bak` until the next save of that slot". ADR-0012 Decision 3 "removes `.bak` after success". These give opposite results and different tests (GDD AC 6, AC 11 "backup shown as previous version"). The spike tested only the ADR's variant (delete `.bak`), and never a second save with a `.bak` already present.
- Hash encoding: GDD Core Rule 2 stores the hash as a hexadecimal string; ADR-0012 Decision 1 and the spike say decimal string.
- GDD Core Rule 5: "Renames must be atomic". The spike proves only that rename replaces an existing file. Decision 7 is still written as "if rename is not atomic ... (verification)" and the Verification Required cell still says "test before acceptance".
- Startup recovery ("live missing and `.bak` present: restore", "remove leftover temp", "expose surviving backups") is in the GDD and the spike comment only. ADR-0012 Decision 3 says only "failure restores `.bak`"; startup recovery appears only under Risks.
- Fix: choose one `.bak` rule and one hash encoding, update the GDD or the ADR, and rewrite Decision 7 and the Verification cell from the spike result.

**B5. The reference machine is defined two incompatible ways.**
- The four Spike Results notes (ADR-0003, 0010, 0012, 0017), the ADR-0015 note and the evidence file all say "Reference machine proposed: owner laptop, i5-1235U, UHD", and the evidence file's last table proposes "Accept with this laptop named as reference machine".
- ADR-0017 `Hardware Tiers` (same day, later) says the laptop is below Minimum, "not a supported tier", "a worst case, not the budget base", and that budgets are checked on the Recommended tier (Rule 3).
- Result: no machine is both named and measured. ADR-0017's Summary still promises "one envelope for a named reference machine", and its Verification cell says the spike measures every line (it does not; see the ADR-0017 table).
- Fix: in ADR-0017 state which machine each budget is checked on and why the laptop is a valid proxy (or a deliberately harsher stress case), and change the "Spike Results" wording in the other four ADRs and the evidence file to match.

## Advisory

1. **Search throughput at M1 scale (ADR-0015, ADR-0017).** ADR-0015 itself computes demand of about 10,000 expansions per second (1,000 villagers, 300-expansion trips every 30 s) against a supply of 4,000 per second at 1x. The queue then grows without bound. A 1,000-unit group order takes 1,000 command records, tens of seconds to dispatch (for example 300-expansion routes: about 750 ticks). Raising the pool to the 2,000 safe maximum costs about 7.7 ms per tick, which is above the 4 ms tick row. ADR-0017's row "inside the tick budget" is true only for the default pool. Needs a gather-loop profile and an owner statement on acceptable wait times.
2. **Starvation by restart.** `occupancy_version` rises on every node depletion or building. A search that needs more expansions than the gap between two such changes never finishes, and an `unreachable` answer (41 ticks) is the most exposed. The GDD lists this as a watch item. Add a measurable acceptance criterion (for example a maximum restart count in the 1,000-villager gather fixture).
3. **ADR-0015 text is partly stale.** Key Interfaces keep a synchronous `find_route` and show no service entry point or record API. The Context still describes the 20,000 budget and a synchronous replan. "GDD to be amended" in the requirements table is done. Verification Required still asks for "p99 search time". Validation Criteria lack mid-search save/load, restart-on-version-change and class-order tests (the GDD ACs have them).
4. **ADR-0008 needs no change** (ticks and `alpha` are unaffected, and the pool is counted in expansions, so results are independent of frame batching). Add a test line that a sliced search gives the same result under any frame batching. At the 8-tick cap with a full pool the worst frame is about 8 x (0.96 + 1.5) ms of simulation, which is intended to slow the game, not stutter.
5. **ADR-0005 table row** for pathfinding "refusal order" no longer holds for `unreachable` (it arrives as `result`, not as a command rejection). The two-validations-same-reason rule still holds for the checks that remain.
6. **ADR-0003 Enables list** (0004, 0005, 0006) is not matched by their Depends On lines (removed at acceptance). ADR-0003 Verification Required asks for "movement + jobs + gathering slots" while the spike did movement only (see its table). Harmless, but the dependency columns disagree.
7. **ADR-0017 text:** Summary and Context still say "5 ms search"; `docs/registry/architecture.yaml` registers only `simulation_tick` (ADR-0003 as owner), none of the envelope rows.
8. **`architecture.md` is stale:** OQ-1, OQ-3 and OQ-4 are still open though answered; A15 still mentions the 5 ms search p99; ADR-0004's text and `TR-villager-jobs-006` ("GAP: Simulation Core Rule 3 has not adopted") say the `jobs` slot is not in Simulation Core Rule 3, but `simulation-core.md` Rule 3 now lists it. `TR-camera-input-002` points at `pathfinding-movement.md` (wrong gdd field; pre-existing).
9. **Engine compatibility (Godot 4.7.2):** no conflict found. No deprecated API; `NavigationServer` and `AStarGrid2D` stay forbidden; `Time.get_ticks_usec`, `PackedInt64Array` heap keys, typed `RefCounted` records and `DirAccess.rename` are all used as the engine reference describes or as the spike ran them. Packed-array element writes no longer call setters (4.7), and ADR-0003 and ADR-0015 already avoid relying on them. NOT SOURCEABLE in `docs/engine-reference/godot/`: rename-over-existing behaviour, `JSON.parse_string` number typing, `FileAccess` and `JSON` use from a `WorkerThreadPool` task. The spike answers the first two on Windows 11 and Godot 4.7.2 only; the third was not tested. Other operating systems were not tested.
10. **Spike coverage notes:** `sim_spike.gd` ticks a toy movement loop (8 fields, straight-line steps, no jobs, gathering, occupancy, hash, export or removals); `render_spike.gd` draws 8 box parts per unit, one directional light, no cube-grid parts, no vertex-colour AO, no overlays or HUD. The numbers are lower bounds for the real systems. The records-vs-SoA margin (4x under the mean budget) makes the ADR-0003 conclusion safe regardless.

## Checked and correct

- **(a) Sliced-search consistency.** ADR-0015 Decisions 5 to 5c, the control manifest (lines 140 and 166), `pathfinding-movement.md` Core Rule 13, `villager-jobs.md`, `save-load.md`, `simulation-core.md`, `selection-commands.md`, `gathering-carrying.md`, `construction.md` and `systems-index.md` agree on: 400 pool, class order then `(requested_at, villager_id)`, 16,384 cap, 41-tick worst case, standing still while pending, restart on version change, saved tuple `(villager, route_goal, class, requested_at, expansions_done, started_version)`. Arithmetic checks: 5 ms / 1,300 = 3.85 microseconds per expansion; 400 x 3.85 = 1.54 ms; 16,384 / 400 = 41 ticks. ADR-0004 (route service in the `jobs` slot, after `movement`) and ADR-0008 (frame/tick) are consistent with it. The gaps are in ADR-0003, ADR-0006, ADR-0012 and the registry (B1, B3), not in ADR-0004 or ADR-0008.
- **ADR-0017 table:** 0.96 ms mean + 1.54 ms search = 2.5 ms; p99 1.90 + 1.54 = 3.4 ms, both under the 4 ms tick row. At 1x: 4 + 6 + 1 + 1 = 12 ms under 16.6. At 3x three ticks plus presentation (about 7.4 + 6 ms) fit on the laptop; the 8-tick cap deliberately slows the game.
- **Dependencies:** no cycle. Order from the script: 0001, 0002, 0011, 0003, 0004, 0006, 0009, 0005, 0007, 0008, 0015, 0012, 0013, 0016, 0018, 0010, 0014, 0017. No Accepted ADR depends on a Proposed one. Acceptance order for the four: 0003 first, then 0010 and 0012 (0012 depends on 0003), then 0017 (depends on 0003, 0010, 0015, 0008).
- **(b) Traceability:** structure holds (registry validates, 240 IDs, no duplicate). Coverage of the 240 old requirements is as the first report states; it does not hold for the ten stale and the missing TRs in B3.
- **ADR statuses:** none changed; all four remain Proposed. The control manifest correctly omits their rules and lists them under "ADRs Left Out".
- **ADR-0015 Accepted state:** the amendment text records the owner's chat approval of 2026-12-02. Decision 5b is deterministic in an uninterrupted game and a loaded one (the restart check is on `expansions_done > 0` only, and `started_version` is re-set at the first visit).

## (e) Where the spike findings are written

| Finding | In Decision text? | Where else |
|---|---|---|
| ADR-0012: rename over existing replaces on Windows | No. Decision 3 already uses the `.bak` sequence (works either way); Decision 7 is still conditional ("if rename is not atomic") | Spike Results note only; Verification cell unchanged |
| ADR-0012: JSON numbers are floats, 64-bit hash must be a string | Partly. Decision 1 says integers above 2^53 are decimal strings in the header. The "checked int cast of every other number on load" rule is not in Decision 5 | Spike Results note; ADR-0007 has the cast for content only; GDD says hex, not decimal (B4) |
| ADR-0012: reserved device names (CON) refused | No. Only as a Constraint line ("Slot names normalised"); Decision 2 has no rule | Spike Results note; the full list (CON, PRN, AUX, NUL, COM1-9, LPT1-9, with extensions) is in the GDD only |
| ADR-0012: slot names compared case-folded | No (Constraint line only) | Spike Results note; GDD Core Rule 12 |
| ADR-0003: record layout enough, SoA not needed | No. Decision 3 still reads "only if the spike fails"; Summary still says the table "may be switched" | Spike Results note only. The Decision is still correct as written (conditional), but the recorded outcome lives only in the note |
| ADR-0010: MultiMesh recommended near 1,000 units | No. Decision 4 still says first implementation is one node per part, with MultiMesh as a fallback | Spike Results note only. On the laptop at 1080p the node-per-part p99 equals the frame (16.67 ms), so the Decision text and the measured advice now disagree |
| ADR-0017: hardware tiers | Yes, in a Hardware Tiers section and in Rule 3 | The Decision table and Spike Results still speak of "the reference machine" (B5) |

For the owner to accept 0003, 0010 and 0012, the outcomes above should be moved from the note into the Decision text (or the status line of that Decision), so that the control manifest generator, which reads only Decision text, picks them up.

## What is missing before each Proposed ADR can be accepted

### ADR-0003 Entity and state storage

| Item | Status | What is missing |
|---|---|---|
| Measurement gate (1,000 villagers, mean and p99) | Met for the layout question | 0.96 / 1.90 ms records, 0.59 / 0.92 ms SoA, with 4 ms budget. Toy loop only (advisory 10): no jobs, gathering, occupancy, removals, export or hash. Acceptable because the accessor interface hides the layout |
| Layout decision recorded in Decision text | Missing | Say "records accepted, SoA allowed later" in Decision 3 and the Summary |
| Storage and export of pending search records, `occupancy_version`, movement records | Missing (B1) | Add record kind, accessor, export position |
| Determinism of the layout (replay hash equal for both layouts) | Not needed unless SoA is built | Run only if SoA is built |
| Dependencies | Met | 0001 and 0002 are Accepted |
| Owner decision | Pending | Acceptance is the owner's authority |

### ADR-0010 Voxel rendering strategy

| Item | Status | What is missing |
|---|---|---|
| 1,000 units at 60 fps | Met on the laptop only | Both modes fit 16.6 ms (12.05 / 14.70 ms parts; 3.85 / 6.82 ms MultiMesh); nothing measured on a Minimum or Recommended machine (B5) |
| Realism of the test | Partial | Spike units are 8 boxes, no cube-grid parts from ADR-0018, no vertex AO, no shadows, no overlays or HUD, no sim running in the same frame. Triangle count and memory (named in Verification Required) are not recorded |
| Chunk size chosen from numbers | Missing | Only 16 x 16 tried; Verification Required says to choose from numbers |
| Decision 4 aligned with the evidence | Missing | State which unit mode is the first implementation (MultiMesh recommended by the evidence; Decision still says node per part) |
| Dependencies | Met | 0001, 0008, 0018 Accepted |
| Owner decision | Pending | |

### ADR-0012 Save format, IO and threading

| Item | Status | What is missing |
|---|---|---|
| Rename replaces on Windows | Met (Windows 11, NTFS, Godot 4.7.2) | Not atomicity or power-loss durability; owner must accept ".bak recovery is the guarantee" as the GDD OQ allows. Other platforms untested |
| JSON integer round trip | Met | Make the rule complete in Decision 1 and 5 (all other numbers via checked cast) and settle hex vs decimal with the GDD (B4) |
| Slot-name rules | Met by test | Write the rules and the full device-name list into the Decision |
| `.bak` lifecycle and startup recovery | Conflict (B4) | Pick one rule; write startup recovery into the Decision |
| Pending search records in the file | Missing (B1) | Schema, validation order and refusal rules are in the GDD; add to the ADR |
| Threading and speed | Not tested | `WorkerThreadPool` encode and write, deep-copy detached snapshot, 50 ms p99 export plus hash at 1,000 villagers, JSON size and encode time, `FileAccess` and `JSON` use off the main thread |
| Dependencies | Blocked | ADR-0003 is Proposed; 0003 must be accepted first |
| Owner decision | Pending | |

### ADR-0017 Performance envelope

| Item | Status | What is missing |
|---|---|---|
| Reference machine and tiers | Inconsistent (B5) | Name the machine each budget is checked on; show why the laptop is a valid proxy or run the numbers on a Minimum-class machine |
| Rows measured | Sim and render only | Not measured: save snapshot (50 ms p99), overlays (1 ms), HUD (1 ms), the integrated frame (sim, render and search together), the 3x case, memory |
| Search share | Resolved in design, unproven in play | 1.54 ms at the default pool; steady-state demand is 2.5 times the supply (advisory 1). Needs a gather-loop profile or an owner statement |
| Text cleanup | Missing | Remove "5 ms search" from Summary and Context; update the Verification cell |
| Registry | Missing | Register the envelope rows in `docs/registry/architecture.yaml` |
| Dependencies | Blocked | Needs 0003 and 0010 accepted first (0008 and 0015 already are) |
| After acceptance | Needed | Regenerate the control manifest (it currently leaves out all four ADRs) |
| Owner decision | Pending | |
