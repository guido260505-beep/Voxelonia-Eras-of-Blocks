Verdict: APPROVED
Blocking: 0   Recommended: 5

## Blocking

None.

## Recommended

1. **Edge Cases (line 167), Formulas (line 117), Open Questions (line 299) — V9 upper bound on `ARCTIC_TEMP`:** V9 currently checks `T_BASE − T_NOISE_AMP − max(0, 31 − LAPSE_START) × LAPSE_PER_CUBE >= ARCTIC_TEMP`, so the no-snow-in-start-valley guarantee relies on the stated precondition that `ARCTIC_TEMP` is within its 0 to 1023 tuning range (if `ARCTIC_TEMP >= 1024`, `temperature_at`'s clamp to 1023 would still be below `ARCTIC_TEMP`). Adopting the proposed explicit bound `ARCTIC_TEMP <= 1023` (and `SNOW_TEMP <= 1023`) into V9 at the next revision will make the invariant unconditional for all loaded data.
2. **Tuning Knobs (line 219) — Altitude band thresholds wording:** The safe range column states `highland at least 32 and mountain at least 48 (V10); the peak band at least 72`, whereas V10 (lines 167, 222, AC 14) refuses `peak` below 48 rather than 72. Clarifying `(V10 refuses peak below 48; 72 is the tuning recommendation)` avoids conflating tuning advice with the load refusal.
3. **Edge Cases (line 167) — Adopting Content Database's proposed land checks:** `design/gdd/content-database.md` (Core Rule 6, Formulas) currently enforces five land-data checks as its own additions (`palette_base <= 17`, divisor fields `>= 1`, reserved biome id `none`, no duplicate sub-list entries, exact climate record lengths) and notes that V1–V12 do not check `MIN_COST_PCT <= MAX_COST_PCT` or `MIN_RATE_PCT <= MAX_RATE_PCT`. Adopting the Terrain-owned checks into V1–V12 at the next revision would keep all land validation authority in this GDD.
4. **Header metadata (lines 3, 6) — Stale status/date:** `Status` still reads `In Design` and `Last Verified` reads `2026-11-30` while `Last Updated` is `2026-12-01` and `design/gdd/systems-index.md` (row 30) lists the system as `Approved`. Update the header fields when next touched.
5. **Cross-References / Registry (`design/registry/entities.yaml`):** This GDD references `tick_hz`, `sub_tile_units`, `tile_cubes`, `cube_size_m` and `map_size_tiles`, which do not yet list `design/gdd/terrain-biomes-modifiers.md` under `referenced_by`, and `effective_speed`'s registry note still omits "with the default limits" (already tracked in Open Questions, line 304).

## Checked and correct

1. **18-base palette alignment (focus check):** Zero stale `0 to 15`, `16 × 8`, `128 colours`, or `deep_water = base 12` references remain. Core Rule 3 (line 29), the M1 terrain table (lines 137–146), Visual/Audio Requirements (line 228), Cross-References (line 252), AC 15 (line 278) and Open Questions (line 303) all consistently specify palette bases `0 to 17`, `shallow_water` = base 12 (shade 4, `#4F7F86`) and `deep_water` = base 17 (shade 4, `#24485A`), matching `design/gdd/voxel-rendering-models.md` (Core Rules 6 and 16) and `design/gdd/world-map-generation.md` (Visual/Audio Requirements).
2. **Completeness (standard workflow, lean mode):** All 6 required sections (Overview, Detailed Design, Formulas, Edge Cases, Dependencies, Acceptance Criteria) plus both advisory sections (Player Fantasy, Tuning Knobs) and all supplementary sections (Summary, Visual/Audio, Game Feel, UI Requirements, Cross-References, Open Questions) are present and non-placeholder.
3. **Formulas and Acceptance Criteria fixtures (recomputed in Python via `scratch/verify_tbm.py`):**
   - `band_for_height` and AC 1 (`0, 15, 16, 31, 32, 47, 48, 71, 72, 200` and example `h = 40`): all exact.
   - `temperature_at` (max 929, cold-band thresholds 330/258/252/406, lower clamp −6 → 0, ground-type examples 367/295) and AC 2 (`516, 396, 324`), AC 26a (`240`): all exact.
   - `humidity_at` (max 1019, min 120) and AC 3 (`703, 478, 478`): all exact.
   - `biome_for_climate` and AC 4: all 12 climate cells and mountain/peak override consistent.
   - `start_area_biome` (thresholds 939 at 41 = 91.7 %, 512 at 46, 86 at 51 = 8.4 %) and AC 5 / AC 25: all exact.
   - `ground_type_for` and AC 6 (`(mountain, peak, 245)` → snow, `(mountain, mountain, 317)` → rock, `(temperate, lowland, 90)` → snow, `(desert, lowland, 800)` → sand): all exact.
   - `move_cost_pct_from` and `effective_speed` (lowest reachable M1 cost 75 → speed 36; grass +3 → 18 / 0.70 t/s; grass −3 → 31 / 1.21 t/s; snow +3 → 12 / 0.47 t/s; earth flat → 30; clamps 50/400 and 1/255) and AC 7, 8, 9, 22a, 24: all exact.
   - `rate_pct`, `rate_to_ticks`, `gather_ticks` (8, 9, 11, 80, 1, 3) and AC 10: all exact.
   - R3 geometry and V8 limits (`MAP_SIZE` 128 → 55, 96 → 39, 256 → 119; strip widths and corner `L` values for `R = 52` and `R = 55`, including peak `z0` thresholds): all exact.
   - V9 multi-knob combinations (240, 60, 100, 140, 144, 180, 20, −80) and V1–V12 consistency across Edge Cases, Tuning Knobs and AC 14: all exact.
4. **Sibling GDD and registry cross-checks:**
   - `design/gdd/systems-index.md`: row 30 (design order 5) and dependency listings in rows 2, 3, 5, 9, 10, 20 and World & Map Generation Approved status all verified true.
   - `design/gdd/content-database.md`: tables (g) to (l), all 17 M1 display names (terrain types, altitude bands, biomes) and Core Rule 4 `name` field on altitude bands, V1–V12 alignment, and villager speed/gather defaults all verified true.
   - `design/gdd/world-map-generation.md`: R1–R9 fulfillment mapping, Core Rules 1–16 references, salts 12–14, `HEIGHT_MAX` 96 (72–128), `PAD_FLAT_RADIUS` 8, `MAX_TILE_STEP` 3, and `AREA_RADIUS` 32 all verified true.
   - `design/gdd/simulation-core.md`: Core Rules 6, 9, 12, 13 (`effective_speed`, `move_cost_pct_from`, tile queries) verified true.
   - `design/gdd/game-concept.md`: aligned with Pillars 2, 4 and 5 and the Visual Identity Anchor.
   - `design/registry/entities.yaml`: `effective_speed`, `move_cost_pct`, `tick_hz` (10), `sub_tile_units` (256), `tile_cubes` (16), `cube_size_m` (0.1), `map_size_tiles` (128) have no conflicting values in this document.
5. **Acceptance Criteria testability:** Every criterion (AC 1–26b) is independently testable with concrete inputs/outputs or an explicit `N` (provisional dependency) / `V` (retained screenshot + lead sign-off) tag.
