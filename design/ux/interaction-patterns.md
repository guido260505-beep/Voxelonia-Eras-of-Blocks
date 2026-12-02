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

This catalog indexes the game and HUD patterns. The standard controls have their own table (Standard Control Patterns) and share the states in the section on pattern states.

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
| Resource readout | Data display | Icon, name, `stock / capacity`, a fill bar and a full mark (shape) |
| Refusal message | Feedback | Short reason in the message line or next to the cursor; stays long enough to read |
| Tooltip | Feedback | Extra detail on hover or keyboard focus |
| Build menu entry | Data display / Input | One row per unlocked building with cost and shortfall |
| Era requirement row | Data display | Progress, met mark and the Advance rule |
| Autosave indicator | Feedback | Small mark while an autosave is written |

---

## Patterns

### Orbit camera
**Category**: Navigation
**Used In**: Whole game
**Description**: The camera orbits a target point on the ground. It moves only on player input.
**Specification**:
- Pan: W A S D and arrow keys; right-drag grabs the map. Rotate: Q / E, or middle-drag, or Alt + left drag. Tilt: Page Up / Page Down. Zoom: wheel or + / -. Home: H. Edge scroll is a setting (`camera_edge_scroll_toggle`, unbound by default); its default value belongs to Menus & Settings (Camera & Input Core Rules 3 to 5, 12 and Open Questions).
- Keys are ignored while a text field is focused or a modal is open; held keys are cleared when the window loses focus.
- Accessibility: fully usable from the keyboard; every binding is remappable (Standard tier).
**When to Use**: Any world navigation.
**When NOT to Use**: Never move the camera automatically except by an explicit focus request (alert click), and then with a short, skippable move.

### Click select and box select
**Category**: Input
**Used In**: World view
**Description**: Left click selects the nearest own unit inside a click tolerance; a left drag past `drag_px_scaled` (`DRAG_PX` x interface scale, base 6 px) draws a box and selects the units inside; double click selects every own unit of the same kind that is visible on screen (inside the window and not hidden by ground; Selection & Commands Core Rule 6). Direct hits are resolved by class priority before the click tolerance applies (Rules 3 and 4).
**Specification**:
- Keyboard route: `select_next` / `select_prev` (Tab / Shift+Tab) cycle own units in id order (Rule 7).
- Selected units show a ring (shape cue, not colour only).
- Click and box need no hold of more than the drag; a keyboard way exists for every selection.
- Accessibility: selection is shown by a ring (shape) and by the selection panel text; Tab cycling gives a non-pointer route.
**When to Use**: Choosing which own units, or one building, the next order or the selection panel applies to.
**When NOT to Use**: Not for ordering; selecting never changes game state (interface state only).

### Group order
**Category**: Input
**Used In**: World view
**Description**: Right click on a target (ground, resource, building) orders the selection; a right press that moves past `drag_px_scaled` is a map drag, not an order (Selection & Commands Core Rule 8; Camera & Input Rule 14).
**Specification**:
- Keyboard route: `order_at_center` (Enter) orders at the screen centre target (Rule 9).
- Accessibility: every order has a keyboard route; the refusal and acceptance markers use shapes plus text (Command feedback).
- Orders use exact picks, no click tolerance.
- A pre-check runs before submit; a refusal shows the Refusal message pattern.
**When to Use**: Sending the current selection to a ground tile, a resource node, a building or a workplace.
**When NOT to Use**: Not with an empty selection (it does nothing), not on rivals' entities (those are inspected only), not while a text field or modal has the input.

### Placement ghost
**Category**: Input / Overlay
**Used In**: Build menu, world view
**Description**: Choosing a building in the HUD build menu enters placement mode: a ghost follows the tile under the cursor, snapped to the grid, with a valid or invalid mark and a reason line (Selection & Commands Rule 15; Selection & Danger Overlays).
**Specification**:
- Rotate with `placement_rotate` (R); confirm with left click or Enter (`order_at_center`); cancel with Escape or a right click. A right drag pans the map without leaving the mode (Selection & Commands Core Rule 15).
- Accessibility: valid or invalid is shown by an icon (tick or cross) and text, not by tint alone.
**When to Use**: Whenever the player chooses a building to construct from the build menu.
**When NOT to Use**: Do not use for moving existing buildings (not in M1).

