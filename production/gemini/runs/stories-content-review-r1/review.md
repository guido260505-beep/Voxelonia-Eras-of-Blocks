Verdict: NEEDS REVISION
Blocking: 8   Recommended: 8

## Blocking

1. **False claim against the GDD in Story 004 (mis-settles Partial `TR-content-database-006`)**
   - File: `production/epics/content-database/story-004-era-requirement-rules.md` (Implementation Notes, line 44)
   - Quoted text: `and a requirement may not name a building that unlocks in a later era (unless its count is 0 next to a positive requirement, as AC 8 and AC 9 fixtures show).`
   - Why it is wrong: This is the exact opposite of `design/gdd/content-database.md` Core Rule 6 (line 28), Edge Cases (lines 240–241), AC 8 (line 362), and AC 9 (line 363). The GDD states: *"a zero-count key is allowed only for a building that unlocks in the era being left or earlier, and a zero-count key naming a later-era building or an unknown building is refused."* AC 8 explicitly requires rejecting *"an era whose `need_count` names a building that unlocks in a later era with count 0 alongside a positive requirement such as 1 wood"*, whereas AC 9 accepts a zero-count key only for a building *"unlocked in that era or earlier"*.

2. **False claim against ADR-0006 in Story 011 and `EPIC.md` (`content_version` is not an input to the simulation state hash)**
   - Files: `production/epics/content-database/story-011-content-version.md` (Implementation Notes, line 44) and `production/epics/content-database/EPIC.md` (Governing ADRs table, line 18)
   - Quoted text:
     - Story 011: `The version is an input of the simulation hash through Simulation Core, which reads content_version(); do not hash it here.`
     - `EPIC.md`: `| ADR-0006 | content_version is part of the hash inputs | MEDIUM |`
   - Why it is wrong: `docs/architecture/adr-0006-state-hash-and-hash32.md` Decision 1 (lines 54–63) specifies the exact canonical state-hash stream: the five scalar headers (`seed`, `tick`, `rng_state`, `next_id`, `occupancy_version`), then `factions`, `nodes`, `buildings`, `villagers`, `pending search records`, and `command queue`. `content_version` is not hashed into the simulation state hash; it is a separate FNV-1a 64-bit digest (ADR-0006 Decision 4) stored in the save header alongside `hash` (ADR-0012 Decision 1).

3. **Forward dependency in Story 002 (AC 8 requires era-requirement validators built in Story 004)**
   - File: `production/epics/content-database/story-002-schemas-ids-and-validation.md` (AC 8 line 35, Implementation Notes line 45, Out of Scope line 53, Dependencies lines 86–87)
   - Quoted text: AC 8 requires rejecting `"an era with a present requirements sub-record whose values are all 0"`, `"an era requiring a building that unlocks in a later era"`, `"an era whose need_count names a building that unlocks in a later era with count 0 alongside a positive requirement such as 1 wood"`, and `"the last era having a non-null requirements sub-record"`. Yet line 45 says `"the era rules about requirements are story 004"` and line 53 says `"Story 004: the era requirement rules (present but all-zero sub-record, last era, later-unlocked building) beyond the generic fixtures listed in AC 8"`, while Story 004 depends on Story 002 and owns `src/sim/content/validate_eras.gd`.
   - Why it is wrong: Story 002 cannot pass its own AC 8 without the era-requirement load checks that the later Story 004 builds. Move those load-validation checks into Story 002 (leaving `era_requirements_met` and AC 13–14 in Story 004) or adjust the dependency order so no story relies on a downstream story to pass its own ACs.

4. **Forward dependency in Story 003 (AC 6 requires `content_version` built in Story 011)**
   - File: `production/epics/content-database/story-003-query-api-and-immutability.md` (AC 6 line 37, Implementation Notes line 46, Dependencies lines 84–87)
   - Quoted text: `**AC 6**: GIVEN a loaded database and a game state, WHEN 1,000 queries run, THEN the state hash, the random generator state and the content version are unchanged.`
   - Why it is wrong: `content_version()` is implemented in `production/epics/content-database/story-011-content-version.md`, which depends on Stories 005 and 007 (both downstream of Story 003). Story 003 cannot pass AC 6's `content_version` assertion before Story 011 exists.

