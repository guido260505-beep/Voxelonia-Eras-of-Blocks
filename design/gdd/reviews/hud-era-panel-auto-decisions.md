# HUD & Era Panel — Auto-Review Fix Decisions

## 2026-12-02 — hud-fix-r1 (review round 1)

Input review: `production/gemini/runs/hud-review-r1/review.md` (6 blocking, 10 recommended).

### Blocking items fixed (6/6)

1. **AC 4 fixture and unaffordable build-menu entries (Core Rule 7, AC 4):**
   - Verified Stone Age building costs in `design/gdd/content-database.md`: Hut = 30 wood, Stockpile = 20 wood, Gatherers' Camp = 40 wood + 10 stone, Chief's Hut = not buildable by the player.
   - Updated AC 4's fixture to `40 wood and 0 stone`, where Hut and Stockpile are affordable and Gatherers' Camp is unaffordable with `"10 stone short"`.
   - Stated explicitly in Core Rule 7 that greyed (unaffordable) entries are **disabled** and cannot start placement mode (matching prototype `src/ui/Hud.tsx`), while showing their shortfall.

2. **Full mark condition (Core Rule 4(a), Formulas, Edge Cases, AC 1):**
   - Unified the condition everywhere to `stock > 0 and stock ≥ capacity` (covers `150 / 150`, `5 / 0`, and any over-capacity state `stock > capacity`; `0 / 0` shows no full mark).
   - Added explicit `full_mark` formula and `min(100, fill_percent)` bar-width clamping in Formulas and AC 1.

3. **`villager idle` reasons in the message catalog (Core Rule 11):**
   - Covered all six reasons of `design/gdd/villager-jobs.md` Core Rule 5: general sentences for `target gone` (`"A villager is idle: its target is gone"`), `unreachable` (`"A villager is idle: no way there"`), `blocked` (`"A villager is idle: the way is blocked"`), and `no store` (`"A villager is idle: no room or no way to a store"`); marked `finished` and `stopped` as **HUD-silent**.
   - Noted that more specific wording is used only if an event payload explicitly names the cause (Villager Jobs currently carries only villager id and reason).

4. **HUD-silent events list, missing rejection/refusal reasons, and AC 5 invariant (Core Rule 11, Edge Cases, AC 5):**
   - Separated an explicit **HUD-silent events** list (`command applied`, `entity created`, `entity removed`, `goods deposited`, `goods spent`, `node depleted`, `move stopped`, and `villager idle` with reason `finished` or `stopped`).
   - Updated the test rule in Core Rule 11, Edge Cases and AC 5: any **HUD-visible** event or rejection reason with no catalog row is a test failure; a listed HUD-silent event produces no message and is not a failure.
   - Added missing active rejection/refusal reasons to the catalog: `"invalid command"` (Construction Core Rules 4 & 6, Era Progression Core Rule 5) and `"nothing to do there"` (right-click on a rival entity, Selection & Commands Core Rule 8 item 4).

5. **Message folding simplified (Core Rule 9(c), Formulas, Variables, Tuning Knobs, AC 6):**
   - Simplified folding so a repeat with the same key folds **only while that message is still visible** (refreshing its remaining life to `INFO_SECONDS` / `WARN_SECONDS` and incrementing `×2`, `×3`, …); once faded out, a repeat creates a new message.
   - Removed the `"last 5 seconds"` clause and the `FOLD_SECONDS` constant everywhere (Core Rule 9(c), Formulas, Variables, Examples, Tuning Knobs).
   - Rewrote AC 6 with exact offsets (`0 s`, `1 s`, `2 s` → `"×3"` until `6 s`; `6.5 s` → new message; warning stays `6 s` from last arrival; real time while paused).

