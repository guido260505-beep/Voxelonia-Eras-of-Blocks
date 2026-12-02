Verdict: APPROVED
Blocking: 0   Recommended: 5

## Blocking

1. None.

## Recommended

1. **Core Rule 9(d) — Eviction when all visible slots hold warnings.**
   - *Quoted text:* "when more than 3 would show, the oldest informational message leaves first and a warning is kept longer"
   - *Suggestion:* Specify the behaviour when all `MESSAGES_VISIBLE` (3) slots already hold warnings and a 4th message arrives (for example: a new warning evicts the oldest warning, while a new informational message is dropped rather than evicting a warning).
2. **Core Rule 9(a)–(c) and Formulas — Fade-out boundary for folding.**
   - *Quoted text:* "each fading in and out over 200 ms ... a message stays 4 seconds (informational) or 6 seconds (a warning or a refusal) ... a repeat ... is folded into the existing one only while that message is still visible ... once a message has faded out, a repeat creates a new message"
   - *Suggestion:* State explicitly whether `FADE_MS` (200 ms) runs *inside* `INFO_SECONDS` / `WARN_SECONDS` (fading out from `3.8 s` to `4.0 s`) or *after* them (`4.0 s` to `4.2 s`), so the exact folding cutoff is unambiguous. (AC 6 already avoids the boundary by testing at `6.5 s`.)
3. **Core Rule 1 — Save/Load actions wording.**
   - *Quoted text:* "and by calling the actions of Time Controls and Save/Load"
   - *Suggestion:* Clarify that HUD buttons call Time Controls actions (`time_pause_toggle`, `time_speed_1/2/3`), while Save/Load's `save_quick` (`F5`) and `load_quick` (`F9`) are keyboard actions listed in the key reminders (Rule 10) rather than top-bar buttons (unlike prototype `src/ui/Hud.tsx`, since save/load screens live in Menus & Settings per `design/gdd/save-load.md`).
4. **Cross-References — Completeness of the table.**
   - *Quoted text:* Cross-References table (lines 189–204).
   - *Suggestion:* Add dedicated rows for `design/gdd/save-load.md` (notification calls, autosave indicator, `F5`/`F9`), `design/gdd/content-database.md` (names, costs, footprints, unlock query), and `design/gdd/gathering-carrying.md` (job wording and carried load in the selection panel), and add `Core Rule 7` to the Era Progression row and `Core Rule 8` to the Villager Jobs row.
5. **Open Questions — Systems index row 23 scope.**
   - *Quoted text:* "Row 23 should also list Simulation Core, Selection & Commands, Camera & Input and Construction"
   - *Suggestion:* Note that the Dependencies table lists Simulation Core, Selection & Commands and Camera & Input as Hard, and Construction alongside Storage & Stockpiles, Villager Jobs, Gathering & Carrying, Workplaces & Assigned Workers, Time Controls and Save/Load as Soft; align the index recommendation with whichever tier (Hard only, or Hard + Soft) the project records in `systems-index.md`.

## Checked and correct

1. **Completeness (lean mode, standard workflow):** All 6 required sections at `standard` tier with numeric rules (`Overview`, `Detailed Design`, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) plus both advisory sections (`Player Fantasy`, `Tuning Knobs`) and all optional sections (`Summary`, `Visual/Audio Requirements`, `Game Feel`, `UI Requirements`, `Cross-References`, `Open Questions`) are present and substantive.
2. **Registry values (`design/registry/entities.yaml`):** `tick_hz = 10` matches every use in Core Rule 2 (10/s at 1x, 30/s at 3x), Core Rule 4(c), Formulas, Examples (`7,500` ticks → `12:30`), and AC 1. Open Questions correctly notes adding `design/gdd/hud-era-panel.md` to `referenced_by` of `tick_hz`. No other registered constant or formula is contradicted.
3. **Numbers and fixtures (recomputed via `scratch/verify_numbers.py`):**
   - Clock: `7500 // 10 = 750 s` → `12:30` (correct).
   - Storage fill percent and full mark: `42 / 150` → `28 %` (`full_mark = false`); `150 / 150` → `100 %` (`full_mark = true`); `5 / 0` → `100 %` (`full_mark = true`); `0 / 0` → `0 %` (`full_mark = false`); `160 / 150` → `fill_percent = 106 %`, drawn bar clamped at `100 %` (`full_mark = true`). Matches `storage-stockpiles.md` Formulas.
   - Era requirement percentages: `150 / 200 = 75 %`, `15 / 15 = 100 %` (met), `1 / 2 = 50 %`. Matches `era-progression.md` Formulas.
   - Interface scaling: `16 × scale / 100` → `16, 20, 24 px`; hit targets `≥ 32 × scale / 100` → `32, 40, 48 px` at `100 %, 125 %, 150 %`.
   - Message timings: `INFO_SECONDS = 4`, `WARN_SECONDS = 6`, `FADE_MS = 200`; AC 6 arrivals at `0 s, 1 s, 2 s` refresh to `6 s`, and `6.5 s` is strictly past fade-out; 300-tick birth beat = `30 s` at 1x, strictly past `6 s`.
   - Number shortening (Edge Cases): `12,340` → `"12.3K"`, `1,250,000` → `"1.2M"` (floored to 1 decimal place).
