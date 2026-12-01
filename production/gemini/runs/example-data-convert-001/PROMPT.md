# Task example-data-convert-001 (data-convert)

## Rules (read first)
- You may READ only: design/gdd/terrain-biomes-modifiers.md
- You may WRITE only: production/gemini-trial/terrain-functions.json.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.
- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.
- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.

## Task
In design/gdd/terrain-biomes-modifiers.md, Core Rule 16 lists the pure functions this document owns. Copy that list into the deliverable as a JSON array with one object per function: {"name": the function name, "signature": the function name with its parameters exactly as written in the document, "owner": "terrain"}. Include every pure function (there are 15) and no internal helpers. Do not invent anything.

## Output format
A JSON array, valid JSON, 15 objects with the keys name, signature, owner.

## When you finish
Reply in a few lines: the files you wrote, counts, and anything you are not sure of. Do not claim a step you did not run.