6. **Keyboard access to always-visible HUD controls (Core Rule 10, Core Rule 12, States and Transitions, AC 9, Open Questions):**
   - Defined `hud_focus` (default key `F6`, owned here, proposed for Camera & Input's input map; verified no conflict with Save/Load `F5`/`F9`, Camera & Input, or Selection & Commands).
   - Specified the `HUD` input context (proposed extension of Camera & Input Core Rule 11): focus cycles through top bar → selection panel (when open, including `Unassign`) → open panels; `Tab`/`Shift+Tab` move HUD focus only while `HUD` context is active (`world` context keeps `select_next`/`select_prev`); `Esc` closes any focused toggleable panel and returns focus to the world; `hud_focus` (`F6`) again returns focus to the world without closing open panels.

### Recommended items applied (10/10)

1. **Multi-unit selection grouping (Core Rule 6(b), AC 3):** Groups by **job** (words from job kind and target) and shows the **activity label** (`walking`, `carrying`, `working`, `idle`, Villager Jobs Core Rule 8) separately.
2. **Workplace `Unassign` button (Core Rule 6(c), AC 3):** Added an `Unassign` button for a selected workplace's workers (disabled when empty; Selection & Commands Core Rule 11 and UI Requirements, matching `src/ui/Hud.tsx`).
3. **Save/Load notification path and content-changed warning (Core Rule 9, Core Rule 11, Interactions):** Added `"Content changed since this save"` (W) to the catalog, noted the brief autosave-in-progress indicator, and clarified that Save/Load notifications arrive via a Save/Load notification call rather than Simulation Core's per-frame events buffer.
4. **Message wrapping and truncation (Core Rule 9(e), Tuning Knobs):** Replaced the 60-character cap with wrapping up to 2 lines and truncating dynamic payloads with an ellipsis (`…`) at 90 characters, full text in the message log or tooltip.
5. **Input context, `Esc` precedence, key reminders (Core Rules 10 & 12, Open Questions):** Added `Ctrl+A`, `Shift+Tab`, and `F6` to Core Rule 10; clarified world-context `Esc` precedence in `Normal` state vs `HUD focused`; listed `HUD` context and unassigned toggle default keys (`hud_toggle_era`, `hud_toggle_build`, `hud_toggle_help`) in Open Questions (did not invent default keys for the three toggles).
6. **Placement reason-line ownership and `place_building` target (Core Rule 7, Edge Cases):** Aligned Core Rule 7 so Selection & Danger Overlays draws the reason line while HUD supplies the reason text; removed `"a build menu order"` from Edge Cases' no-world-target rejection list (`place_building` carries a `tile` target; only `advance_era` has no world target).
7. **Refusal message duration vs cursor marker (Core Rule 9(b)):** Clarified that the `6 s` message line runs alongside Selection & Danger Overlays' `1.0 s` (`REFUSAL_MARKER_S`) cursor marker.
8. **Display edge details (Core Rule 4(d)–(e), Formulas, Variables, Edge Cases, Open Questions):** Clamped drawn bar width at `100 %`; specified era name alone when an era has no requirements; added `menu` > `focus` > `alert` tie-breaking for simultaneous non-player pause reasons; specified floor-to-1-decimal `"K"`/`"M"` formatting above `9,999`; noted the `interface_scale` `int` vs `float` discrepancy for Menus & Settings.
9. **Terrain/biome/altitude modifier tooltips (Open Questions):** Explicitly deferred to `design/ux/hud.md` / a later milestone pass.
10. **AC `N` tags and registry/notification notes (Acceptance Criteria, Open Questions):** Narrowed `N` tags on ACs 2–5 to only genuinely proposed upstream contracts (`current_era` field, proposed event payloads); noted appending `design/gdd/hud-era-panel.md` to `referenced_by` of `tick_hz` in `design/registry/entities.yaml` and noted the game-replacement notification proposed by Selection & Commands Core Rule 1.

## 2026-12-02 — Round 2 fixes (`hud-fix-r2`)

Input: `production/gemini/runs/hud-review-r2/review.md` (3 blocking, 7 recommended).

### Blocking fixes applied (3 of 3)
1. **Added `"arrived"` to HUD-silent events (Core Rule 11 and AC 5).** Re-checked Simulation Core Core Rule 11 and all read sibling GDDs (Resources & Goods, Pathfinding & Movement, Storage & Stockpiles, Era Progression, Selection & Commands): `arrived` (Pathfinding & Movement, Core Rules 7, 10 and 11) was the only missing routine frame event. Added it to the HUD-silent events list in Core Rule 11 and AC 5.
2. **Removed `icons ids` from Content Database Interactions and marked `store_capacity` as proposed.** Updated the Content Database row in Interactions with Other Systems to drop `icons ids` and mark `capacities` (`store_capacity`) as a proposed Content Database field from Storage & Stockpiles; added icon mapping by entity `id` in `design/ux/hud.md` (Open Questions, Screen layout) and `store_capacity` (Open Questions, Proposed contracts).
3. **Rephrased Core Rule 1, Core Rule 6 and AC 11 for `Advance` and `Unassign`.** Stated that `Advance` and `Unassign` submit `advance_era` and `unassign` through Simulation Core's command path (the HUD is the only player trigger for both, matching Era Progression Core Rule 5 and Selection & Commands Core Rule 11), while the pause and speed buttons call exactly the same actions as the time keys, and no button produces a different command than the owning system's action.

### Recommended fixes applied (7 of 7)
1. **Attributed `REFUSAL_MARKER_S` to Selection & Commands** in Core Rule 9(b) (drawn by Selection & Danger Overlays) and added an alignment note for Selection & Commands Core Rule 14(b) / Tuning Knobs in Open Questions (`Proposed contracts`).
2. **Fixed `move stopped` citation** in Core Rule 11 from Pathfinding & Movement Core Rule 6 to Core Rules 7 and 9.
3. **Removed unspecified `"message log or"`** from Core Rule 9(e), keeping `"in a tooltip"`.
4. **Added right-click refusal `"blocked"`** (own non-workplace building, Selection & Commands Core Rule 8 item 5, without a command) alongside `"nothing to do there"` in Core Rule 11's message catalog.
5. **Clarified `Esc` in Core Rule 5** so the era panel closes with `Esc` only when focused (`HUD` input context active, Rule 12; otherwise `Esc` follows world-context precedence).
6. **Fixed Workplaces & Assigned Workers Cross-References citation** to Core Rules 2 and 3, Visual/Audio Requirements and UI Requirements.
7. **Aligned `N`-typing in Acceptance Criteria** for AC 1 (`current_era` and `store_capacity`), AC 9 (`HUD` input context and `hud_focus`), and AC 12 (game-replacement notification). No criteria were renumbered, so the Coverage line remained unchanged.
