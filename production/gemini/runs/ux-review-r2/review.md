Document: design/ux/hud.md
Verdict: APPROVED
Blocking: 0   Advisory: 4

## Blocking

(None.)

## Advisory

1. **Build menu placement differs from the GDD's UI Requirements suggestion (already tracked as an Open Question).**
   - `design/ux/hud.md` (Layout Zones): `"| Build menu | Left edge, at most one third of the width | Unlocked buildings | Toggle hud_toggle_build or a button |"` and `"Exact placement (left or right of each panel) is a layout choice for the owner to confirm; see Open Questions."`
   - `design/gdd/hud-era-panel.md` (UI Requirements): `"the era panel and the build menu opening on the right."` Because the GDD delegates final screen layout positions to `design/ux/hud.md` (Open Questions: `"The exact positions, sizes and icons ... belong to the UX design of the screens"`), keeping this as an owner Open Question is non-blocking, but the Open Question should note the GDD's default suggestion.

2. **Accepted-order marker duration is described as "Short" instead of citing `ORDER_MARKER_S` = 1.5 s.**
   - `design/ux/hud.md` (Feedback & Notification Systems): `"| Order accepted | World marker (overlays) | Marker on target | Short; not in the message line |"`
   - `design/gdd/selection-danger-overlays.md` (Core Rule 5) fixes this at `"ORDER_MARKER_S = 1.5 s (real time)"`. Citing `1.5 s` makes the table exact and consistent with the `1 s marker` row below it.

3. **Visual Budget states a per-panel width percentage (one third) rather than an aggregate total screen-area percentage.**
   - `design/ux/hud.md` (Visual Budget): `"Panels never take more than one third of the width each; the world centre stays free."`
   - This matches `design/gdd/hud-era-panel.md` (Core Rule 14), which defines no aggregate area percentage; adding a provisional aggregate screen-area cap or explicitly noting that width-per-panel is the sole screen-% budget would make Phase 3B's `"max screen %"` check even clearer.

4. **One Open Question is already answered in `design/ux/interaction-patterns.md`, and two GDD-delegated items remain open.**
   - `design/ux/hud.md` (Open Questions): `"| Tooltip behaviour with keyboard focus and at 150 % | Claude | Define in the pattern library |"` is already specified in `design/ux/interaction-patterns.md` (`### Tooltip`: `"Appears after a short pointer delay (provisional 0.5 s) or at once on keyboard focus... text scales with the interface scale (up to 24 px at 150 %) and the box stays inside the screen"`).
   - Default keys for `hud_toggle_era`, `hud_toggle_build`, `hud_toggle_help` and the entity-id icon mapping (delegated by `design/gdd/hud-era-panel.md` Open Questions) are still open and should be closed before implementation.

## Checked and correct

