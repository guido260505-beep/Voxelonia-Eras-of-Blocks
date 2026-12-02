# Era Progression — Auto-Review Fix Decisions

## 2026-12-02 — ep-fix-r1 (from `production/gemini/runs/ep-review-r1/review.md`)

### Blocking items fixed (4 of 4)
1. **Building id `gatherers_camp` and typed missing-items payload** (`Core Rule 5`, `Formulas`, `UI Requirements`, `AC 2`, `AC 3`, `AC 13`):
   - Replaced every `camps` id usage with the Content Database id `gatherers_camp` (`design/gdd/content-database.md`, Milestone 1 ids and display names).
   - Defined the `"requirements not met"` missing-items payload explicitly with three typed groups so ids from different Content Database tables cannot collide (`Content Database`, Core Rule 3): `stock` (list of `{resource_id, missing}` in Content Database declared order for items with `missing > 0`), `population` (positive integer or `none`), and `buildings` (list of `{building_type, missing}` in Content Database declared order for items with `missing > 0`).
   - Used this typed payload in the pre-check, the apply-time rejection, Formulas examples, AC 2, AC 3, and AC 13.
2. **Content Database rule citation in Edge Cases**:
   - Corrected the load refusal citation for a non-existent building type in `need_count` from `Core Rule 9` (Content version) to `Core Rule 6` (Validated as a whole at load), verified directly in `design/gdd/content-database.md`.
3. **Resources & Goods rule citation in Cross-References**:
   - Corrected the all-or-nothing spending citation from `Core Rules 2 and 3` (Core Rule 3 is Conservation) to `Core Rules 2 and 4, and Formulas` (Core Rule 2 is per-faction stock; Core Rule 4 and Formulas define all-or-nothing `spend`), verified directly in `design/gdd/resources-goods.md`.
4. **Full preconditions in AC 3**:
   - Added the full Stone Age preconditions (`200 food, 200 wood, 100 stone, 15 villagers`) to AC 3 alongside `1 built gatherers_camp and a second gatherers_camp under construction`, asserting `stock: [], population: none, buildings: [{gatherers_camp, 1}]` before completion and met after completion. Also specified full Stone Age preconditions in AC 13 (`200 food, 150 wood, 100 stone, 15 villagers, 1 built gatherers_camp`) so its missing-items payload is exact.

### Recommended items fixed (5 of 5)
1. **Unknown `faction` handling on `advance_era`** (`Core Rule 5`, `Edge Cases`, `AC 5`):
   - Added that a direct `advance_era` command with an unknown `faction` is rejected whole with `"invalid command"` before checks (a)–(c), leaving the world hash unchanged (matching `design/gdd/construction.md`, Core Rules 4 and 6). Added this case to AC 5 without renumbering criteria (1–14 unchanged, Coverage line still exact).
2. **Simulation Core Dependencies alignment** (`Open Questions`):
   - Added an Open Question recording that `design/gdd/simulation-core.md` (`Dependencies`, Downstream) still lists Era Progression among ordered systems that register in the tick list, whereas Core Rule 12 here declares no tick slot; to be aligned at Simulation Core's next revision.
3. **Construction interaction direction** (`Interactions with Other Systems`, `Dependencies`):
   - Changed Construction's direction from `both` to `in`, noting that Era Progression is downstream (writes `current_era` into Simulation Core's faction record; Construction reads that field and queries Content Database one-way for unlocks, matching `design/gdd/construction.md`).
4. **Apply-time refusal feedback without a world target** (`Core Rule 5`, `UI Requirements`):
   - Noted that because `advance_era` is triggered from the HUD Era Panel and has no world target, HUD & Era Panel displays its apply-time `"command rejected"` event in the era panel or message line rather than as a world marker (`design/gdd/selection-commands.md`, Core Rule 14(c)).
5. **Content Database open questions and AC 11 provisional scope** (`Open Questions`, `AC 11`):
   - Carried over the two open questions assigned to Era Progression by `design/gdd/content-database.md`: whether villager tuning varies by era or faction, and confirming the third era (`iron`) display name (`"Iron Age"` vs `"Iron / Classical"`).
   - Clarified in AC 11 and `Open Questions` (`Proposed contracts`) that `design/gdd/save-load.md` (Core Rule 7 step 4) already validates the era id on every load, so only the `current_era` field on the faction record in Simulation Core is provisional (`N`).
