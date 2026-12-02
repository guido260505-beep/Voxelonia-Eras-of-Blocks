# ADR-0014: HUD architecture and interface scale

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
The HUD must show state and events without owning gameplay and must scale for readability. We decide on a `Control` tree driven by pure view-model objects built each frame from queries, one canonical `interface_scale` (100, 125, 150 percent) stored in settings, an explicit stretch policy (not the 4.7 new-project default), and a message queue in real time. (Architecture document: ADR-A14.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | UI |
| **Layer** | Presentation |
| **Knowledge Risk** | HIGH (4.6 dual focus; 4.7 stretch defaults for new projects; AccessKit in 4.5+) |
| **References Consulted** | `docs/engine-reference/godot/modules/ui.md`, `breaking-changes.md` |
| **Post-Cutoff APIs Used** | None required; `Control.accessibility_live` (type moved in 4.7) only when Accessibility is designed |
| **Verification Required** | Layout at 100/125/150 percent and narrow widths; 4.5:1 text contrast; keyboard traversal with dual focus |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0005, ADR-0013 |
| **Enables** | Menus & Settings, Tutorial, Accessibility |
| **Blocks** | HUD & Era Panel epic |
| **Ordering Note** | `interface_scale` canonical form was a GAP in the HUD GDD |

## Context

### Problem Statement
HUD Rules 1 to 14 define read-only elements, a data contract per element, a message catalog and queue rules, scale levels (text 16/20/24 px), hit targets, contrast and narrow-screen stacking. The canonical `interface_scale` representation and a frame-time ceiling are GAPs.

### Constraints
- Updates at most once per rendered frame and only after underlying changes.
- All commands through the shared command path; no gameplay state in the HUD.

### Requirements
- Test view models without a window.

## Decision

1. **View models:** plain objects (`TopBarVM`, `EraPanelVM`, `SelectionPanelVM`, `BuildMenuVM`, `MessageLineVM`) built from simulation queries and frame events once per frame; widgets only bind to them. View models are unit-tested headless.
2. **Scale:** `interface_scale` is an integer percent in {100, 125, 150} saved in `user://settings.cfg`; the theme font size is 16/20/24 px; hit targets at least 32 px at 100 percent and scaled; the same value scales `CLICK_RADIUS_PX`, `DRAG_PX` and overlay minimums.
3. **Stretch policy:** `display/window/stretch/mode` and `aspect` are set explicitly in project settings and documented (not inherited from the 4.7 new-project defaults).
4. **Messages:** bounded queue in real time (3 visible, 4 s information, 6 s warning, folding within 5 s), continuing during pause; every visible event or reason must exist in the message catalog (test).
5. **Layout:** panels at most one third of the width; narrow screens stack.
6. **Commands:** `advance_era`, `unassign`, build placement entry and `select_idle` go through the same functions as keyboard actions.

### Key Interfaces
```gdscript
func build_view_models(sim: Sim, selection: SelectionView, frame_events: Array[Dictionary]) -> HudModels
func set_interface_scale(percent: int) -> void
```

### Implementation Guidelines
- Must never mutate simulation state; only submit commands.
- Must not rebuild widgets when a view model is unchanged.
- Must set stretch mode explicitly.

## Alternatives Considered

### Alternative 1: Widgets read the simulation directly
- **Description**: Each label queries state.
- **Pros**: Less code.
- **Cons**: Untestable, scattered logic.
- **Estimated Effort**: Low.
- **Rejection Reason**: Violates the data-contract and test rules.

### Alternative 2: Immediate-mode drawn HUD
- **Description**: Draw all HUD in `_draw`.
- **Pros**: Control over visuals.
- **Cons**: No built-in focus, text layout, accessibility.
- **Estimated Effort**: High.
- **Rejection Reason**: Loses focus and accessibility support.

## Consequences

### Positive
- Testable HUD, one scale policy, accessibility-ready.

### Negative
- View-model layer adds code.

### Neutral
- Settings file shared with input rebinds.

## Risks
- Dual-focus visual confusion (mitigation: tests).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| hud-era-panel.md | Core Rules 1 to 4: read-only, data contracts | Decisions 1, 6 |
| hud-era-panel.md | Core Rule 9, 11: message queue and catalog | Decision 4 |
| hud-era-panel.md | Core Rules 13, 14: scale, targets, contrast, stacking | Decisions 2, 5 |
| selection-commands.md | Core Rule 18: `interface_scale` thresholds | Decision 2 |

## Performance Implications
- **CPU**: View models once per frame; HUD frame-time ceiling set in ADR-0017.
- **Memory**: Small.
- **Load Time**: Theme build at start.
- **Network**: None.

## Migration Plan
New code.

**Rollback plan**: Superseding ADR.

## Validation Criteria
- View-model tests; screenshots at each scale in `production/qa/evidence/`.

## Related
- ADR-0005, ADR-0013, ADR-0017, `design/gdd/hud-era-panel.md`
