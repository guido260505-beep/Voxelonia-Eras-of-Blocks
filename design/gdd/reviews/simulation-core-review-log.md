# Review Log: Simulation Core

## Review — 2026-11-29 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: XL (the systems index says L; the producer should verify)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 1 | Recommended: 9
Summary: All 6 sections required at `standard` were present and every registry value matched; the mulberry32 example was recomputed and matches `src/sim/rng.ts`. The one blocking item was a contradictory state machine. A second blocking item (a claimed 2-tick command latency) was retracted during revision: the drawn velocity changes at the tick boundary, so the 1-tick budget in Game Feel was correct.
Prior verdict resolved: First review
Findings:
- [BLOCKING] States and Transitions: Created/Loaded contradicted each other and the initial state was unspecified. RESOLVED: both are transient and end in Paused.
- [RETRACTED] Game Feel: claimed latency of 2 ticks was wrong; the GDD now keeps 1 tick, notes the one-tick lag of the drawn position and adds AC 26.
- [RECOMMENDED] Acceptance Criteria: Core Rule 11, entity removal/id reuse and invalid-load cases had no AC. RESOLVED: AC 23-25.
- [RECOMMENDED] Acceptance Criteria: AC 7 ("different states have different hashes") not testable as written. RESOLVED.
- [RECOMMENDED] Acceptance Criteria: AC 19 depended on real frame rate and on Time Controls. RESOLVED (fake clock).
- [RECOMMENDED] Acceptance Criteria: AC 21 had no pass/fail condition and hash cost was unspecified. RESOLVED (ceiling must be recorded before the story closes; hash on demand).
- [RECOMMENDED] Detailed Design: the M1 tick-order list omits Villager Jobs, Storage, Era Progression, Resources & Goods. PARTLY RESOLVED: list marked provisional, open question added.
- [RECOMMENDED] Formulas: `MAP_SIZE` used but undefined. RESOLVED in the GDD; still to be registered in `entities.yaml`.
- [RECOMMENDED] Dependencies: World & Map Generation listed as both hard downstream and soft upstream in one mixed row. RESOLVED (split row). Still open: all upstream and downstream GDDs are missing, so dependencies stay one-directional.
- [RECOMMENDED] Tuning Knobs and Player Fantasy (advisory at `standard`): absent. NOT ADDRESSED.
- [NICE] GDScript 32-bit multiplication can pass 2^63; extend the prototype parity test to the first 1000 outputs. NOT ADDRESSED.
- [NICE] The prototype stamps commands with `tick + 1` (`src/sim/state.ts:82`) while the GDD says "current tick"; align the wording. NOT ADDRESSED.

The reviewed text of `simulation-core.md` was revised in the same session, so it is deliberately NOT stamped below: a stamp of the revised file would make the next run report it as unchanged since a failed review and skip the re-review. The next run will treat the GDD as new and review it in full.

Reviewed-Content-Hash: design/registry/entities.yaml 9ac1e57604c38a129cd2ab1c160854daa118541c
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/systems-index.md 83f9fbe2443a1bfa4f64f30915f9494c9a914f62