### Command feedback
**Category**: Feedback
**Used In**: All orders
**Description**: Every order shows what happened: accepted gives a marker on the target; refused gives a marker with a shape backup and a short reason (Selection & Commands Rule 14).
**Specification**: Accepted markers last `ORDER_MARKER_S` = 1.5 s (owner: Selection & Danger Overlays, Core Rule 5); refusal markers last `REFUSAL_MARKER_S` = 1.0 s (owner: Selection & Commands); the refusal sentence stays 6 s in the message line (HUD GDD). No flashing.
**Accessibility**: refusal markers carry a shape (cross) as well as colour; the sentence gives the reason in words.
**When to Use**: After every order, accepted or refused.
**When NOT to Use**: Not for the silent events listed in the HUD GDD (goods deposited, arrived, and so on); the world already shows those.

### Selection and danger overlays
**Category**: Overlay
**Used In**: World view
**Description**: Rings, dashed rings, diamonds, plain rings, corner brackets and centre-dot rings each mean a different state, in addition to colour (Selection & Danger Overlays accessibility paragraph).
**Specification**: Drawn batched (ADR-0009). Shape cues: ring, dashed ring, diamond, plain ring, corner brackets, ring with centre dot, notched outline, cross, tick, hatching, chevron, icon (Selection & Danger Overlays UI Requirements). Thicker lines and a stronger edge as a later high-contrast setting.
**Accessibility**: opaque strokes keep at least 3:1 contrast against the ground and the fill; the danger pulse is at most 1 Hz and `reduce_motion` replaces it by a thicker static outline; minimum sizes scale with `interface_scale`.
**When to Use**: To mark selection, hover, ranges, the placement ghost and danger in the world.
**When NOT to Use**: Not for numbers or commands (those live in the HUD), and never with colour as the only cue.

### Time controls
**Category**: Input
**Used In**: HUD and keyboard
**Description**: Pause and 1x, 2x, 3x speed; when paused for a reason other than the player, the reason is shown in one short word (`menu`, `focus` or `alert`, in the priority order menu > focus > alert; Time Controls; HUD & Era Panel Core Rule 4(d)). A pause by the player shows only the paused state.
**Specification**: Space (`time_pause_toggle`) toggles pause; 1, 2, 3 (`time_speed_1..3`) select speed; all remappable. The HUD buttons are always visible and call the same actions. A modal may forward time actions (the pause menu does; a modal with a text field does not, and text-field priority always wins), otherwise the buttons are dimmed and inactive while the modal is open (Time Controls Core Rule 4).
**Accessibility**: buttons are keyboard-focusable; the active state is marked by a shape and a word, not colour alone.
**When to Use**: Any time the player wants to stop, slow or speed up the village.
**When NOT to Use**: Never remove it from the screen; only a modal that does not forward time actions may leave it dimmed and inactive.

### Panel over world
**Category**: Modal / Navigation
**Used In**: Every HUD panel and menu
**Description**: Clicks and wheel over a panel are consumed by the panel. Modals take all keys and mouse and pause the game (Camera & Input Rule 13); the only exception is the forwarding of time actions by a modal such as the pause menu (see Time controls).
**Specification**: Focus order is logical. Escape closes the topmost modal; it closes a toggleable HUD panel only while the `HUD` input context has focus (`hud_focus`, F6); otherwise it follows the world precedence of Selection & Commands (box, placement, selection, pause menu). Godot's dual focus behaviour (introduced in 4.6, applies to 4.7.2) must be checked per screen.
**Accessibility**: every panel is reachable by Tab inside the HUD context; opening a panel by key moves focus into it.
**When to Use**: Every HUD panel and every menu that sits above the world.
**When NOT to Use**: Not for the always-visible bars, which never take focus away from the world unless `hud_focus` (F6) is pressed.

### Resource readout
**Category**: Data display
**Used In**: HUD
**Description**: Icon, name and numbers for each resource against its capacity. No change tints in M1.
**Specification**: Icon, name, `stock / capacity`, a fill bar and a full mark (a shape); values above 9,999 shortened with K and M, exact value in the tooltip. Text at least 16 px at 1080p, contrast at least 4.5:1, scales 100 / 125 / 150 % (ADR-0014).
**Accessibility**: the full state is a shape plus the numbers, never colour alone; the counter has a meaningful control name.
**When to Use**: Any number the player reads between actions (stocks, population, era progress).
**When NOT to Use**: Not for facts the world already shows (a stack at the store, a load on a back).

