# Adoption Plan

> **Generated**: 2026-11-29
> **Project phase**: Pre-Production (per `production/stage.txt`; Technical Setup artifacts are missing)
> **Engine**: Godot 4.7.2
> **Template version**: CCGS 1.3.0 (workflow `standard`, rigor `standard`)

Work through these steps in order. Check off each item as you complete it.
Re-run `/adopt` anytime to check remaining gaps.

Audit scope: GDDs, ADRs and stories do not exist yet (0 / 0 / 0). The audit therefore
covered the game brief, project config, infrastructure files, and the existing art
(art bible + built units/hut) against the art bible's own rules.

> Note: the colour findings in Step 2 come from reading the GDScript (which palette bases
> each unit uses), not from looking at the rendered images. Confirm visually before fixing.

---

## Step 1: Fix Blocking Gaps

### 1a. Game brief is out of date (describes the web stack)
`design/game-brief.md` still says: save to `localStorage`, "`sim` and `world` never import
three.js", Steam packaging "with Electron or Tauri", and marks the Features `[x]` that exist
only in the web prototype. The engine is now Godot.
**Fix**: edit the brief by hand (keep "In your words" untouched): engine/packaging lines,
`Keep` section, and mark which Features are built in Godot vs only in the web reference.
**Time**: 30 min
- [x] `design/game-brief.md` matches the Godot project (done 2026-11-29; Keep rule on `Node` is proposed, confirm in an ADR)

### 1b. Config: `project.yaml` vs legacy `technical-preferences.md` disagree
`bash .claude/scripts/migrate-v1-config.sh --dry-run` refuses ("values DISAGREE").
`technical-preferences.md` is still all `[TO BE CONFIGURED]`.
**Fix**: read the refusal detail first. Likely fix: let `/setup-engine` dual-write the real
values (Godot, GDScript, Forward+, naming, platform) into both files. Do not hand-migrate.
**Time**: 30 min
- [x] Dry-run no longer refuses / both config sources agree (stage set to Technical Setup in `project.yaml` and `stage.txt`)

---

## Step 2: Fix High-Priority Gaps

### 2a. No GDDs and no systems index
Standard tier expects `design/gdd/` GDDs with Overview, Detailed Rules, Edge Cases,
Dependencies, Acceptance Criteria (+ Formulas for numeric systems). Today the source of
truth is `docs/superpowers/specs/2026-11-28-voxelonia-game-design.md`.
**Fix**: `/map-systems` (systems index) then `/design-system <system>` per system,
starting with the systems "in the slice" (gathering and carrying, housing and births).
**Time**: 1+ session
- [ ] `design/gdd/systems-index.md` created
- [ ] GDD for gathering/carrying
- [ ] GDD for housing/births

### 2b. Art vs art bible: unit colours
Art bible Section 5: one tribe colour per unit; never two saturated colours on one unit.
Probable violations (from the code):
- `heavy_infantry.gd`: TRIBE_RED + OCHRE + GREEN
- `spearman.gd`, `horse.gd`, `rider.gd`: TRIBE_RED + OCHRE
- Saturated yellow straw: spearman hat, hut thatch (`hut_chief.gd`, STRAW)
**Fix**: colour-correction pass on these models only (not a rebuild). The villager walk
and the shared voxel library stay as they are.
**Time**: 1 session
- [x] Confirm violations visually in `production/qa/evidence/units_*.png`
- [x] Correct heavy infantry, spearman, horse, rider (2026-11-29, evidence `colorfix4*.png`, 37/37 gdUnit4 tests pass)
- [x] Desaturate straw (hut + hat); roof is still busy, judge it by eye
- [x] Fix Pillar 1 text (it lived in `docs/art-direction.md`; now 6x4x18, 1.8 m)

### 2c. Technical Setup artifacts missing (the phase was skipped)
All absent: `architecture.md`, ADRs, architecture-review, control manifest,
`design/accessibility-requirements.md`, `design/ux/interaction-patterns.md`,
`.github/workflows/tests.yml`.
**Fix**: see Step 3 (bootstrap order).
**Time**: several sessions
- [ ] Technical Setup artifacts created

---

## Step 3: Bootstrap Infrastructure

> **Blocker found 2026-11-29:** `/create-architecture` (Phase 0b) refuses to run without
> `design/gdd/game-concept.md` and `design/gdd/systems-index.md`; both are absent.
> Required order: `/brainstorm` (writes game-concept.md from the existing spec and brief)
> -> `/map-systems` -> `/design-system` per system -> `/review-all-gdds` -> `/create-architecture`.

Do this after Steps 1 and 2a (architecture needs the GDDs and a correct config).

### 3a. Architecture, then ADRs
Run `/create-architecture`, then `/architecture-decision` for each real decision. Already
known ADR candidates from the art bible: per-part meshes vs ~1000 units (draw calls),
shared materials in `VoxelMesher`, greedy meshing, port of the deterministic sim to GDScript.
**Time**: 1+ session
- [ ] `docs/architecture/architecture.md`
- [ ] ADRs written

### 3b. Register requirements (tr-registry.yaml has no entries yet)
Run `/architecture-review`.
**Time**: 1 session
- [ ] tr-registry.yaml populated

### 3c. Create control manifest
Run `/create-control-manifest`
**Time**: 30 min
- [ ] docs/architecture/control-manifest.md created

### 3d. Create sprint tracking file
Run `/sprint-plan` (later `/sprint-plan update`)
**Time**: 30 min
- [ ] production/sprint-status.yaml created

### 3e. Set authoritative project stage
Run `/gate-check` for the phase the project is in.
**Time**: 5 min
- [ ] `project.stage` in `project.yaml` written (legacy `stage.txt` also updated)

---

## Step 4: Medium-Priority Gaps

- [ ] `naming.*` not set in `project.yaml` (Godot naming conventions)
- [ ] `performance.*` not recorded in `project.yaml` (provisional budget from the art bible: 60 fps, ~1000 units; ask owner before writing)
- [ ] `docs/architecture/requirements-traceability.md` missing (created by `/architecture-review`)
- [ ] Unit meshes: materials not shared, one mesh per body part (prototype-only per the art bible)

---

## Step 5: Optional Improvements

- [ ] Art bible sign-off (AD-ART-BIBLE) was skipped in lean mode
- [ ] `.playwright-mcp/` is not in `.gitignore`
- [ ] Two untracked trial files (`*.glb` TRELLIS hut): keep or delete
- [ ] Commit `9a4cd1f` not pushed (push only with the owner's OK)

---

## What to Expect from Existing Stories

No stories exist yet. Once created, they will be checked against ADRs and the manifest.

---

## Re-run

Run `/adopt` again after completing Step 3 to verify all blocking and high gaps
are resolved. The new run will reflect the current state of the project.
