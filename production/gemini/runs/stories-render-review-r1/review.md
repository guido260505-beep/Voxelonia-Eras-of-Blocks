Verdict: NEEDS REVISION
Blocking: 6   Recommended: 6

## Blocking

1. **`production/epics/voxel-rendering-models/story-001-palette-and-shade-colours.md` (line 45, Implementation Notes) — False corner-darkening formula and wrong prototype filename**:
   - Quoted text: `"Add the corner darkening factors (1.0, 0.89, 0.76, 0.6) scaled by AO_BRIGHTNESS."` and `"The existing src/voxel/voxel_grid.gd and unit scripts are pre-ADR prototype code that still uses 128 colours: replace the palette, do not extend it."`
   - What is wrong and why: In `design/gdd/voxel-rendering-models.md` (Formulas, line 165), `AO_BRIGHTNESS = [0.6, 0.76, 0.89, 1.0]` **is** the array of corner darkening factors (`shade = AO_BRIGHTNESS[ao_level]`), which scales the vertex colour (ADR-0010 Decision 6). Scaling `(1.0, 0.89, 0.76, 0.6)` by `AO_BRIGHTNESS` would apply the factor twice and fail AC 13. In addition, the existing 128-colour prototype palette file named in `design/gdd/voxel-rendering-models.md` (lines 28 and 376) is `src/voxel/voxel_palette.gd`, not `src/voxel/voxel_grid.gd`; and ADR-0001, ADR-0010, ADR-0018 and `docs/architecture/architecture.md` (OQ-9) state that pre-ADR trial scripts stay as reference only (not deleted or overwritten without the owner) while new production code goes in `src/present/render/palette.gd`.

2. **`production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md` (line 44, Implementation Notes) — Jump threshold contradicts GDD formula and AC 10**:
   - Quoted text: `"snap to curr_pos when the displacement is 256 sub-tile units or more (255 blends; a diagonal step of 180 per axis is 254.56 and blends, 181 per axis is 255.97 and jumps)"`
   - What is wrong and why: In `design/gdd/voxel-rendering-models.md` (Core Rule 9 and Formulas, lines 31, 89, 98), the jump rule is strictly Euclidean distance `|curr_pos − prev_pos| > MAX_STEP` (`> 255`), not `>= 256`. Implementing `"256 sub-tile units or more"` causes a diagonal step of `(181, 181)` (Euclidean distance `255.97 < 256`) to blend instead of jump, failing AC 10 and contradicting the parenthetical right beside it.

3. **`production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md` (lines 36, 83) — Forward dependency on Story 003 for world-scale conversion to pass AC 10**:
   - Quoted text: AC 10 (line 36): `"GIVEN previous 1,408 and current 1,536 sub-tile units, WHEN alpha is 0, 0.25 and 0.999, THEN the drawn positions are 8.8 m, 9.0 m and below 9.6 m..."`; Dependencies (line 83): `"- Depends on: no story of this epic"`.
   - What is wrong and why: Converting sub-tile units to metres (`TILE_CUBES × CUBE_M / SUB = 0.00625 m/sub-unit`) is `TR-voxel-rendering-models-002`, assigned to Story 003 (`story-003-voxel-model-data-and-registry.md`). Story 002 neither depends on Story 003 nor defines the world-scale conversion itself, so it cannot pass AC 10's metre assertions without functionality owned by a later story.

