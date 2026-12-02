# Interaction Pattern Library

> **Status**: Draft (first batch, derived from the approved MVP GDDs)
> **Author**: Claude (ux-designer role), owner approval pending
> **Last Updated**: 2026-12-02
> **Template**: Interaction Pattern Library

---

## Overview

Voxelonia is played on PC with keyboard and mouse. Every action is a named Godot InputMap action (ADR-0013), every pattern below has a keyboard route, and no pattern depends on colour alone or on timing (`design/accessibility-requirements.md`, tier Standard). Patterns are taken from Camera & Input, Selection & Commands, Selection & Danger Overlays, Time Controls and HUD & Era Panel; where a GDD owns the exact numbers, this file points to it and does not repeat them.

Input priority (Camera & Input Core Rule 13): text field or modal first, then HUD panels, then the camera, then Selection & Commands.

---

## Pattern Catalog

| Pattern | Category | One line |
|---|---|---|
| Orbit camera | Navigation | Pan, rotate, tilt and zoom around a ground target, all from keys or mouse |
| Click select and box select | Input | Left click selects the nearest own unit within a tolerance; a left drag past a threshold selects the units inside |
| Group order | Input | Right click gives the selection an order; Enter does the same from the keyboard |
| Placement ghost | Input / Overlay | A building ghost follows the tile under the cursor with a valid or invalid mark and a reason |
| Command feedback | Feedback | Every order shows accepted (marker) or refused (marker and reason text) |
| Selection and danger overlays | Overlay | Shape-coded rings, brackets and marks drawn over the world |
| Time controls | Input | Pause and 1x, 2x, 3x speed with hotkeys and buttons |
| Panel over world | Modal / Navigation | A click or wheel over a panel never reaches the camera or picking |
| Resource readout | Data display | Number plus icon, with a sign or arrow for changes |
| Refusal message | Feedback | Short reason next to the cursor; stays long enough to read |

---

## Patterns

### Orbit camera
**Category**: Navigation
**Used In**: Whole game
**Description**: The camera orbits a target point on the ground. It moves only on player input.
**Specification**:
- Pan: W A S D and arrow keys; right-drag grabs the map. Rotate: Q / E, or middle-drag, or Alt + left drag. Tilt: Page Up / Page Down. Zoom: wheel or + / -. Home: H. Edge scroll is a setting, off by default (Camera & Input Core Rules 3 to 5, 12).
- Keys are ignored while a text field is focused or a modal is open; held keys are cleared when the window loses focus.
- Accessibility: fully usable from the keyboard; every binding is remappable (Standard tier).
**When to Use**: Any world navigation.
**When NOT to Use**: Never move the camera automatically except by an explicit focus request (alert click), and then with a short, skippable move.

### Click select and box select
**Category**: Input
**Used In**: World view
**Description**: Left click selects the nearest own unit inside a click tolerance; a left drag past `drag_px` draws a box and selects the units inside; double click selects similar units nearby (Selection & Commands Core Rules 3 to 6).
**Specification**:
- Keyboard route: `select_next` / `select_prev` (Tab / Shift+Tab) cycle own units in id order (Rule 7).
- Selected units show a ring (shape cue, not colour only).
- Click and box need no hold of more than the drag; a keyboard way exists for every selection.
**When to Use**: Choosing which own units, or one building, the next order or the selection panel applies to.
**When NOT to Use**: Not for ordering; selecting never changes game state (interface state only).

### Group order
**Category**: Input
**Used In**: World view
**Description**: Right click on a target (ground, resource, building) orders the selection; a right press that moves is a map drag, not an order (Selection & Commands Core Rule 8; Camera & Input Rule 14).
**Specification**:
- Keyboard route: `order_at_center` (Enter) orders at the screen centre target (Rule 9).
- Orders use exact picks, no click tolerance.
- A pre-check runs before submit; a refusal shows the Refusal message pattern.
**When to Use**: Sending the current selection to a ground tile, a resource node, a building or a workplace.
**When NOT to Use**: Not with an empty selection (it does nothing), not on rivals' entities (those are inspected only), not while a text field or modal has the input.

### Placement ghost
**Category**: Input / Overlay
**Used In**: Build menu, world view
**Description**: Choosing a building in the HUD build menu enters placement mode: a ghost follows the tile under the cursor, snapped to the grid, with a valid or invalid mark and a reason line (Selection & Commands Rule 15; Selection & Danger Overlays).
**Specification**:
- Rotate with the rotate action; confirm with left click or Enter; cancel with Escape or right click.
- Valid or invalid is shown by an icon (tick or cross) and text, not by tint alone.
**When to Use**: Whenever the player chooses a building to construct from the build menu.
**When NOT to Use**: Do not use for moving existing buildings (not in M1).

### Command feedback
**Category**: Feedback
**Used In**: All orders
**Description**: Every order shows what happened: accepted gives a marker on the target; refused gives a marker with a shape backup and a short reason (Selection & Commands Rule 14).
**Specification**: Markers last long enough to see; no flashing; messages with actions stay at least 5 seconds or until dismissed.
**When to Use**: After every order, accepted or refused.
**When NOT to Use**: Not for the silent events listed in the HUD GDD (goods deposited, arrived, and so on); the world already shows those.