1. **Template and header metadata**: `"Template: HUD Design"`, `"Platform Targets: PC (Windows), keyboard and mouse, 1920x1080 reference, 1280x720 minimum"`, `"Accessibility commitments: design/accessibility-requirements.md (tier Standard)"`.
2. **HUD Philosophy (Phase 3B)**: Defined in `## HUD Philosophy` (`"The HUD is a thin cartographer's-archive layer... numbers and commands live in the HUD... it keeps no game state (GDD Core Rule 1)"`), matching `design/gdd/hud-era-panel.md` Overview and Core Rule 1.
3. **Information Architecture covers all GDDs with UI Requirements (Phase 3B)**: All 20 MVP GDDs in `design/gdd/` are represented in `### Full Information Inventory` and categorized in `### Categorization` (`Always on, glanceable`, `On demand`, `Transient`, `Not in the HUD`), including `Terrain, Biomes & Modifiers` (`"On demand: tooltip (Tooltip pattern). Deferred past M1 by the HUD GDD"`), `Save/Load` (`"Message line and a small indicator"` and Menus & Settings screens), and systems with no player readout (`Simulation Core`, `Pathfinding`, `Voxel Rendering`, `World`, `Content Database`).
4. **All UI-category systems in `design/gdd/systems-index.md` represented or justified (Phase 3B)**: All four UI-category systems (`HUD & Era Panel`, `Selection & Danger Overlays`, `Menus & Settings`, `Minimap`) are explicitly represented or justified as world overlays / Vertical Slice screens.
5. **Layout Zones and safe zones (Phase 3B)**: All 7 zones (`Top bar`, `Message line`, `Era panel`, `Build menu`, `Selection panel`, `Help panel`, `Autosave indicator`) are defined with positions, content, visibility, and PC safe-zone note (`"Safe zones: none are needed on PC (windowed or full screen); a margin of 8 px at 100 % scale keeps the bars off the window edge"`). Centre play area is never covered (`"the centre of the screen is never covered (GDD Core Rule 14)"`).
6. **HUD Element Specifications and GDD rule/number/key alignment (Phase 3B)**: All 11 elements match `design/gdd/hud-era-panel.md`: resource counter full mark (`stock > 0 and stock >= capacity`, `9,999` K/M truncation), clock (`mm:ss` from `tick / 10`), time controls (`time_pause_toggle`, `time_speed_1..3`, non-player pause reason `menu > focus > alert`), idle button (`select_idle`), era panel (`hud_toggle_era`, tick mark + `"met"`, Esc precedence), selection panel (`Unassign`, Rule 6), build menu (`hud_toggle_build`, `"N short"`, Rule 7), message line (`3` max, `4 s` info, `6 s` warning, `x2` folding, `2` lines max, `90` chars with tooltip, warning triangle, Rules 9 & 11), key reminders (`hud_toggle_help`, Rule 10), and autosave indicator (non-interactive, icon + `"Saving"`, Rule 9).
7. **HUD States by Gameplay Context (Phase 3B)**: Covers `Normal play`, `Paused (player)`, `Paused (menu, focus, alert)`, `Placement mode`, `HUD focused (F6)`, `Modal (pause menu, dialog)` (citing Time Controls Core Rule 4 and Camera & Input Rule 13), `Combat, dialogue and cutscenes` (explicitly marked `"Not in Milestone 1"` with Vertical Slice/Tutorial note), and `Era 'no further requirements'`.
8. **Information Hierarchy (Phase 3B)**: Every HUD element is assigned a tier (`MUST KEEP`, `SHOULD KEEP`, `CAN HIDE`, `ALWAYS HIDE in M1`), with overflow degradation order (`CAN HIDE` then `SHOULD KEEP`; `MUST KEEP` never below `16 px` at 1080p).
9. **Visual Budget and compliance (Phase 3B)**: Maximum simultaneous elements defined (`"the top bar (about 8 groups), the message line (3 messages), at most 2 on-demand panels, 1 tooltip and 1 autosave indicator"`), panel width limit (`one third`), text floor (`16 / 20 / 24 px`), contrast (`4.5:1`), hit target (`>= 32 px` at 100 %), and fade motion (`150 to 250 ms`, no flashing).
10. **Feedback & Notification Systems queue/priority (Phase 3B)**: Queue and priority rules defined (`"at most 3 show, the oldest informational one leaves first and warnings are kept longer; repeats fold by key only while visible (GDD Core Rule 9)"`) and durations (`1 s` cursor marker, `4 s` info, `6 s` warning) match the GDDs.
11. **Platform Adaptation and Tuning Knobs (Phase 3B)**: PC keyboard/mouse adaptation (`1280x720` min, stacking below `1280 px`) matches header; all tuning knobs (`MESSAGES_VISIBLE` 3 [1–5], `INFO_SECONDS` 4 / `WARN_SECONDS` 6 [2–10], `FADE_MS` 200 [150–250], `interface_scale` 100/125/150, `MIN_TEXT_PX` 16, `MIN_CONTRAST` 4.5, panel width limit 1/3 [20–40 %]) match `design/gdd/hud-era-panel.md`.
12. **Accessibility (Standard tier, `design/accessibility-requirements.md`)**: Matches Standard tier: `100 / 125 / 150 %` scale, `16 px` floor, `4.5:1` contrast, colourblind shape/word backups on all colour-coded elements, full keyboard navigation (`F6`, Tab/Shift+Tab, Enter, Esc), actionable warnings `6 s` (>= `5 s` floor), no flashing, meaningful control names.
13. **Acceptance Criteria (Phase 3B)**: 8 specific, testable criteria (minimum 5 required), covering layout/centre clearance, 125%/150% scaling (`20` and `24 px`), keyboard-only play, colourblind simulation, message folding/refresh, pause usability, motion/flash cap, and screenshot evidence.

---

Document: design/ux/interaction-patterns.md
Verdict: NEEDS REVISION
Blocking: 2   Advisory: 4

## Blocking

