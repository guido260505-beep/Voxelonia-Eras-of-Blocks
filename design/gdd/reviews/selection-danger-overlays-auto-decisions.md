# Selection & Danger Overlays — Auto-Fix Decisions

## 2026-12-02 (Round 1 — `sdo-fix-r1`)

Fixed all 6 blocking items and all 6 recommended items from `production/gemini/runs/sdo-review-r1/review.md` in `design/gdd/selection-danger-overlays.md`.

### Blocking fixes
1. **Danger pulse ceiling (1 Hz) and reduce-motion fallback:** Replaced every 3 Hz ceiling with the project owner's 1 Hz limit (`DANGER_PULSE_S >= 1 s`, default `2 s`, Art Bible Section 7 Conflict 2). Added the `reduce_motion` setting (Menus & Settings, proposed contract) that replaces pulsing with a static (`brightness = 1.0`) thicker outline using a new tuning knob `REDUCE_MOTION_THICKNESS_MULT = 1.5` (safe range `1.25 to 2.0`), giving `1.5 × line_width` for `watch` and `3 × line_width` for `attack` while keeping the notched edge and icon always present. Updated Core Rule 11, Interactions, Dependencies, Formulas, Variables, Tuning Knobs, Visual/Audio Requirements, UI Requirements, Cross-References, AC 9 (adding a `reduce_motion` test), and Open Questions. Kept high-contrast mode only in Open Questions.
2. **Placement reason line ownership:** Aligned Core Rule 8(e), States and Transitions, Interactions, Dependencies, Edge Cases, Cross-References, AC 5, and Open Questions with Selection & Commands Core Rule 15 and HUD & Era Panel Core Rule 7: Selection & Danger Overlays draws the reason line next to the cursor, reading the formatted reason text from HUD & Era Panel via a read-only query.
3. **`unassign` marker and distinct order-marker shapes:** Updated Core Rule 5, Visual/Audio Requirements, and AC 3 so `unassign` (payload `units` only, no single world target) draws no world marker, and every world-targeted command has its own distinct shape: `move` (diamond), `gather` (plain ring), `build`/`place_building` (corner brackets), `assign` (ring with a small dot at its centre).
4. **Drawn presentation heights and no direct `World & Map Generation` dependency:** Removed raw `ground_height_at` reads. Core Rule 3 uses the drawn presentation height from the draw snapshot (Camera & Input Core Rule 18; Voxel Rendering & Models Core Rule 17 smooth interpolated feet height with `WATER_LEVEL` floor) for units and inspected nodes, and the drawn building's base height (highest footprint column) for building outlines; Core Rule 8 uses the preview's base height for the placement ghost. Explicitly stated in Core Rule 3, Core Rule 8, and Dependencies that this system has no direct dependency on World & Map Generation. Updated Interactions, Cross-References, and AC 1.
5. **Placement hatching (`can_place_detail`) and per-reason table:** Defined a proposed extension of Construction, `can_place_detail(f, T, c, r)` returning `{ok, reason, offending_tiles}`, and added a table in Core Rule 8 covering all 8 `can_place` refusal reasons (Construction Core Rule 4): tile-wise reasons (`outside the map`, `the ground cannot be built on`, `the tiles are occupied`) hatch every offending footprint tile; footprint-wide reasons (`cannot be built`, `not unlocked yet`, `the ground is too steep`, `no room beside it`, `not enough [good]`) hatch nothing per tile (`offending_tiles` empty) and show only the orange-red outline, X mark, and cursor reason line. Updated Edge Cases (distinguishing off-map cursor from map-edge footprint overhang), Interactions, Dependencies, AC 5, and Open Questions.
6. **WCAG relative-luminance contrast metric and AC 11:** Specified WCAG relative-luminance contrast in Core Rule 14, Formulas, UI Requirements, and AC 11, requiring both `contrast(fill, edge) >= 3:1` and `max(contrast(fill, ground), contrast(edge, ground)) >= 3:1` across all ground colours of the palette. Verified in `production/gemini/runs/sdo-fix-r1/scratch/check_contrast.py`: selection `#FFF4D6` / `#1E1812` gives `16.04:1` fill-vs-edge and at least `4.02:1` against every Milestone 1 ground shade (land bases 0, 1, 2, 3, 4, 9 shades 1–6; shallow water 12 and deep water 17 shade 4; art bible grass endpoints). Marked the danger orange-red hex part of AC 11 as provisional `N`.