## Review — 2026-11-29 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (the systems index says L; the 20+ downstream dependents push toward XL; the producer should verify)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 1 | Recommended: 8
Summary: All prior items were resolved and every registry value matched; the mulberry32 example was recomputed again. The one blocking item was the events list, rebuilt every tick, which loses events whenever more than one tick runs in a frame (slow frames, hitches, low fps); the review first overstated this as "2-3 ticks per frame at 3x", which is wrong at 60 fps (about 0.5), and corrected it. All blocking and recommended items were fixed in the same session.
Prior verdict resolved: Yes
Findings:
- [BLOCKING] Core Rule 11: per-tick events list lost events in multi-tick frames. RESOLVED: per-frame buffer cleared by Time Controls, events carry their tick number, AC 32 added, AC 23 rewritten.
- [RECOMMENDED] Core Rule 7 and AC 4, 28: world hash before/after a tick cannot show "nothing changed" because systems run in the same tick. RESOLVED: compare with an identical game without the command.
- [RECOMMENDED] AC 3: cited the provisional tick order. RESOLVED: refers to the declared list.
- [RECOMMENDED] Core Rule 4 and Edge Cases: no rejection for ordering another faction's villager or building. RESOLVED: reason "not owner", AC 33.
- [RECOMMENDED] Edge Cases: a refused load with no previous state had no defined result. RESOLVED: stays No game; AC 16 extended.
- [RECOMMENDED] AC 11 and Formulas: how a negative position is "rejected" was unspecified and there was no upper-bound case. RESOLVED: assertion in test builds, including positions of MAP_SIZE x SUB or more.
- [RECOMMENDED] AC 13: RNG parity proven on 3 values and a small seed. RESOLVED: first 1,000 outputs of seeds 1, 2^31 and 2^32 - 1 from a prototype fixture.
- [RECOMMENDED] Formulas: `alpha` ownership ambiguous. RESOLVED: computed by Time Controls, read by rendering.
- [RECOMMENDED] Player Fantasy and Tuning Knobs (advisory at `standard`): absent. RESOLVED: drafts approved and inserted.
- [NICE] The prototype stamps commands with `tick + 1` (`src/sim/state.ts:82`) while the GDD says "current tick"; behaviour is identical. NOT ADDRESSED.
- [NICE] `MAP_SIZE` still not in `entities.yaml`: its owner, World & Map Generation, has no GDD yet. NOT ADDRESSED.

The reviewed text of `simulation-core.md` was revised in the same session, so it is deliberately NOT stamped below: the next run will treat the GDD as new and review it in full.

Reviewed-Content-Hash: design/registry/entities.yaml 9ac1e57604c38a129cd2ab1c160854daa118541c
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/systems-index.md 83f9fbe2443a1bfa4f64f30915f9494c9a914f62

## Review — 2026-11-29 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify; 20+ downstream dependents push toward XL)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 9
Summary: All sections required at `standard` (incl. Formulas) are present and every registry value (tile_centre range, random_next_int range, tick_hz 10, sub_tile_units 256) matches. Recomputed: mulberry32 seed 1 gives start state 2,654,435,768, states 191,034,285 / next outputs 814,657,751, 1,364,887,502, 3,363,306,467 and next_int(6) = 1, 1, 4; tile_centre(127) = 32,640, 36,000 ticks = 3,600 s, 3x = 20 real minutes; the prototype (`src/sim/rng.ts`, `state.ts`) matches the formula and the start-state xor. Both prior blocking items stay resolved; the remaining items are wording gaps that do not force an implementer to guess the observable behaviour.
Prior verdict resolved: Yes
Findings:
- [RECOMMENDED] Core Rule 4: "Submitting never changes state" contradicts Rules 1, 5 and 7 (the command queue is state and submitting queues). Say "submitting changes only the command queue".
- [RECOMMENDED] Core Rule 3 vs Edge Cases: "in the order issued" vs "ordered by tick, then by arrival"; differ for late commands. Use one wording.
- [RECOMMENDED] Acceptance Criteria 19: 60 frames of 1/60 s may not sum to exactly 30 ticks with a floating-point accumulator. Specify exact fake-clock steps (e.g. integer microseconds).
- [RECOMMENDED] Acceptance Criteria 21: the 4 ms p99 ceiling names no reference hardware, so pass/fail is not reproducible. Name the target machine.
- [RECOMMENDED] Formulas (render interpolation): "teleported entity" has no defined mechanism; Core Rule 10 only resets prev_pos on creation/load. Define it or drop the word.
- [RECOMMENDED] Core Rule 11 / States: events buffer on new game and load (cleared? creation events for initial entities?) is not defined.
- [RECOMMENDED] Core Rule 4: no precedence when several rejection reasons apply (not owner, target gone, not enough goods), and none for unknown faction or type or bad payload.
- [RECOMMENDED] Edge Cases / AC 16, 17, 25: does not say which component runs which load check (container version and hash: Save/Load; state validity: core).
- [RECOMMENDED] Dependencies: none of the listed upstream or downstream GDDs exist yet, so bidirectionality is unverifiable (known, foundation system).
- [NICE] MAP_SIZE not in entities.yaml (owner World & Map Generation has no GDD). Prototype stamps tick + 1 (`src/sim/state.ts`), GDD says current tick; behaviour identical.

Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/registry/entities.yaml 9ac1e57604c38a129cd2ab1c160854daa118541c
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/systems-index.md b113b8beb80963750adbd408b6d1fcda055e80ca

