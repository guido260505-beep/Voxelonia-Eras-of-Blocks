# Epic: Voxel Rendering & Models

> **Layer**: Foundation
> **GDD**: design/gdd/voxel-rendering-models.md
> **Architecture Module**: render (`src/present/render/`)
> **Status**: Ready
> **Stories**: 12 stories, see the Stories table

## Overview

Voxel Rendering & Models turns the game data into what the player sees: every building, unit and resource node is built from the same 10 cm cube in code, drawn at 60 fps with about 1,000 units on screen while only reading the simulation. This epic builds the palette and materials, the procedural model scripts, the chunked ground, the unit drawing with interpolation, and the frame-event driven model lifecycle.

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0001 | Presentation only reads the simulation | HIGH |
| ADR-0010 | Static chunked ArrayMesh ground; MultiMesh per part kind for units | HIGH |
| ADR-0018 | Procedural model scripts built from voxel shapes in code | HIGH |
| ADR-0008 | Frame driver and presentation speed (0 while paused) | LOW |
| ADR-0005 | Frame events drive model creation and removal | LOW |
| ADR-0007 | Presentation settings in a separate validated file (story 002) | LOW |
| ADR-0017 | Performance envelope: 6 ms presentation share, hardware tiers | MEDIUM |

All listed ADRs are Accepted.

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-voxel-rendering-models-001 | Rendering shall run after frame ticks using read-only queries and events, consume no simulation randomness and support headless model construction with identical simulation hashes. | ADR-0001,ADR-0018 ✅ |
| TR-voxel-rendering-models-002 | Model placement shall consistently convert 0.1 m cubes, 16 cubes per tile and 256 sub-tile units per tile onto world +X east and +Z south. | ADR-0010 ✅ |
| TR-voxel-rendering-models-003 | Runtime shape scripts shall resolve models by content id or unit kind, reuse shared shape blocks and assert missing models in tests while supplying a placeholder in other builds. | ADR-0018 ✅ |
| TR-voxel-rendering-models-004 | Building models shall use occupied bounding boxes, north-west footprint anchors, cube-grid centring and quarter-turn rotation with width/depth swaps. | ADR-0018 ✅ |
| TR-voxel-rendering-models-005 | Meshes shall use the shared 144-colour indexed palette, shared matte materials and ambient occlusion without image textures or distance-dependent model LODs. | ADR-0010,ADR-0018 ✅ |
| TR-voxel-rendering-models-006 | Visual variations shall derive purely from entity id and model seed so patterns survive reloads without storing presentation state. | ADR-0018 ✅ |
| TR-voxel-rendering-models-007 | Drawing shall interpolate `prev_pos` to `curr_pos` using `alpha` and snap to `curr_pos` when displacement exceeds `MAX_STEP`. | ADR-0010 ✅ |
| TR-voxel-rendering-models-008 | Facing and walk animation shall follow drawn movement and presentation speed, freeze movement-related animation while paused and permit real-time breathing. | ADR-0008 (paused speed 0 only); animation freeze and breathing not decided ⚠️ Partial |
| TR-voxel-rendering-models-009 | Frame-event processing shall create, remove and complete models in tick order, avoid drawing entities created and removed in one frame and reveal site models by build progress. | ADR-0010,ADR-0005 ✅ |
| TR-voxel-rendering-models-010 | World-owned ground shall share model look rules while units use smoothed column heights and buildings rest on the maximum column under their footprint. | ADR-0010 ✅ |
| TR-voxel-rendering-models-011 | A separately validated presentation settings file shall supply `STEP_LENGTH`, `WALK_SPEED_MIN`, `BLEND_RATE`, `AO_BRIGHTNESS` and `TURN_RATE`; GAP: format and path await an ADR. | ADR-0007 ✅ |
| TR-voxel-rendering-models-012 | Profiling shall measure 1,000 on-screen units at the 60 fps target plus whole-map ground costs; GAP: triangle, draw-call and memory ceilings and batching/meshing techniques are not set. | ADR-0010,ADR-0017 ✅ |

Requirements covered by Accepted ADRs: 11 / 12. Partial rows are listed above; they are not gaps, but their story must settle what the ADRs leave open.

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | The 144-colour palette, corner darkening and the bone fallback | Logic | Ready | ADR-0010 |
| 002 | Presentation settings file and the drawn-position blend | Logic | Ready | ADR-0007, ADR-0010 |
| 003 | VoxelModel data, model registry and world scale | Logic | Ready | ADR-0010, ADR-0018 |
| 004 | Model placement, anchor, rotation and id-based variation | Logic | Ready | ADR-0018 |
| 005 | Model meshes, shared materials and tribe colours | Logic | Ready | ADR-0010 |
| 006 | Ground colour: terrain base, height shade and jitter | Logic | Ready | ADR-0010 |
| 007 | Ground mesh chunks and the drawn height of units and buildings | Logic | Ready | ADR-0010 |
| 008 | Unit facing, turn rate and the walk cycle | Logic | Ready | ADR-0008, ADR-0018 |
| 009 | Frame update: events, model lifecycle and load rebuild | Integration | Ready | ADR-0005, ADR-0010 |
| 010 | Rendering leaves the simulation untouched | Integration | Ready | ADR-0001 |
| 011 | The calm-day look: village and terrain screenshots | Visual/Feel | Ready | ADR-0010 |
| 012 | Rendering profile: 1,000 units and the whole ground on the tiers | Integration | Ready | ADR-0010, ADR-0017 |

Acceptance criteria not covered here, with their owner: AC 16 (Construction epic: stages of a building under construction, provisional in the GDD); AC 22 (Camera & Input epic: picking from the blended draw position, ADR-0011).

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/voxel-rendering-models.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/` (a lead sign-off too for Visual/Feel)
