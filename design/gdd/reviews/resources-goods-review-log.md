# Review Log: Resources & Goods

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 2 | Recommended: 11
Summary: First review, read in full. All worked examples recompute correctly (conservation 39+1+20+30=90; load 5x8=40 ticks, 8 and 9 loads; 350+120+350=820 units, ceil(820x8/5)=1,312 ticks; 10 births at 300 ticks = 3,000 ticks minimum), and the prototype matches the rules (cost paid at placement, deposit-first on kind change, villager id order, the workNode overwrite gap is real). Two sibling-fact errors block approval: the claim that Content Database fixes "era requirements spend nothing", and the Dependencies claims about what Simulation Core and Content Database say about this system.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Core Rule 6 / Interactions (Era Progression): states era requirements "spend nothing (Content Database)", but content-database.md leaves whether leaving an era spends the stock to Era Progression (Formulas, Open Questions); cite it as open or move the decision to Era Progression.
- [BLOCKING] Dependencies / Interactions (Content Database, Simulation Core rows): says Simulation Core lists this system as a registered system (it lists it only under "use the seeded generator, the tick and the state container", which this GDD says it never does) and Content Database lists it as a hard reader of node amounts, capacity, costs and start stock (it lists ids and names only); correct the claims and note both sibling rows for update at their next revision.
- [RECOMMENDED] Formulas / Edge Cases (spent, load): "spent restored from the save" contradicts Open Questions and Simulation Core Rule 1 and 11 (no spent in state, events not saved); say spent is a test accumulator over events and conservation after a load is checked from the load point.
- [RECOMMENDED] Core Rule 7 / UI Requirements: the rejection names only the first missing kind, but the UI shows "10 stone short"; define a pre-check result with the shortfall per kind.
- [RECOMMENDED] Core Rule 12 / Core Rule 6: the placement cost is spent while commands are applied (Simulation Core Rule 3 step b), not inside construction's slot; reword Rule 12.
- [RECOMMENDED] Core Rule 3 / Formulas: "destroyed only by a spend" conflicts with the Edge Cases lost[k] term; add lost[k] (0 in Milestone 1) to Rule 3 and the formula.
- [RECOMMENDED] Core Rule 9 / Visual: Voxel Rendering expects goods per stockpile while the stock is per faction; state which store shows the stack when a faction has several (or defer explicitly to Storage & Stockpiles).
- [RECOMMENDED] Acceptance Criteria 21: a drawing check typed A (automated); retype as R with a retained screenshot, per coding standards.
- [RECOMMENDED] Acceptance Criteria: no criterion covers the UI shortfall message or the Game Feel same-tick deposit claim; add one each.
- [RECOMMENDED] Edge Cases (ceiling): after a refused deposit the carrier's state (retry each tick or idle) is not specified; state it.
- [RECOMMENDED] Open Questions (prototype gaps): lists only the workNode overwrite; also record that the prototype removes an emptied node at once (not at end of tick) and has no ceiling check on deposit.
- [RECOMMENDED] Formulas (load, lower bound): give integer forms (amount + cap - 1) / cap and ceil as integer division, and say "at least 3,000 ticks" for the births (housing can delay them).
- [RECOMMENDED] Dependencies / registry: no registry entries owned by this system; the restated numbers (capacity 5, 8 ticks, costs, birth 20 food) are unregistered but match the data; downstream GDDs do not exist yet (all provisional); Player Fantasy and Tuning Knobs absent (advisory at standard).
Reviewed-Content-Hash: design/gdd/resources-goods.md b6714026ccc4edf343193fbbcbee959028855867
Reviewed-Content-Hash: design/registry/entities.yaml 0261def2b4dc32d6e07ea3c1c7890cda91c19112
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/systems-index.md 169d803d26c6cb60f9e70b9e5dc0020b03d90893

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 1 | Recommended: 6
Summary: Re-review, read in full. Both earlier blocking items and all earlier recommended items are resolved and the sibling claims in Dependencies are now true (Simulation Core row, Content Database row, era thresholds, rule numbers, tick order). All worked examples recompute (conservation 39+1+20+30+0=90; load 40 ticks, loads_for 8/9/0; 820 units, (6560+4)/5 = 1,312 ticks; 10 births x 300 = 3,000 ticks). One new internal contradiction came from the revision: the rejection reason names only the first missing kind ("not enough stone"), but UI Requirements and AC 22 say the rejection at its tick carries the same "10 stone short" text.
Prior verdict resolved: Yes (2 of 2 blocking and 11 of 11 recommended resolved; one new blocking item introduced by the rewrite of Rule 7 / AC 22)
Findings:
- [BLOCKING] Core Rule 7 / UI Requirements / Acceptance Criteria 22 vs 7 and 9: the rejection event carries only the reason "not enough [first kind]" (AC 7, AC 9, Edge Cases), yet UI Requirements say a rejected command at its tick "shows the same message" as the pre-check ("10 stone short") and AC 22 says the rejection "carries the same text"; the event payload is unspecified and the shortfall at apply time can differ from the one at submit time. Fix: state that the "command rejected" event for a goods failure carries the shortfall per kind computed at apply time (reason text stays "not enough [first kind]"), and reword AC 22 to test that payload.
- [RECOMMENDED] Acceptance Criteria 1 / Overview: AC 1 omits the lost[k] term (0 in Milestone 1) and does not say the test sums events across frames (Simulation Core Rule 11 clears the buffer each frame); the Overview still says nothing is destroyed except by spending while Rule 3 adds lost. Add lost to AC 1, say the test accumulates events per frame, and add "(and, later, with a removed carrier)" to the Overview.
- [RECOMMENDED] Dependencies (closing line): "The systems index lists the same downstream systems" is false; the index does not list Construction or Voxel Rendering & Models as depending on this system (Construction lists Villager Jobs, Storage & Stockpiles, Content Database). Say the index omits those two and note the index rows for update.
- [RECOMMENDED] Interactions with Other Systems: Villager Jobs and Workplaces & Assigned Workers are Hard downstream rows in Dependencies but have no row in the Interactions table; add them.
- [RECOMMENDED] Core Rule 9: the Milestone 1 rule that every built store (Chief's Hut and Stockpile) shows the same full stack draws the faction's goods twice, against "goods drawn where they physically are"; draw it at one store (for example the first built store in id order) or mark the duplication as a known, temporary look and cover it in AC 21.
- [RECOMMENDED] Game Feel / Acceptance Criteria 23: "deposit takes effect in the same tick the villager arrives" depends on Gathering & Carrying calling deposit in the gathering slot right after movement (true in the prototype, not written anywhere); record it as a constraint on Gathering & Carrying and make AC 23 test the stock query after the deposit tick, not a HUD that has no GDD yet.
- [RECOMMENDED] Open Questions: Simulation Core's open question asks each system to state its tick slot; Rule 12 answers it (none) but Open Questions does not record it as settled; add one line to the sibling-alignment item.
Auto-decisions judged (resolved by the fixer without a human): all 8 are sound; decisions 1 (shortfall per kind) and 4 are correct but decision 1 left the rejection payload open (blocking item above); decision 5 (same stack at every store) is acceptable as provisional but see the Rule 9 recommendation.
Reviewed-Content-Hash: design/gdd/resources-goods.md d84378fe7e749c63753fbc00aa8871a9a44c8f8a
Reviewed-Content-Hash: design/registry/entities.yaml 0261def2b4dc32d6e07ea3c1c7890cda91c19112
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/systems-index.md 169d803d26c6cb60f9e70b9e5dc0020b03d90893

## Review — 2026-11-30 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 6
Summary: Third review, whole file read and searched for contradictions after two revisions. The rejection payload (apply-time shortfall per kind, reason "not enough [first kind]") is now stated the same way in Rules 7 and 11, Formulas, Edge Cases, UI Requirements and AC 7, 9 and 22; conservation terms (spent, lost, accumulators, load point) agree in Overview, Rule 3, Formulas, Edge Cases, AC 1 and Open Questions; the stack at the first built store agrees in Rule 9, Visual/Audio, AC 21 and Open Questions; the deposit tick slot agrees in Interactions, Game Feel, AC 23 and Open Questions. All worked examples recompute (39+1+20+30+0=90; shortfalls {stone: 10} for 50 wood/0 stone vs 40 wood+10 stone and {wood: 10} for 20 left vs 30; load_ticks 40, loads_for 8/9/0; 350+120+350=820, (6560+4)/5=1,312; 10 births x 300 = 3,000 ticks). Sibling claims checked against the sibling text and the prototype and are true.
Prior verdict resolved: Yes (1 of 1 blocking and 6 of 6 recommended from the second review resolved; no new blocking item)
Findings:
- [RECOMMENDED] Interactions / Dependencies (closing line): "All rows are provisional except Simulation Core and Content Database, whose GDDs exist" omits Voxel Rendering & Models, whose GDD exists and is Approved; add it.
- [RECOMMENDED] Core Rule 11 / Open Questions: the "command rejected" event gains a shortfall payload that Simulation Core (reason only) does not define; list it in the Simulation Core alignment item next to the three new events.
- [RECOMMENDED] Core Rule 9 / Visual/Audio / Overview: the Milestone 1 stack at the first store (in practice the Chief's Hut) can sit far from the stockpile where a villager just deposited, against "wood is visibly carried to the store" and Voxel Rendering Rule 2 ("on the stockpile or building holding it"); keep as provisional but note it as a known look gap for Storage & Stockpiles. Voxel Rendering also expects goods exposed per stockpile; record that mismatch with the per-faction stock in the sibling-alignment Open Question.
- [RECOMMENDED] Acceptance Criteria 22: type A but its THEN says the camp "is greyed and shows" the message, which only a screenshot checks (the footnote assigns it to the HUD spec); limit the THEN to the pre-check shortfall, the event payload and the reason.
- [RECOMMENDED] Game Feel: "at most 100 ms at 1x after the villager reaches the store" is not derivable from Simulation Core's definitions (tick 100 ms, plus up to one 60 fps frame, and the drawn position lags by the interpolation); say "at the tick in which the carrier arrives, shown at the next frame".
- [RECOMMENDED] Open Questions (destroyed carrier's load) vs Edge Cases: Edge Cases already decide the load is destroyed and counted as lost; reword the open question to ask only about drops or recovery. Also Core Rule 4 `deposit` should point to the ceiling refusal in Edge Cases.
Auto-decisions judged (resolved by the fixer without a human): all 12 are sound; the review-2 decisions on the apply-time payload, one-store stack and gathering-slot constraint are correct and consistently applied, the Rule 9 look gap is the only residue.
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/registry/entities.yaml 0261def2b4dc32d6e07ea3c1c7890cda91c19112
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/systems-index.md 34654b2255dcbe558f30104580b24504d37807fd