5. **Forward dependency in Story 009 (AC 27 and AC 30 require computed W1 built in Story 010)**
   - File: `production/epics/content-database/story-009-world-checks-and-additions.md` (AC 27 line 35, AC 30 line 37, Implementation Notes line 45, Out of Scope line 53, Dependencies lines 85–89)
   - Quoted text: AC 27 requires testing `"W1 to W17, the fixtures of its Acceptance Criterion 18: AREA_MIN 26, 5 or 41 for a kind..."`, and AC 30 requires `"W1 computes minimums 30, 6 and 42 against the data 30, 6 and 45"`. Yet line 45 says `"(W1 is story 010)"` and `"(computed W1 minimums are story 010)"`, line 53 puts `"Story 010: computed W1"` Out of Scope, and Story 010 depends on Story 009.
   - Why it is wrong: Story 009 cannot pass its own AC 27 or AC 30 while W1 is deferred to the downstream Story 010. Either build computed W1 before Story 009 (making Story 009 depend on Story 010, without Story 010 depending on Story 009) or place AC 27/30's W1 coverage in a story that depends on both W2–W17 and W1.

6. **Wrong cross-epic dependency in Story 011**
   - File: `production/epics/content-database/story-011-content-version.md` (Dependencies, line 84)
   - Quoted text: `- Epic dependency (other epic): production/epics/simulation-core/story-002-deterministic-helpers.md (the integer writer shared with the hash)`
   - Why it is wrong: `production/epics/simulation-core/story-002-deterministic-helpers.md` implements `rng.gd` and `units.gd` (`mulberry32`, `floor_div`, `posmod`, tile/time formulas), not the canonical FNV-1a 64-bit integer writer. The canonical integer writer shared with the state hash (`src/sim/core/hash.gd`) is implemented in `production/epics/simulation-core/story-003-state-hash-and-world-hash.md`.

7. **Story 013 has only 1 acceptance criterion (below the `balanced` minimum of 2 for `Type: Integration`)**
   - File: `production/epics/content-database/story-013-content-query-profile.md` (header line 6, Acceptance Criteria line 35)
   - Quoted text: `> **Type**: Integration` with only `AC 22`.
   - Why it is wrong: `.claude/skills/story-readiness/SKILL.md` (Definition of Done, lines 193–200) requires at least 2 acceptance criteria for `Logic` and `Integration` stories at `story_granularity: balanced` (2 to 4 ACs per story), and `ac_below_min` blocks at `standard` workflow. (Compare `production/epics/simulation-core/story-012-tick-cost-profiling.md`, which adds a second `AC-ADR` criterion from ADR-0017.)

8. **Stale/false GDD status claim in `EPIC.md`**
   - File: `production/epics/content-database/EPIC.md` (Overview, line 11)
   - Quoted text: `Note: the GDD is still marked "re-review pending" with 6 open hardening items (owner decision); resolve or accept them before the first story is written.`
   - Why it is wrong: `design/gdd/content-database.md` line 3 is already `Designed (revised 2026-11-30 for terrain, biomes and map parameters; review findings fixed 2026-12-03; re-review APPROVED 2026-12-03)`, and all 13 stories are already written and marked `Ready`.

## Recommended