### Selection and danger overlays
**Category**: Overlay
**Used In**: World view
**Description**: Rings, dashed rings, diamonds, plain rings, corner brackets and centre-dot rings each mean a different state, in addition to colour (Selection & Danger Overlays accessibility paragraph).
**Specification**: Drawn batched (ADR-0009); thicker lines and a stronger edge as a later high-contrast setting.
**When to Use**: To mark selection, hover, ranges, the placement ghost and danger in the world.
**When NOT to Use**: Not for numbers or commands (those live in the HUD), and never with colour as the only cue.

### Time controls
**Category**: Input
**Used In**: HUD and keyboard
**Description**: Pause and 1x, 2x, 3x speed; the pause reason (player, menu, focus, alert) is shown in a short word (Time Controls; HUD & Era Panel).
**Specification**: Space toggles pause; number keys select speed; all remappable; pause is always available.
**When to Use**: Any time the player wants to stop, slow or speed up the village.
**When NOT to Use**: Never hide or disable it, even in a modal state; a modal pauses with its own reason instead.

### Panel over world
**Category**: Modal / Navigation
**Used In**: Every HUD panel and menu
**Description**: Clicks and wheel over a panel are consumed by the panel. Modals take all keys and mouse and pause the game (Camera & Input Rule 13).
**Specification**: Focus order is logical; Escape closes the topmost modal or panel; Godot dual focus behaviour (4.6) must be checked per screen.
**When to Use**: Every HUD panel and every menu that sits above the world.
**When NOT to Use**: Not for the always-visible bars, which never take focus away from the world unless `hud_focus` (F6) is pressed.

### Resource readout
**Category**: Data display
**Used In**: HUD
**Description**: Icon, number and a text label for each resource; changes shown with an arrow and a sign, never by tint alone.
**Specification**: Text at least 16 px at 1080p, contrast at least 4.5:1, scales 100 / 125 / 150 % (ADR-0014).
**When to Use**: Any number the player reads between actions (stocks, population, era progress).
**When NOT to Use**: Not for facts the world already shows (a stack at the store, a load on a back).

### Refusal message
**Category**: Feedback
**Used In**: Orders, placement, save and load
**Description**: A short sentence with the reason (for example not enough wood, tile blocked), next to the cursor or in the alert log.
**Specification**: Never auto-dismisses actionable text in under 5 seconds; recent messages can be reopened from an alert log.
**When to Use**: When an order, a placement, a save or a load is refused, or when something needs the player's attention.
**When NOT to Use**: Not for routine success (use a short information message or nothing); not as an alarm, no flashing and no sound-only alerts.

---

## Pattern States and Implementation Notes

All interactive patterns share these states: **default**, **hover** (outline plus tooltip after a short delay), **keyboard focus** (visible focus ring, never colour only), **active** (pressed), **disabled** (greyed plus a reason where it matters, never hidden without a rule). Specific notes:

| Pattern | States beyond the shared ones | Implementation note |
|---|---|---|
| Orbit camera | Moving, still; blocked by modal or text focus | Real-time input, once per rendered frame (Camera & Input Rule 9); keys cleared on focus loss |
| Click select, box select | Hover candidate, selected, box being drawn | Interface state only, never in the hash; thresholds scale with interface scale |
| Group order | Valid target, refused target | Exact picks, pre-check before submit through the command path |
| Placement ghost | Valid, invalid with reason, rotating | Ghost drawn by Selection & Danger Overlays; Shift keeps the mode |
| Command feedback | Accepted marker, refused marker | Marker timing from the Selection & Commands GDD |
| Overlays | Per overlay kind (shape-coded) | Batched drawing (ADR-0009) |
| Time controls | Running at 1x, 2x, 3x; paused with reason | Calls the same actions as the keys |
| Panel over world | Closed, open, focused | Panels consume pointer input; panel width at most one third |
| Resource readout | Normal, full (shape mark), zero capacity | Updates at most once per rendered frame and only when the value changed |
| Refusal message | Visible, folded (x2), faded | Real-time timers, counted while paused |

## Animation Standards

| Use | Duration | Rule |
|---|---|---|
| Panel open and close, message fade, bar fill | 150 to 250 ms (`FADE_MS` 200 ms) | Ease only, never bounce |
| Camera focus move | Short, skippable by any camera input | Only on an explicit focus request |
| Danger pulse (overlays) | At most 1 Hz | Replaced by a thick static outline when `reduce_motion` is on |
| Anything else | None | No flashing, no looping decoration in the interface |

## Sound Standards

| Use | Standard |
|---|---|
| Interface clicks, alerts, notices | No sound is required in Milestone 1 (Audio is an Alpha system). When sounds are added, every alert sound keeps its visual form, volume is on separate sliders (music, effects, interface), and nothing depends on sound alone. |

---

## Gaps & Patterns Needed

- Build menu list and category navigation (needs the HUD UX spec).
- Settings and key remapping screen (Menus & Settings, Vertical Slice).
- Save and load slot picker (Save/Load GDD, Menus & Settings).
- Minimap interaction (Minimap, Vertical Slice).
- Tooltip pattern (delay, keyboard-focus tooltip, scale).
- Confirmation dialog for destructive actions (quit without saving, overwrite save).
- Tutorial hint pattern with a Help entry to reopen it.

---

## Open Questions

| Question | Owner | Resolution |
|---|---|---|
| Exact keys for Space, number keys and Escape (Time Controls, Menus) | Claude with the GDDs | Confirm against Time Controls and ADR-0013 when the HUD spec is written |
| Rotate and confirm keys for placement | Claude | Decide in the HUD spec |
| Click-click alternative to drag selection | Owner | Decide at the first UX review |