### Refusal message
**Category**: Feedback
**Used In**: Orders, placement, save and load
**Description**: A short sentence with the reason (for example not enough wood, tile blocked), next to the cursor or in the message line.
**Specification**: Warnings and refusals stay 6 s, informational notices 4 s (HUD GDD, Core Rule 9); repeats fold with a count while visible; at most 3 show; a warning has a triangle shape. A log to reopen recent messages is planned but not yet specified (open question in the HUD spec).
**Accessibility**: actionable text never disappears in under 5 seconds; nothing flashes.
**When to Use**: When an order, a placement, a save or a load is refused, or when something needs the player's attention.
**When NOT to Use**: Not for routine success (use a short information message or nothing); not as an alarm, no flashing and no sound-only alerts.

---

## Standard Control Patterns

Controls used in Milestone 1 are specified in full here; controls needed only by Menus & Settings (Vertical Slice) have a contract stub and are completed with that system. All share the states default, hover, keyboard focus (visible ring), active and disabled.

| Control | M1 use | Specification | Accessibility | Status |
|---|---|---|---|---|
| Button | Time controls, Advance, Unassign, build entries, idle | Text or icon plus word; hit target at least 32 px at 100 % scale; disabled buttons stay visible and show the reason (for example "10 stone short") | Only Enter activates a focused HUD control (HUD GDD Core Rule 12); Space always stays `time_pause_toggle`; never colour alone | Full |
| Toggle | Panel buttons (era, build, help) | Shows open or closed by shape and word | Same as a button: Enter only | Full |
| List | Build menu, selection group list | One row per item, rows keep a stable order, disabled rows show the shortfall | Up and Down move focus once the list has focus; scrolls to the focused row | Full |
| Progress bar | Resource fill, requirement percent, build progress | Fill follows its value over 150 to 250 ms, clamped at 100 %; always with the numbers | Numbers carry the meaning | Full |
| Toast (message) | Message line | See Refusal message | See Refusal message | Full |
| Tooltip | Truncated text, shortened numbers | See Tooltip below | See Tooltip below | Full |
| Modal and dialog | Pause menu, confirmations (Vertical Slice) | Takes all input, pauses with the reason `menu`; Esc closes; the default button is the safe one. Exception: a modal may forward time actions (see Time controls) | Focus is trapped inside; focus returns to the opener on close | Stub |
| Scroll | Long lists (the build menu scrolls, HUD GDD Edge Cases) | Wheel and keyboard; scroll position kept per list; the wheel over a panel never reaches the camera | Focus follows the scroll | Full |
| Slider, dropdown, input field, tab bar, grid | Settings, save names (Vertical Slice) | Defined with Menus & Settings | Keyboard operable, labelled, 16 px text minimum | Deferred |

## Game-Specific HUD Patterns

### Tooltip
**Category**: Feedback
**Used In**: HUD counters, truncated messages, build entries, later terrain modifiers
**Description**: A small text box with extra detail about the element under the pointer or holding keyboard focus.
**Specification**: Appears after a short pointer delay (provisional 0.5 s) or at once on keyboard focus; stays while the element is hovered or focused; at most 2 lines; text scales with the interface scale (up to 24 px at 150 %) and the box stays inside the screen; Leaving the element, moving focus away, or closing its panel hides it. A tooltip never consumes Esc: Esc follows the Panel over world rule and the tooltip disappears with the focus or panel change.
**Accessibility**: the same information is reachable by keyboard focus, never hover only; at least 4.5:1 contrast.
**When to Use**: Full names, exact values behind shortened numbers, the full text of a message truncated at 90 characters.
**When NOT to Use**: Never for information the player needs to act (put it in the panel or message line).

### Build menu entry
**Category**: Data display / Input
**Used In**: Build menu (HUD GDD Core Rule 7)
**Description**: One row per unlocked building: name, cost per resource, footprint, what it gives.
**Specification**: Affordable entries start placement mode when chosen; unaffordable entries are greyed, disabled, and show "N short" from the shortfall of `can_afford`; the Chief's Hut is never listed.
**Accessibility**: disabled state is shown by words as well as grey; focusable rows; Enter chooses.
**When to Use**: Listing what can be built in the current era or earlier.
**When NOT to Use**: Not for buildings already placed (that is the selection panel).