### Recommended fixes
1. Added `interface_scale` (`1.0, 1.25, 1.5`) and `round_half_up(x) = floor(x + 0.5)` to Core Rule 4, Formulas, Variables, and AC 2 (125 % gives 8 px and 3 px; 150 % gives 9 px and 3 px).
2. Changed `attack` danger outline width from `MIN_LINE_PX × 2` to `2 × line_width` in Core Rule 11, Formulas, and AC 9.
3. Updated Core Rule 10 and AC 13 so hover highlights the entity that a left click would select using Selection & Commands Core Rule 3 class priority (own units > own buildings > other entities), and clarified that cursor shape is not owned here.
4. Removed the > 200 m dot fallback from Edge Cases.
5. Updated Core Rule 4 prose from "about 14 px" to "about 15 px (14.6 px)"; clamped marker `alpha(t)` to `[0, 1]` in Formulas, AC 3, and AC 4; fixed cross-reference citations (box rectangle is Camera & Input Core Rule 14; `px_per_metre` and screen projection marked *proposed* in Camera & Input; hard reader row is in Voxel Rendering & Models' Dependencies table); added provisional `N` tags on ACs 1, 8, 12, 13 and "at 100 % interface scale" on AC 7.
6. Noted in Open Questions that `design/gdd/selection-danger-overlays.md` should be appended to `referenced_by` of `tile_cubes` and `cube_size_m` in `design/registry/entities.yaml`.


## 2026-12-02: fix round 2 (sdo-fix-r2, from sdo-review-r2)

### Blocking fixes
1. **Hover = what a left click selects.** Rule 10 now uses the same logic as Selection & Commands Rules 3 and 4: exact hit by class priority, else the nearest eligible own unit within `click_radius_scaled`. AC 13 gets a tolerance case (cursor 5 px beside a villager: the villager gets the hover).
2. **AC 1 and AC 14 respect Selection & Commands Rule 2.** AC 1 is split into fixtures 1a (units), 1b (one building), 1c (one inspected node), keeping the number 1. AC 14 is two screenshots: (a) unit selection with order marker and ghost, (b) selected Gatherers' Camp with its radius ring.
3. **Contrast only for opaque strokes.** Rule 14, Formulas and AC 11 now apply the 3:1 rule to opaque strokes only and list the exempt translucent guides: radius ring, hover, box fill, ghost body. They keep a shape cue and a minimum line width.
4. **Hidden danger entity.** Decided: hidden behind ground = icon plus a small notched chevron marker only; the notched outline is drawn only while the model is visible. Rules 11 and 13, AC 9, Edge Cases and Open Questions now agree.

### Recommended fixes
1. Ring is an ellipse: horizontal semi-axis from the pixels per metre at the entity's own depth (not `D`), vertical about `a × sin(pitch)` (7.7 px against 14.6 px, stated as an estimate); the 6 px minimum applies to the horizontal axis and the ratio is kept. Rule 4, Rule 9, Formulas, AC 2 and AC 6 updated.
2. `px_per_m` is named as an existing reference helper (`camera_ref.py`) not in Camera & Input's Formulas; it and the full position-to-screen projection are said to be proposed additions.
3. Refusal colour is attributed to this document and Selection & Commands, not the art bible; noted that notched strokes are also the danger shape cue, so the cross is told apart by form.
4. Stroke weight sentence reworded (the art bible's single weight is for HUD icons).
5. "Hidden by ground" uses the `pick_box` test (Camera & Input Rule 17); chevron fade-out of 200 ms added.
6. "Outline hooks" removed as a term; the danger outline is the projected occupied bounding box; flagged in Open Questions.
7. Hover is off while placing and during a box drag.
8. Ghost footprint: anchor from Construction Rule 3, rotation from Construction Rule 1 and Selection & Commands Rule 15; base height said provisional; bracket marker footprint source flagged as open.
9. Table of state: ghost ends on "a placement without Shift".
10. `MARKERS_MAX` added to Variables and new AC 15; order and refusal markers share the slots; the invented range of `REFUSAL_MARKER_S` removed.
11. Removal wording unified: "in that same frame".
12. Contrast numbers marked provisional (flat palette, linear blend assumption for shades above 1, no light, AO or fog).

### Not sure / open
- The removal of the oldest marker at `MARKERS_MAX` may need a short extra fade (left in Open Questions, no value invented).
- Whether the accepted `place_building` event carries anchor and rotation is unknown (Open Questions).
- Rotated footprint and anchor handover from Construction is a proposal.

## 2026-12-02 — Round 3 fixes (`sdo-fix-r3`)

Applied all 4 blocking items and all 6 recommended items from `production/gemini/runs/sdo-review-r3/review.md`:

1. **Blocking 1 — Visibility guard and `px_per_metre(z)` domain (`Core Rules 4, 11, 13`, `Formulas`, `Edge Cases`, `Cross-References`, `AC 16`, `Coverage`):** Added the explicit guard requiring `z_cam > 0` and `z_cam ∈ [near, far]` (`[0.1 × D, 600 m]`, Camera & Input, Core Rule 8); restricted `px_per_metre(z)` to `z_cam > 0`; defined skip (draw nothing) for behind-camera or out-of-range entities and viewport clipping (draw nothing outside the viewport, no edge arrows; danger feed remains reported by the HUD) for off-screen entities inside `[near, far]`; added an Edge Case and `AC 16` (updating `Coverage`).
2. **Blocking 2 — Draw snapshot ownership (`Core Rules 1, 3`, `Interactions`, `Dependencies`, `Cross-References`, `ACs 1, 8, 13, 16`, `Open Questions`):** Reassigned supply/ownership of the draw snapshot (*proposed upstream contract* specified in Camera & Input, Core Rule 18) to `Voxel Rendering & Models`; kept screen projection, `px_per_metre(z)`, clipping range `[near, far]`, picking, click tolerance and box rectangle under `Camera & Input`.
3. **Blocking 3 — Marker pool eviction (`Core Rules 5, 6`, `Edge Cases`, `AC 15`, `Open Questions`):** Standardized eviction on **oldest creation time** (the marker created first, regardless of remaining alpha) and removed the contradictory "lowest alpha" phrasing.
4. **Blocking 4 — Separate `place_building` and `build` in `Core Rule 5` (`Core Rule 5`, `Cross-References`, `AC 3`):** Separated `place_building` (`{building_type, tile, rotation}`, footprint from Construction's cursor-to-anchor Core Rule 3 and rotation Core Rule 1) from `build` (`{units, site}`, footprint from the existing site record, Construction Core Rules 1, 2 and 6).
5. **Recommended 1 — Shade-blend wording (`Formulas`):** Updated `"shades above 1"` to `"shade factors above 1.0 (shades 5 to 7)"` matching Voxel Rendering & Models Core Rule 6.
6. **Recommended 2 — Accepted-order trigger (`Core Rules 1, 5`, `States and Transitions`, `Interactions`, `Dependencies`, `AC 3`, `Open Questions`):** Clarified that accepted-order markers are triggered by Selection & Commands' submit-time acceptance feedback (not a Simulation Core frame event), so they appear while paused; removed the obsolete open question about an accepted `place_building` event carrying anchor and rotation.
7. **Recommended 3 — Minimum line width scope and opaque-stroke list (`Core Rule 14`, `Formulas`, `UI Requirements`, `AC 11`):** Scoped `min_line_scaled` among translucent guides to stroke-based guides (work radius ring, hover outline), excluding fills/volumes (box fill, ghost body); added box outline, hidden-unit chevron and rotation arrow to the opaque-stroke contrast list.
8. **Recommended 4 — `RING_THICKNESS_M` tuning knob (`Tuning Knobs`):** Added `RING_THICKNESS_M` (`0.06 m`, safe range `0.03 to 0.15`) to the Tuning Knobs table.
9. **Recommended 5 — Test fixture precision (`AC 2`, `AC 3`):** Specified `for a unit at the target depth (z = D)` in `AC 2`, and added `place_building` (distinguished from `build`) and submit-time/paused acceptance to `AC 3`.
10. **Recommended 6 — Cross-document notes (`Core Rule 9`, `Cross-References`, `Open Questions`):** Noted that selected-camp worker markers mentioned in Workplaces & Assigned Workers (Visual/Audio Requirements) are intentionally not drawn here and deferred to Workplaces; added `water_level_cubes` to the `design/registry/entities.yaml` `referenced_by` note in Open Questions (did not edit `design/registry/entities.yaml` directly as it is outside the task's write allowlist); corrected the prototype citation in Cross-References to `src/input/select.ts` (`boxEl`) and `src/render/placement` (`PlacementGhost`), removing the ring citation.
