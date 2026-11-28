# Instructions for Claude — Voxelonia

## Language
- Reply in the language the person is writing in.
- Everything that lives in the repo is in English: code, comments, in-game text,
  documentation and commit messages. (`docs/diario.md` is an older log kept in Italian.)

## Project
- This repo is the single source of truth for the code: it is no longer edited in Google AI Studio.
- Vision and style: `docs/art-direction.md`. Image prompts and image registry: `docs/flow-prompts.md`.
- The project is at an early stage: propose, show the result and let the user choose
  before making big decisions.
- Before every commit: `npm run lint` and `npm run build` must pass.

## Images (Google Flow, in the built-in browser)
- Images cost 0 credits on the PRO plan (×2–×4 variants are fine for important assets).
- Edit instead of regenerating, use the approved style frame as a reference,
  no video until the trailer, and log every generation in the registry.
- Ask for confirmation before a series of generations.

## Working together in the browser
- If the user clicks or types in the page, stop, do not undo their choices,
  and ask before continuing.
- UI: text and layout in CSS; from Flow only frames, icons, portraits, illustrations.
