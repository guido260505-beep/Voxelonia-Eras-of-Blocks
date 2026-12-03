Verdict: NEEDS REVISION
Blocking: 1   Recommended: 3

## Blocking

1. **False claim against ADR-0007 and the GDD in Story 002 (`production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md`, line 18)**:
   - Quoted text: `ADR-0007: Presentation values live in a separate validated file \`data/presentation_settings.json\` (not state, not hashed), read with FileAccess and JSON through a checked integer cast.`
   - What is wrong and why: In `design/gdd/voxel-rendering-models.md` (Formulas and Tuning Knobs), all five presentation settings are floating-point values (`STEP_LENGTH = 0.8`, `WALK_SPEED_MIN = 0.05`, `BLEND_RATE = 6` float, `AO_BRIGHTNESS = [0.6, 0.76, 0.89, 1.0]`, `TURN_RATE = 2π`), not integers. In `docs/architecture/adr-0007-content-data-format-and-loader.md`, the checked integer cast (Decision 2) applies to `Content.load_from` for the 12 simulation-facing tables in `data/content/` ("No floats in simulation-facing content"), not to `data/presentation_settings.json` (Decision 5). Reading `data/presentation_settings.json` through a checked integer cast would reject every valid presentation settings file and break AC 25. Fix: replace "through a checked integer cast" with finite numeric / float validation matching the GDD Tuning Knobs ranges.

## Recommended

1. **Slightly inaccurate cross-story note in Story 002 (`production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md`, line 44)**:
   - Quoted text: `AC 25 only validates and exposes the five values here; their use is exercised by stories 001 and 005 (\`AO_BRIGHTNESS\`) and 008 (\`STEP_LENGTH\`, \`WALK_SPEED_MIN\`, \`BLEND_RATE\`, \`TURN_RATE\`).`
   - Why: Story 001 does not depend on Story 002 (it takes `AO_BRIGHTNESS` as a parameter and lists loading it from the settings file as Out of Scope). Only Story 005 (which depends on both 001 and 002) and Story 008 wire the loaded settings into the formulas. Also note that AC 25's clause "and are used by the formulas" is therefore completed end-to-end only once Stories 005 and 008 are done.

2. **Traceability ADR cross-reference in Story 003 (`production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md`, lines 14 and 17)**:
   - Quoted text: `**Requirement**: \`TR-voxel-rendering-models-002\`, \`TR-voxel-rendering-models-003\`` and `**ADR Governing Implementation**: ADR-0018: Procedural model scripts`.
   - Why: `docs/architecture/requirements-traceability.md` maps `TR-voxel-rendering-models-002` to `ADR-0010` (while `ADR-0018` also covers the 0.1 m / 16-cube scale in its Context and GDD Requirements Addressed). Adding `; also ADR-0010: Voxel rendering strategy` would make the story header match `requirements-traceability.md` exactly.

3. **Abbreviated cross-epic paths in Story 009 (`production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`, line 90)**:
   - Quoted text: `- Epic dependency (other epic): \`production/epics/simulation-core/story-005-state-export-and-import.md\`, \`story-006-tick-scheduler-and-game-lifecycle.md\` and \`story-009-frame-event-buffer.md\``
   - Why: The second and third paths omit the `production/epics/simulation-core/` prefix, unlike the template convention (`production/epics/<epic>/story-NNN-<slug>.md`). Using full paths avoids ambiguity with `story-006` and `story-009` of the current epic.

## Checked and correct

1. **Exact AC text match (32 of 34 GDD ACs)**: All 32 acceptance criteria across `story-001` through `story-012` (ACs 1–15, 17–21, 23–34) match the `design/gdd/voxel-rendering-models.md` Acceptance Criteria table character-for-character, with no duplicates and no altered wording.
2. **Omitted ACs (16 and 22) and `EPIC.md` coverage**: AC 16 (construction-site build stages, provisional until Construction GDD) and AC 22 (picking from the blended draw position, owned by Camera & Input / ADR-0011) genuinely belong to those epics, and `production/epics/voxel-rendering-models/EPIC.md` (line 63) documents both accurately.
3. **Granularity (2 to 4 ACs per story)**: Every story has between 2 and 4 acceptance criteria (3, 2, 3, 2, 3, 3, 2, 4, 4, 2, 2, 2), matching `story_granularity: balanced`.
4. **TR-IDs and ADR statuses**: Every `TR-voxel-rendering-models-001` through `012` referenced across `EPIC.md` and the 12 stories exists and is `active` in `docs/architecture/tr-registry.yaml`. Every cited ADR (ADR-0001, 0005, 0007, 0008, 0010, 0017, 0018; plus ADR-0011 in `EPIC.md` and ADR-0016 in Story 012) is `Accepted` with `Last Verified: 2026-12-02`, matching each story's `ADR Version` and `Manifest Version: 2026-12-02`. `TR-voxel-rendering-models-008` is accurately flagged as `Partial` in both `EPIC.md` and Story 008.
5. **Dependency DAG and symmetry**: The within-epic dependency graph across `story-001` through `story-012` is acyclic, every `Depends on` link is mirrored by its `Unlocks` entry, every referenced within-epic story path exists, and no story requires a later story to pass its own unit/integration criteria (other than the explicitly documented settings-wiring note in Story 002).
6. **Test paths and standards**: All automated test files follow `.claude/rules/test-standards.md` (`[system]_[feature]_test.gd` under `tests/unit/voxel_rendering_models/` or `tests/integration/voxel_rendering_models/`), and Story 011 (Visual/Feel) names its retained screenshots and sign-off file `production/qa/evidence/lead-approved-look-evidence.md`.
7. **Sourced wording in Stories 011 and 012 and ADR-0017 performance alignment**: All non-AC text in Story 011 is sourced from GDD ACs 23 and 33 and the Visual/Feel evidence rules. Story 012 accurately matches ADR-0017 (Recommended tier 60 fps / 16.6 ms frame, 6 ms presentation share, 12 ms worst normal frame, Minimum tier 30 fps, owner laptop stress check only, mean and p99 recorded in `production/qa/evidence/`), ADR-0016 Decision 9 (advisory profiling test), ADR-0010 Decision 4 (pose-bucket fallback gate), and keeps unset triangle/draw-call/memory ceilings as `NOT ASSESSED`.
8. **`EPIC.md` and `production/epics/index.md` consistency**: `production/epics/index.md` (12 stories, Ready, Foundation, `voxel-rendering-models.md`) and `EPIC.md` (Governing ADRs table including engine risk levels, GDD Requirements table, Stories table) are consistent with the 12 story files and the ADRs.
9. **Open markers**: No `TBD`, `TODO`, or `UNRESOLVED` markers appear in any of the 12 story files or `EPIC.md`.