## Review — 2026-11-30 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify; 20+ downstream dependents push toward XL)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 5
Summary: First review of the revision for mountains, biomes and terrain modifiers. Recomputed the movement block: at speed 27, 2700 // 145 = 18, // 85 = 31, // 215 = 12, // 90 = 30, // 75 = 36, // 100 = 27; speed 200 at cost 50 gives 400, clamped to 255; speed 1 at cost 400 gives 0, clamped to 1; all match Terrain AC 7, 8, 24 and its cost table. The "tile being entered" rule, the no-next-tile cost 100 and the clamp match Terrain Core Rules 11 and 12; the cost depends on map, position and path only, so no new state or hashed field is needed. MAP_SIZE (parameter 96 to 256, default 128, owner World) and the tile_centre range match the World GDD and the registry. Core Rules 1-11 and ACs 1-33 keep their numbers and every citation of them in the Content Database, Resources & Goods, World, Terrain and Voxel GDDs still resolves. No blocking contradiction was found. The 9 items the owner left open were not counted again.
Prior verdict resolved: Yes (prior verdict APPROVED on 2026-11-29; this is the first review of the revised text)
Findings:
- [RECOMMENDED] Core Rule 12: "The only map-derived state is the resource nodes" is slightly too strong: the Chief's Hut and the starting villagers are also placed from `start_tile`. Say "the only map-derived state besides the starting entities placed at `start_tile`", or list them.
- [RECOMMENDED] Formulas (cost variable): "lowest reachable with the M1 data: 75" holds only for side-neighbour steps (World `MAX_TILE_STEP` = 3). A diagonal step can differ by up to 6 cubes (earth, down 6: 60). Add "for side steps" or leave it to Pathfinding & Movement.
- [RECOMMENDED] Edge Cases (move to a non-walkable tile) and AC 38: the reason "not walkable" is marked provisional in Core Rule 12 and Open Questions but not here, while AC 38 is typed A. Add the "provisional" note so the test is not fixed to a text another GDD owns.
- [RECOMMENDED] Acceptance Criteria / Coverage: the edge case "World & Map Generation refuses a seed when a game is created" has no AC, and the Coverage line still says "the four formulas" (11-14) although the movement formula is a fifth (covered by 34).
- [RECOMMENDED] AC 34: the "no next tile advances 27" case needs a target at least 27 sub-tile units away, otherwise arrival makes the advance smaller; say so in the GIVEN.
- [NICE] Header: "Last Verified: 2026-11-29" is older than "Last Updated: 2026-11-30". AC 36 leaves the fixture seed "fixed when the test is written" (fine for type N).
- [NICE] World & Map Generation, Dependencies row for Simulation Core, still quotes this GDD as reading the map "only when a game is created"; that quote is now out of date (a one-line fix in the World GDD's next pass, not a defect here).

Reviewed-Content-Hash: design/gdd/simulation-core.md e21e178bd8cdfc1aa18cfb063b0c9b90b2ce230a
Reviewed-Content-Hash: design/registry/entities.yaml e7cc3c498f968dd33f070095ff2a53fe1768d992
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/systems-index.md d5a1d2bd5c868b98b92a0fd82ba4459e542dbb06
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md aa589d3c58c7d7b661ebf1602c52adf141bb90d4
Reviewed-Content-Hash: design/gdd/world-map-generation.md 7bc0c73986a201e965fef0e483b9a829ae3cfe05