### Era requirement row
**Category**: Data display
**Used In**: Era panel (HUD GDD Core Rule 5)
**Description**: `Name current / needed`, a met mark (tick shape plus the word "met"), a percent bar; the Advance button is enabled only when every row is met and otherwise a line says what is missing.
**Accessibility**: the met state is a shape and a word; the missing list is text.
**When to Use**: Showing progress towards the next era.
**When NOT to Use**: Not in an era that cannot be left (the panel shows a note instead of rows).

### Autosave indicator
**Category**: Feedback
**Used In**: HUD (provisional top right)
**Description**: A small icon plus the word "Saving" while an autosave is written, then the message "Autosaved".
**Accessibility**: shape and word, non-interactive, never takes focus, no flashing.
**When to Use**: Only while Save/Load's autosave-in-progress call is active.
**When NOT to Use**: Not for manual saves (those only produce the message "Game saved").

## Pattern States and Implementation Notes

All interactive patterns share these states: **default**, **hover** (outline plus tooltip after a short delay), **keyboard focus** (visible focus ring, never colour only), **active** (pressed), **disabled** (greyed plus a reason where it matters, never hidden without a rule). Specific notes:

| Pattern | States beyond the shared ones | Implementation note |
|---|---|---|
| Orbit camera | Moving, still; blocked by modal or text focus | Real-time input, once per rendered frame (Camera & Input Rule 9); keys cleared on focus loss |
| Click select, box select | Hover candidate, selected, box being drawn | Interface state only, never in the hash; thresholds scale with interface scale |
| Group order | Valid target, refused target | Exact picks, pre-check before submit through the command path |
| Placement ghost | Valid, invalid with reason, rotating | Ghost drawn by Selection & Danger Overlays; Shift keeps the mode |
| Command feedback | Accepted marker, refused marker | `ORDER_MARKER_S` 1.5 s (Selection & Danger Overlays) and `REFUSAL_MARKER_S` 1.0 s (Selection & Commands) |
| Overlays | Per overlay kind (shape-coded) | Batched drawing (ADR-0009) |
| Time controls | Running at 1x, 2x, 3x; paused with reason | Calls the same actions as the keys |
| Panel over world | Closed, open, focused | Panels consume pointer input; panel width at most one third |
| Resource readout | Normal, full (shape mark), zero capacity | Updates at most once per rendered frame and only when the value changed |
| Refusal message | Visible, folded (x2), faded | Real-time timers, counted while paused |
| Tooltip | Hidden, delayed, shown, focus-shown | Appears on pointer delay or at once on focus; stays inside the screen at every scale |
| Build menu entry | Affordable, unaffordable (disabled with shortfall), focused | Entries come from the Content Database filtered by era |
| Era requirement row | Not met, met | Met mark is a shape plus the word `met` |
| Autosave indicator | Hidden, saving | Driven by Save/Load's autosave-in-progress call only |

## Animation Standards

| Use | Duration | Rule |
|---|---|---|
| Panel open and close, message fade, bar fill | 150 to 250 ms (`FADE_MS` 200 ms) | Ease only, never bounce |
| Camera focus move | `FOCUS_DURATION` = 0.4 s, cubic ease-out (Camera & Input Core Rule 10), skippable by any camera input | Only on an explicit focus request |
| Danger pulse (overlays) | At most 1 Hz | Replaced by a thick static outline when `reduce_motion` is on |
| Anything else | None | No flashing, no looping decoration in the interface |

## Sound Standards

| Use | Standard |
|---|---|
| Interface clicks, alerts, notices | No sound is required in Milestone 1 (Audio is an Alpha system). When sounds are added, every alert sound keeps its visual form, volume is on separate sliders (music, effects, interface), and nothing depends on sound alone. |

---

## Gaps & Patterns Needed

- Build menu category navigation (entries are specified; categories are not needed in M1).
- Settings and key remapping screen (Menus & Settings, Vertical Slice).
- Save and load slot picker (Save/Load GDD, Menus & Settings).
- Minimap interaction (Minimap, Vertical Slice).
- Confirmation dialog for destructive actions (quit without saving, overwrite save).
- Tutorial hint pattern with a Help entry to reopen it.

---

## Open Questions

| Question | Owner | Resolution |
|---|---|---|
| Exact keys for Space, number keys and Escape | Claude | Resolved: Space, 1, 2, 3 (Time Controls Core Rule 4); Escape per the HUD and Selection & Commands precedence |
| Rotate and confirm keys for placement | Claude | Resolved: R, Enter or left click (Selection & Commands Core Rules 9 and 15) |
| Click-click alternative to drag selection | Owner | Decide at the first UX review |
