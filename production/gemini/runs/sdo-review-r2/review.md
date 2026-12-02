Verdict: NEEDS REVISION
Blocking: 4   Recommended: 12

Reviewed: `design/gdd/selection-danger-overlays.md` (lean mode, standard workflow, `.claude/skills/design-review/SKILL.md`). Compared by section with the art bible (4, 7), Selection & Commands, Voxel Rendering & Models, Camera & Input, Construction, Workplaces & Assigned Workers, HUD & Era Panel, Simulation Core, `entities.yaml`, `src/input/select.ts` and `src/render/index.ts`. Scripts and results are in `scratch/` (`calc.py`, `alpha.py`). I did not read `design/gdd/reviews/` or any other run folder. I did not read `godot/` or `production/pathfinding-ref/camera_ref.py`, because they are outside my read list.

## Blocking

1. **Hover (Rule 10) does not show what a left click would select, because it ignores click tolerance.**
   - Rule 10 says: "The entity under the cursor that a **left click** would select — chosen from `pick_entities` (... exact hits without click tolerance)". It adds that the hover lets "the player see what a click will reach".
   - Selection & Commands Rule 4 adds a click tolerance. When no entity is hit directly, a left click selects the nearest eligible own unit within `click_radius_scaled` (8 px at 100 %). A villager is only about 45 px tall, so this is the common way to select one.
   - With the cursor 5 px beside a villager and no direct hit, the click selects the villager, but this document draws no hover. The stated purpose is false in exactly the case the tolerance exists for.
   - AC 13 only tests exact hits, so it passes while the behaviour is wrong.
   - Fix: define the hover as the result of the same selection logic as a left click (exact hit by class priority, else the tolerance rule). Add a tolerance case to AC 13.

2. **AC 1 and AC 14 build selections that Selection & Commands forbids, so they cannot be run.**
   - AC 1: "GIVEN a selection of 3 own units (...), one own building and nothing else ... GIVEN one inspected node".
   - Selection & Commands Rule 2: "A selection is one of these three shapes: a set of own units, exactly one own building, or exactly one inspected entity", and units are not mixed with buildings. 3 units plus 1 building is an impossible state.
   - AC 14 asks for one screenshot with "a selected group, an order marker, a ghost and a radius ring". The radius ring appears only when a workplace is the selected building (Rule 9), which cannot happen while a group of units is selected.
   - Fix: split AC 1 into three fixtures (units / one building / one inspected node). Make AC 14 use a unit selection with a marker and a ghost, plus a second shot with a selected camp and its ring.

3. **The contrast invariant in Rule 14, the Formulas and AC 11 cannot hold for the translucent overlays this document defines.**
   - Rule 14: "Each overlay line is a two-colour stroke ... must satisfy **both** `contrast(fill, edge) ≥ 3:1` **and** `max(contrast(fill, ground), contrast(edge, ground)) ≥ 3:1` against every ground colour". AC 11 repeats this for "each two-colour overlay stroke".
   - The same document draws the work radius ring at `RADIUS_ALPHA` 0.35, the hover at `HOVER_ALPHA` 0.5, a "very faint" box fill and a ghost at alpha 0.55. The contrast formula is defined only for opaque sRGB colours. Nothing says how alpha is handled or which strokes are exempt.
   - I blended `#FFF4D6` and `#1E1812` at 0.35 and 0.5 over base colours (`alpha.py`). Best of fill and edge against the ground:

     | Ground | Alpha 0.35 | Alpha 0.5 |
     |---|---|---|
     | grass shade 4 | 1.73 | 2.23 |
     | sand shade 4 | 1.92 | 2.64 |
     | snow | 2.16 | 3.23 |

   - So the radius ring fails everywhere, and the hover fails on grass and sand.
   - Either AC 11 fails by design, or it is silently limited to opaque strokes. A guarantee that is impossible against the document's own values is not a valid invariant.
   - Fix: say the 3:1 rule applies to opaque strokes only (selection ring, outlines, markers, refusal, danger). List the guide overlays that are exempt (radius ring, hover, box fill, ghost). Or define the contrast of a blended stroke and choose alphas that pass.

4. **Rule 11, Rule 13 and AC 9 contradict each other about a danger-marked entity hidden by the ground.**
   - Rule 11: the notched outline and the icon are "always drawn **on top** of everything else, never hidden behind ground or other models". AC 9 repeats this: "each has a notched orange-red outline and an icon drawn on top" (also behind ground).
   - Rule 13 settles the open question as: "(b) a **danger-marked** entity always shows its icon (Rule 11); (c) **nothing else** ... is shown through relief". The Open Questions and the Edge Cases ("the danger icon stays on top") also speak of the icon only.
   - A programmer cannot tell whether a hidden `attack` unit gets its zig-zag outline drawn through a mountain or only the icon. The outline would reveal the model's shape through relief, which Rule 13(c) rules out.
   - Fix: choose one. For example, hidden: the icon only, plus a chevron-like marker. Visible: outline plus icon. Then make Rule 11, Rule 13 and AC 9 say the same thing.

## Recommended

