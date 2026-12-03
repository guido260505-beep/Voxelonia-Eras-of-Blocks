# ADR-0007: Content data format and loader

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Costs, rates, eras, buildings, terrain and map parameters must be data, validated all at once at load. We decide on one JSON file per definition table under `data/content/`, parsed with Godot's `JSON`, validated atomically with the GDD checks (V1 to V13, W1 to W17), held immutable, with `StringName` ids at the boundary. (Architecture document: ADR-A07.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW (`FileAccess`, `JSON` unchanged in the relevant ways); `FileAccess.store_*` return `bool` since 4.4 (only matters for writing) |
| **References Consulted** | `docs/engine-reference/godot/breaking-changes.md`, `deprecated-apis.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | JSON integers: Godot's `JSON.parse` returns numbers as `float`; confirm and convert with a checked cast (reject non-integral values) so no float enters `sim/` |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0002, ADR-0006 |
| **Enables** | Every system that reads costs and rates; World generation; Save/Load content checks |
| **Blocks** | Content Database epic and everything reading data |
| **Ordering Note** | Fixes the on-disk path and format that the GDDs left open |

## Context

### Problem Statement
Content Database Core Rules 1 to 10 define twelve tables, stable `[a-z][a-z0-9_]*` ids, integer quantities, atomic validation, immutability, and a `content_version`. The GDD leaves the file format, path and id representation to an ADR (GAPs in the baseline). Presentation settings (STEP_LENGTH etc.) are a separate validated file.

### Constraints
- Tests must inject small fixture databases through the same validation path.
- Declaration order of rows is meaningful (resource order, first missing kind).
- No floats in simulation-facing content.

### Requirements
- Human-editable, diffable, loadable without the editor.

## Decision

1. **Format:** JSON, one file per table: `resources.json, nodes.json, buildings.json, eras.json, villager.json, start.json, terrain_types.json, biomes.json, altitude_bands.json, climate_bands.json, terrain_rules.json, map_params.json` in `data/content/`. Each file is an object `{ "rows": [ {...}, ... ] }` (or a single object for single-row tables); array order is declaration order.
2. **Loader:** `Content.load_from(dir_path: String) -> Result` reads all files with `FileAccess`, parses with `JSON.parse_string`, converts numbers with a checked integer cast, validates everything, and only then publishes the immutable tables. On any problem it returns all diagnostics (table, entry, problem) and publishes nothing.
3. **Validation:** the GDD checks V1 to V13 (land/terrain) and W1 to W17 (map) are code in `sim/content/validate_*.gd`, one function per check, each with a failing fixture test.
4. **Ids:** `StringName` in the API; hot tables may intern to ints later (ADR-0003 spike); `has_id(table, id)` is the guard used by Save/Load.
5. **Presentation settings:** `data/presentation_settings.json`, a separate validated file (not state, not hashed).
6. **Version:** `content_version` per ADR-0006.
7. **Test injection:** `Content.load_from` accepts any directory; tests point to a fixture folder.

### Key Interfaces
```gdscript
func entry(table: StringName, id: StringName) -> Dictionary    # read-only
func table(name: StringName) -> Array                         # declaration order
func tuning(name: StringName) -> int
func era(id: StringName) -> Dictionary
func unlock(...)                                              # per Content Database Core Rule 5
func has_id(table: StringName, id: StringName) -> bool
func content_version() -> int
```

### Implementation Guidelines
- Must never mutate a loaded table; deep-copy before any local edit.
- Must refuse unknown fields and wrong types (GDD Rule 6).
- Must not call World or Terrain functions inside validators beyond what the GDD owner-checks name.

## Alternatives Considered

### Alternative 1: Godot `.tres` Resources
- **Description**: Custom `Resource` classes edited in the editor.
- **Pros**: Editor UI, typed.
- **Cons**: Binary/UID churn in diffs, loads require the engine resource system, harder for external models to edit and review, fixture injection heavier.
- **Estimated Effort**: Medium.
- **Rejection Reason**: Worse for review and for delegated edits.

### Alternative 2: GDScript dictionaries in code
- **Description**: Tables as constants.
- **Pros**: No parsing.
- **Cons**: Not data-driven, no validation path, cannot be tuned without code edits.
- **Estimated Effort**: Lowest.
- **Rejection Reason**: Violates the "data decides numbers" principle and the coding standards.

## Consequences

### Positive
- Plain-text diffable content; models and the owner can edit; one validation path for tests.

### Negative
- Parsing and integer-cast code; a schema per table to maintain.

### Neutral
- JSON numbers need checked conversion.

## Risks
- Float parsing leaks (mitigation: checked cast and tests).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| content-database.md | Core Rules 1 to 6: twelve tables, stable ids, integers, atomic validation | Decisions 1 to 4 |
| content-database.md | Core Rule 8, AC 3: load once, inject fixtures through the same path | Decisions 2, 7 |
| content-database.md | Core Rule 9: `content_version` | Decision 6 |
| terrain-biomes-modifiers.md | Core Rule 1; V1 to V12 | Decision 3 |
| world-map-generation.md | Tuning Knobs; W1 to W17 | Decision 3 |
| voxel-rendering-models.md | Tuning Knobs: separately validated presentation settings | Decision 5 |

## Performance Implications
- **CPU**: One-time load (milliseconds to tens of ms).
- **Memory**: Small.
- **Load Time**: At application start.
- **Network**: None.

## Migration Plan
New files; the web prototype data is reference only.

**Rollback plan**: Swap the loader to another format behind `load_from`.

## Validation Criteria
- Full Milestone 1 fixture loads; each V/W check has a failing fixture; tables are immutable.

## Related
- ADR-0006, `design/gdd/content-database.md`
