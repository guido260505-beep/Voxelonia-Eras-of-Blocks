# Review Log: Voxel Rendering & Models

## Review — 2026-11-29 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 3 | Recommended: 10
Summary: All 5 required sections plus Formulas are present; the scale, interpolation, walk-cadence (2.11 steps/s), AO and draw-call arithmetic were recomputed and are correct, and the registry constants (tile_cubes 16, cube_size_m 0.1, sub_tile_units 256, tick_hz 10) match. Three items would make an implementer guess: where a building model is anchored and where its rotation comes from, how fast a unit turns (AC 11), and AC 12, which reads a wrapped phase and ignores the one-tick drawing lag.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Core Rules 5 and 9 / Interactions: neither Simulation Core nor Content Database defines a building's anchor tile or a rotation field (nor progress or carried goods); the footprint-to-world origin, the direction of a quarter turn and the front side of a building are unspecified.
- [BLOCKING] Core Rule 9 / AC 11: "turns smoothly" has no turn rate, yet AC 11 expects the unit to face east after 30 frames; add a TURN_RATE and a Tuning Knob.
- [BLOCKING] Formulas (walk cycle) / AC 12: phase is wrapped to 0..2π but the AC expects 6.63 rad (and 19.9 rad at 3x); and a unit starting from rest has drawn only 9 of 10 ticks of movement after one second (drawing lags one tick), so the 5% tolerance fails. Use an unwrapped accumulated distance and a steady-state window.
- [RECOMMENDED] Edge Cases (several ticks per frame): "nothing jumps by more than one tick" is wrong; the drawn position can advance up to ticks_run + 1 ticks of movement (at speed 27, 4 ticks = 0.675 m).
- [RECOMMENDED] Formulas (drawn position): the distance norm for MAX_STEP is not defined (Euclidean vs per-axis); MAX_STEP is tied to the villager only, but later cavalry units have no stated limit.
- [RECOMMENDED] Formulas (walk cycle): say that walk_amount moves linearly (move_toward) so the 0.17 s figure is exact.
- [RECOMMENDED] Core Rule 6 / AC 7: the code palette has no plum tribe colour and no deep water (#24485A) from art bible Section 4; the mesher also builds a new material per mesh (a third code gap besides cube size and step length); list the palette and the gap.
- [RECOMMENDED] Formulas (building fit) / AC 4: the hut grid is 40x2 = 80 cubes, but the floor radius is 19.2 (+0.7 jitter), so the occupied width is about 77-80; define model size as the occupied bounding box and relax "exactly 80".
- [RECOMMENDED] AC 7: "base shade" of a cube is undefined for models with several intended shades (the hut); test the jitter parameter, not the result.
- [RECOMMENDED] AC 14: the danger colour has no hex value.
- [RECOMMENDED] Dependencies: Simulation Core types this system Soft, the GDD says Hard; Content Database does not list it; the sentence saying the systems index lists no dependency is stale (row 5 lists both).
- [RECOMMENDED] Formulas: constants marked "data file (presentation)" have no defined file; add Tuning Knobs with safe ranges (STEP_LENGTH, WALK_SPEED_MIN, BLEND_RATE, AO_BRIGHTNESS, turn rate).
- [RECOMMENDED] Open Questions: also record that the code has no unit facing or turn logic, and that Player Fantasy is absent (advisory at standard).

Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 495dbd96b44f8cd9bf4c0f90a414e6a6db956fe5
Reviewed-Content-Hash: design/registry/entities.yaml 54fbf00bea047955df580c50a96e1cd03ff551c7
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c
Reviewed-Content-Hash: godot/src/voxel/voxel_mesher.gd 8359cb9507702b4ebbb81af14f2c2348eedb1752

## Review — 2026-11-29 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 11
Summary: Re-review of the revised GDD, read in full. All three earlier blocking items are resolved: anchor, centring, rotation and front are now defined (provisional until Simulation Core adds the fields, tracked in Open Questions), TURN_RATE exists with a Tuning Knob, and AC 12 reads an unwrapped angle at steady state. Recomputed and correct: placement margins (77 and 80 cubes in 5 tiles, 60x40 at rotation 1 in 4x4), rotation mapping and fronts, 90/180 degree turns (15 and 30 frames at 60 fps, 5 frames at 3x), walk gains (6.63 and 19.88 rad/s, 2.11 steps/s), Euclidean MAX_STEP (254.56 versus 255.97), AO levels, scale (0.00625 m per sub-unit, 204.8 m map) and draw-call and triangle arithmetic. Remaining items are prose errors and gaps that do not make an implementer guess.
Prior verdict resolved: Yes
Findings:
- [RECOMMENDED] Formulas (walk cycle, example): "9 of 10 ticks drawn in the first second" is wrong under the GDD's own drawn_pos rule (drawn motion starts at the tick boundary where the move is first applied, so a 1 s window from there holds 10 ticks; the one-tick lag only offsets the drawn path from the simulation and adds one tick after a stop); delete the sentence or restate it.
- [RECOMMENDED] Formulas (walk cycle, unit facing) / Interactions: dt is "frame time scaled by game speed" but the Time Controls row passes only alpha, and at pause dt = 0 makes speed = distance_m / dt undefined; add game speed to the interface and state "dt = 0: skip the update".
- [RECOMMENDED] Formulas (building fit, example): the hut's FLOOR_RADIUS 19.2 is in voxels of the 40-voxel grid (38.4 cubes after the x2 upscale), not 19.2 cubes; the 77 to 80 cube width is right, the stated radius unit is not.
- [RECOMMENDED] Core Rule 9 / Formulas (drawn position) / Dependencies: MAX_STEP = 255 Euclidean assumes Pathfinding & Movement never moves more than speed in Euclidean terms per tick; a per-axis step would make a diagonal at speed above 180 read as a jump; record this assumption against Pathfinding & Movement.
- [RECOMMENDED] Tuning Knobs / Formulas (walk cycle): one STEP_LENGTH 0.8 m for all units, but horse.gd uses 0.9 m and the gap list names only the humanoid's 0.55 m; say whether the horse and rider follow the knob or have their own.
- [RECOMMENDED] Core Rule 9 / Core Rule 5: say that the rotation centre is the centre of the occupied bounding box (cube-centre offsets), and which corner the anchor refers to for a non-square footprint at rotation 1 or 3 (all Milestone 1 footprints are square).
- [RECOMMENDED] Dependencies: Content Database is typed Soft although the rendering cannot find a model or footprint without it, the same argument used to type Simulation Core Hard; type it Hard or restate the rationale.
- [RECOMMENDED] AC 7: "the number of looks" is undefined; define it (Milestone 1: one look, at most 1 shared material).
- [RECOMMENDED] Formulas (unit facing) / AC 11: facing is declared -pi to pi but the update never wraps it, and the target for north is +-pi depending on the sign of zero; wrap facing into (-pi, pi] or make the test compare modulo 2 pi, and soften "never depends on rounding" for the exact-pi tie.
- [RECOMMENDED] Owner decisions surfaced from the auto-decisions file (all sound as provisional choices): palette 16x8 limit versus 18 bases (the art bible itself lists 18 colours and states 128); TURN_RATE 2 pi rad/s (the file says "as the reviewer proposed", but the first review gave no value); a new presentation settings file with its own validation (AC 25) as extra scope.
- [RECOMMENDED] Open Questions / Cross-References: Player Fantasy is absent (advisory at standard) and not recorded; the Cross-References table omits the registry entries tile_cubes and cube_size_m that this GDD owns.
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/registry/entities.yaml 54fbf00bea047955df580c50a96e1cd03ff551c7
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c
Reviewed-Content-Hash: godot/src/voxel/voxel_mesher.gd 8359cb9507702b4ebbb81af14f2c2348eedb1752
Reviewed-Content-Hash: godot/src/units/humanoid.gd a245caa1da3156d3e8a1da700443c212e5ee7402
Reviewed-Content-Hash: godot/src/units/horse.gd b81f281df1a636230f1525cd64e51787280bb17c
Reviewed-Content-Hash: godot/src/buildings/hut_chief.gd b2939ab40df1bd597c61319af935d040fd317cfa

## Review — 2026-11-30 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 8
Summary: First review of the revision (mountains, biomes, terrain types, 144-colour palette), read in full including Core Rules 15 to 18 and the new Formulas. Recomputed with Python and all correct: indices 0 to 143, hex of bases 16 and 17 (deep water shade 4 is exactly #24485A, matching the art bible), ground shade formula and every example and AC 26 index (20, 12, 4, 28, 36, 76, 100, 140), bilinear drawn height (12, 12.5, 13 cubes; 2.8 cm per frame), walk numbers (6.63 rad/s, 2.11 steps/s; speed 18 gives 4.42 rad/s, 1.41 steps/s; speed 15 gives 3.68 rad/s, 1.17 steps/s), diagonal 289.63 m, 4,194,304 columns and 8,388,608 triangles, rotation centre example. ACs 1 to 25 and Core Rules 1 to 14 keep their numbers and the citations in the sibling GDDs (Core Rules 2, 6; Formulas) still resolve; the claims about the art bible (still says 128), the code palette (16 bases) and the Terrain and World GDDs (base 12 shade 0, 0 to 15, 16 x 8) are true and stated as follow-ups, AC 27 is clearly marked as failing until the code is updated.
Prior verdict resolved: Yes (the four old items it touched are fixed: the false '9 of 10 ticks' sentence, game speed in dt, the rotation centre, the palette decision; the others stay open and untouched)
Findings:
- [RECOMMENDED] Core Rule 16 / AC 31: the colour of the cubes of a column below its top is only said to have "the same base"; say that the whole column has one palette index (base and shade), otherwise "every ground cube ... land shades 1 to 6" and the colour of the step side faces are not guaranteed.
- [RECOMMENDED] Core Rule 16 / Formulas (ground colour): "water column" is not defined (by the tile's terrain type, as World's Formulas imply, or by height below WATER_LEVEL); a shallow-water tile can have columns of 8 or 9 cubes above the water and land columns near the bank reach 8; say it is the terrain type of the tile.
- [RECOMMENDED] AC 28: "no gap or missing cube" may contradict a ground-mesh strategy that does not draw interior cubes (Core Rule 16 leaves that to the ADR); say "no missing visible surface".
- [RECOMMENDED] Interactions / Core Rule 16: the jitter needs the map seed, but World & Map Generation's query list has no seed (nor WATER_LEVEL as a query); name where the seed comes from (Simulation Core state or a World query) or add it to Open Questions.
- [RECOMMENDED] Core Rule 18 (a) / Open Questions: "far plane at least 290 m" is the horizontal diagonal only; a raised camera at one corner, or one outside the map, needs more (sqrt(289.6^2 + h^2)); state that 290 m is a floor and that Camera & Input must derive the real value from the camera height.
- [RECOMMENDED] Formulas (drawn height, Output Range) / Edge Cases: "4 to 96" is written as a fixed range while HEIGHT_MAX is a parameter (at least 72); write 4 to HEIGHT_MAX.
- [RECOMMENDED] Header: Last Verified is still 2026-11-29 although the document was revised and Last Updated is 2026-11-30.
- [RECOMMENDED] Carried over, untouched, not blocking: MAX_STEP assumption against Pathfinding & Movement, horse STEP_LENGTH 0.9 m, Cross-References omits tile_cubes and cube_size_m, Player Fantasy absent (advisory at standard); Content Database claims are not judged (revised in parallel).
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md f27230448f6bcae5d07df3a3622e4cdc54c6d51a
Reviewed-Content-Hash: design/registry/entities.yaml e7cc3c498f968dd33f070095ff2a53fe1768d992
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md aa589d3c58c7d7b661ebf1602c52adf141bb90d4
Reviewed-Content-Hash: design/gdd/world-map-generation.md 7bc0c73986a201e965fef0e483b9a829ae3cfe05
Reviewed-Content-Hash: design/gdd/simulation-core.md e21e178bd8cdfc1aa18cfb063b0c9b90b2ce230a
Reviewed-Content-Hash: design/gdd/systems-index.md d5a1d2bd5c868b98b92a0fd82ba4459e542dbb06
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c
Reviewed-Content-Hash: godot/src/voxel/voxel_palette.gd a5a5541a7fbff1482488b915dc48e7a31c3e55ac
