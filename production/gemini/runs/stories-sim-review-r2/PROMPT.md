# Task stories-sim-review-r2 (doc-review)

## Rules (read first)
- You may READ only: production/epics/simulation-core/, production/epics/index.md, design/gdd/simulation-core.md, docs/architecture/tr-registry.yaml, docs/architecture/requirements-traceability.md, docs/architecture/, docs/architecture/control-manifest.md, .claude/skills/story-readiness/SKILL.md, .claude/docs/templates/story.md, .claude/rules/test-standards.md
- You must NOT read anything in: design/gdd/reviews/, production/gemini/runs/ (you must judge independently).
- You may WRITE only: production/gemini/runs/stories-sim-review-r2/review.md, production/gemini/runs/stories-sim-review-r2/scratch/.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.
- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.
- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.

## Task
Review the 12 story files production/epics/simulation-core/story-*.md (plus EPIC.md and production/epics/index.md) as an independent reviewer (round 2: the stories were reordered and fixed after round 1; judge the files as they are now, and also check that no new forward dependency or cycle was introduced, that AC 7 and AC 41 sit in stories whose dependencies make them testable, and that story 012 now has two criteria with its second source named). Standard: .claude/skills/story-readiness/SKILL.md and .claude/docs/templates/story.md (lean mode, standard workflow, story_granularity balanced = 2 to 4 acceptance criteria per story). Check against design/gdd/simulation-core.md (Acceptance Criteria table, numbered 1 to 41), docs/architecture/tr-registry.yaml (TR-simulation-core-*), docs/architecture/requirements-traceability.md, the ADRs named in each story (docs/architecture/adr-0001..0006, 0016, 0017) and docs/architecture/control-manifest.md (Foundation Layer Rules, Manifest Version 2026-12-02). Verify: (1) every AC text equals the GDD row with the same number; (2) the 8 ACs left out (19, 26, 34, 36, 37, 38, 39, 40) really belong to other systems and the EPIC.md says so correctly; (3) each story TR-ID exists and each story's ADR is the one that governs it; (4) the dependency chain between stories has no cycle and no story needs something a later story builds; (5) stories are implementable and testable as written, test paths follow .claude/rules/test-standards.md (gdUnit4: [system]_[feature]_test.gd); (6) no invented requirement. Blocking = wrong or missing AC, wrong TR/ADR, a dependency cycle or forward dependency, an untestable story, a claim false against the sources. Everything else is recommended: do not inflate. Be concrete: file, quoted text, what is wrong and why. Do not edit any repository file.

## Output format
First line: Verdict: APPROVED or NEEDS REVISION. Second line: Blocking: N   Recommended: M. Then sections ## Blocking, ## Recommended, ## Checked and correct, as numbered lists.

## When you finish
Reply in a few lines: the files you wrote, counts, and anything you are not sure of. Do not claim a step you did not run.
