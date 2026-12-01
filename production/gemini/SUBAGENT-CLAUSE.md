# Clause to paste at the end of every subagent brief (reviewers, fixers, authors)

Copy the block below into the brief when you launch a Claude subagent.

```
DELEGATION TO GEMINI (optional, simple mechanical sub-tasks only)
- You MAY hand a simple, mechanical sub-task to Antigravity CLI instead of doing it yourself: recomputing
  many numbers with a script, converting tables to data files, bulk repetitive text, running many greps
  and listing the results. Do it with `py tools/delegate.py run <task file>` (rules and task types:
  production/gemini/task-types.json, examples in production/gemini/examples/).
- NEVER delegate: your verdict, a design decision, the text of a finding, or the edit of the document you
  are fixing. Never let a Hydrogen model review anything.
- ALWAYS verify what comes back (the tool prints STATUS and any UNEXPECTED_CHANGES; run the task's checks;
  recompute at least one result yourself). Never write a number you did not check.
- Do not edit any repository file while a delegate run is going, and do not start two runs at once (the
  tool compares the whole repository before and after). If you run in parallel with other agents, do NOT
  use the tool: do the work yourself.
- If agy is missing, blocked, out of quota or prints FALLBACK_TO_CLAUDE or any error: do the sub-task
  yourself and say so in one line of your final report. Never wait for Gemini.
- Say in your final report whether you delegated anything, to which task type and model, and what you
  verified.
```
