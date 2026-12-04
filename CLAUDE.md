# Instructions for Claude — Voxelonia

> Two layers live in this file. The **Claude Code Game Studios (CCGS 1.3.0)** template
> (its own docs are in `docs/studio/`) wins on any conflict with the **Voxelonia project
> notes** below (decided by the project owner on 2026-11-29). Where a note here
> contradicts the template, the template is right and the note gets corrected.

## Language
- Reply in the language the person is writing in.
- Everything that lives in the repo is in English: code, comments, in-game text,
  documentation and commit messages. (`docs/diario.md` is an older log kept in Italian.)

## Project
- This repo is the single source of truth for the code: it is no longer edited in Google AI Studio.
- Vision and style: `docs/art-direction.md`. Image prompts and image registry: `docs/flow-prompts.md`.
- The project is at an early stage: propose, show the result and let the user choose
  before making big decisions.
- Before every commit the automated tests must pass: the Godot suite (gdUnit4) per
  `.claude/docs/coding-standards.md`, command in `.claude/engines/engines.tsv`. The web prototype
  in `riferimento-web/` is reference only and has no required checks.
## Images (Google Flow, in the built-in browser)
- Images cost 0 credits on the PRO plan (×2–×4 variants are fine for important assets).
- Edit instead of regenerating, use the approved style frame as a reference,
  no video until the trailer, and log every generation in the registry.
- Ask for confirmation before a series of generations.

## Working together in the browser
- If the user clicks or types in the page, stop, do not undo their choices,
  and ask before continuing.
- UI: text and layout in CSS; from Flow only frames, icons, portraits, illustrations.

## Delegating work to Gemini (Antigravity CLI, `agy`) — decided 2026-12-01
Goal: spend less of the Claude plan. Claude is the editor and orchestrator; Gemini models do the
heavy and repetitive work and the independent checks, in separate sessions that talk to Claude only
through files. Full rules, measured results and the routing table are in `production/gemini/`.
- **How:** write a task file (examples in `production/gemini/examples/`) and run
  `py tools/delegate.py run <task file>`. The task type in `production/gemini/task-types.json`
  decides the model, the fallback models, the forbidden models and how the result is checked.
- **Always verify.** Never accept a Gemini result on its own word: run the checks of the task type,
  read `STATUS`, and look at `UNEXPECTED_CHANGES`. A design document is approved only by an
  independent `doc-review` with zero blocking items (a Hydrogen model never reviews).
- **Claude only:** design decisions, authoring a new GDD, final approval, architecture, the save
  system, the grid logic, hard bugs, images from Flow, and any change to project rules.
- **Fallback:** if the Gemini quota is exhausted or `agy` fails, is blocked or is missing, Claude does
  the task alone. Never stop the work to wait for Gemini. There is no usage-prudence rule for Gemini.
- **Orchestrator switch:** when the owner says the Claude plan is at about 80 percent, the orchestrator
  becomes a Gemini session (`production/gemini/ORCHESTRATOR.md`); Claude then only does the short
  final check in `production/gemini/FINAL-CHECK.md`. Switch only on the owner's word and record it in
  `production/session-state/active.md`. Claude itself stops at about 80 percent of its plan.
- **Subagent briefs** (reviewers, fixers, authors) must carry the clause in
  `production/gemini/SUBAGENT-CLAUSE.md`.
- **During a delegate run** do not edit any repository file and do not start a second run: the tool
  compares the whole repository before and after.

## Review loop: a feature is finished only when its review says APPROVED — decided 2026-12-02
Every deliverable that has a check made for it by a skill (`/ux-review`, `/design-review`,
`/review-all-gdds`, `/architecture-review`, the ADR and test-setup checks, and any similar one) follows
this loop, in the CCGS flow, before the next feature starts:
1. Write the feature, then run its review.
2. Fix every **blocking** finding (anything that is not optional) and review again. Repeat until the
   verdict is **APPROVED with zero blocking items**. Advisory items are listed, never silently dropped,
   but they do not hold the loop.
3. Do not move to the next feature, step or gate while the latest verdict is NEEDS REVISION, NOT ASSESSED
   or MAJOR REVISION NEEDED. A verdict is judged on the file as it is after the fixes, not on the fixes made.
4. **Independent reviewers:** wherever possible, the review is also run by another model (Gemini, Codex /
   ChatGPT) through `py tools/delegate.py run <task file>` (task type `doc-review`, with the skill's file as
   the standard), and the Claude review is checked against it. A different model never sees the author's
   reasoning, only the files. The loop ends when the skill's own review and the independent review are both
   APPROVED with no blocking items. Verify every blocking item an external model reports with one grep or
   recomputation before acting on it (`production/gemini/` rules).