1. **Ring size ignores perspective and the ground tilt (Rule 4, Formulas, AC 2).**
   - The 14.6 px "radius" comes from `px_per_metre = S / visible_h(D)`. Camera & Input says `visible_h(D)` "ignores pitch foreshortening and perspective". Its Cross-References also warn that `1.8 * px_per_m` "omits vertical foreshortening".
   - A ring lying on the ground at the default 32° pitch appears as an ellipse. The horizontal semi-axis is 14.6 px at the target. The vertical one is about 7.7 px (`14.6 × sin 32°`; this is my own estimate).
   - The document never says whether the 6 px minimum applies to the horizontal axis, the vertical axis or a circle. It also uses `D` rather than each entity's depth `z_cam`.
   - Specify the projection (ellipse, per-entity depth). Say which axis the minimum applies to.
   - AC 2 should check numbers that can be measured: the horizontal semi-axis, and the vertical one at the pitch used.

2. **`px_per_metre` is called "proposed", but Camera & Input already has `px_per_m`.** Camera & Input Cross-References list `visible_h` and `px_per_m` as "Implemented reference helpers". Name that helper, and say it is not yet in Camera & Input's Formulas section. The full position-to-screen projection is genuinely missing: Camera defines only `proj_y`.

3. **Art bible attribution of the refusal colour (Rule 6, Rule 14, Summary).**
   - Rule 6 says "the colour is the refusal and danger orange-red of the art bible". The art bible (Section 4) defines only selection and danger as the two overlay colours, and says "Red in the world means tribe brick red only; it is not a general danger signal". It never assigns refusal or invalid placement to the danger colour.
   - The approved Selection & Commands makes the same claim, so this is inherited. It is still a design decision of this document and Selection & Commands, not something the art bible says.
   - Attribute it correctly. Also note that the refusal cross uses "notched strokes", the art bible's own danger shape cue. This weakens the claim that shape separates refusal from danger.

4. **Selection stroke weight versus the art bible (Visual/Audio Requirements).** "consistent with the HUD's one stroke weight (art bible, Section 7)". The art bible's single stroke weight is for HUD icons. This document uses world-scaled widths, `2 ×` and `3 ×` multiples and 1.75 px lines, so the sentence is inaccurate. Reword it.

5. **How "hidden by the ground" is decided (Rule 13, AC 8).** Say it uses the same test as `pick_box`: the centre of the occupied bounding box behind the `pick_ground_hit` distance (Camera & Input, Rule 17). The chevron's fade-out is also missing. The Edge Case says only "fades when the unit comes back into view".

6. **"Outline hooks" are not defined in Voxel Rendering & Models.** Its Interactions row and Dependencies mention "outline and position hooks", but its Core Rules define only the occupied bounding box and the drawn position. This document should say what shape the danger "outline around its model" follows: the bounding box, or filled cubes through the Camera & Input snapshot. Then the "notched edge" can be tested.

7. **Placement mode and the hover (Rule 10, Table).**
   - In placement mode a left click places and never selects (Selection & Commands, Rule 15), and a left drag does nothing. The hover would say the opposite.
   - Say the hover is off while placing. Decide the same for an active box drag.

8. **Placement ghost: where the footprint comes from.**
   - Rule 8 draws the ghost "at its anchor, rotation (Core Rule 3 of Construction)". Rotation is Construction Rule 1 and Selection & Commands Rule 15; Construction Rule 3 is the cursor-to-anchor rule.
   - `can_place_detail` returns only `{ok, reason, offending_tiles}`, so the footprint tiles come from somewhere else. Say that the cursor-to-anchor step (Construction, Rule 3) and the rotated footprint are computed from the cursor, and who computes them.
   - The `place_building` accepted marker ("corner brackets around the site's footprint") has the same gap: the site does not exist when the command is accepted.
   - Rule 8 also treats "the highest column under its footprint" as settled, while Voxel Rendering & Models and Construction Rule 12 call it provisional (not levelled). Say "provisional".

9. **The table of state says the ghost disappears on "a placement"** (States and Transitions). Selection & Commands Rule 15 keeps the mode when Shift is held while confirming. Write "a placement without Shift".

10. **`MARKERS_MAX` (32) is not in the Variables table and has no acceptance criterion.**
    - It appears only in an Edge Case and in Tuning Knobs.
    - "The oldest fades first" can read as a pop, which contradicts "never pop". Say whether order and refusal markers share the 32 slots.
    - The range of `REFUSAL_MARKER_S` (0.5 to 2) is invented here. Selection & Commands says "Not specified; tune after playtest". Do not state a range for a value you do not own.

11. **Internal wording about removal.** Rule 3 says the ring disappears "in the same frame the entity leaves the selection or the game". The Edge Case for a used-up node says the selection prunes it "at the next frame". Pick one. Selection & Commands says pruning is every frame, "at once".

12. **The contrast numbers use palette colours, not what the player sees.** The contrast check is on flat palette colours. Warm light, ambient-occlusion darkening (`AO_BRIGHTNESS` 0.6) and fog change the colour on screen. Also, the `1.08 ... 1.25` shades are only described as "blend towards white" in Voxel Rendering & Models. State the blend formula used, or mark the numbers as provisional.