1. **Clarify Story 002 AC 32 fixture vs Milestone 1 data file**: `production/epics/content-database/story-002-schemas-ids-and-validation.md` (AC 32, line 37) checks `"Chief's Hut capacity is 150 per kind and Stockpile 100, with other buildings absent or 0"`, while `data/content/buildings.json` is not created until Story 005. Note in Story 002's Implementation Notes that AC 32 is verified on a test fixture in Story 002 and re-verified on the real Milestone 1 file in Story 005.
2. **Clarify Story 003 generic `table()` / `entry()` coverage for Story 005 AC 1**: `production/epics/content-database/story-003-query-api-and-immutability.md` (line 46) says `"Implement the queries ... for the six original tables ... The land queries are story 007"`, whereas Story 005 (before Story 007) has AC 1 asserting all 12 tables and all 33 display names. Clarify that generic `table(name)` / `entry(table, id)` work on all 12 tables in Story 003, with the dedicated land/climate/map accessors added in Story 007.
3. **Clarify Story 001 AC 21 read access before Story 003**: `production/epics/content-database/story-001-loader-states-and-file-errors.md` (line 37) tests `"queries still return the loaded values"` while listing Story 003 (the query API) Out of Scope. State that AC 21 uses a minimal raw-table read on `Content` until Story 003 adds the full query API.
4. **Explicitly note `floor_div` for integer division in `src/sim/content/`**: `production/epics/content-database/story-006-derived-figures-and-balance-totals.md` (lines 45, 63) places `src/sim/content/balance_totals.gd` inside `sim/` and respects the no-floats rule for `tiles_per_second` and `seconds`, but does not remind the implementer to use `floor_div` (from `sim-core/story-002`) instead of raw `/` on signed values in `balance_totals.gd`, `validate_terrain.gd`, `validate_world.gd`, and `validate_w1.gd` to stay clean under the ADR-0002 lint test.
5. **Align Story 011 Engine Notes with ADR-0006 verification**: `production/epics/content-database/story-011-content-version.md` (line 22) states `"multiplication wraps silently"`, whereas `docs/architecture/adr-0006-state-hash-and-hash32.md` Engine Compatibility (line 28) requires a unit test verifying that 64-bit signed multiplication wraps modulo 2^64 against published FNV-1a test vectors (falling back to two 32-bit halves if not) and testing the signed offset basis `-3750763034362895579`.
6. **Complete governing ADR headers in Stories 006, 010, 012, and 013**: In `docs/architecture/requirements-traceability.md`, `TR-content-database-012` is covered by `ADR-0016` (omitted from the `ADR Governing Implementation` line of Stories 006, 010, and 013, though Story 013 cites it in notes) and `TR-content-database-009` is covered by `ADR-0007, ADR-0012` (Story 012 lists `ADR-0012, ADR-0006` without `ADR-0007`). Adding those ADRs to the headers makes traceability 1:1.
7. **Mention single-object JSON files in the ADR-0007 summary**: Stories 001–011 and 013 summarize ADR-0007 as `({ "rows": [...] })`, omitting ADR-0007 Decision 1's `"(or a single object for single-row tables)"` for `villager.json`, `start.json`, `climate_bands.json`, `terrain_rules.json`, and `map_params.json`.
8. **Sync `TR-content-database-010` wording ("nine database additions")**: `production/epics/content-database/EPIC.md` (line 38) quotes `docs/architecture/tr-registry.yaml` (`"nine database additions"`), which predates the 2026-12-03 GDD revision that expanded the additions to 13 (`(a)` to `(m)`). Update `tr-registry.yaml` and `EPIC.md` at the next architecture review pass.

## Checked and correct

1. **Exact AC text and 100% coverage**: All 33 acceptance criteria (AC 1 to AC 33) of `design/gdd/content-database.md` appear verbatim (verified character-for-character) and each is covered in exactly one of the 13 stories.
2. **TR-IDs active and complete**: Every `TR-content-database-*` ID cited across the 13 stories exists in `docs/architecture/tr-registry.yaml` with `status: active`, and all 12 requirements (`TR-content-database-001` through `012`) are covered.
3. **Intra-epic dependency graph acyclic and symmetric**: Every `Depends on` link inside `production/epics/content-database/` matches the reciprocal `Unlocks` link, and the graph has no cycles.
4. **Other cross-epic references verified**: `production/epics/simulation-core/story-001`, `story-002` (for `TICK_HZ`/`SUB` in Story 006), `story-003` (for state hash in Story 003), `story-006` (for `new_game(seed)` in Stories 001, 005, 010), `story-010` (for import refusal in Story 001 Out of Scope), and `story-012` (for 1,000-villager profiling in Story 013) all exist and match what is claimed.
5. **Manifest version and ADR statuses current**: Every story embeds `Manifest Version: 2026-12-02` matching `docs/architecture/control-manifest.md`, and all cited ADRs (`ADR-0006`, `ADR-0007`, `ADR-0012`, `ADR-0016`, `ADR-0017`) are `Accepted` (`Last Verified: 2026-12-02`).
6. **Test paths follow `.claude/rules/test-standards.md`**: All 13 stories use the gdUnit4 naming convention `[system]_[feature]_test.gd` under `tests/unit/content_database/` or `tests/integration/content_database/`, and Story 013 names `production/qa/evidence/content-database-profile.md`.
7. **No `sim/` float violations in Stories 006 and 011**: Story 006 explicitly places float display helpers (`tiles_per_second`, `seconds`) in `src/present/content_display.gd` (or a test-only helper), and Story 011 computes `content_version` with integer-only FNV-1a 64-bit.
8. **Story 013 performance wording matches ADR-0017**: Story 013 accurately states p99 gating on the Recommended tier, Minimum tier as second check, owner laptop as an unsupported stress check, 5% relative share of tick p99, ceilings not set until the first Recommended-tier profile, and advisory test status under ADR-0016 Decision 9.
9. **`production/epics/index.md` matches**: Row 2 lists `Content Database | Foundation | content-database | content-database.md | 13 stories | Ready`, matching `EPIC.md` and the 13 story files.
