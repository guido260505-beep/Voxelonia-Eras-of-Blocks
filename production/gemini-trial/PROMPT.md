# Task for the agent (trial)

You are helping with a game design project (Voxelonia). Do ONE small, exact data-conversion task.

## Rules (read first)
- Create exactly ONE new file: `production/gemini-trial/terrain-m1.json`.
- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change files.
- Do not invent values. Copy numbers exactly from the source. If something is missing or unclear, write `null` for it and add a line to the `notes` array of the JSON.
- Answer in English in the notes; the file must be valid JSON.

## Source
`design/gdd/terrain-biomes-modifiers.md`, section **Formulas**, subsection **Milestone 1 data set** (three tables: terrain types, altitude bands, biomes). The Content Database (`design/gdd/content-database.md`) says the palette base of `deep_water` is **17** (the palette grew to 18 bases in `design/gdd/voxel-rendering-models.md`): use 17 for `deep_water` and add a note that the Terrain document still says "12, shade 0".

## Output format
```json
{
  "terrain_types": [
    { "id": "grass", "walkable": true, "buildable": true, "move_cost_mod": 0, "gather_rate_mod": 0, "palette_base": 2 }
  ],
  "altitude_bands": [
    { "id": "lowland", "min_height": 0, "walkable": true, "gather_rate_mod": 0, "defence_mod": 0 }
  ],
  "biomes": [
    { "id": "temperate", "ordinary_ground": "grass", "growth_pct": { "tree": 100, "bush": 100, "rock": 100 } }
  ],
  "notes": []
}
```
- One entry per row of each table, in the same order as the tables (8 terrain types, 5 altitude bands, 4 biomes).
- A modifier that the table calls "unused" or "none" (deep water, the peak band) is written as `null`.
- Keys exactly as above, ids exactly as in the document.

## When you finish
Tell me in one short message: the file path, how many entries each list has, and the `notes` you wrote.
