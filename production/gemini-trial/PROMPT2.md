# Task for the agent (trial 2: independent implementation)

Implement, in Python 3, the **terrain generator** specified in the game design document, using ONLY that document. Another implementation exists elsewhere; you must NOT look for it, read it, or read any file other than the ones named here.

## Files you may READ
- `design/gdd/world-map-generation.md` (large: read it in parts, by heading; it is the specification of the generator: hash32, vnoise, river, ford, land height, mountains, step limiter, pad, peak repair, climate pipeline, ground types).
- `design/gdd/terrain-biomes-modifiers.md` (the pure functions `temperature_at`, `humidity_at`, `band_for_height`, `biome_for_climate`, `start_area_biome`, `ground_type_for` and the Milestone 1 data tables).

## Files you may WRITE (and nothing else)
- `production/gemini-trial/gen_gemini.py` (your implementation)
- `production/gemini-trial/gemini-output.json` (the result, produced by running your script)

Do NOT edit, move or delete any other file. You may run `python gen_gemini.py` (or `py`) to test, nothing else that changes files.

## Scope
Everything in the specification that produces, for the default parameters and a 128 x 128 map: river centre and width per column, tile kinds (deep water, shallow water, land) including the ford, final tile heights (hills, mountains, step limiter, flat pad, peak repair), the start tile, the pad level, and per-tile terrain type, biome and altitude band (climate pipeline, `earth` placement). **Do NOT implement resource-node placement.** Use the default parameter values the document gives. If the document is ambiguous, choose the most literal reading, and record every such choice in the `ambiguities` list of the output (one short sentence each). Never guess silently.

## Output
Run your script for the seeds `1, 2, 12345, 4294967295` and write `production/gemini-trial/gemini-output.json`:

```json
[
  {
    "seed": 1,
    "start": [x, z],
    "ford_x": 0,
    "pad_level": 0,
    "sha256": { "rc_rw": "...", "kind": "...", "height": "...", "terrain": "...", "biome": "...", "band": "..." }
  }
]
```
plus a final top-level key is NOT allowed: put ambiguities in a separate file `production/gemini-trial/gemini-ambiguities.txt` (one per line; also allowed to write this file).

### How each sha256 is computed (exactly)
Each value is the lowercase hex SHA-256 of the UTF-8 text built as follows. Rows are joined with `"\n"`, values inside a row with `","`; no trailing newline.
- `rc_rw`: two rows: first the 128 values of the river centre `rc[x]` for x = 0..127, then the 128 values of the half width `rw[x]` (the integer values from the document's river formulas, in cubes).
- `kind`: 128 rows (z = 0..127), each with 128 letters (x = 0..127): `D` deep water, `S` shallow water (including the ford), `L` land.
- `height`: 128 rows of the final tile heights in cubes (integers), after the step limiter, pad and peak repair.
- `terrain`: 128 rows of terrain ids: `deep_water`, `shallow_water`, `grass`, `steppe`, `sand`, `earth`, `rock`, `snow`.
- `biome`: 128 rows of biome ids: `none` (water tiles), `temperate`, `steppe`, `desert`, `mountain`.
- `band`: 128 rows of altitude band ids: `lowland`, `hills`, `highland`, `mountain`, `peak` (for every tile, water included).
Row index is z (north to south), column index is x (west to east).

## When you finish
Reply in a few lines: the files you wrote, how long the script takes per seed, and how many ambiguities you recorded.
