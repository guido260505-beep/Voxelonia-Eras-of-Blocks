# Task cdb-review-codex2 (doc-review)

## Rules (read first)
- You may READ only: design/gdd/content-database.md, .claude/skills/design-review/SKILL.md, design/gdd/, design/registry/entities.yaml
- You must NOT read anything in: design/gdd/reviews/, production/gemini/runs/ (you must judge independently).
- You may WRITE only: production/gemini/runs/cdb-review-codex2/review.md, production/gemini/runs/cdb-review-codex2/scratch/.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.
- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.
- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.

## Task
Review design/gdd/content-database.md as an independent reviewer. Read .claude/skills/design-review/SKILL.md for the standard (lean mode, standard workflow). The document is about 80 KB: read it by heading ranges. Check it against its sibling documents in design/gdd/ section by section (Simulation Core, Voxel Rendering & Models, Resources & Goods, Terrain Biomes & Modifiers, World & Map Generation) and recompute every number and fixture you can (small Python scripts only inside the scratch folder). Blocking = a wrong number or example, a contradiction, a false claim about a sibling document, a rule that cannot be implemented or tested, or an invariant that is not guaranteed. Everything else is recommended: do not inflate. Be concrete: section, quoted text, what is wrong and why. Do NOT read design/gdd/reviews/ or production/gemini/runs/ or production/gemini-trial/.

## Output format
First line: Verdict: APPROVED or NEEDS REVISION. Second line: Blocking: N   Recommended: M. Then sections ## Blocking, ## Recommended, ## Checked and correct, as numbered lists.

## When you finish
Reply in a few lines: the files you wrote, counts, and anything you are not sure of. Do not claim a step you did not run.
