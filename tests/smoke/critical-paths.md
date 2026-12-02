# Smoke Test: Critical Paths

**Purpose**: Run these checks in under 15 minutes before any QA hand-off.
**Run via**: `/smoke-check` (which reads this file)
**Update**: Add new entries when new core systems are implemented.

## Core Stability (always run)

1. The game launches to the main scene without a crash (`godot --headless --path godot --quit-after 5` exits 0)
2. A new game can be started (seeded map is built, the player starts Paused)
3. The camera and HUD respond to input without freezing

## Core Mechanic (update per sprint)

<!-- Add the primary mechanic for each sprint here as it is implemented -->
4. [Primary mechanic — update when the first core system is implemented]

## Data Integrity

5. Save game completes without error (once the save system is implemented)
6. Load game restores an equal state hash (once the load system is implemented)
7. The headless replay test gives equal hashes across frame batching and speeds (ADR-0016)

## Performance

8. 60 fps on the reference machine with the Milestone 1 map (ADR-0017, reference machine not yet named)
9. No memory growth over 5 minutes of play (once the core loop is implemented)