4. **Simulation Core (`design/gdd/simulation-core.md`):** Per-frame events buffer read once after ticks without clearing (Core Rule 11), read-only queries (Core Rule 9), command path symmetry (Core Rule 8), and tick rate (Core Rule 2) all match.
5. **Resources & Goods (`design/gdd/resources-goods.md`) and Storage & Stockpiles (`design/gdd/storage-stockpiles.md`):** `stock / capacity`, `fill_percent`, over-capacity bar clamping, `can_afford` shortfall (`"10 stone short"`), `"storage full"` event, and `"goods deposited"` / `"goods spent"` / `"node depleted"` in the HUD-silent list all match.
6. **Housing & Population Growth (`design/gdd/housing-population.md`):** `population / housing`, `"villager born"`, and `"birth skipped"` reasons (`no housing`, `not enough food`, `no place`) all match.
7. **Era Progression (`design/gdd/era-progression.md`):** Era panel lines, typed missing-items payload, `advance_era` command (HUD as only player trigger, Core Rule 5), refusal reasons (`invalid command`, `no next era`, `cannot be left yet`, `requirements not met`), `"era advanced"`, and `"Milestone 1 complete"` in Bronze Age (Core Rule 7) all match.
8. **Construction (`design/gdd/construction.md`):** `can_place` reasons (Core Rule 4), `"invalid command"`, site progress (`progress / build_ticks`) and builder count, `"building completed"`, and one-way Content Database unlock query for the build list all match.
9. **Workplaces & Assigned Workers (`design/gdd/workplaces-workers.md`):** `workers / max_workers`, worker states, radius ring request, `assign` (`"no free place"`), `unassign`, and `"workers skipped"` all match.
10. **Villager Jobs (`design/gdd/villager-jobs.md`) and Gathering & Carrying (`design/gdd/gathering-carrying.md`):** `idle_count`, activity labels (`walking`, `carrying`, `working`, `idle`, Core Rule 8), `"villager idle"` reasons (`target gone`, `unreachable`, `blocked`, `no store` in catalog; `finished` and `stopped` in HUD-silent list, Core Rule 5), and carried load/job display all match.
11. **Time Controls (`design/gdd/time-controls.md`):** Actions `time_pause_toggle`, `time_speed_1`, `time_speed_2`, `time_speed_3` (Core Rule 4) and non-player pause reasons `menu`, `focus`, `alert` (Core Rule 2) match.
12. **Selection & Commands (`design/gdd/selection-commands.md`):** Selection panel shapes (Core Rule 2), `select_idle` (Core Rule 7), right-click refusals without a command (`"nothing to do there"`, `"blocked"`, Core Rule 8 items 4–5), `unassign` triggered only from HUD (Core Rule 11), `REFUSAL_MARKER_S = 1.0 s` alignment (Core Rule 14, Open Questions), placement mode (Core Rule 15), `Esc` world-context precedence, and `interface_scale` representation difference (Open Questions) all match.
13. **Camera & Input (`design/gdd/camera-input.md`):** Input priority (HUD before world, text field/modal first, Core Rule 13 and AC 11), input map and one-action-per-key-per-context rule (Core Rule 11), and proposed `HUD` context + `hud_focus` (`F6`, no key conflicts) match and are properly marked provisional (`N` in AC 9).
14. **Save/Load (`design/gdd/save-load.md`):** Notification calls outside Simulation Core's frame events buffer (saved, autosaved, content changed, refused load, failed save), brief autosave-in-progress indicator, and `F5`/`F9` actions match.
15. **Art bible (`design/art/art-bible.md`) and prototype (`src/ui/Hud.tsx`):** Section 7 art direction (cartographer archive, dark parchment, brass accents, serif/sans, 150–250 ms fades, no bounce/flash), accessibility floor (16 px at 1080 p, 100/125/150 %, ≥ 4.5:1 contrast, ≥ 32 px hit targets, never colour alone, keyboard usable), and prototype build-menu disable/Chief's Hut exclusion all match.
16. **Acceptance Criteria:** All 14 criteria (1–13 type `A` with appropriate `N` annotations on proposed upstream contracts, 14 type `R`) are concrete, independently testable, and cover all Core Rules and Edge Cases.