1. **`Resource readout` catalog entry contradicts both its own pattern specification and `design/gdd/hud-era-panel.md`.**
   - `design/ux/interaction-patterns.md` (Pattern Catalog, line 30): `"| Resource readout | Data display | Number plus icon, with a sign or arrow for changes |"`
   - `design/ux/interaction-patterns.md` (`### Resource readout`, lines 125–126): `"Icon, name and numbers for each resource against its capacity. No change tints in M1."` and `"Icon, name, stock / capacity, a fill bar and a full mark (a shape); values above 9,999 shortened with K and M, exact value in the tooltip."`
   - `design/gdd/hud-era-panel.md` (Core Rule 4(a)): `"one counter per resource kind of the Content Database (name, an icon, the faction's stock and its capacity as stock / capacity, for example "Wood 42 / 150")"` — there is no sign or arrow for changes.
   - Fix: Update the `Pattern Catalog` one-line description for `Resource readout` to match `### Resource readout` and `hud-era-panel.md` (icon, name, `stock / capacity`, fill bar, and full mark shape).

2. **`Time controls` description contradicts `design/gdd/hud-era-panel.md` and `design/gdd/time-controls.md` on displaying `player` as a pause-reason word.**
   - `design/ux/interaction-patterns.md` (`### Time controls`, line 107): `"Pause and 1x, 2x, 3x speed; the pause reason (player, menu, focus, alert) is shown in a short word (Time Controls; HUD & Era Panel)."`
   - `design/gdd/hud-era-panel.md` (Core Rule 4(d)): `"when paused for a reason other than the player, the reason in one short word ("menu", "focus", "alert"; if multiple non-player reasons are active at once, shown in the priority order menu > focus > alert)"`
   - `design/gdd/time-controls.md` (UI Requirements): `"when paused, the reason in a short word when it is not the player (menu, focus, alert)."`
   - Fix: State that the short reason word (`menu`, `focus`, `alert`, in priority order `menu > focus > alert`) is shown only when paused for a reason other than `player`.

## Advisory

1. **Five Vertical Slice standard controls (`Slider`, `dropdown`, `input field`, `tab bar`, `grid`) are deferred, and `Scroll` is marked `Stub` despite M1 use.**
   - `design/ux/interaction-patterns.md` (Standard Control Patterns, lines 155–156): `"| Scroll | Long lists | Wheel and keyboard; scroll position kept per list | Focus follows the scroll | Stub |"` and `"| Slider, dropdown, input field, tab bar, grid | Settings, save names (Vertical Slice) | Defined with Menus & Settings | Keyboard operable, labelled, 16 px text minimum | Deferred |"`.
   - Deferring Vertical Slice controls to `Menus & Settings` (Not Started in `systems-index.md`) is reasonable for M1, but `design/gdd/hud-era-panel.md` (Edge Cases) uses scrolling in M1 (`"the build menu scrolls"`), so `Scroll` should be promoted from `Stub` to `Full`, and `Standard Control Patterns` would benefit from explicit `When NOT to Use` and `Implementation notes` columns (and button variants when Menus & Settings is designed).

2. **`Click select and box select` uses unscaled identifier `drag_px` instead of `drag_px_scaled`.**
   - `design/ux/interaction-patterns.md` (`### Click select and box select`, line 55): `"a left drag past drag_px draws a box"`
   - `design/gdd/selection-commands.md` (Core Rule 5, Formulas) names the scaled runtime threshold `drag_px_scaled` (`DRAG_PX × interface_scale`, base `6 px`). Line 201 already notes `"thresholds scale with interface scale"`, so updating line 55 to `drag_px_scaled` keeps naming exact.

3. **Modal input-forwarding interaction with `Time controls` is noted in `Time controls` but not in `Panel over world` or `Modal and dialog`.**
   - `design/ux/interaction-patterns.md` (`### Time controls`, line 108): `"A modal may forward time actions (the pause menu does; a modal with a text field does not, and text-field priority always wins)"`, while `### Panel over world` (line 116) says `"Modals take all keys and mouse"` and `Modal and dialog` (line 154) says `"Takes all input"`.
   - Adding a cross-reference to the proposed forwarding exception in `Time Controls Core Rule 4` avoids ambiguity between the three entries.

4. **Tooltip `Esc` dismissal precedence is not reconciled with `Panel over world` `Esc` precedence.**
   - `design/ux/interaction-patterns.md` (`### Tooltip`, line 164): `"Esc or leaving the element hides it."`
   - Clarifying whether `Esc` hides only the tooltip first or also exits the `HUD` focus context / closes a panel would keep `Esc` ("Back") behavior completely unambiguous across patterns.

