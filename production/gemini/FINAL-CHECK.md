# Final check by Claude (short, cheap)

Purpose: after a Gemini orchestrator session, confirm the work is sound without redoing it. Budget: about ten tool calls, no full reads of large documents.

## Checklist
1. **State.** Read the last 30 lines of `production/session-state/active.md` (what Gemini says it did).
2. **Files changed.** `git status --porcelain`: every changed file must be one the session meant to change. Anything surprising: read that file's diff only.
3. **Automatic checks.** Run `bash .claude/scripts/registry.sh validate` (must be clean) and `py tools/delegate.py selftest`. For code: run the project tests (`.claude/engines/engines.tsv`, column test).
4. **Reviews.** For each design document marked APPROVED in this session: read only the verdict line and the counts of the LAST entry of its review log (`design/gdd/reviews/<name>-review-log.md`): `Verdict: APPROVED`, `Blocking items: 0`. Confirm the entry was written after the last change of the document (compare file dates).
5. **Spot checks.** Pick two claims at random from a review or a decisions file and verify each with one grep or one recomputation. If either is false, the session is not accepted: say so and list what to redo.
6. **Leftovers.** `grep -c "To be designed"` on the changed documents (must be 0) and a grep for the old values that the session says it replaced.
7. **Index.** The systems index counters match the statuses of the rows (count by script or by eye).

## Report to the owner
Three lines in simple Italian: accepted or not, what was checked, what is left. If something fails, name the file and the one thing to redo.

## What this check does not do
It does not re-review the documents and does not judge design choices: those belong to the independent reviews and to the owner.
