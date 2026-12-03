# Task stories-render-review-r4 (doc-review)

## Rules (read first)
- You may READ only: production/epics/voxel-rendering-models/, production/epics/index.md, design/gdd/voxel-rendering-models.md, docs/architecture/tr-registry.yaml, docs/architecture/requirements-traceability.md, docs/architecture/, docs/architecture/control-manifest.md, .claude/skills/story-readiness/SKILL.md, .claude/docs/templates/story.md, .claude/rules/test-standards.md
- You must NOT read anything in: design/gdd/reviews/, production/gemini/runs/ (you must judge independently).
- You may WRITE only: production/gemini/runs/stories-render-review-r4/review.md, production/gemini/runs/stories-render-review-r4/scratch/.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.
- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.
- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.

## Task
Review the 12 story files production/epics/voxel-rendering-models/story-*.md (plus EPIC.md and production/epics/index.md) as an independent reviewer (round 4: rounds 1 to 3 are in production/gemini/runs/stories-render-review-r1, r2, r3; judge the files as they are now, check that every earlier blocking item and recommendation is really fixed and that nothing new is wrong). Standard: .claude/skills/story-readiness/SKILL.md and .claude/docs/templates/story.md (lean mode, standard workflow, story_granularity balanced = 2 to 4 acceptance criteria per story). Check against design/gdd/voxel-rendering-models.md (Acceptance Criteria table, numbered 1 to 34), docs/architecture/tr-registry.yaml (TR-voxel-rendering-models-*), docs/architecture/requirements-traceability.md, the ADRs named in each story (docs/architecture/adr-0001, 0005, 0010, 0017, 0018 and ADR-0007, 0008, 0011, 0016 where relevant) and docs/architecture/control-manifest.md (rendering rules, Manifest Version 2026-12-02). Verify: (1) every AC text equals the GDD row with the same number; (2) the 2 ACs left out (16 and 22) really belong to other systems and EPIC.md says so correctly; (3) each story TR-ID exists and the ADR named is the one that governs the story; (4) the dependency chain between stories has no cycle and no story needs, to pass its own acceptance criteria, something a later story builds (check every AC of every story against the stories it depends on); (5) stories are implementable and testable as written, test paths follow .claude/rules/test-standards.md (gdUnit4: [system]_[feature]_test.gd); (6) no invented requirement and every statement in the Implementation Notes is true against the GDD and the ADRs (numbers included); (7) 2 to 4 ACs per story; the non-GDD wording in stories 11 and 12 is acceptable only if sourced; (8) the performance wording matches ADR-0017 (p99 gates, Recommended tier, NOT SET ceilings stay NOT ASSESSED). Blocking = wrong or missing AC, wrong TR or ADR, a dependency cycle or forward dependency, an untestable story, a claim false against the sources. Everything else is recommended: do not inflate. Be concrete: file, quoted text, what is wrong and why. Do not edit any repository file.

## Output format
First line: Verdict: APPROVED or NEEDS REVISION. Second line: Blocking: N   Recommended: M. Then sections ## Blocking, ## Recommended, ## Checked and correct, as numbered lists.

## When you finish
Reply in a few lines: the files you wrote, counts, and anything you are not sure of. Do not claim a step you did not run.