4. **`production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md` (lines 37, 45, 53, 86) — Forward dependency / self-contradiction on quarter-turn rotation**:
   - Quoted text: AC 6 (line 37): `"GIVEN a rotation of 1 quarter turn, THEN width and depth swap."`; Implementation Notes (line 45): `"a quarter turn swaps width and depth."`; Out of Scope (line 53): `"- Story 004: placing, centring and rotating models"`; Dependencies (line 86): `"- Unlocks: production/epics/voxel-rendering-models/story-004-model-placement-and-variation.md, ..."`.
   - What is wrong and why: Story 003 needs quarter-turn rotation to pass its own AC 6, yet explicitly places `"rotating models"` in `Out of Scope` as handled by Story 004 (which depends on Story 003). Either quarter-turn width/depth rotation of `VoxelModel` is implemented in Story 003 (narrowing Story 003's Out of Scope for Story 004 to placement, centring, orientation mapping and id-based variation), or the rotation check must move to Story 004.

5. **`production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md` (line 84), `story-009-frame-update-and-model-lifecycle.md` (line 90), `story-010-simulation-unaffected-by-rendering.md` (line 82) — False claim that Simulation Core is "not yet written as stories"**:
   - Quoted text:
     - Story 002 line 84: `"- Epic dependency (other epic, not yet written as stories): simulation-core story 004 (interpolation formula)"`
     - Story 009 line 90: `"- Epic dependency (other epic, not yet written as stories): simulation-core stories 005 (export/import), 006 (tick scheduler), 009 (frame events)"`
     - Story 010 line 82: `"- Epic dependency (other epic, not yet written as stories): simulation-core story 011 (replay helpers)"`
   - What is wrong and why: `production/epics/index.md` line 8 records `Simulation Core` as `12 stories | Ready`. Calling those dependencies `"not yet written as stories"` is false against `production/epics/index.md`, and prevents `/story-readiness` from validating them as real `Depends on:` file paths (`production/epics/simulation-core/story-NNN-<slug>.md`, per `.claude/docs/templates/story.md` and `.claude/skills/story-readiness/SKILL.md`).

6. **`production/epics/voxel-rendering-models/story-012-rendering-profile-on-the-tiers.md` (line 44, Implementation Notes) — Unsourced hardware specification**:
   - Quoted text: `"and the owner desktop (Ryzen 5 3600, RTX 2060 Super, RAM speed recorded) may be added as an extra reference."`
   - What is wrong and why: Neither `design/gdd/voxel-rendering-models.md` (AC 17, AC 34, Core Rule 14), nor `docs/architecture/adr-0017-performance-envelope.md`, nor `docs/architecture/adr-0010-voxel-rendering-strategy.md`, nor `docs/architecture/control-manifest.md` mentions an `"owner desktop (Ryzen 5 3600, RTX 2060 Super)"`. Those sources define only the Recommended tier, the Minimum tier, and the unsupported owner laptop (`i5-1235U`, integrated UHD). Non-GDD wording in Story 012 must be sourced from the GDD or ADRs.

## Recommended

1. **`production/epics/voxel-rendering-models/EPIC.md` (lines 13–23, Governing ADRs) — Missing `ADR-0007` in Governing ADRs table (and secondary ADR citations in Stories 002, 008, 009)**:
   - `EPIC.md` line 40 cites `ADR-0007` for `TR-voxel-rendering-models-011` and Story 002 Implementation Notes cite `ADR-0007` for `data/presentation_settings.json`, but `EPIC.md`'s Governing ADRs table omits `ADR-0007`. Adding `ADR-0007` there (and noting secondary governing ADRs in Story 002 `ADR-0007`, Story 008 `ADR-0008`, and Story 009 `ADR-0005`) keeps traceability consistent with `docs/architecture/requirements-traceability.md`.

2. **`production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md` (lines 62–64, Files) — Model scripts not listed**:
   - AC 4, AC 5 and AC 6 require models for the villager, every Milestone 1 building (`Chief's Hut`, `Hut`, `Stockpile`, `Gatherers' Camp`), every Milestone 1 resource node, and the placeholder cube, but `## Files` lists only `voxel_model.gd`, `registry.gd`, and the test file. Listing the planned model scripts under `src/present/render/models/` (per ADR-0018 Decision 1) makes the scope clear for `/story-done`.

3. **`production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md` and `story-007-ground-mesh-and-unit-height.md` — Unlisted intra-epic dependencies for shared inputs**:
   - Story 005 bakes AO using `AO_BRIGHTNESS` (ADR-0010 Decisions 6 & 8), which Story 002 loads from `data/presentation_settings.json`, yet Story 005 does not depend on Story 002 (or state that `ao_brightness` is injected as a parameter and wired in Story 009).
   - Story 007 builds ground chunks with `"one material with vertex colours"` and `0.1 m` cubes, yet depends only on Story 006, not on Story 005 (`materials.gd`) or Story 003 (world scale). Adding these dependencies (or clarifying injection) prevents duplicate materials or constants.

4. **`production/epics/voxel-rendering-models/story-006-ground-colour-rules.md` and `story-011-lead-approved-look.md` — Missing cross-epic dependency notes**:
   - Story 006 (AC 26) reads `palette_base(terrain_id)` from Terrain, Biomes & Modifiers (`design/gdd/voxel-rendering-models.md` Core Rule 16 and Dependencies), but its Dependencies section only notes World & Map Generation.
   - Story 011 (AC 23, AC 33) requires `"the strategy camera at calm day"`, but does not note the Camera & Input epic dependency.

5. **`production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md` (line 44, Implementation Notes) — Clarify `simulation-core story 004` boundary and AC 25 formula-consumption scope**:
   - `"The float math lives in present/; the sim-core story 004 owns the shared interpolation function: reuse it."` Clarifying the exact `present/` path/function from `simulation-core` story 004 avoids confusion with ADR-0002's prohibition of floats in `sim/`. Also note that AC 25's `"and are used by the formulas"` is exercised by Stories 001/005 (`AO_BRIGHTNESS`) and Story 008 (`STEP_LENGTH`, `WALK_SPEED_MIN`, `BLEND_RATE`, `TURN_RATE`), while Story 002 validates and exposes the loaded values.

6. **`production/epics/voxel-rendering-models/story-011-lead-approved-look.md` (lines 60, 73) — Evidence filename convention**:
   - `.claude/skills/story-readiness/SKILL.md` (line 209) and `.claude/docs/templates/story.md` (line 99) use `production/qa/evidence/[story-slug]-evidence.md`, whereas Story 011 uses the epic slug `production/qa/evidence/voxel-rendering-models-evidence.md`. Valid, but aligning to `[story-slug]-evidence.md` avoids collisions if another Visual/Feel story is added later.

## Checked and correct

1. **Exact AC text match**: All 32 included acceptance criteria across Stories 001–012 (GDD ACs 1–15, 17–21, 23–34) match `design/gdd/voxel-rendering-models.md` character-for-character, with zero duplicates.
2. **AC granularity**: Every story has 2 to 4 ACs (3, 2, 3, 2, 3, 3, 2, 4, 4, 2, 2, 2), matching `story_granularity: balanced`.
3. **Excluded ACs (16 and 22)**: `EPIC.md` line 62 accurately attributes AC 16 to the Construction epic (provisional in `design/gdd/voxel-rendering-models.md` Core Rule 13 and Open Questions) and AC 22 to the Camera & Input epic (ADR-0011).
4. **TR-ID validity and full coverage**: All 12 `TR-voxel-rendering-models-001` through `012` exist in `docs/architecture/tr-registry.yaml` with `status: active`, and every one is covered by at least one story.
5. **Governing ADR status and alignment**: Every ADR cited in `EPIC.md` and Stories 001–012 (`ADR-0001`, `ADR-0005`, `ADR-0007`, `ADR-0008`, `ADR-0010`, `ADR-0011`, `ADR-0016`, `ADR-0017`, `ADR-0018`) has `## Status: Accepted` and `Last Verified: 2026-12-02`, and each story's primary ADR matches the domain it governs.
6. **Intra-epic dependency graph**: Zero cycles and zero `Depends on:` / `Unlocks:` asymmetries across all 12 stories.
7. **EPIC.md and index.md consistency**: All 12 rows of `EPIC.md`'s Stories table match each story file's title, type, status (`Ready`) and governing ADR; `production/epics/index.md` matches the epic layer, system, GDD, story count (`12 stories`) and status (`Ready`).
8. **Manifest Version, headers and open markers**: Every story has `Manifest Version: 2026-12-02` (matching `docs/architecture/control-manifest.md`), a valid `Estimate` (`S`/`M`/`L`), a valid `Type`, a `## Test Evidence` section, an `## Out of Scope` section, and zero `TBD`/`TODO`/`UNRESOLVED` markers.
9. **Test paths**: All 10 automated test paths follow `.claude/rules/test-standards.md` (`[system]_[feature]_test.gd`) under `tests/unit/voxel_rendering_models/` and `tests/integration/voxel_rendering_models/`.
10. **Performance wording against ADR-0017**: Except for the unsourced owner desktop in Story 012 (Blocking #6), the performance guardrails and Story 012 wording match ADR-0017 (Recommended tier 60 fps / 16.6 ms, Minimum tier 30 fps, owner laptop unsupported stress check, worst normal frame `1 tick + 6 + 1 + 1 = 12 ms`, mean and p99 recorded, NOT SET triangle/draw-call/memory ceilings stay **NOT ASSESSED**, and ADR-0010 pose-bucket fallback gate).
