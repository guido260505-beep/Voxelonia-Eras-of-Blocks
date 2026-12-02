# ADR-0013: Input map and UI layering

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Mouse, keyboard and HUD must share input without conflicts and with rebinding. We decide on named `InputMap` actions grouped by context, a fixed priority (modal or text, HUD, camera/world selection), focus-loss clearing, and identification of events by type (never device id 0), tested with both mouse focus and keyboard focus. (Architecture document: ADR-A13.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Input |
| **Layer** | Core |
| **Knowledge Risk** | HIGH (4.7 device ids; 4.6 dual focus) |
| **References Consulted** | `docs/engine-reference/godot/modules/input.md`, `modules/ui.md` |
| **Post-Cutoff APIs Used** | `InputEvent.DEVICE_ID_MOUSE` / `DEVICE_ID_KEYBOARD` only if a device check is ever needed |
| **Verification Required** | Rebinding persists; right-drag suppression after panning; focus-loss release of held keys; keyboard traversal of the HUD while the mouse hovers elsewhere |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0008, ADR-0011 |
| **Enables** | ADR-0014, Selection & Commands |
| **Blocks** | Camera & Input, HUD epics |
| **Ordering Note** | None |

## Context

### Problem Statement
Camera Rules 11 to 14 define named context-specific actions, rebinding, priority and focus loss; Time Controls and HUD propose a `game` and a `HUD` context (GAPs); `consume_right_drag()` arbitrates drag versus order.

### Constraints
- Camera and selection continue while paused; real time, capped by `MAX_DT`.
- Interface scale affects thresholds.

### Requirements
- Rebinding updates displayed key reminders.

## Decision

1. **Actions** are registered in `InputMap` by name at startup from one table (`input/actions.gd`), with defaults; contexts are `game`, `camera`, `hud`, `modal`. Rebinds are stored in `user://settings.cfg`.
2. **Priority:** a text field or modal consumes first; then the HUD (`Control` input and `hud_focus` traversal); then camera and world selection. The HUD marks events handled so the world does not also act.
3. **Event handling:** identify by class (`InputEventMouseButton`, `InputEventKey`), not by device; no `event.device == 0`.
4. **Focus loss:** on `NOTIFICATION_APPLICATION_FOCUS_OUT` clear held actions and drags.
5. **Right-drag arbitration:** `consume_right_drag()` per Camera Rule 14, scaled by `interface_scale`.
6. **Per-frame polling** for continuous camera input; discrete events for clicks.
7. Test every interactive screen with mouse focus and keyboard focus (4.6 dual focus).

### Key Interfaces
```gdscript
func action_bound_text(action: StringName) -> String     # for HUD key reminders
func consume_right_drag() -> bool
```

### Implementation Guidelines
- Must never hardcode keys in gameplay code; use action names only.
- Must route all HUD key reminders through the input map.
- Must not read device ids.

## Alternatives Considered

### Alternative 1: Direct `Input.is_key_pressed` calls
- **Description**: Poll keys everywhere.
- **Pros**: Simple.
- **Cons**: No rebinding, no contexts.
- **Estimated Effort**: Low.
- **Rejection Reason**: GDD requires rebinding.

### Alternative 2: Per-node `_unhandled_input` only
- **Description**: Let scene order decide.
- **Pros**: Idiomatic.
- **Cons**: Order depends on tree; hard to test.
- **Estimated Effort**: Low.
- **Rejection Reason**: Priority must be explicit.

## Consequences

### Positive
- Rebindable, testable input; reminders stay in sync.

### Negative
- Central action table to maintain.

### Neutral
- Pending contexts adopted from the HUD and Time Controls GDDs (OQ-5).

## Risks
- Dual-focus surprises (mitigation: mouse and keyboard test cases).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| camera-input.md | Core Rules 11 to 14 | Decisions 1 to 5 |
| time-controls.md | Core Rule 4: shared actions for HUD and keyboard | Action table |
| hud-era-panel.md | Core Rule 10, 12: key reminders, `hud_focus` | Decisions 1, 2 |
| selection-commands.md | Core Rules 17, 18: real-time input, `CLICK_RADIUS_PX`, `DRAG_PX` | Decision 5 |

## Performance Implications
- **CPU**: Negligible.
- **Memory**: None.
- **Load Time**: Action table at startup.
- **Network**: None.

## Migration Plan
New code.

**Rollback plan**: Superseding ADR.

## Validation Criteria
- Rebinding and context tests; focus-loss test.

## Related
- ADR-0008, ADR-0011, ADR-0014, `design/gdd/camera-input.md`
