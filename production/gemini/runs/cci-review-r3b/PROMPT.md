# Task cci-review-r3b (doc-review)

## Rules (read first)
- You may READ only: design/gdd/camera-input.md, .claude/skills/design-review/SKILL.md, design/gdd/, design/registry/entities.yaml, production/pathfinding-ref/camera_ref.py, design/art/art-bible.md
- You must NOT read anything in: design/gdd/reviews/, production/gemini/runs/ (you must judge independently).
- You may WRITE only: production/gemini/runs/cci-review-r3b/review.md, production/gemini/runs/cci-review-r3b/scratch/.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.
- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.
- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.

## Task
Review design/gdd/camera-input.md as an independent reviewer. Read .claude/skills/design-review/SKILL.md for the standard (lean mode, standard workflow). Check the document against its sibling documents by section and recompute every number and fixture you can (small Python scripts only inside the scratch folder). Blocking = a wrong number or example, a contradiction, a false claim about a sibling document, a rule that cannot be implemented or tested, or an invariant that is not guaranteed. Everything else is recommended: do not inflate. Be concrete: section, quoted text, what is wrong and why. This is a NEW document written by Claude; its reference model is production/pathfinding-ref/camera_ref.py (copy it into the scratch folder to run it). Check especially the numeric examples and acceptance-criteria numbers, the claims about Voxel Rendering & Models Core Rules 3, 5, 18 and its Interactions row for Camera & Input, World & Map Generation (ground_height_at, MAP_SIZE, units of metres and cubes), Simulation Core Core Rule 10 (interpolation), the art bible camera numbers, and the Dependencies. Do NOT read design/gdd/reviews/, production/gemini/runs/ or production/gemini-trial/.

## Output format
First line: Verdict: APPROVED or NEEDS REVISION. Second line: Blocking: N   Recommended: M. Then sections ## Blocking, ## Recommended, ## Checked and correct, as numbered lists.

## When you finish
Reply in a few lines: the files you wrote, counts, and anything you are not sure of. Do not claim a step you did not run.