## Checked and correct

1. `px_per_metre` = 29.20 px/m at D 87 and 9.77 px/m at D 260 (rounds to 29.2 and 9.8) on 1080 p with FOV 24°; the Camera & Input formula, FOV 24° and the D range (default 87, max 260) match.
2. Ring radius at D 87: `0.5 × 29.2 = 14.6` px. At D 260: 4.89 px, so the 6 px minimum applies.
3. Line width at D 87: `0.06 × 29.2 = 1.75` px, so the 2 px minimum applies. At D 260: 0.59 px.
4. `round_half_up` minimums: 6, 8 (7.5), 9 at 100, 125 and 150 %. The line minimums are 2, 3 (2.5) and 3.
5. Danger pulse: `brightness(t) = 1 − 0.3 × (0.5 − 0.5·cos(2πt/T))` runs from 0.7 to 1.0. T = 2 s is 0.5 Hz and T ≥ 1 s keeps it at 1 Hz or below. The art bible, Section 7, Conflict 2 agrees: "at most once per second", never a sharp flash, with a reduce-motion thicker static outline and the notched edge and icon always present. The reduce-motion widths (`1.5 ×` and `3 × line_width`) follow from the multiplier.
6. Work radius ring: `10 × 1.6 = 16` m. The Workplaces Rule 8 integer test measures tile centres to the footprint centre, so the 16 m circle matches it exactly for node tile centres, which is within the "one tile" the document claims. The Gatherers' Camp is 2×2 and the Hut 4×4 (6.4 m), as in the Content Database, Construction Rule 2 and Voxel Rendering & Models AC 6.
7. Selection contrast: `contrast(#FFF4D6, #1E1812) = 16.04:1`. Using the linear blend towards white for shade factors above 1, the worst case over land bases 0, 1, 2, 3, 4, 9 at shades 1 to 6, shallow water 12 and deep water 17 at shade 4 is 4.02:1 (base 2 at shade 3), so the claimed 4.02:1 reproduces. The ground set matches Voxel Rendering & Models: bases 0/1/2/3/4/9/12/17, land shade 2 to 5 plus jitter ±1 gives 1 to 6, and water is shade 4.
8. Selection colour `#FFF4D6` with a thin dark edge, danger as a pulsing orange-red notched outline with an icon, "only overlays shown on demand, never baked into models", and the shape backups all match the art bible, Section 4. Voxel Rendering & Models Rule 11 and its AC 14 agree that no model carries the selection colour. "The alert must not be buried" and "no strong flashing" are in art bible, Section 7.
9. Selection & Commands: Rule 5 (box, 6 px), Rule 3 (class priority own units, then own buildings, then others), Rule 14 (accepted marker, refusal marker for `REFUSAL_MARKER_S` = 1.0 s, the "command rejected" payload as a *proposal* needing `faction` and the target), Rule 15 (the ghost is drawn by this system, the preview model is a proposed extension of Voxel Rendering & Models). The accepted-marker duration is explicitly left to this document there, so `ORDER_MARKER_S` is correctly owned here. The `unassign` payload is `units` only.
10. Voxel Rendering & Models: Rule 5 (occupied bounding box), Rule 11 (colour belongs to the interface or the tribe), Rule 17 (smooth interpolated unit height, the floor `max(ground_y, WATER_LEVEL) × 0.1`, node height at its tile centre, building base at the highest column), Rule 18(c) (a mountain hides what stands behind it, and relief is left to this system). The Dependencies table lists this system as a hard reader. The `0.8 m` shallow-water case (AC 29) is consistent. Camera & Input Rule 18 (the draw snapshot with presentation height), Rule 16 (hidden entities not returned by `pick_entities`), Rule 14 (the 6 px box threshold) and the `interface_scale` values (HUD Rule 13) agree.
11. Construction: the order of reasons (a) to (h) matches the table. Tile-wise versus footprint-wide scope is consistent with the checks (`in_bounds`, `is_buildable`, occupied tiles are per tile; the other reasons are not), and `can_place(f, T, c, r)` has the right signature. `can_place_detail` is presented as a proposed extension. Its absence from Construction is flagged in the Open Questions.
12. HUD & Era Panel: it supplies the reason text and the top-bar messages; the ghost, markers and the reason line near the cursor are listed there as this system's job. Simulation Core Rule 11 (per-frame event buffer, a paused frame has no events) matches Rule 1 and the paused-order Edge Case.
13. Registry: `tile_cubes` = 16 and `cube_size_m` = 0.1 give 1.6 m per tile. The document correctly flags itself as a missing `referenced_by` entry.
14. Prototype (`src/input/select.ts`): the box is a thin outline with a faint fill, no box in placement mode, the ghost rotates with R. These are consistent with the document's description. The prototype's colours and thresholds are different, and the document does not claim otherwise.
15. Dependencies: every GDD in the Dependencies table exists on disk except those the document marks as not yet designed (Menus & Settings, Combat, Rival Village AI).

Registry values: the whole document was searched for `tile_cubes`, `cube_size_m` and `1.6 m` (2 lines, both consistent). No other registry entry appears in this document.