## Checked and correct

1. **Template and header metadata**: `"Template: Interaction Pattern Library"`, PC keyboard/mouse scope, `design/accessibility-requirements.md` tier Standard cited, and input priority (`"text field or modal first, then HUD panels, then the camera, then Selection & Commands"`) matches `design/gdd/camera-input.md` Core Rule 13.
2. **Pattern catalog coverage of game-specific patterns (Phase 3C)**: All 14 titled patterns (`Orbit camera`, `Click select and box select`, `Group order`, `Placement ghost`, `Command feedback`, `Selection and danger overlays`, `Time controls`, `Panel over world`, `Resource readout`, `Refusal message`, `Tooltip`, `Build menu entry`, `Era requirement row`, `Autosave indicator`) appear in `## Pattern Catalog`, have dedicated `###` sections, and have rows in `## Pattern States and Implementation Notes`. All game-specific patterns required by `design/ux/hud.md` are present.
3. **Per-pattern structure (Phase 3C)**: Each of the 14 titled patterns includes `When to Use`, `When NOT to Use`, `Accessibility`, shared + pattern-specific states, and implementation notes (in `## Pattern States and Implementation Notes`).
4. **GDD key/number/rule verification (patterns other than the two Blocking items)**:
   - `Orbit camera`: W A S D / arrows, right-drag, Q / E, middle-drag, Alt + left drag, Page Up / Page Down, wheel / `+` / `-`, H, `camera_edge_scroll_toggle` (unbound by default), focus-loss key clearing — matches `design/gdd/camera-input.md` Core Rules 3–5, 10, 12, 13.
   - `Click select and box select`: class priority before click tolerance, double-click visible same-kind units, `select_next` / `select_prev` (Tab / Shift+Tab) — matches `design/gdd/selection-commands.md` Core Rules 3–7.
   - `Group order`: right click (not drag), `order_at_center` (Enter), exact picks, pre-check — matches `design/gdd/selection-commands.md` Core Rules 8, 9, 13 and `design/gdd/camera-input.md` Core Rule 14.
   - `Placement ghost`: `placement_rotate` (R), left click or Enter (`order_at_center`), Esc or right click cancels, right drag pans, Shift keeps mode, tick/cross + text — matches `design/gdd/selection-commands.md` Core Rule 15 and `design/gdd/selection-danger-overlays.md` Core Rule 8.
   - `Command feedback`: `ORDER_MARKER_S = 1.5 s` (Selection & Danger Overlays Core Rule 5), `REFUSAL_MARKER_S = 1.0 s` (Selection & Commands Core Rule 14), refusal sentence `6 s` (HUD GDD Core Rule 9) — all exact.
   - `Selection and danger overlays`: shape cues, batched drawing, opaque strokes `>= 3:1` contrast, danger pulse `<= 1 Hz` with `reduce_motion` static thicker outline, scaling with `interface_scale` — matches `design/gdd/selection-danger-overlays.md` Core Rules 3–6, 8, 11–14 and UI Requirements.
   - `Panel over world`: pointer/wheel consumption, `hud_focus` (`F6`), `Esc` precedence (box, placement, selection, pause menu in world context; closes focused panel in HUD context) — matches `design/gdd/hud-era-panel.md` Core Rule 12 and `design/gdd/selection-commands.md` States and Transitions.
   - `Refusal message`, `Tooltip`, `Build menu entry`, `Era requirement row`, `Autosave indicator`: `6 s` warnings/refusals, `4 s` info, `3` visible, folding, `90`-char truncation tooltip, `"N short"` shortfall, Chief's Hut excluded, tick + `"met"`, `"Saving"` / `"Autosaved"` — all match `design/gdd/hud-era-panel.md` Core Rules 5, 7, 9, 11.
5. **Animation Standards table (Phase 3C)**: Present (`150 to 250 ms` / `FADE_MS 200 ms` ease only; `FOCUS_DURATION = 0.4 s` cubic ease-out, skippable, Camera & Input Core Rule 10; danger pulse `<= 1 Hz` with `reduce_motion` static outline; no flashing/looping). Matches all GDDs.
6. **Sound Standards table (Phase 3C)**: Present (no sound required in M1, Audio is Alpha, visual backup always kept, separate volume sliders for music/effects/interface, nothing depends on sound alone). Matches `design/accessibility-requirements.md`.
