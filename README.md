# Voxelonia: Eras of Blocks

A calm voxel strategy game for PC (Steam, Windows first). You guide a small tribe from the
Stone Age to the Modern Age on one large 3D world with mountains, rivers and biomes.

**The hook: Factorio meets Minecraft, but every good is physical.** At first villagers carry
each log and stone by hand. Then carts take over, then water wheels, belts and assembly lines.
Automation grows out of your own early hand-carried logistics, so it is never just a
multiplier in a menu, and the village still feels inhabited by people.

> **Repository status (2026-12-04): frozen sample.** This public repository is kept as an example of
> how the project is being made with Claude Code (shared with Anthropic). It is no longer updated:
> development continues privately, so that the finished game itself does not become public.

## How it is being made

The owner of this project is **not a professional developer**. The game is being built almost
entirely with **[Claude Code](https://claude.com/claude-code)**, used as a whole game studio.

**Who does what:**

- **The owner is the game director.** They decide the vision and the design: which features
  the game has, how they should feel, what the world looks like (for example: "mountains about
  100 m tall like Minecraft, with cliffs and passes"), and they approve every major choice.
- **Claude does the technical work.** It turns those decisions into detailed design documents,
  formulas, architecture, code and tests, explains each step in plain language, and asks the
  owner whenever a choice changes the game.

How the studio works:

- **Studio workflow.** The repo runs the *Claude Code Game Studios* template
  ([`docs/studio/`](docs/studio/README.md)): specialised agents, skills for each phase
  (concept, design, architecture, epics, stories, sprints) and gates between phases.
- **Design first.** Every system has a game design document in [`design/gdd/`](design/gdd/)
  with rules, formulas, edge cases, tuning knobs and testable acceptance criteria.
- **Architecture decisions** are recorded as ADRs in [`docs/architecture/`](docs/architecture/).
- **Review loop.** A document or feature is finished only when its review says *APPROVED* with
  zero blocking items. Reviews are also run by an independent model (Gemini, through
  [`tools/delegate.py`](tools/)), which sees only the files, never the author's reasoning.
- **Delegation.** Claude (Opus) works directly with the owner on the main thread; narrow,
  repetitive tasks with written briefs go to cheaper models (Sonnet subagents, Gemini).
- **Procedural art.** Terrain, buildings and units are built in code from voxel shapes
  (see [`design/art/art-bible.md`](design/art/art-bible.md)).
- **Full trail.** Design reviews are kept in `design/gdd/reviews/` and `docs/architecture/`,
  and the commit history documents the journey from the first web prototype to the Godot version.

## Current status

**Pre-Production** (December 2026).

| Area | State |
|---|---|
| Game concept, art bible | Done |
| System GDDs (simulation, world, terrain, pathfinding, villagers, construction, eras, save/load, HUD…) | ~20 written and reviewed |
| Architecture (ADRs 0001–0018, control manifest) | Reviewed |
| Epics, stories, first sprint plan | Ready |
| Infinite chunked world with ~100 m mountains | Design revision in progress |
| Playable Godot build | Next step (sprint 001) |

## Tech

- **Engine:** Godot 4.7.2, GDScript
- **Tests:** gdUnit4 (`tests/`)
- **Deterministic simulation** (fixed tick, integer math, seeded hashing), so saves are
  reproducible and co-op stays possible later.
- `riferimento-web/` holds the first prototype (Vite + three.js + React), kept as a reference only.

## Repository map

| Folder | Contents |
|---|---|
| `design/` | Game concept, GDDs, art bible, UX specs |
| `docs/` | Architecture (ADRs), engine reference, studio docs, art direction |
| `production/` | Epics, stories, sprints, decision logs, delegation setup |
| `src/` | Godot game code |
| `tests/` | Automated tests |
| `tools/` | Pipeline and delegation scripts |
| `prototypes/`, `riferimento-web/` | Throwaway prototypes and the old web version |

## License

**All rights reserved.** This repository is public so the project can be read and followed,
but it is not open source: you may not reuse the code, design or art in other projects.
Third-party addons and the studio template keep their own MIT licences. See [`LICENSE`](LICENSE).

## Running it

Open `project.godot` in Godot 4.7.2. The playable build is not ready yet: the code so far is
foundations and technical trials.
