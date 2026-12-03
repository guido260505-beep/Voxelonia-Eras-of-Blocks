# ADR-0012: Save format, IO and threading

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Saves must be safe, recoverable and not stutter the game. We decide on versioned UTF-8 JSON in `user://saves/`, state exported on the main thread between ticks in the order fixed by ADR-0003, encoding and writing of a detached snapshot on a `WorkerThreadPool` task, a same-folder temporary file verified and swapped in with a `.bak` of the previous version kept until the next save (as the Save/Load GDD specifies), a startup recovery rule, and a staged, validated load committed on the main thread. The file includes the movement records, the pending search records and `occupancy_version`. (Architecture document: ADR-A12.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM (`DirAccess.rename` over an existing file; `FileAccess.store_*` return `bool` since 4.4; `JSON` number typing) |
| **References Consulted** | `docs/engine-reference/godot/breaking-changes.md`, `deprecated-apis.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Done in the 2026-12-02 spike on Windows 11, NTFS, Godot 4.7.2 (see Decisions 1, 2, 3, 7): rename over an existing file replaces it; JSON returns every number as a float. NOT SOURCEABLE in `docs/engine-reference/godot/` and NOT YET TESTED: atomicity and power-loss durability of rename, other operating systems, use of `FileAccess` and `JSON` from a `WorkerThreadPool` task, and the 50 ms p99 export plus hash at 1,000 villagers |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0003, ADR-0006, ADR-0007 |
| **Enables** | Menus & Settings, autosave |
| **Blocks** | Save/Load epic |
| **Ordering Note** | Accepted 2026-12-02 after ADR-0003 (the state shape follows its export order). The rename verification is done (Decision 7) |

## Context

### Problem Statement
Save/Load Rules 1 to 14 define the file, naming, background writes, safe replace, autosave rotation, validation order and request serialisation; the snapshot target is 50 ms p99 for export plus hash. Backend facts were GAPs; the spike answered some (Decisions 1, 2, 3, 7).

### Constraints
- Integer-only canonical STATE; unknown STATE fields refused; unknown header and view fields ignored.
- Slot names normalised (Windows device names, case-insensitive collisions).
- A refused load keeps the previous game.

### Requirements
- Never lose a live save; never block the main thread on disk.

## Decision

1. **Format.** `{ header: {format, generator_version, content_version, seed, tick, hash, autosave_seq?, saved_at, ...}, state: {...}, view?: {camera...} }` as UTF-8 JSON.
   - **State shape** (the export order of ADR-0003 Decision 6): `state` holds `seed`, `tick`, `rng_state`, `next_id`, `occupancy_version` (scalars, in that order), then the arrays `factions`, `nodes`, `buildings`, `villagers`, `search_records`, `queue`. Each villager row carries its job record and its movement record (`dest`, `path`, `result`) as the last part of the row. Each `search_records` row is exactly the six integers `(villager, route_goal, class, requested_at, expansions_done, started_version)`, one row per villager at most, ascending by villager id, with `route_goal` coded as in ADR-0003 Decision 6. The file stores the same integer values that the hash stream uses (none is -1; `result` is 0 to 3). The search heap, scratch arrays and slot indices are never saved.
   - **Hash encoding:** the header `hash` is a string of 16 lowercase hexadecimal digits of the unsigned 64-bit value (the GDD, Core Rule 2). Parsing is strict (exactly 16 hex digits, else a damaged save). Any other integer that can exceed 2^53 is also a string; `content_version` (a signed 64-bit FNV-1a value, ADR-0006) is stored the same way as `hash`: 16 lowercase hexadecimal digits of the unsigned value. `saved_at` is the real date and time, injected by the frame side when the save is requested (the sim never reads a clock, ADR-0001 and ADR-0002).
   - **JSON numbers are floats** (spike): every other number read from the file goes through a **checked int cast**: finite, integral and inside the domain of its field, else the load is refused as damaged. No value is silently rounded, masked or wrapped.
2. **Slots.** `user://saves/<name>.json` plus kind (manual, quick, autosave); autosave rotation by `autosave_seq`, with the high-water mark stored outside state in a small `user://saves/index.json`. **Names** follow the GDD (Core Rule 12): 1 to 48 characters before normalisation; forbidden file characters become underscores; leading spaces and trailing dots and spaces are stripped; an empty result is refused; `Quick save` and `Autosave 1` to `Autosave 9` are reserved (case-insensitive). **Reserved Windows device names are refused** (spike: a file named `CON` fails to open): `CON`, `PRN`, `AUX`, `NUL`, `COM1` to `COM9`, `LPT1` to `LPT9`, with or without an extension, in any case. **Names are compared case-folded** (spike: `Slot2` and `slot2` are one file): two names that fold to the same filename are one slot and ask for the overwrite confirmation.
3. **Save path** (the GDD sequence, Core Rule 5). The main thread exports the canonical dictionary and hash between ticks (target 50 ms p99, a deep-copied detached snapshot). A `WorkerThreadPool` task then: encodes the JSON; writes `<name>.json.tmp` in the same folder; flushes and closes it; re-reads it and verifies the header and the state hash; if the live file exists, **renames it to `<name>.json.bak`, replacing any older `.bak`**; renames the temp file to live. **The `.bak` is not removed after success: it stays as the previous version until the next save of that slot** (GDD Edge Cases; it is shown as "previous version of [name]"), and it is deleted only with the slot when the player deletes the save. If the second rename fails the `.bak` is renamed back to live; if that restoration fails, the complete `.bak` is kept and its recovery location is reported. The temp file is removed on any failure and the reason is reported.
4. **Requests** are serialised: manual and quick saves keep submission order and are never dropped; a redundant autosave is dropped while another autosave is running or queued or a manual or quick request is pending (GDD Core Rule 13).
5. **Load path.** A worker (or the main thread) reads and parses; the candidate state and map are staged; the checks run in the GDD order (Core Rule 7) and stop at the first failure: (1) read and parse; (2) format version; (3) required fields and types, unknown STATE fields refused, seed and tick; (4) every content id through `Content.has_id`, even at equal content versions; (5) generator version; (6) `build_map(seed)`; (7) the state is valid (every integer against its domain, ids, positions, jobs, movement records, **and the pending search records and `occupancy_version`**: each record has an existing villager, `class` 1 to 3, `requested_at` from 0 to the saved tick, `expansions_done` from 0 to `MAP_SIZE * MAP_SIZE - 1`, `started_version` from 0 to `occupancy_version`, a valid `route_goal`, at most one record per villager, a class-3 record agreeing with its job's `route_goal` and `requested_at`, and the reverse (a job with `route_goal` and `requested_at` set but no class-3 record is refused), and a matching-version record whose replay ends at or before its `expansions_done`-th expansion is refused; **and no more than `MAX_PARTIAL_SEARCHES` records with `expansions_done > 0`**, ADR-0015 Decision 5d); (8) the hash recomputed from the loaded state equals the header's. For every record with `started_version == occupancy_version` the first `expansions_done` expansions are replayed on the staged state (at most 4 x 63 ms = 252 ms at load, once). The commit replaces the active game and map on the main thread between frames; success clears events and equalises `prev_pos` to `curr_pos`, leaves the game paused with the `player` reason, and the services resume from the restored movement and search records; failure adds the `player` pause and keeps the old game.
6. **Dirty tracking** clears only for successfully committed snapshots.
7. **Rename verification, decided from the spike.** `DirAccess.rename` over an existing file **replaces it** on Windows 11, NTFS, Godot 4.7.2 (measured; this is what "replacing older `.bak`" and "temp to live" need). Atomicity and power-loss durability are **not proven and not claimed**: the guarantee is the recovery path, not the rename. **Startup recovery rule**, run before the slot list is built: a leftover `.tmp` is removed; if the live file is missing and a `.bak` exists, the `.bak` is restored to live (renamed); a surviving `.bak` next to a live file stays and is listed as the previous version. Other operating systems are untested; on a backend where rename refuses an existing target this ADR must be amended before release there.

### Key Interfaces
```gdscript
func save(slot: String, kind: StringName) -> void     # async result as a frame-side SaveResult notification object passed to the HUD, NOT a frame_events entry (ADR-0005 allows events only from the simulation)
func load(slot: String) -> void
func list_slots() -> Array
func recover_at_startup() -> void                      # Decision 7
func resolve_slot_name(name: String) -> Dictionary     # {ok, file_name, reason}; Decision 2 rules
```

### Implementation Guidelines
- Must never touch `Sim` from the worker thread; only the detached dictionary crosses.
- Must validate every id with `Content.has_id` even at equal content versions.
- Must write the temp file in the same folder as the live save.
- Must use the checked int cast for every number read; never `int(float)`.
- Must write the state with the same canonical writer as the hash (ADR-0006), so field order cannot differ.

## Alternatives Considered

### Alternative 1: Godot `ResourceSaver` / binary `var_to_bytes`
- **Description**: Native binary.
- **Pros**: Compact, fast.
- **Cons**: Opaque, version-fragile, hard to diff or validate.
- **Estimated Effort**: Low.
- **Rejection Reason**: GDD chooses readable canonical JSON and strict validation.

### Alternative 2: Synchronous save on the main thread
- **Description**: Write inline.
- **Pros**: Simple.
- **Cons**: Frame hitches.
- **Estimated Effort**: Low.
- **Rejection Reason**: Violates the background-write rule.

## Consequences

### Positive
- Recoverable saves; readable files; no main-thread IO; the previous version is always one step back.

### Negative
- Rename atomicity is not guaranteed; thread handoff code; a load costs up to about 0.25 s of replay.

### Neutral
- The hash is stored as a hexadecimal string and every other number goes through a checked cast.

## Risks
- Detached snapshot not truly detached (mitigation: deep copy at export; test).
- Power loss between renames (mitigation: startup recovery, Decision 7).
- `FileAccess` or `JSON` misbehaving off the main thread (not tested; mitigation: the first save story tests it, fallback: encode on the main thread in slices).
- The main-thread export plus hash (50 ms p99 target, about 3 frames at 16.6 ms) is a visible once-per-save hitch; this is accepted. Encoding and writing are off the main thread.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| save-load.md | Core Rules 1 to 7, 10 to 13 | Decisions 1 to 6 |
| save-load.md | Core Rules 1, 7, AC 18: pending search records and `occupancy_version` saved, replayed and validated | Decisions 1 and 5 |
| save-load.md | Formulas `SAVE_SNAPSHOT_MS` 50 ms p99, AC 15 | Main-thread export budget |
| content-database.md | Core Rule 9: ids validated, `content_version` | Decision 5 |
| world-map-generation.md | Core Rule 12: generator version refuses incompatible saves | Decision 5 (step 5) |

## Performance Implications
- **CPU**: Export plus hash on main (50 ms p99 target); encode and write off-thread; load replay up to about 0.25 s once.
- **Memory**: One extra snapshot copy.
- **Load Time**: Parse on worker where possible; replay of at most 4 partly done searches.
- **Network**: None.

## Migration Plan
New code.

**Rollback plan**: Superseding ADR for the format with a format version field.

## Validation Criteria
- Save and reload give an equal hash; a state with pending records round-trips (save-load AC 18) and every refusal case in Decision 5 step 7 is refused.
- Hash strings with the top bit set (for example `ffffffffffffffff`) round-trip; a malformed hash string is refused.
- Second save of a slot with an existing `.bak`: the old `.bak` is replaced by the previous live file; the `.bak` remains after success.
- Corrupted-file and interrupted-write tests between each operation; startup recovery (live missing and `.bak` present: restored; leftover `.tmp`: removed).
- Name tests: every reserved device name with extension and case variants refused; `Slot2` and `slot2` resolve to one slot.
- A float-typed integer in the file (for example `1.5` or `1e3` where an integer is required) is refused.

## Related
- ADR-0003, ADR-0006, ADR-0007, ADR-0015, `design/gdd/save-load.md`

## Spike Results (2026-12-02)

Measured on Windows: `DirAccess.rename` over an existing file replaces it; the live to `.bak`, temp to live sequence and `.bak` recovery work. The spike deleted the `.bak` after success and never made a second save with a `.bak` present; the GDD sequence (keep the `.bak`) is therefore covered by a validation test, not by the spike. JSON returns every number as a float: 64-bit values are strings and small ints go through a checked cast. Slot names refuse reserved device names (`CON` fails to open) and are compared case-folded (`Slot2` and `slot2` are one file). These findings are written into Decisions 1, 2, 3 and 7.

Evidence: `production/qa/evidence/perf-spike-m1-2026-12-02.md`. Measured on the owner laptop (Intel Core i5-1235U, integrated UHD graphics): a stress check below the Minimum tier, not a reference machine. Budgets are checked on the Recommended tier (see ADR-0017 Hardware Tiers). Accepted by the owner on 2026-12-02.
