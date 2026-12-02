Verdict: NEEDS REVISION
Blocking: 3   Recommended: 7

## Blocking

1. **Detailed Design, Core Rule 11 (line 68) and Acceptance Criteria, AC 5 (line 216) — Missing Pathfinding & Movement `"arrived"` event causes a catalog gap / test failure.**
   - Quoted text: `**HUD-silent events** (produce no message and are **not** a catalog gap): command applied (Simulation Core, Core Rule 11), entity created (Simulation Core, Core Rule 11; Construction, Core Rule 5), entity removed (Simulation Core, Core Rule 11), goods deposited (Resources & Goods, Core Rule 11), goods spent (Resources & Goods, Core Rule 11), node depleted (Resources & Goods, Core Rule 11), move stopped (Pathfinding & Movement, Core Rule 6; Selection & Commands, Core Rule 12), and villager idle with reason finished or stopped (Villager Jobs, Core Rule 5). Any HUD-visible event or rejection reason (not in this silent list) that has no catalog row is a **test failure** (Edge Cases, Acceptance Criteria AC 5).`
   - What is wrong and why: `design/gdd/pathfinding-movement.md` (Core Rule 7 step 5, Core Rule 10, and Core Rule 11) emits the frame event `"arrived"` (`"an event 'arrived' with the unit's id and tile is added to the events of the frame. The event is for presentation and audio only"`). Because `"arrived"` is absent from both the message catalog (lines 51–66) and the HUD-silent events list (line 68 and AC 5), Rule 11, Edge Cases (line 151), and AC 5 classify it as an uncatalogued frame event and a test failure. Add `"arrived"` (Pathfinding & Movement, Core Rules 7, 10 and 11) to the HUD-silent events list in Core Rule 11 and AC 5.

2. **Detailed Design, Interactions with Other Systems (line 105) — False claim that Content Database supplies `icons ids`.**
   - Quoted text: `| Content Database | in | Names, icons ids, costs, footprints, housing, capacities | Content Database |`
   - What is wrong and why: `design/gdd/content-database.md` defines no `icon` or `icon_id` field on any table (Core Rule 2 lists only `id`, `name`, `description`, etc., and `icon` does not appear anywhere in `content-database.md`), and `hud-era-panel.md` does not mark `icon_id` as a proposed Content Database extension in Interactions or Open Questions. (In the same cell, `capacities` = `store_capacity` is a proposed Content Database field from `storage-stockpiles.md`, not yet adopted in `content-database.md`.) Either specify that HUD icons are mapped by entity `id` in `design/ux/hud.md` (removing `icons ids` from the Content Database row) or mark `icon_id` (and `store_capacity`) explicitly as proposed Content Database fields in Interactions and Open Questions.

3. **Detailed Design, Core Rule 6 (line 39) and Acceptance Criteria, AC 11 (line 222) — Contradiction with Selection & Commands and Era Progression on world mouse/key equivalents for `unassign` and `advance_era`.**
   - Quoted text:
     - Core Rule 6 (line 39): `"Buttons in the panel are only those with a command: 'Unassign' for a selection of assigned villagers or a selected workplace with assigned workers; they submit the same unassign command as the world (Rule 1)."`
     - AC 11 (line 222): `"GIVEN the Advance, the speed and the Unassign buttons, WHEN each is pressed, THEN it submits or calls exactly what the equivalent key or mouse action does (advance_era, the time actions, unassign), and the HUD never changes the state itself (the hash is unchanged by drawing)."`
   - What is wrong and why: `design/gdd/selection-commands.md` Core Rule 11 (line 67) explicitly states: *"`unassign` has no world right-click trigger; it is triggered from the HUD's selection or workplace panel"*, and `design/gdd/era-progression.md` Core Rule 5 (line 37) states that `advance_era` is triggered from the HUD Era Panel and has no world target. Claiming the Unassign button submits *"the same `unassign` command as the world"* contradicts Selection & Commands, and AC 11 cannot be tested by comparing `Advance` or `Unassign` against *"what the equivalent key or mouse action does"* because no equivalent key or mouse action exists for either command (only the pause/speed buttons have key equivalents). Rephrase Core Rule 6 and AC 11 so that `Advance` and `Unassign` submit `advance_era` and `unassign` through Simulation Core's command path (while the time buttons call the same actions as the time keys).

## Recommended

