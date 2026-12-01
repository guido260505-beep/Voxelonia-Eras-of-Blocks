# Delegating to Antigravity (`agy`): rules and measured results

Status: written 2026-11-30 from three trials (see `production/gemini-trial/`). Claude is the editor and planner; `agy` does hard implementation work and independent checking, in a separate session, talking to Claude only through files. If the Gemini quota runs out or `agy` fails or is blocked, Claude does the task alone. Gemini has no usage-prudence rule (owner's decision); the Claude plan stops at about 80 %.

## How to call it (from `C:\Dev\voxelonia`)
```
%LOCALAPPDATA%\agy\bin\agy.exe -p "<short instruction pointing to a prompt file>" --model <slug> --dangerously-skip-permissions --print-timeout 1800s
```
- The model slug already includes the effort (for example `gemini-4-carbon-high`). Without `--model` the service default is used and it is unknown which one.
- The prompt file must list the files the agent may READ and the ONLY files it may WRITE, and the exact output format. Never let it read earlier reviews of the same document.
- Run it in the background and wait for the notification. Do not poll.
- After every run: check the output with a script or by comparison, and run `git status` to see that no other file changed. Never trust an output unchecked.
- If the agent cannot write its result file (a Google-side hook error happened once), it prints the result in its reply: take it from the run log and save it.

## Which model for which task (measured)
| Task | Model | Evidence |
|---|---|---|
| Convert tables to data files, repetitive text, simple copying | `gemini-4-hydrogen-low` | Cheap and fast. NOT for reviews. |
| Implement a module from a precise spec with a checkable result | default model at `--effort medium` (or `gemini-4-neon-high`) | Trial 2: terrain generator, 36 of 36 hash checks equal to Claude's reference, about 3 min |
| Independent review of a design document | `gemini-4-carbon-high` | Trial 3: found all 3 known blocking items plus 2 real new ones (8 blocking, 6 recommended); about 20 min |
| Quick first-pass review | default model at `--effort medium` | Trial 3: 5 blocking found in about 5 min, missed 1 of the 3 known |
| Architecture, save system, hard bugs, decisions, final verdicts | Claude | Not delegated |

## Never
- Do not use `gemini-4-hydrogen-low` to review: in trial 3 it returned APPROVED with 0 blocking in about 1 minute on a document with 3 known blocking items (a false approval).
- Do not delegate design decisions or the final approval of a GDD.
- Do not use the Claude models inside Antigravity without checking the quota first (they have their own pool).

## Open points
- Argon is not documented by Google (the model pages list Hydrogen, Neon and Carbon): not used.
- Carbon's own time report ("about 6 minutes") disagreed with the measured 20 minutes: trust the measured time.

## Programmatic delegation (added 2026-12-01)
- The routing table is data: `production/gemini/task-types.json` (task types, model chains with fallback, forbidden models, how to verify, what Claude checks). Edit the data, not the tool.
- Run a task with `py tools/delegate.py run <task file>` (see `production/gemini/examples/`). `plan` prints the prompt and the model chain without running. `selftest` checks the tool. Output: `STATUS: OK | CHECK_FAILED | UNEXPECTED_CHANGES | FALLBACK_TO_CLAUDE`.
- The tool compares every changed or new file before and after a run. Do not edit any file in the repository, and do not run two tasks at once, while a run is going: the edit would be reported as an unexpected change.
- Orchestrator modes (Claude, Gemini at about 80 percent of the Claude plan, Claude only when Gemini fails) and the short final check: `ORCHESTRATOR.md` and `FINAL-CHECK.md`.
- First end-to-end run: task `example-data-convert-001`, model `gemini-4-hydrogen-low`, 27 seconds, only the deliverable changed, all checks passed.
- The older table above is kept as the record of the trials; where it differs, `task-types.json` wins.
