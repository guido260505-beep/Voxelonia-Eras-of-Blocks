# Instructions for Claude — Voxelonia

> Two layers live in this file. **Voxelonia project rules** come first and win on any
> conflict with the **Claude Code Game Studios (CCGS 1.3.0)** template below it
> (the template's own docs are in `docs/studio/`).

## Language
- Reply in the language the person is writing in.
- Everything that lives in the repo is in English: code, comments, in-game text,
  documentation and commit messages. (`docs/diario.md` is an older log kept in Italian.)

## Project
- This repo is the single source of truth for the code: it is no longer edited in Google AI Studio.
- Vision and style: `docs/art-direction.md`. Image prompts and image registry: `docs/flow-prompts.md`.
- The project is at an early stage: propose, show the result and let the user choose
  before making big decisions.
- Before every commit: `npm run lint`, `npm test` and `npm run build` must pass.
## Images (Google Flow, in the built-in browser)
- Images cost 0 credits on the PRO plan (×2–×4 variants are fine for important assets).
- Edit instead of regenerating, use the approved style frame as a reference,
  no video until the trailer, and log every generation in the registry.
- Ask for confirmation before a series of generations.

## Working together in the browser
- If the user clicks or types in the page, stop, do not undo their choices,
  and ask before continuing.
- UI: text and layout in CSS; from Flow only frames, icons, portraits, illustrations.

---

# Claude Code Game Studios (template layer)

Indie game development managed through 49 coordinated Claude Code subagents.
Each agent owns a specific domain, enforcing separation of concerns and quality.

## Technology Stack

- **Engine**: Web (three.js for rendering, React for UI)
- **Language**: TypeScript
- **Version Control**: Git with trunk-based development
- **Build System**: Vite (`npm run build`); tests with Vitest (`npm test`); type check `npm run lint` (`tsc --noEmit`)
- **Asset Pipeline**: `tools/` (Python) and Google Flow images; see `docs/art-direction.md`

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