1. **Detailed Design, Core Rule 9(b) (line 45) — Misattributed ownership of `REFUSAL_MARKER_S`.**
   - Quoted text: `"alongside Selection & Danger Overlays' REFUSAL_MARKER_S = 1.0 s cursor marker"`
   - What is wrong and why: `REFUSAL_MARKER_S` is owned by `design/gdd/selection-commands.md` (Tuning Knobs line 193: *"Owned here; duration of the refusal marker and reason message"*), while Selection & Danger Overlays draws the marker. Attribute `REFUSAL_MARKER_S` to Selection & Commands and note in Open Questions that Selection & Commands Core Rule 14(b) / Tuning Knobs should be aligned so `REFUSAL_MARKER_S` governs the cursor marker while HUD `WARN_SECONDS` (6 s) governs the message-line text.

2. **Detailed Design, Core Rule 11 (line 68) — Imprecise Core Rule citation for `move stopped`.**
   - Quoted text: `` `move stopped` (Pathfinding & Movement, Core Rule 6; Selection & Commands, Core Rule 12) ``
   - What is wrong and why: `design/gdd/pathfinding-movement.md` Core Rule 6 defines the movement record (`dest`, `path`, `result`) and does not mention `"move stopped"`; `"move stopped"` is emitted in Core Rule 7 step 0 and Core Rule 9. Update the citation to Core Rules 7 and 9.

3. **Detailed Design, Core Rule 9(e) (line 45) — Unspecified `"message log"`.**
   - Quoted text: `"with the full text available in the message log or tooltip"`
   - What is wrong and why: No message log element, panel, or toggle action exists in Core Rule 3, Core Rule 10, or States and Transitions. Remove `"message log or"` (keeping `"tooltip"`) or move a message log to Open Questions.

4. **Detailed Design, Core Rule 11 (line 53) — Right-click `"blocked"` refusal on own non-workplace building.**
   - Quoted text: `| Command rejected, "not walkable" / "blocked" / "unreachable" / "target gone" / "not owner" | ... | W |`
   - What is wrong and why: `design/gdd/selection-commands.md` Core Rule 8 item 5 produces a client-side right-click refusal `"blocked"` without submitting a command (analogous to item 4 `"nothing to do there"` in line 55). Noting right-click refusal `"blocked"` alongside command rejection makes the catalog match Selection & Commands exactly.

5. **Detailed Design, Core Rule 5 (line 37) — Clarify when `Esc` closes the era panel.**
   - Quoted text: `"The panel closes with Esc or its close control and never blocks the world."`
   - What is wrong and why: Core Rule 12 (line 72) specifies that `Esc` closes a toggleable panel only while in `HUD focused` (`HUD` input context active), whereas in `Normal` state `Esc` follows Selection & Commands' world precedence. Adding `"when focused"` in Core Rule 5 keeps both rules unambiguously aligned.

6. **Cross-References (line 201) — Imprecise Core Rule citation for Workplaces & Assigned Workers.**
   - Quoted text: `| Workers lists, "workers skipped", the radius ring | Workplaces & Assigned Workers, Core Rules 3 and 8 | design/gdd/workplaces-workers.md |`
   - What is wrong and why: In `design/gdd/workplaces-workers.md`, the workers list is in Core Rule 2, `"workers skipped"` is in Core Rule 3, and the radius ring is in Visual/Audio Requirements and UI Requirements (Core Rule 8 defines the node-selection radius formula).

7. **Acceptance Criteria (lines 212, 220, 223) — `N`-typing consistency.**
   - Quoted text: AC 1 (`A`), AC 9 (`A`), AC 12 (`A`) versus AC 2 and AC 4 (`A (Simulation Core's proposed current_era field is N)`).
   - What is wrong and why: AC 1 also depends on the proposed `current_era` field (`era stone`) and Storage & Stockpiles' proposed `store_capacity` (`capacity 150`), AC 9 depends on the proposed `HUD` input context in Camera & Input, and AC 12 depends on the proposed game-replacement notification. Adding matching `N` parentheticals keeps typing consistent across the table.

## Checked and correct

