# Task palette-fix-r1 (doc-fix)

## Rules (read first)
- You may READ only: design/gdd/terrain-biomes-modifiers.md, design/gdd/world-map-generation.md, design/gdd/voxel-rendering-models.md
- You may WRITE only: design/gdd/terrain-biomes-modifiers.md, design/gdd/world-map-generation.md, design/gdd/terrain-biomes-modifiers.md, design/gdd/world-map-generation.md, design/gdd/reviews/terrain-biomes-modifiers-auto-decisions.md, design/gdd/reviews/world-map-generation-auto-decisions.md, production/gemini/runs/palette-fix-r1/scratch/.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.
- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.
- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.

## Task
Small alignment fix in TWO approved design documents: design/gdd/terrain-biomes-modifiers.md and design/gdd/world-map-generation.md. The approved Voxel Rendering & Models GDD (design/gdd/voxel-rendering-models.md, Core Rule 6 and 16 and Open Questions) has an 18-base palette: bases 0 to 17, plum = base 16, deep water (#24485A) = base 17, 8 shades per base. The two documents above still say deep water is palette base 12 shade 0 and that a palette base is 0 to 15 (for example Terrain Formulas M1 table row deep_water, Core Rule 3, AC 15, the Palette note near line 302; World: the deep-water colour note near line 421 and any similar text; grep for 'base 12', '0 to 15', 'shade 0', 'not in the code palette', 'until deep water is in the palette'). Change ONLY that: deep_water = base 17 (shade as stated by the Voxel Rendering GDD, read it), a palette base is 0 to 17, and the 'not in the palette yet' notes now say the palette has it (Voxel Rendering wins). Shallow water stays base 12. Do not change any other rule, number or fixture. Do not edit any other document. Append a short dated entry to design/gdd/reviews/terrain-biomes-modifiers-auto-decisions.md and design/gdd/reviews/world-map-generation-auto-decisions.md if those files exist (if one does not exist, do not create it, say so in your reply).

## When you finish
Reply in a few lines: the files you wrote, counts, and anything you are not sure of. Do not claim a step you did not run.