5. Cap: if one review loop passes 5 rounds without APPROVED, stop and tell the owner what keeps failing.
6. Record each round (verdict and counts) in `production/session-state/active.md`.
7. **Commit, never push — decided 2026-12-04 (replaces the push rule of 2026-12-03):** when the review is
   APPROVED (or the skill has no review gate in the current review mode) and the automatic checks pass (the
   Godot suite when code or tests changed, the secret scan always), commit the feature locally (one commit per
   feature, trailer as usual). **Do not push to `origin`.** The public GitHub repository is a frozen sample of
   the project shared with Anthropic (last push 2026-12-04); the game must not become public. Any push, to any
   remote, needs a new explicit decision of the owner.

## Keeping the PC awake
PowerToys Awake is switched on while Claude works and released at the end (`tools/awake.ps1`, hooks in
the user-level Claude Code settings, always with an expiry). Details and removal: `production/AWAKE.md`.

---

# Claude Code Game Studios (template layer)

Indie game development managed through 49 coordinated Claude Code subagents.
Each agent owns a specific domain, enforcing separation of concerns and quality.

## Technology Stack

- **Engine**: Godot 4.7.2
- **Language**: GDScript
- **Version Control**: Git with trunk-based development
- **Build System**: SCons (engine), Godot Export Templates
- **Asset Pipeline**: Godot Import System + custom resource pipeline (world models are built
  in code from voxel grids, see `design/art/art-bible.md`)
- **Web prototype (reference only)**: Vite + three.js + React in `riferimento-web/`, kept until the Godot
  version reaches feature parity.

> **Note**: Engine-specialist agents exist for Godot, Unity, and Unreal with
> dedicated sub-specialists. Use the set matching your engine.

## Project Structure

@.claude/docs/directory-structure.md

## Engine Version Reference

<!-- ENGINE-REFERENCE-IMPORT: the line under this comment is engine-specific,
     and there is none until an engine is set. /setup-engine, the grow's record
     step and /project-settings (engine.name) write
     @docs/engine-reference/<engine>/VERSION.md here for the chosen engine. Skills
     that need the pinned version read that file on demand either way. -->
@docs/engine-reference/godot/VERSION.md


## Technical Preferences

`project.yaml` at the repo root is the primary config store — engine, specialists,
naming, platform, performance, modes. Skills resolve it via `resolve_config`
(see `.claude/docs/config-resolution.md`).

`.claude/docs/technical-preferences.md` is the **legacy fallback**, read on demand
when a key is absent from `project.yaml`. It is not imported here: before
`/setup-engine` runs it is almost entirely `[TO BE CONFIGURED]` placeholders, and
after it runs `project.yaml` holds the real values.

## Coordination Rules

@.claude/docs/coordination-rules.md

## Collaboration Protocol

**User-driven collaboration, not autonomous execution.**
Every task follows: **Question -> Options -> Decision -> Draft -> Approval**

- Agents MUST ask "May I write this to [filepath]?" before using Write/Edit tools
  (exempt: `active.md` appends, agent memory, a subagent's new file at the path
  its orchestrating skill named; see `.claude/rules/agent-memory.md`)
- Agents MUST show drafts or summaries before requesting approval
- Multi-file changes require explicit approval for the full changeset
- No commits without user instruction
- A skipped or dismissed question is not an answer: act on nothing, re-ask in
  plain text and wait
- Started outside this file's folder? Warn first: hooks, deny rules and the
  ask-first mode load only when Claude Code starts here

See `docs/COLLABORATIVE-DESIGN-PRINCIPLE.md` for full protocol and examples.

> **First session?** Say "make me a game" (`/prototype`), or run `/start` to begin
> the guided onboarding flow.

## Coding Standards

@.claude/docs/coding-standards.md

## Context Management

Read `.claude/docs/context-management.md` on demand — it is a reference, not
session context. Two of its conventions are load-bearing and cited by name
elsewhere in the repo, so they are restated here rather than lost:

- **`production/session-state/active.md` is the session checkpoint.** The file is
  the memory, not the conversation. Read it first after any compaction, crash, or
  `/clear`.
- **Helpers in `.claude/scripts/` emit observations, never verdicts.** A script
  that scores or judges will eventually contradict a mode or override it cannot
  see. (Cited by `artifact-check.sh` and `adr-dep-graph.sh`.)
