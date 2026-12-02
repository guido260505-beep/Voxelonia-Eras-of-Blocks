# Review Log: Housing & Population Growth

## Review — 2026-12-02 — Verdict: APPROVED
Review mode: lean · Workflow: standard · Author: Claude (autonomous mode); reviewer and fixer: Gemini gemini-4-neon-medium via tools/delegate.py.
Rounds (2): hp-review-r1 (289 s) NEEDS REVISION, 5 blocking, all real (a wrong food example: the beat at tick 600 also gives a birth; the birth timer domain must allow a value above a lowered interval; the generic entity created event was missing; the Content Database field is birth_interval_ticks; is_walkable belongs to World & Map Generation); hp-fix-r1 (159 s); hp-review-r2 (240 s) APPROVED, 0 blocking, 6 recommended.
Final check by Claude: registry clean, no "To be designed", no bare birth_interval field name left, and the example recomputed with a script (6th villager at tick 300 with 30 food, 7th at tick 600 with 10, the 8th needs more food).
Open (recommended, left): mark the birth timer field of the faction record as proposed in Interactions; the exact Content Database fields read at runtime and the Interactions row to add housing; a node depleted in the same tick still occupies its tile; the intentional change of the check order (housing before food) from the prototype; the newborn defaults in one place; typing of the event criteria.
Pending upstream / proposed contracts: the birth timer in the faction record and its validation (Simulation Core, Save/Load), the payload of villager born and the event birth skipped (Simulation Core), the HUD hints, the appearance of a newborn (Voxel Rendering & Models).
