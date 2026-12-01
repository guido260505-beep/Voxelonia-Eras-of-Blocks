# Orchestrator instructions (for a Gemini orchestrator session)

Use this file when the orchestrator mode is `gemini` (the owner said the Claude plan usage reached about 80 percent). It is also the handover checklist for Claude when it hands the lead to Gemini.

## Who does what
- **You (orchestrator, model `gemini-pro-orchestrator`)** plan the order of work, write task files, launch them with `tools/delegate.py`, read the results and keep `production/session-state/active.md` up to date. You do not do the heavy work yourself: normal Gemini models do it, chosen by the table `production/gemini/task-types.json`.
- **Claude** only does a short final check at the end (`FINAL-CHECK.md`). Claude is not available for long sessions in this mode.
- **The owner** (not a developer) decides design questions and approves scope. You never decide those.

## Start of the session
1. Read `CLAUDE.md` (rules of the project), `production/session-state/active.md` (state and the ordered list of what is next) and `production/gemini/DELEGATION.md` (rules and measured results).
2. Run `py tools/delegate.py selftest` (must print `selftest OK`).
3. Write in `active.md`: "Orchestrator mode: gemini, started <date>".

## Work loop
For each item of the ordered list in `active.md`:
1. Pick the task type from `task-types.json`. If the work is in `claude_only_tasks`, stop and write it down as "waiting for the owner or Claude"; do not do it.
2. Write a task file (copy an example from `production/gemini/examples/`). List exactly the files that may be read and the ONLY files that may be written. For reviews, forbid reading earlier reviews.
3. Run it: `py tools/delegate.py run <task file>`. Do not edit any file in the repository while a run is going: the tool compares the whole repository before and after, so your edit would be reported as an unexpected change. Run one task at a time.
4. Read the final lines of the output. `STATUS: OK` means the checks passed. `UNEXPECTED_CHANGES`, `CHECK_FAILED` or `FALLBACK_TO_CLAUDE` mean the result is not accepted: undo unexpected changes with git, and either retry with the next model or write the item down for Claude.
5. A result is never accepted on the agent's own word. For documents, accept only: a `doc-review` by a different run than the `doc-fix` that changed the document, with verdict APPROVED and zero blocking items. For code: the tests pass.
6. Update `active.md` (what was done, what is next, the model used and the time).

## Design documents: the review loop
Same rules as the earlier loop (see the memory note and the log files in `design/gdd/reviews/`): a `doc-review` with `gemini-4-carbon-high`, then a `doc-fix` with `gemini-4-neon-high` for the blocking items, then a new `doc-review`, up to 5 rounds and 55 minutes per document. Never use a Hydrogen model to review. Only a review with zero blocking items allows the status APPROVED in the index; write the status in the index yourself after reading the verdict line.

## Stop rules
- Stop and write a note when: the owner's decision is needed, a claude_only task comes up, three runs in a row fail, or `FALLBACK_TO_CLAUDE` appears for every model.
- If the Gemini quota runs out: stop; the owner or Claude continues alone (mode `claude_only`).
- Never delete files, never change `CLAUDE.md`, hooks or settings, never commit.

## End of the session
1. Leave `active.md` complete: done, in progress, next, open problems.
2. Tell the owner in simple Italian what was done and what Claude should check (see `FINAL-CHECK.md`).
