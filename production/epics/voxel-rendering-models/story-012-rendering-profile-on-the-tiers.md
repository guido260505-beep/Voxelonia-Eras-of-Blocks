# Story 012: Rendering profile: 1,000 units and the whole ground on the tiers

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-012`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0017: Performance envelope ; also ADR-0010: Voxel rendering strategy
**ADR Decision Summary**: Budgets are per rendered frame at 60 fps checked on the Recommended tier (presentation share about 6 ms); each hot path gets a profiling story that records mean and p99 and the machine in production/qa/evidence/. ADR-0010: Ground is static chunked ArrayMesh built once; buildings are one cached merged ArrayMesh per (model id, rotation); resource nodes and units use MultiMesh (per part kind for units); one shared 144-colour palette, few shared materials, ambient occlusion baked into vertex colours; no model LOD.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: Measure on a windowed build; record the machine description and driver.

**Control Manifest Rules (rendering rules)**:
- Required: Run /perf-profile for each hot path and record mean, p99, machine and build in production/qa/evidence/.
- Forbidden: Never accept a failed budget silently: open a performance bug and an ADR amendment.
- Guardrail: Frame 16.6 ms at 60 fps on the Recommended tier; the worst normal frame is 1 tick + 6 + 1 + 1 = 12 ms. Triangle, draw-call and memory ceilings are NOT SET until the first profile.

---

## Acceptance Criteria

*From GDD `design/gdd/voxel-rendering-models.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 17**: GIVEN 1,000 villagers on screen on the Recommended tier of ADR-0017 Hardware Tiers (i5-11400 or Ryzen 5 5600, RTX 3060 or RX 6600 XT, 16 GB, 60 fps) and, as a second check, the Minimum tier (i5-7500 or Ryzen 5 1600, GTX 970 or RX 470, 8 GB, 30 fps); the owner laptop (i5-1235U, integrated UHD) is only a stress check below Minimum and is unsupported, WHEN frames are timed, THEN frame time, draw calls and triangles are written to the profiling report and compared with the budget. The ceilings are NOT SET (art bible, Section 8), so until they exist the result is **NOT ASSESSED**, never a pass, and the story cannot close.
- [ ] **AC 34**: GIVEN the whole 128 × 128 ground with mountains and 1,000 villagers on screen on the Recommended tier of ADR-0017 Hardware Tiers (i5-11400 or Ryzen 5 5600, RTX 3060 or RX 6600 XT, 16 GB, 60 fps) and, as a second check, the Minimum tier (i5-7500 or Ryzen 5 1600, GTX 970 or RX 470, 8 GB, 30 fps); the owner laptop (i5-1235U, integrated UHD) is only a stress check below Minimum and is unsupported, WHEN frames are timed, THEN frame time, draw calls and triangles of the ground and of the units are written to the profiling report and compared with the budget. The ceilings and the ground-mesh strategy (an ADR) are NOT SET, so the result is **NOT ASSESSED**, never a pass, and the story cannot close; the estimate to compare with is about 4.2 million columns and 8.4 million top-face triangles for the whole ground.

---

## Implementation Notes

*Derived from ADR-0017 and the control manifest:*

With 1,000 villagers on screen, and with the whole 128 x 128 ground with mountains plus 1,000 villagers, time frames on the Recommended tier of ADR-0017 (i5-11400 or Ryzen 5 5600, RTX 3060 or RX 6600 XT, 16 GB, 60 fps) and as a second check the Minimum tier (30 fps); the owner laptop is only a stress check below Minimum, and any extra reference machine may be added with its full description (CPU, GPU, RAM and RAM speed, driver). Write frame time (mean and p99), draw calls and triangles of the ground and of the units to the profiling report. The triangle, draw-call and memory ceilings are NOT SET: until the first profile sets them the result is NOT ASSESSED, never a pass. Per ADR-0010: if 1,000 units with real cube-grid parts miss 60 fps on the Recommended tier, add one merged mesh per unit pose bucket.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Simulation tick profile: simulation-core story 012

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- tests/integration/voxel_rendering_models/voxel_rendering_models_profile_test.gd
- production/qa/evidence/

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration (performance)
**Required evidence**: profiling file in `production/qa/evidence/` with frame time, draw calls, triangles, machine and build, and the test `tests/integration/voxel_rendering_models/voxel_rendering_models_profile_test.gd` which records the numbers (advisory per ADR-0016 Decision 9 until the first Recommended-tier profile sets the ceilings)
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`
- Depends on: `production/epics/voxel-rendering-models/story-007-ground-mesh-and-unit-height.md`
- Unlocks: none (leaf story)
