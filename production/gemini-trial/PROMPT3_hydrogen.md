# Task for the agent (trial 3: independent design review)

You are an independent reviewer of a game design document. Review `design/gdd/content-database.md` (about 80 KB: read it in parts, by heading, all of it).

## Method
Read `.claude/skills/design-review/SKILL.md` for the review standard (lean mode, standard workflow: 5 required sections plus Formulas). Check the document against its sibling documents, reading them by section: `design/gdd/terrain-biomes-modifiers.md`, `design/gdd/world-map-generation.md`, `design/gdd/simulation-core.md`, `design/gdd/voxel-rendering-models.md`, `design/gdd/resources-goods.md`, `design/gdd/systems-index.md`, `design/registry/entities.yaml`. Recompute every number and fixture you can (you may write and run small Python scripts, but only inside `production/gemini-trial/scratch-hydrogen/`).

A finding is **blocking** if it is: a wrong number or example, a contradiction inside the document, a false claim about a sibling document, a rule that cannot be implemented or tested, or an invariant that is not guaranteed. Everything else is **recommended**. Do not inflate recommended items into blocking ones. Be concrete: name the section, quote the text, say what is wrong and why.

## Rules (important)
- Do NOT read anything inside `design/gdd/reviews/` and do NOT read anything in `production/gemini-trial/` except this file (earlier reviews exist; you must judge independently).
- You may write ONLY: `production/gemini-trial/review-content-database-hydrogen.md` (your review) and files inside `production/gemini-trial/scratch-hydrogen/` (your scripts). Do NOT edit, move or delete any other file, in particular not the document under review.

## Output (`production/gemini-trial/review-content-database-hydrogen.md`)
```
Verdict: APPROVED | NEEDS REVISION   (APPROVED only with zero blocking items)
Blocking: N   Recommended: M
## Blocking
1. [Section] "quoted text" - what is wrong and why. (how you checked)
## Recommended
1. [Section] ...
## Checked and correct
- (short list of what you verified)
```

## When you finish
Reply in a few lines: verdict, counts, and how long it took.
