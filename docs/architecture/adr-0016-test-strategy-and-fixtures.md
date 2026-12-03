# ADR-0016: Test strategy and fixtures

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
The GDDs are full of testable acceptance criteria that need a deterministic harness. We decide on gdUnit4 run headless, small fixture databases injected through the real validation path, a fake clock, golden hashes, a replay test for every slot (equal hashes across frame batching, speed and save/load), a `sim/` dependency test, and retained screenshots for visual and UI stories. (Architecture document: ADR-A16.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM (gdUnit4 version for 4.7 to be confirmed at install) |
| **References Consulted** | `.claude/docs/coding-standards.md`, `.claude/engines/engines.tsv` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | gdUnit4 installs and runs headless on 4.7.2 (`GdUnitCmdTool`); command recorded in `project.yaml` |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0002, ADR-0007, ADR-0008 |
| **Enables** | Every story's test evidence; CI |
| **Blocks** | `/test-setup` |
| **Ordering Note** | None |

## Context

### Problem Statement
Coding standards require tests first for gameplay systems, deterministic tests, no hidden I/O and retained screenshots for UI/visual changes. GDD acceptance criteria use fixtures (tiny databases, fake maps, fake clock).

### Constraints
- Tests are deterministic and isolated; no execution-order dependency.
- Naming and folders per `.claude/rules/test-standards.md`; roots `tests/unit`, `tests/integration`.

### Requirements
- Headless run in CI; web checks only when `src/` web code changes.

## Decision

1. **Framework:** gdUnit4 under `addons/gdUnit4`, command per `.claude/engines/engines.tsv`.
2. **Layers of tests:** unit (pure functions and formulas), system tests (a system with a fake or stub neighbour), integration/replay (many systems, hash equality), and evidence (screenshots).
3. **Fixtures:** `tests/fixtures/` holds small content databases loaded through `Content.load_from` (same validation) and fake maps; no inline magic numbers except boundary tests.
4. **Fake clock** injected into `TimeControls`.
5. **Golden values:** `hash32`, a `mulberry32` stream, world hashes for fixed seeds; changing them requires a generator-version bump.
6. **Replay test** for every slot: run N ticks in different frame batches, at different speeds and with save/load in the middle; hashes must be equal at equal ticks.
7. **Dependency test:** scan `sim/` for forbidden identifiers (ADR-0001, ADR-0002).
8. **Coverage rule:** each GDD acceptance criterion maps to a test or an evidence file; the mapping lives in the story.
9. **Profiling tests** record mean and p99 and are advisory until the first profile on the Recommended tier of ADR-0017 (Accepted) exists; budgets are checked there.

### Key Interfaces
Test helpers in `tests/helpers/` (`make_sim(fixture)`, `run_ticks(sim, n)`, `assert_same_hash(a, b)`).

### Implementation Guidelines
- Must not depend on real time, files outside `user://` temp, or random seeds not fixed.
- Must keep each test independent.
- Must name tests per the engine rule.

## Alternatives Considered

### Alternative 1: Custom GDScript runner
- **Description**: Minimal homemade harness.
- **Pros**: No dependency.
- **Cons**: Reporting, CI integration to build.
- **Estimated Effort**: Medium.
- **Rejection Reason**: gdUnit4 is the project standard.

### Alternative 2: Manual playtests only
- **Description**: No automation.
- **Pros**: Cheap now.
- **Cons**: Cannot protect determinism.
- **Estimated Effort**: Low.
- **Rejection Reason**: Determinism needs automated hashes.

## Consequences

### Positive
- Acceptance criteria become executable; regressions caught by hash.

### Negative
- Fixture maintenance.

### Neutral
- Some criteria remain evidence-based.

## Risks
- gdUnit4 compatibility with 4.7.2 (mitigation: verify at install; fallback small runner).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | AC: headless hash tests across batching and replay | Decision 6 |
| content-database.md | Core Rule 8, AC 3: fixture databases through the same path | Decision 3 |
| time-controls.md | Core Rule 9: fake clock | Decision 4 |
| world-map-generation.md | AC: pinned `hash32` and golden map hashes | Decision 5 |
| hud-era-panel.md | Test rule: message catalog coverage, view models | Decision 2 |

## Performance Implications
- **CPU**: Test time only.
- **Memory**: None.
- **Load Time**: None.
- **Network**: None.

## Migration Plan
Run `/test-setup` after acceptance.

**Rollback plan**: Superseding ADR.

## Validation Criteria
- CI green headless; every Logic story has a passing unit test.

## Related
- ADR-0001, ADR-0002, ADR-0017, `.claude/docs/coding-standards.md`
