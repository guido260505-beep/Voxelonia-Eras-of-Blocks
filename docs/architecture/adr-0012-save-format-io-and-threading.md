# ADR-0012: Save format, IO and threading

## Status
Proposed

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); owner approval pending.

## Summary
Saves must be safe, recoverable and not stutter the game. We decide on versioned UTF-8 JSON in `user://saves/`, state exported on the main thread between ticks, encoding and writing of a detached snapshot on a `WorkerThreadPool` task, a same-folder temporary file verified and swapped in with `.bak` recovery, and a staged, validated load committed on the main thread. (Architecture document: ADR-A12.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM (`DirAccess.rename` over an existing file; `FileAccess.store_*` return `bool` since 4.4) |
| **References Consulted** | `docs/engine-reference/godot/breaking-changes.md`, `deprecated-apis.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | NOT SOURCEABLE in the engine reference: atomic replace behaviour of `DirAccess.rename` on Windows/NTFS (OQ-4); test before acceptance; JSON integer round trip without float loss |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0003, ADR-0006, ADR-0007 |
| **Enables** | Menus & Settings, autosave |
| **Blocks** | Save/Load epic |
| **Ordering Note** | Accept after the rename verification |

## Context

### Problem Statement
Save/Load Rules 1 to 13 define the file, naming, background writes, atomic replace, autosave rotation, validation order and request serialisation; snapshot target is 50 ms p99 for export plus hash. Backend facts are GAPs.

### Constraints
- Integer-only canonical STATE; unknown STATE fields refused; unknown header/view fields ignored.
- Slot names normalised (Windows device names, case-insensitive collisions).
- A refused load keeps the previous game.

### Requirements
- Never lose a live save; never block the main thread on disk.

## Decision

1. **Format:** `{ header: {format, generator_version, content_version, tick, hash, saved_at...}, state: {...canonical, ints only...}, view?: {camera...} }` as UTF-8 JSON. Integers larger than 2^53 (64-bit hash) are stored as decimal strings in the header to avoid float loss.
2. **Slots:** `user://saves/<name>.json` plus kind (manual/quick/autosave); autosave rotation by `autosave_seq` with a high-water mark stored outside state in a small `user://saves/index.json`.
3. **Save path:** main thread exports the canonical dictionary and hash between ticks (target 50 ms p99); a `WorkerThreadPool` task encodes JSON and writes `<name>.json.tmp` in the same folder, re-reads and verifies it, then renames the live file to `.bak`, renames the temp to live, and removes `.bak` after success. Failure restores `.bak`.
4. **Requests** are serialised: manual and quick saves keep submission order; redundant autosaves are dropped while one is pending.
5. **Load path:** worker (or main) reads and parses; candidate state and map are staged; validations run in the GDD order (format, schema, ids with `has_id`, versions, domains, integrity hash); the commit replaces the active game on the main thread between frames; success restores jobs and routes, clears events and equalizes positions; failure adds the `player` pause and keeps the old game.
6. **Dirty tracking** clears only for successfully committed snapshots.
7. If rename is not atomic on Windows (verification), keep the `.bak` recovery path as the only guarantee and document it.

### Key Interfaces
```gdscript
func save(slot: String, kind: StringName) -> void     # async result via a SaveResult event for the HUD
func load(slot: String) -> void
func list_slots() -> Array
```

### Implementation Guidelines
- Must never touch `Sim` from the worker thread; only the detached dictionary crosses.
- Must validate every id with `Content.has_id` even at equal content versions.
- Must write temp file in the same folder as the live save.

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
- Recoverable saves; readable files; no main-thread IO.

### Negative
- Rename semantics risk; thread handoff code.

### Neutral
- Integers above 2^53 stored as strings.

## Risks
- Detached snapshot not truly detached (mitigation: deep copy at export; test).
- Power loss between renames (mitigation: `.bak` recovery on next start).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| save-load.md | Core Rules 1 to 7, 10, 12, 13 | Decisions 1 to 6 |
| save-load.md | Formulas `SAVE_SNAPSHOT_MS` 50 ms p99, AC 15 | Main-thread export budget |
| content-database.md | Core Rule 9: ids validated, `content_version` | Decision 5 |
| world-map-generation.md | Core Rule 12: generator version refuses incompatible saves | Validation order |

## Performance Implications
- **CPU**: Export plus hash on main (50 ms p99 target); encode/write off-thread.
- **Memory**: One extra snapshot copy.
- **Load Time**: Load parses on worker where possible.
- **Network**: None.

## Migration Plan
New code.

**Rollback plan**: Superseding ADR for the format with a format version field.

## Validation Criteria
- Save/reload equal hash; corrupted-file and interrupted-write tests; rename verification result recorded.

## Related
- ADR-0006, ADR-0007, `design/gdd/save-load.md`
