Document: design/ux/hud.md
Verdict: NEEDS REVISION
Blocking: 4   Advisory: 6

## Blocking

1. **Contradiction with `terrain-biomes-modifiers.md` and `hud-era-panel.md` — missing GDD information item (Phase 3B Completeness #2, Quality Check #2).**
   - `design/ux/hud.md` (Information Architecture, line 43) states: `"Systems with UI Requirements but no player readout (Simulation Core, Pathfinding, Voxel Rendering, World, Terrain, Content Database) | Various | No HUD element; their UI notes are accessibility or input rules already covered"`.
   - This contradicts `design/gdd/terrain-biomes-modifiers.md` (UI Requirements, line 243): `"The HUD & Era Panel and the Overlays (not yet designed) show the modifiers: a tooltip on a selected unit or a hovered tile listing each modifier with its source and percentage."` It also contradicts `design/gdd/hud-era-panel.md` (Open Questions, line 237): `"Terrain, biome and altitude modifier tooltips. design/gdd/terrain-biomes-modifiers.md (UI Requirements) and design/gdd/content-database.md (Interactions) assign terrain/biome/altitude modifier tooltips on selected units or hovered tiles to HUD & Era Panel; their presentation and trigger are deferred to the UX design (design/ux/hud.md) / a later milestone pass."`
   - Fix: Remove `Terrain` from the "no player readout" row and either specify the terrain/biome/altitude modifier tooltip in `design/ux/hud.md` or explicitly categorize it as hidden/on-demand/deferred with a tracked Open Question.

2. **Contradiction with committed accessibility standard on actionable message duration (`design/accessibility-requirements.md`, Standard tier).**
   - `design/ux/hud.md` (Accessibility, line 182) states: `"Actionable messages stay at least 4 to 6 seconds and a repeat folds rather than flashing; recent messages should be reopenable from a log (to design; see Open Questions)."`
   - `design/accessibility-requirements.md` (Cognitive Accessibility, line 105, committed Standard tier) requires: `"Actionable messages stay until dismissed or at least 5 seconds; log of recent alerts"`.
   - Warnings/refusals are `6 s` (compliant), whereas `4 s` (`INFO_SECONDS`) is below the 5-second floor if applied to actionable messages (note also that `hud-era-panel.md` Core Rule 11 classifies `"villager idle"` with reasons `target gone`, `unreachable`, `blocked`, `no store` as informational `I` = `4 s`).
   - Fix: State accurately that actionable/warning messages stay `6 s` (`WARN_SECONDS`, meeting the >= 5 s floor) while non-actionable informational notices stay `4 s` (`INFO_SECONDS`), and flag whether `"villager idle"` needs warning duration or an alert log to satisfy the committed Standard-tier rule.

3. **Contradiction with `hud-era-panel.md` and `selection-danger-overlays.md` on where placement ghost reason text is drawn.**
   - `design/ux/hud.md` (HUD States by Gameplay Context, line 119, row `Placement mode`) puts `"Reason text for the ghost"` in the **Message line** column.
   - `design/gdd/hud-era-panel.md` (Core Rule 7, line 41) states: `"the placement ghost, its validity mark and its reason line are drawn by Selection & Danger Overlays, and the HUD supplies the reason text"`.
   - `design/gdd/selection-danger-overlays.md` (Core Rule 8(e), line 45) states: `"this system draws the reason line next to the cursor, reading the formatted reason text (a sentence from the HUD's message catalog) through a read-only query of HUD & Era Panel"`.
   - Fix: Update the `Placement mode` row so the Message line column reflects normal message-line behavior (showing refusals only on a failed placement attempt/rejection) and note that the live ghost reason line is drawn next to the cursor by Selection & Danger Overlays using text supplied by the HUD.

4. **Incomplete HUD element specification for the autosave indicator (Phase 3B Completeness #4).**
   - Phase 3B requires: `"Every HUD element has a full specification (zone, visibility trigger, data source, priority)"`.
   - `design/ux/hud.md` lists the autosave indicator in Information Architecture (line 38: `"Message line and a small indicator"`), Categorization (line 51: `"Transient | Messages, tooltips, autosave indicator"`), Information Hierarchy (line 133: `"autosave indicator | CAN HIDE (on demand or fading)"`), Visual Budget (line 143: `"1 autosave indicator"`), and Feedback & Notification Systems (line 161: `"brief autosave indicator"`), but **omits it completely** from both the `Layout Zones` table (lines 76–83) and the `HUD Element Specifications` table (lines 95–107), leaving only an Open Question (line 214: `"Autosave indicator shape and position"`).
   - Fix: Add a row for the autosave indicator in `Layout Zones` (with a provisional zone) and in `HUD Element Specifications` (content, visibility trigger from Save/Load's autosave-in-progress call, non-interactive input, and GDD Rule 9 reference).

## Advisory

1. **Delegated items from `hud-era-panel.md` not yet assigned or tracked.** `design/gdd/hud-era-panel.md` (Open Questions, lines 232 and 238) explicitly assigns two decisions to `design/ux/hud.md`: (a) default keys for `hud_toggle_era`, `hud_toggle_build`, and `hud_toggle_help` (without conflicting with Camera & Input, Selection & Commands, Time Controls, or Save/Load), and (b) icon mapping by entity `id`. Neither is specified or listed in `design/ux/hud.md`'s Open Questions.
2. **Visual Budget omits an overall maximum screen-area percentage.** `design/ux/hud.md` (Visual Budget, lines 141–149) caps panels at `"one third of the width each"` and lists `"the top bar (about 8 groups), the message line (3 messages), at most 2 on-demand panels, 1 tooltip and 1 autosave indicator"`, but does not state a total HUD max screen % (Phase 3B Completeness #7: `"max screen %"`), and uses the imprecise `"about 8 groups"` without explaining how the 4 independent on-demand panels relate to the `"at most 2"` figure.
3. **Era panel `Esc` rule simplified.** `design/ux/hud.md` (HUD Element Specifications, line 102) lists `"Esc to close"` for the Era panel without stating the `hud-era-panel.md` Core Rule 5 / Core Rule 12 condition that `Esc` closes a toggleable panel only when focused (`HUD` input context active; otherwise `Esc` follows world-context precedence).
4. **Omitted details in `HUD Element Specifications` and `Information Architecture`.** Line 97 (`Resource counter`) omits the `hud-era-panel.md` Edge Cases (line 150) shortening above 9,999 (`K` / `M` floored to 1 decimal place with exact value in a tooltip). Line 34 (`Selection details`) omits `Gathering & Carrying` from the `Source system` column even though it lists `"job, load"`.
5. **Modal panel-closing behavior and accessibility audit alignment.** Line 121 (`Modal (pause menu, dialog)`) says panels are `"Closed"`, whereas `hud-era-panel.md` (States and Transitions, line 89; Edge Cases, line 147) says panels are independent and stop taking world input when a modal opens. Separately, `design/accessibility-requirements.md` (line 78) lists `"Resource and era HUD readouts | Green/red change tints | Arrow glyph and number sign | To design in HUD spec"`, which neither `hud-era-panel.md` nor `hud.md` uses; align the two documents.
6. **Minor omissions from GDD Tuning Knobs and UI Requirements.** `Tuning Knobs` (line 189) omits the `Panel width limit` knob (`one third of the screen`, safe range `20 % to 40 %`) from `hud-era-panel.md` (line 175). `Selection & Commands` (UI Requirements, line 209) notes `"The cursor changes in placement mode and over a valid order target"`, which `hud.md` does not mention or assign.

## Checked and correct

1. **Template header & metadata (Phase 1 / 3B):** `design/ux/hud.md` lines 3–9 include `Status`, `Author`, `Last Updated`, `Platform Targets: PC (Windows), keyboard and mouse, 1920x1080 reference, 1280x720 minimum`, `Template: HUD Design`, and cite `design/gdd/hud-era-panel.md`, `design/accessibility-requirements.md` (tier Standard), and `design/ux/interaction-patterns.md`.
2. **HUD Philosophy (Phase 3B Completeness #1):** Lines 13–17 define the thin cartographer's-archive layer, world-as-hero rule, calm pace, and read-only architecture matching `hud-era-panel.md` Overview and Core Rule 1.
3. **Layout Zones & safe zones (Phase 3B Completeness #3, Quality Check #1):** Lines 56–89 define 6 zones (Top bar, Message line, Era panel, Build menu, Selection panel, Help panel), keep the centre of the screen clear, cap panels at one third of screen width, stack panels below 1280 px, and specify `"Safe zones: none are needed on PC (windowed or full screen); a margin of 8 px at 100 % scale keeps the bars off the window edge"`.
4. **Core HUD element rules verified against `hud-era-panel.md`:**
   - Resource counter full mark `stock > 0 and stock >= capacity` (line 97) matches `hud-era-panel.md` Core Rule 4(a) and Formulas.
   - Population `population / housing` (line 98) and clock `mm:ss` from `tick / 10` (line 99) match Core Rule 4(b)–(c) and Formulas.
   - Time controls (`Pause, 1x, 2x, 3x`, pause reason priority `menu > focus > alert`, actions `time_pause_toggle`, `time_speed_1..3`, line 100) match `hud-era-panel.md` Core Rule 4(d) and `time-controls.md` Core Rules 2 and 4.
   - Idle button (`Idle N`, `select_idle`, hidden/disabled at 0, line 101) matches `hud-era-panel.md` Core Rule 8 and `selection-commands.md` Core Rule 7.
   - Era panel (`x of y met`, tick-shaped met mark + `"met"`, percent bar, Advance enabled only when all met, `"Milestone 1 complete"` end state, lines 102 and 123) matches `hud-era-panel.md` Core Rule 5.
   - Selection panel (villager, multi-unit, building/site/workplace, inspected entity, Unassign only where a command exists, line 103) matches `hud-era-panel.md` Core Rule 6.
   - Build menu (cost, footprint, gives, unaffordable greyed/disabled with `"N short"`, line 104) matches `hud-era-panel.md` Core Rule 7.
   - Message line (max 3, `4 s` info, `6 s` warning, folded `x2`, 2 lines max, 90-char truncation with tooltip, warning triangle, line 105) matches `hud-era-panel.md` Core Rule 9.
   - Key reminders (`hud_toggle_help`, reads input map, line 106) matches `hud-era-panel.md` Core Rule 10.
5. **HUD States by Gameplay Context (Phase 3B Completeness #5):** Lines 112–124 cover Normal play, Paused (player), Paused (menu, focus, alert), Placement mode, HUD focused (`F6`), Modal, Era end state, and explicitly address Combat, dialogue and cutscenes (`"Not in Milestone 1 ... Add rows when Combat (Vertical Slice) and Tutorial are designed"`).
6. **Information Hierarchy (Phase 3B Completeness #6):** Lines 127–137 assign every HUD element to `MUST KEEP`, `SHOULD KEEP`, `CAN HIDE`, or `ALWAYS HIDE`, with explicit narrow-screen yield order and 16 px floor for `MUST KEEP`.
7. **Feedback & Notification queue behavior (Phase 3B Quality Check #4):** Lines 152–165 define queue sharing across all sources, max 3 visible, oldest informational evicted first, warnings kept longer, folding by key while visible, and `1 s` cursor refusal marker (`REFUSAL_MARKER_S`) alongside `6 s` message (`WARN_SECONDS`).
8. **Colorblind variants & Standard accessibility floor (Phase 3B Quality Check #3):** Lines 175–184 specify `100 / 125 / 150 %` scale, `16 px` floor (`20` and `24 px` scaled), `4.5:1` contrast, `32 px` hit target at 100%, non-colour shape cues (full mark, met mark, warning triangle, refusal shapes), keyboard navigation (`F6`, Tab, Shift+Tab, Enter, Esc), and meaningful control names for future AccessKit.
9. **Platform Adaptation & Tuning Knobs (Phase 3B Completeness #8–9):** Lines 169–171 cover PC keyboard and mouse, 1280x720 minimum, and stacking below 1280 px. Line 189 matches `hud-era-panel.md` knob defaults and ranges (`MESSAGES_VISIBLE` 3 [1–5], `INFO_SECONDS` 4 / `WARN_SECONDS` 6 [2–10], `FADE_MS` 200 [150–250], `interface_scale` 100/125/150, `MIN_TEXT_PX` 16, `MIN_CONTRAST` 4.5).
10. **Acceptance Criteria (Phase 3B Completeness #10):** Lines 193–202 provide 8 specific, testable criteria covering screen economy, 125%/150% scaling, keyboard-only play, colourblind simulation, message folding/expiry, paused HUD use, fade timing, and QA screenshot evidence.
11. **Systems Index UI-category alignment (Phase 3B GDD Alignment):** All 4 systems with `UI` category in `design/gdd/systems-index.md` (line 75) are accounted for: `HUD & Era Panel` (this doc), `Selection & Danger Overlays` (line 41), `Menus & Settings` (lines 39–40), and `Minimap` (line 42).

---

Document: design/ux/interaction-patterns.md
Verdict: NEEDS REVISION
Blocking: 8   Advisory: 6

## Blocking

1. **Missing all 14 standard control patterns (Phase 3C checklist #2).**
   - Phase 3C requires: `"All standard control patterns are specified: button variants, toggle, slider, dropdown, list, grid, modal, dialog, toast, tooltip, progress bar, input field, tab bar, scroll"`.
   - `design/ux/interaction-patterns.md` defines 10 patterns (lines 20–31), all of which are domain/world patterns (`Orbit camera`, `Click select and box select`, `Group order`, `Placement ghost`, `Command feedback`, `Selection and danger overlays`, `Time controls`, `Panel over world`, `Resource readout`, `Refusal message`). None of the 14 standard control patterns are specified as standalone patterns (even those actively used in `design/ux/hud.md`, such as button variants, toggle, list, tooltip, progress bar, and scroll; `Gaps & Patterns Needed` lines 166–171 also notes tooltip, confirmation dialog, and build menu list are missing).
   - Fix: Specify the required standard control patterns (or explicitly mark Vertical Slice/Alpha-only controls such as slider, dropdown, grid, input field, tab bar as deferred with minimal contract stubs if M1 does not use them, while fully specifying every control used in M1: button variants, toggle, list, modal, dialog, toast, tooltip, progress bar, scroll).

2. **Missing game-specific patterns needed by current UX specs (Phase 3C checklist #3).**
   - Phase 3C requires: `"All game-specific patterns needed by current UX specs are present"`.
   - `design/ux/hud.md` (Open Questions, line 213) explicitly delegates `"Tooltip behaviour with keyboard focus and at 150 % | Claude | Define in the pattern library"`, and `hud.md` uses a Build menu list (with unaffordable disabled/shortfall rows), Era requirement progress rows (met mark + percent bar + disabled Advance), and an Autosave indicator — none of which exist in `design/ux/interaction-patterns.md` (which itself lists `Tooltip pattern` and `Build menu list` under `## Gaps & Patterns Needed`, lines 166 and 170).
   - Fix: Add the patterns required by `design/ux/hud.md` (at minimum Tooltip with keyboard-focus and 150% scaling behavior, Build menu list/entry, Era requirement progress row, and Autosave indicator).

3. **Missing accessibility specifications on individual patterns (Phase 3C checklist #4).**
   - Phase 3C requires: `"Each pattern has: When to Use, When NOT to Use, full state specification, accessibility spec, implementation notes"`.
   - Only `Orbit camera` (line 44) has an explicit `Accessibility:` specification. Several patterns omit required accessibility specs altogether:
     - `Group order` (lines 59–68) has no accessibility spec beyond listing `order_at_center`.
     - `Command feedback` (lines 80–86) omits non-colour shape cues for accepted markers (`diamond`, `plain ring`, `corner brackets`, `ring with centre dot`).
     - `Selection and danger overlays` (lines 88–94) omits the `3:1` opaque-stroke contrast rule, `reduce_motion` static outline, and `interface_scale` minimum sizes required by `design/gdd/selection-danger-overlays.md` (UI Requirements, line 203).
     - `Time controls` (lines 96–102) omits keyboard focusability and non-colour active-state cue required by `design/gdd/time-controls.md` (UI Requirements, line 160).
   - Fix: Add an explicit **Accessibility** field to every pattern covering keyboard route, focus behavior, non-colour cues, contrast/scale, and motion rules per `design/accessibility-requirements.md` (Standard tier) and the owning GDD.

4. **Conflicting behavior between `Time controls` and `Panel over world`, and contradiction with `Time Controls` Core Rule 4 / `Camera & Input` Core Rule 13 (Phase 3C checklist #7).**
   - `Time controls` (line 102) states: `"Never hide or disable it, even in a modal state; a modal pauses with its own reason instead."`
   - `Panel over world` (line 107) states: `"Modals take all keys and mouse and pause the game (Camera & Input Rule 13)."`
   - `design/gdd/time-controls.md` (Core Rule 4, line 38) specifies: `"A modal menu may FORWARD them to that context: the pause menu does; a modal with a text field does not. Text-field priority always wins. Without forwarding, a modal consumes the input and dispatches no time action."` And `design/ux/hud.md` (line 121) states that in a `Modal` state the top bar is `"Dimmed"` and `"Modal takes all input (Camera & Input Rule 13)"`.
   - Fix: Reconcile `Time controls` and `Panel over world` to match `time-controls.md` Core Rule 4 and `camera-input.md` Core Rule 13: time controls remain visible in the HUD, are dimmed/blocked by non-forwarding modals or text fields, and only a forwarding modal (such as the pause menu) passes time hotkeys through.

5. **Contradiction with `HUD & Era Panel` Core Rules 5 & 12 and `Selection & Commands` `Esc` precedence on `Panel over world`.**
   - `Panel over world` (line 108) states: `"Escape closes the topmost modal or panel"`.
   - `design/gdd/hud-era-panel.md` (Core Rule 12, line 73) states: `"Esc closes the focused toggleable panel (if any) and returns focus to the world ... In the Normal state (world context active, even if a panel is open without keyboard focus), Esc follows Selection & Commands' world-context precedence (box -> placement -> clear selection -> pause menu)."` (See also Core Rule 5, line 37, and `design/gdd/selection-commands.md` States and Transitions, line 93.)
   - Fix: Specify that `Esc` closes the topmost modal, closes a focused toggleable HUD panel only while the `HUD` input context is active, and otherwise follows `Selection & Commands`' world-context precedence.

6. **Contradiction with `Camera & Input` Core Rules 3, 12 and Open Questions on edge-scroll default (`Orbit camera`).**
   - `Orbit camera` (line 42) states: `"Edge scroll is a setting, off by default (Camera & Input Core Rules 3 to 5, 12)."`
   - `design/gdd/camera-input.md` does **not** set edge scroll off by default: Core Rule 3 (line 35) says `"a setting that can be turned off"`, Core Rule 12 (line 52) says `"camera_edge_scroll_toggle: unbound by default (a setting)"` (the key binding is unbound, not the setting off), and Open Questions (line 287) explicitly states: `"Edge scrolling default. On by default in the prototype; in a windowed game it can be annoying. The default and the setting are for Menus & Settings."`
   - Fix: Correct line 42 to state that edge scroll is a toggleable setting whose default belongs to Menus & Settings (and whose toggle action `camera_edge_scroll_toggle` is unbound by default).

7. **Contradiction with `Selection & Commands` Core Rule 6 on double-click selection (`Click select and box select`).**
   - `Click select and box select` (line 51) states: `"double click selects similar units nearby (Selection & Commands Core Rules 3 to 6)."`
   - `design/gdd/selection-commands.md` (Core Rule 6, line 39) specifies: `"selects every own unit of that kind that is visible on screen: its drawn box centre must be inside the window and satisfy the same visibility rules as Camera & Input's pick_box (z_cam > 0, forward depth inside [near, far], and not occluded by nearer ground along the ray to its centre)."`
   - Fix: Replace `"similar units nearby"` with `"every own unit of the same kind visible on screen (inside the viewport and not occluded by ground)"`.

8. **Wrong GDD ownership and untestable timing in `Command feedback`.**
   - `Command feedback` (line 84) states: `"Markers last long enough to see; no flashing; messages with actions stay at least 5 seconds or until dismissed."` (Untestable phrasing: `"last long enough to see"`.)
   - `Pattern States and Implementation Notes` (line 140) states: `"Marker timing from the Selection & Commands GDD"`.
   - `design/gdd/selection-commands.md` (Tuning Knobs, lines 193–194) owns only `REFUSAL_MARKER_S = 1.0 s`, and explicitly states for accepted markers: `"Accepted marker duration | Not specified | Tune with Selection & Danger Overlays | Presentation duration owned by Selection & Danger Overlays"` (`ORDER_MARKER_S = 1.5 s`, `design/gdd/selection-danger-overlays.md` Core Rule 5).
   - Fix: Cite both `Selection & Danger Overlays` (`ORDER_MARKER_S = 1.5 s` for accepted markers) and `Selection & Commands` (`REFUSAL_MARKER_S = 1.0 s` for refusal markers) so the timing is testable and attributed to the correct owning GDDs.

## Advisory

1. **Unimplemented alert log referenced as current behavior.** `Refusal message` (lines 123–124) states `"next to the cursor or in the alert log"` and `"recent messages can be reopened from an alert log"`, whereas `design/gdd/hud-era-panel.md` has no alert log and `design/ux/hud.md` (line 212) lists it as an unresolved Open Question. Mark the alert log as planned/open rather than current M1 behavior.
2. **Engine version reference.** `Panel over world` (line 108) says `"Godot dual focus behaviour (4.6) must be checked per screen"`, whereas the project is on Godot `4.7.2` (`design/accessibility-requirements.md` lines 44, 134). Clarify if `4.6` refers to the version that introduced the behavior or update to `4.7`.
3. **Stale Gaps and Open Questions.** `Gaps & Patterns Needed` (line 166) says `"Build menu list and category navigation (needs the HUD UX spec)"` and `Open Questions` (lines 180–181) defer Space/number/Esc keys and placement rotate/confirm keys to `"when the HUD spec is written"` / `"Decide in the HUD spec"`. `design/ux/hud.md` now exists, and `selection-commands.md` (Core Rules 9, 15) and `time-controls.md` (Core Rule 4) already specify `R`, `Enter`, `Space`, `1`, `2`, `3`, and `Esc`.
4. **Incomplete summaries of placement cancel and click selection.** `Placement ghost` (line 75) says `"cancel with Escape or right click"` without noting that a right drag (`consume_right_drag()` true) pans the map without leaving placement mode (`selection-commands.md` Core Rule 15). `Click select and box select` (line 51) omits that direct hits select own units, own buildings, or inspected entities by class priority before click tolerance is applied (`selection-commands.md` Core Rules 3–4).
5. **Vague duration in `Animation Standards`.** Line 152 lists `"Camera focus move | Short, skippable by any camera input"` instead of citing `FOCUS_DURATION = 0.4 s` (cubic ease-out) from `design/gdd/camera-input.md` (Core Rule 10).
6. **Cross-doc mismatches on `Resource readout` and `Selection and danger overlays`.** `Resource readout` (line 115) states `"changes shown with an arrow and a sign"` and omits `capacity` and the fill bar from the description, whereas `hud-era-panel.md` (Core Rule 4(a)) and `hud.md` (line 97) show `stock / capacity`, fill bar, and full mark without change arrows/signs. `Selection and danger overlays` (line 91) omits the danger and placement shape cues (notched outline, icon, chevron, cross, tick, hatching) listed in `selection-danger-overlays.md` (UI Requirements, line 203).

## Checked and correct

1. **Template header & scope (Phase 1 / 3C):** Lines 3–6 include `Status`, `Author`, `Last Updated`, and `Template: Interaction Pattern Library`; lines 12–14 correctly state PC keyboard and mouse, named Godot InputMap actions, Standard accessibility tier (`design/accessibility-requirements.md`), and input priority from `Camera & Input` Core Rule 13 (`"text field or modal first, then HUD panels, then the camera, then Selection & Commands"`).
2. **Pattern catalog index matches document (Phase 3C checklist #1):** All 10 patterns listed in `## Pattern Catalog` (lines 20–31) appear in `## Patterns` (lines 37–127) and in `## Pattern States and Implementation Notes` (lines 134–145) in the same order.
3. **`When to Use`, `When NOT to Use`, and implementation notes present (Phase 3C checklist #4 partial):** Every one of the 10 patterns has `When to Use`, `When NOT to Use`, shared states (line 132), extra states, and an implementation note (lines 134–145).
4. **Verified GDD details:**
   - `Orbit camera` (lines 42–43): pan `W A S D` / arrows / right-drag, rotate `Q / E` / middle-drag / `Alt + left drag`, tilt `Page Up / Page Down`, zoom wheel / `+ / -`, home `H`, keys ignored in text field/modal and cleared on focus loss — all match `camera-input.md` Core Rules 3–5, 10, 12, 13.
   - `Click select and box select` (lines 53–54, 137): `select_next` / `select_prev` (`Tab` / `Shift+Tab`) cycle own units in id order, interface state only, thresholds scale with interface scale — matches `selection-commands.md` Core Rules 1, 7, Formulas.
   - `Group order` (lines 62–68): right click orders, right drag is map drag (`Camera & Input` Rule 14), `order_at_center` (`Enter`), exact picks with no click tolerance, pre-check before submit, rivals inspected only — matches `selection-commands.md` Core Rules 8, 9, 13.
   - `Placement ghost` (lines 73–76, 139): grid-snapped ghost, icon (tick or cross) + text validity cue, Shift keeps placement mode — matches `selection-commands.md` Core Rule 15 and `selection-danger-overlays.md` Core Rule 8.
   - `Resource readout` (lines 116, 144): `16 px` at 1080p, `4.5:1` contrast, `100 / 125 / 150 %` scale, updates at most once per rendered frame when changed — matches `hud-era-panel.md` Core Rules 2 and 13.
5. **Animation Standards table present (Phase 3C checklist #5):** Lines 147–154 define panel/message/bar fade (`150 to 250 ms`, `FADE_MS` `200 ms`, ease only, never bounce), danger pulse (`at most 1 Hz`, thick static outline when `reduce_motion` is on), and no flashing/looping decoration — matching `hud-era-panel.md` Core Rules 2, 9, 13 and `selection-danger-overlays.md` Core Rule 11.
6. **Sound Standards table present (Phase 3C checklist #6):** Lines 156–160 accurately reflect M1 scope (no sound required; Audio is Alpha), visual backup for every alert, and separate volume sliders (music, effects, interface) per `design/accessibility-requirements.md` (lines 113–118).
