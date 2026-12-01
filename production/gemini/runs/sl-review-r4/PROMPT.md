# Task sl-review-r4 (doc-review)

## Rules (read first)
- You may READ only: design/gdd/save-load.md, .claude/skills/design-review/SKILL.md, design/gdd/, design/registry/entities.yaml
- You must NOT read anything in: design/gdd/reviews/, production/gemini/runs/ (you must judge independently).
- You may WRITE only: production/gemini/runs/sl-review-r4/review.md, production/gemini/runs/sl-review-r4/scratch/.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.
- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.
- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.

## Task
Review design/gdd/save-load.md as an independent reviewer. Read .claude/skills/design-review/SKILL.md for the standard (lean mode, standard workflow). Check the document against its sibling documents by section and recompute every number and fixture you can (small Python scripts only inside the scratch folder). Blocking = a wrong number or example, a contradiction, a false claim about a sibling document, a rule that cannot be implemented or tested, or an invariant that is not guaranteed. Everything else is recommended: do not inflate. Be concrete: section, quoted text, what is wrong and why. This is a NEW document written by Claude. Check especially the claims about Simulation Core (Core Rules 1, 7, 10, 12, States and Transitions, Edge Cases on load and refused loads, AC 7, 16, 17, 20, 22), Content Database Core Rule 9 and AC 18 to 20, World & Map Generation (seed, generator_version, build_map), Time Controls Core Rule 3, Pathfinding & Movement Core Rule 6 (the movement records), Camera & Input (focus, the pose, the input map), the registry values, and the Dependencies. Recompute any number. Do NOT read design/gdd/reviews/, production/gemini/runs/ or production/gemini-trial/.

## Output format
First line: Verdict: APPROVED or NEEDS REVISION. Second line: Blocking: N   Recommended: M. Then sections ## Blocking, ## Recommended, ## Checked and correct, as numbered lists.

## When you finish
Reply in a few lines: the files you wrote, counts, and anything you are not sure of. Do not claim a step you did not run.