1. **Completeness (standard workflow, lean mode):** All required sections (`Overview`, `Detailed Design` with Core Rules / States and Transitions / Interactions, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) and advisory sections (`Player Fantasy`, `Tuning Knobs`) are present and substantive.
2. **Entity registry (`design/registry/entities.yaml`):** `TICK_HZ = 10` matches `tick_hz: 10`, with no conflicts against any other registered constant or formula; Open Questions notes appending `hud-era-panel.md` to `referenced_by` of `tick_hz`.
3. **Numerical formulas and fixtures (verified by `production/gemini/runs/hud-review-r2/scratch/check_math.py`):**
   - Clock: `tick 7,500` at `TICK_HZ = 10` → `750 s` → `12:30`.
   - Resource counters: `42 / 150` → `28 %`, no full mark; `150 / 150` → `100 %`, full mark; `5 / 0` → `100 %`, full mark; `0 / 0` → `0 %`, no full mark; `160 / 150` → `106 %` clamped to `100 %` bar, full mark. Matches `storage-stockpiles.md` Formulas.
   - Era requirement lines: `150 / 200` → `75 %` (50 wood short); `15 / 15` → `100 %` (met); `1 / 2` → `50 %` (1 Gatherers' Camp short). Matches `era-progression.md` Formulas and AC 13.
   - Scale and readability: `16 / 20 / 24 px` data text and `≥ 32 / 40 / 48 px` hit targets at `100 / 125 / 150 %` scale; `≥ 4.5:1` contrast, no colour-only cues, `150–250 ms` fades, no flashing. Matches `design/art/art-bible.md` Section 7.
   - Message timings and folding: `0 s`, `1 s`, `2 s` info events with `INFO_SECONDS = 4 s` fold to `"×3"` visible until `6 s`; repeat at `6.5 s` creates a new message; `WARN_SECONDS = 6 s` vs `30 s` birth beat at 1x fades before the next beat.
   - Number shortening: `12,340` → `"12.3K"`, `1,250,000` → `"1.2M"` (floored to 1 decimal place).
4. **Sibling contracts checked and consistent:**
   - **Simulation Core:** Core Rule 11 per-frame events buffer read once per frame without clearing; read-only queries; Core Rule 8 faction symmetry; state hash unchanged by drawing.
   - **Resources & Goods & Storage & Stockpiles:** `stock / capacity`, `free_space`, `can_afford` shortfall (`"10 stone short"`), `"storage full"` event, over-capacity and `capacity = 0` handling.
   - **Housing & Population Growth:** `population / housing`, `"villager born"`, `"birth skipped"` reasons (`no housing`, `not enough food`, `no place`).
   - **Era Progression:** Requirement lines, typed missing-items payload, `advance_era` command and refusal reasons (`invalid command`, `no next era`, `cannot be left yet`, `requirements not met`), `"era advanced"`, Bronze Age `"No further requirements yet"` and `"Milestone 1 complete"`.
   - **Construction:** `can_place` reasons (Core Rule 4), site progress (`progress / build_ticks`) and builders, `"building completed"`, build list filtered by era unlock and `buildable` (Chief's Hut excluded), Milestone 1 costs and footprints (`Hut` 30 wood 4×4, `Stockpile` 20 wood 2×2, `Gatherers' Camp` 40 wood + 10 stone 2×2) matching `content-database.md` and `src/ui/Hud.tsx` (disabled unaffordable items).
   - **Workplaces & Assigned Workers:** `workers / max_workers`, worker states, radius ring request, `"workers skipped"` event, `"no free place"` refusal.
   - **Villager Jobs & Gathering & Carrying:** `idle_count`, `"villager idle"` HUD-visible reasons (`target gone`, `unreachable`, `blocked`, `no store`) and HUD-silent reasons (`finished`, `stopped`), activity labels (`walking`, `carrying`, `working`, `idle`).
   - **Time Controls:** Actions `time_pause_toggle`, `time_speed_1`, `time_speed_2`, `time_speed_3`; non-player pause reasons (`menu`, `focus`, `alert`) with priority `menu > focus > alert`.
   - **Camera & Input & Selection & Commands:** Input priority (Core Rule 13, AC 11), `Esc` world precedence, `select_idle`, placement mode, key map conflict-free (`hud_focus` on `F6` does not conflict with `F5`/`F9` or any existing binding), `interface_scale` int vs float noted in Variables and Open Questions.
   - **Save/Load:** Direct notification calls outside Simulation Core's frame events buffer (saved, autosaved, autosave-in-progress indicator, content-changed warning, refused load, failed save) and `F5`/`F9` quick actions.
   - **Terrain, Biomes & Modifiers:** Modifier tooltips explicitly tracked in Open Questions for `design/ux/hud.md`.
   - **Dependencies & Systems Index:** All 14 approved sibling GDDs exist on disk; `Selection & Danger Overlays` and `Menus & Settings` are explicitly marked `*not yet designed*`; `systems-index.md` row 23 alignment is tracked in Open Questions.
