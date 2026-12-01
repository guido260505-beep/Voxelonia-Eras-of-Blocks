Verdict: APPROVED
Blocking: 0   Recommended: 1
## Blocking
(none)
## Recommended
1. [Dependencies / Open Questions] "The Core's own Dependencies text words this as 'only when creating a new game' (see Open Questions)." — `design/gdd/simulation-core.md` (Dependencies, line 183) already reads "starting stock when creating a game, and costs and rates when commands are validated and the registered systems run, all through the same queries." This note in Dependencies and Open Questions can be removed as resolved.
## Checked and correct
- Required sections: Overview, Detailed Design (Detailed Rules), Formulas, Edge Cases, Dependencies, and Acceptance Criteria (1–31) are all present and complete.
- Registry (`design/registry/entities.yaml`): `tick_hz` (10) and `sub_tile_units` (256) match `content-database.md` Formulas.
- Formulas & Milestone 1 math (recomputed via `check_math.py`): speed display (`tiles_per_second` for speeds 1, 27, 255 = 0.04, 1.05, 9.96), derived times (15 s, 8 s, 20 s, 30 s, 1.25 units/s, 4 s/load, 8 loads/fir), Stone Age exit totals (4 huts, 400 wood / 120 stone / 400 food gross; 350 / 120 / 350 net; 9 firs, 2 rocks, 14 bushes net; 3x = 27, 6, 42), V9 (240 >= 100), and W17 (`G_min` = 64, `m` = 4, 16 <= 16).
- Sibling GDDs: `terrain-biomes-modifiers.md` (V1–V12, M1 ids, values, climate table), `world-map-generation.md` (W1–W17, generator version boundary, M1 parameters), `simulation-core.md` (Core Rules 6, 9, 12, 13), `resources-goods.md`, and `voxel-rendering-models.md` all align with `content-database.md`.
