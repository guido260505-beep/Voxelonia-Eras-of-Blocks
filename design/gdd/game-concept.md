# Game Concept: Voxelonia: Eras of Blocks

*Created: 2026-11-29*
*Status: Draft*

> Sources: the approved design spec (`docs/superpowers/specs/2026-11-28-voxelonia-game-design.md`),
> `design/game-brief.md`, `docs/art-direction.md` and `design/art/art-bible.md`. The spec wins
> on any conflict. Review mode was `lean`, so the director gates (CD-PILLARS,
> AD-CONCEPT-VISUAL, TD-FEASIBILITY, PR-SCOPE) were skipped.

---

## Elevator Pitch

> It's a slow, calm voxel strategy game where you guide a small tribe from the Stone Age to
> the Modern Age on one shared 3D map, handing work from villagers to machines one era at a time.

---

## Core Identity

| Aspect | Detail |
| ---- | ---- |
| **Genre** | Voxel strategy / settlement management (logistics-driven), single-player first |
| **Platform** | PC (Steam), Windows first |
| **Target Audience** | See Target Player Profile below |
| **Player Count** | Single-player first; co-op with friends planned for later (the deterministic simulation keeps it possible) |
| **Session Length** | 30-120 minutes (to be confirmed by playtests) |
| **Monetization** | Premium (one-time purchase), not yet decided |
| **Estimated Scope** | Large (timeline not defined, solo, first game) |
| **Comparable Titles** | Factorio, Minecraft Legends, Satisfactory, Minecraft, Europa Universalis (the user's own references); no sales figures: not researched |

---

## Core Fantasy

You are the unseen guiding hand of a small tribe. You start by telling villagers what to do
one by one, and across six eras you watch the same village grow and hand its work to water
wheels, carts, belts and assembly lines, while it still feels inhabited by people.

---

## Unique Hook

Like Factorio, **and also** every good physically exists in the world: villagers carry it,
then carts, then belts. Automation grows out of your own early hand-carried logistics, so it
is never just a multiplier in a menu. The map is shared with rival tribes you meet by walking
there.

---

## Player Experience Analysis (MDA Framework)

### Target Aesthetics (What the player FEELS)

| Aesthetic | Priority | How We Deliver It |
| ---- | ---- | ---- |
| **Sensation** | 3 | A believable voxel diorama: warm low light, matte materials, one cube size everywhere |
| **Fantasy** | 4 | Growing a tribe across the ages of human technology |
| **Narrative** | N/A | No scripted story; emergent stories from the village |
| **Challenge** | 5 | Era requirements, rival pressure from M2 on; never an APM race |
| **Fellowship** | 5 | Future goal: co-op with friends in the same village (after single-player) |
| **Discovery** | 2 | New materials and machines each era; meeting rivals on the map |
| **Expression** | 6 | Where to place buildings and how to shape the logistics |
| **Submission** | 1 | Slow, calm, low-stress loops: watching the village work |

### Key Dynamics (Emergent player behaviors)

- Players watch villagers and fix the bottleneck they see (a full stockpile, a long carry).
- Players replace a hand-carried route with a cart or belt once it hurts.
- Players keep some work by hand because the village feels alive that way.

### Core Mechanics (Systems we build)

1. Selection and commands (gather, move, build, assign)
2. Gathering and carrying (physical goods)
3. Construction and housing
4. Population growth (food stored plus free housing)
5. Era progression and automation (workplaces, carts, mills, belts, lines)
6. Rival villages with scripted AI (from M2)

---

## Player Motivation Profile

### Primary Psychological Needs Served

| Need | How This Game Satisfies It | Strength |
| ---- | ---- | ---- |
| **Autonomy** | You choose where villagers work, what to build, and what to automate | Core |
| **Competence** | You read the logistics and make them more efficient | Supporting |
| **Relatedness** | A village that stays inhabited and keeps working | Supporting |

### Player Type Appeal (Bartle Taxonomy)

- [x] **Achievers**: advancing through six eras, meeting era requirements
- [x] **Explorers**: understanding the logistics, finding rivals and resources
- [x] **Socializers**: served later by co-op with friends (not in the MVP)
- [ ] **Killers/Competitors**: not a focus; combat matters but is not the point

Secondary appeal: Creators (building and optimising logistics).

### Flow State Design

- **Onboarding curve**: start with 5 villagers and the Chief's Hut; select, right-click a tree,
  watch them gather and carry, all taught by doing.
- **Difficulty scaling**: M1 has no enemies; pressure is growth and era requirements; rivals arrive in M2.
- **Feedback clarity**: goods are visible in the world; the era panel shows requirements.
- **Recovery from failure**: not defined for M1 (no fail state); to be set when rivals arrive.

---

## Core Loop

### Moment-to-Moment (30 seconds)
Select villagers, right-click a resource or a build site, and watch them gather and carry.

### Short-Term (5-15 minutes)
Fill stockpiles, build huts and camps, grow the population with stored food and free housing.

### Session-Level (30-120 minutes)
Meet the requirements shown in the era panel and approach the next era.

### Long-Term Progression
Six eras, each with new materials, buildings and a higher level of automation; the game
reaches its end in the Modern Age.

### Retention Hooks
- **Curiosity**: the next era's machines and the rival villages beyond the map.
- **Investment**: a village you shaped and its logistics.
- **Social**: playing with friends, as a future co-op goal.
- **Mastery**: more efficient logistics chains.

---

## Game Pillars

### Pillar 1: Direct control, then delegation
You select villagers with the mouse and give them tasks, or assign them to buildings; they
then keep working on their own.

*Design test*: choosing between "automate immediately" and "let the player do it by hand first", we choose by hand first.

### Pillar 2: Physical logistics
Goods exist in the world. Villagers carry them, later carts, belts and machines do.

*Design test*: choosing between a number in a menu and a visible good, we choose the visible good.

### Pillar 3: Slow progression
Growth is deliberate. Each era adds new materials, buildings and a level of automation.

*Design test*: choosing between "unlock it" and "make the player earn it", we choose earn it.

### Pillar 4: A living shared map
Rival villages grow on the same map; you meet them by walking there (expeditions, trade, war).

*Design test*: choosing between a menu to meet a rival and a journey on the map, we choose the journey.

### Pillar 5: A believable diorama
See the Visual Identity Anchor below and `docs/art-direction.md`.

*Design test*: choosing between "readable at a glance" and "spectacular", we choose readable.

### Anti-Pillars (What This Game Is NOT)

- **NOT real-time twitch micro**: combat matters, but an APM race would break the calm.
- **NOT an LLM at runtime**: rivals use scripted utility AI that runs locally and costs nothing per player.
- **NOT automation that removes the player**: machines extend the villagers; the village must still feel inhabited.

---

## Inspiration and References

| Reference | What We Take From It | What We Do Differently | Why It Matters |
| ---- | ---- | ---- | ---- |
| Factorio | Logistics you can read and optimise | It starts from hand-carried goods and a living tribe | Shows that visible logistics is satisfying |
| Satisfactory | The pride of building a very large factory that works | Slow, calm and villager-driven | The owner's strongest memory of making something that works |
| Minecraft | Building, and playing with friends | Strategy and eras instead of free survival | Shows voxel building and shared play are loved |
| Minecraft Legends | A voxel world with hostile rival tribes | Slow and calm, not an action-RTS | Shows voxel strategy can look and feel good |
| Europa Universalis | Growing a weak nation into an empire | A tribe growing through technology, not conquest alone | The satisfaction of an underdog that wins |

**Non-game inspirations**: believable dioramas and cartographer/expedition-archive tone for the UI (`docs/art-direction.md`).

---

## Target Player Profile

| Attribute | Detail |
| ---- | ---- |
| **Age range** | Not researched |
| **Gaming experience** | Mid-core, patient |
| **Time availability** | Long, relaxed sessions |
| **Platform preference** | PC |
| **Current games they play** | Factorio, Minecraft Legends (the user's references) |
| **What they're looking for** | A calm strategy game where logistics grows into automation |
| **What would turn them away** | Twitch combat, an APM race, automation that empties the village |

---

## Technical Considerations

| Consideration | Assessment |
| ---- | ---- |
| **Recommended Engine** | Godot 4.7.2 with GDScript (the user's choice, already recorded) |
| **Key Technical Challenges** | About 1000 units on screen (per-part meshes mean 8-19 draw calls per unit); deterministic fixed 10 Hz simulation ported to GDScript; large voxel terrain and buildings |
| **Art Style** | 3D voxel diorama, one 10 cm cube everywhere |
| **Art Pipeline Complexity** | High, but built procedurally in code (no external 3D tools) |
| **Audio Needs** | Not defined yet (out of scope for M1) |
| **Networking** | None (single-player; deterministic sim keeps multiplayer possible) |
| **Content Volume** | Six eras, each with its own buildings and machines; exact numbers not defined |
| **Procedural Systems** | Seeded map generation (river, hills, forest, rocks, bushes) and procedural voxel models |

---

## Risks and Open Questions

### Design Risks
- The slow pace may bore players before automation arrives.
- Balancing automation against a village that still feels inhabited is delicate.

### Technical Risks
- Per-part unit meshes do not scale to about 1000 units; crowds need about one draw call per unit.
- Porting the deterministic simulation from TypeScript to GDScript with the same guarantees.
- Co-op over the network (a future goal, outside the MVP) is the hardest feature for a first game; determinism makes it possible but not easy.

### Market Risks
- Not researched.

### Scope Risks
- Six eras, rivals, trade and automation are very large for a first game made solo.
- No development timeline is defined.

### Open Questions
- Is directing villagers by hand, then watching logistics grow into automation, satisfying at a slow pace? (answered by the MVP)
- How do crowds render within the performance budget? (answered by profiling, `/perf-profile`)
- What is the fail state once rivals exist? (to be set in M2)

---

## MVP Definition

**Core hypothesis**: Directing villagers by hand, then watching physical logistics grow, is satisfying at a slow pace.

**Required for MVP** (the Stone Age village, M1, ported to Godot):
1. Seeded map with 5 villagers and the Chief's Hut as store
2. Selection and gather/move/build commands; villagers keep gathering and carrying
3. Huts, stockpile and gatherers' camp; population growth from food and housing; era panel

**Explicitly NOT in MVP** (defer to later):
- Rivals, combat, trade, expeditions, automation, audio, other eras

### Scope Tiers (if budget/time shrinks)

| Tier | Content | Features | Timeline |
| ---- | ---- | ---- | ---- |
| **MVP** | Stone Age village | Core loop (M1) | Not defined |
| **Vertical Slice** | Stone and Bronze Age, one rival | Core loop plus workplaces and a scripted rival (M2-M3) | Not defined |
| **Alpha** | Several eras, placeholder content | Carts, mills, belts (M4-M6) | Not defined |
| **Full Vision** | Six eras, rivals, trade, Steam build | All features, polished (M7) | Not defined |
| **Co-op (stretch)** | Same content | Co-op with friends in one village | Not defined |

---

## Visual Identity Anchor

**Direction**: A real landscape built from one size of cube.

**Visual rule**: *Nature stays quiet so that people, their goods and their danger can be read at a glance.*

**Supporting principles** (from `design/art/art-bible.md`):
1. **One grain, real light.** Everything uses the same 10 cm cube; light and matte materials do the realism. *Test: when scale or detail is unclear, add or remove cubes of the standard size.*
2. **Quiet ground, loud intent.** Land and materials stay muted; saturated colour is only for tribe, selection and danger. *Test: if the player would not act on it, it stays muted.*
3. **Flow is read by shape and motion, not by paint.** Belts, carts and machines read through silhouette, rhythm and movement.

**Colour philosophy**: warm light and cool shadow always; a muted natural palette; each unit carries exactly one tribe colour.

---

## Next Steps

- [ ] `/art-bible` (done: `design/art/art-bible.md`, sign-off skipped in lean mode)
- [ ] `/design-review design/gdd/game-concept.md`
- [ ] `/map-systems`: decompose the concept into systems
- [ ] `/design-system` for each system, starting with gathering/carrying and housing/births
- [ ] `/create-architecture`, then `/architecture-decision`, `/architecture-review`
- [ ] `/gate-check` before Production
