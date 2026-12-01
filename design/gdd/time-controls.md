# Time Controls

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-01
> **Last Verified**: 2026-12-01
> **Implements Pillar**: Pillar 3 (slow progression: the player chooses how fast to watch the village grow, and pausing is always allowed), Pillar 1 (direct control: orders can be given while paused)

## Summary

Time Controls decides how many simulation ticks run in each rendered frame. It owns the game speed (paused, 1x, 2x, 3x), the tick accumulator that turns real elapsed time into whole ticks, the cap that keeps a slow computer from freezing, the pause rules (the player, an open menu, a lost window focus, a loaded game) and the frame sequence that every frame follows: clear the events, run the ticks that are due, publish the fraction of the current tick that has elapsed. It never changes what a tick does: the same commands give the same game at every speed.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Simulation Core`

## Overview

The simulation runs in fixed steps of one tenth of a second (Simulation Core, Core Rule 2). The screen is drawn about 60 times a second, and the two do not line up: at 1x there are 10 ticks per second and 60 frames, so most frames run no tick at all; at 3x there are 30 ticks per second, so most frames run none or one. Time Controls is the small piece that sits between the real clock and the simulation. Each frame it adds the real time that passed to a stored **accumulator**, runs as many whole ticks as the accumulator holds (at most 8), keeps the remainder, and tells the drawing how far into the next tick the world is (`alpha`), so the villagers are drawn smoothly between two ticks.

The game speed is a **setting** of this system, not part of the simulation state: it is not saved in the state, not hashed and does not change a tick. The player can pause (a pause is only a "do not run ticks" flag), run at 1x, 2x or 3x, and give orders while paused; the orders wait in the queue and happen on the first tick after the game resumes. A game that was just created or loaded always starts paused.

## Player Fantasy

You are never rushed. The village lives at a calm walking pace and you can stop it whenever you like: open a menu and the world waits; look away from the window and it waits; when you come back it is as you left it. When the evening gets slow, you lean on 2x or 3x and watch the tribe work faster, then drop back to 1x to look at a detail. Speed is a comfort control, not a pressure.

## Detailed Design

### Core Rules

1. **Speed.** The game speed is one of **1x, 2x or 3x** (the multiplier `SPEED`, 1, 2 or 3). The starting-speed setting defaults to 1x (Menus & Settings may change that default). There is no faster speed in Milestone 1 (Pillar 3: slow and calm). The speed is a setting kept by this system; it is not part of the simulation state and not in any hash. A fresh session starts at its starting-speed setting; creating or loading a game within an existing session keeps the current speed.

2. **Pause reasons.** An existing game is **running** only when no pause reason is active; No game never ticks or accumulates elapsed time. The reasons are a set: `player` (the player pressed pause), `menu` (at least one menu or modal-panel token is held; reference-counted under Rule 8), `focus` (the window lost focus, when that setting is on), `alert` (another system asked for a pause, for example a rival's attack in a later system), `load` (reserved: a new or loaded game starts with `player` set; see Rule 3). Owners add and remove their reasons; player actions may also dismiss `alert` according to Rule 4. While any reason is active, no tick runs in the frame sequence. The reserved `load` reason is not activated by this contract.

3. **New and loaded games start paused.** When a game is created or loaded (Simulation Core, States and Transitions) Time Controls adds the reason `player`, sets the accumulator to 0 (so `alpha` is 0) and keeps the current speed. The player resumes by pressing a speed key or the pause key. A game never starts running by itself.

4. **Player actions.** The input map (Camera & Input, Core Rule 11) holds these actions, owned here:
   - `time_pause_toggle` (default Space): if running, add `player`; if paused with reasons only among {player, alert}, remove both `player` and `alert`; otherwise toggle only `player`, leaving every other reason unchanged.
   - `time_speed_1`, `time_speed_2`, `time_speed_3` (default 1, 2, 3): set the speed and remove both `player` and `alert`, leaving every other reason unchanged.
   The HUD & Era Panel shows the buttons and state and calls the same actions. **PROPOSED CONTRACT pending adoption by Camera & Input:** time actions are registered in context `game`. A modal menu may FORWARD them to that context: the pause menu does; a modal with a text field does not. Text-field priority always wins. Without forwarding, a modal consumes the input and dispatches no time action. Forwarding-dependent criteria are proposed integration requirements until adoption (Open Questions).

5. **The frame sequence.** Every rendered frame runs these steps in this order, once, in the frame update of the game (never in the physics step). Elapsed time is added only if the game was continuously running since the end of the previous frame. The unsaved flag `paused_since_last_frame` is set to true whenever ANY pause reason is added after the previous frame's step 4, even if removed again in the same input batch (focus lost and regained, two pause toggles, or a menu opened and closed). Initialize it to false for No game; creating or loading a game sets it to true because `player` is added. Step 1 also sets it to true if the game is already paused on entry, preserving resume-frame behavior after a paused frame resets the flag. Reset it to false at the end of every frame, after step 4 and the remaining frame steps. Add elapsed time only when `paused_since_last_frame` is false and the game is running after step 1. Discard elapsed time on every resume frame (focus returning, a menu closing, a speed key after a pause, or a new or loaded game being resumed), including the first frame after a long process suspension while paused:
   1. Handle the input of the frame (the time actions of Rule 4; menus, focus and alerts add or remove their reasons).
   2. Call the core's `clear_events` once (Simulation Core, Core Rule 11).
   3. Read the real elapsed time of the frame `dt` and convert it to whole **microseconds** (rounded); a negative `dt` counts as 0.
   4. Only if `paused_since_last_frame` is false and the game is running after step 1: `acc += dt_us × TICK_HZ × SPEED` (the accumulator is an integer in **micro-ticks**; 1 tick is 1,000,000 micro-ticks). Otherwise discard `dt_us` and leave the accumulator unchanged.
   5. If running: `due = acc // 1,000,000`; run `n = min(due, MAX_TICKS_PER_FRAME)` scheduled ticks. If paused or No game: run no ticks.
   6. For running frames only: if `due > n` (the cap was hit), the backlog is **dropped**: `acc = acc mod 1,000,000`; otherwise `acc = acc − n × 1,000,000` (which is also `acc mod 1,000,000`). So after every frame the accumulator is below one tick.
   7. Publish `alpha = acc / 1,000,000` (0 to less than 1) for the drawing (Simulation Core, Formulas, drawn position) and let the consumers read the events of the frame once.
   While paused: no tick runs, the tick counter is unchanged and the events list is empty. All paused frames keep the accumulator and `alpha` frozen.

6. **Ticks are never skipped or merged.** A tick has the same result at every speed (Simulation Core, Core Rule 2): the number of ticks per frame changes, never what a tick does. The cap only decides how many ticks a frame runs; when a slow computer cannot keep up, the game runs slower than real time and the dropped backlog is lost time, never a skipped or doubled tick, and the events of every tick that did run are kept (Simulation Core, Edge Cases).

7. **Pausing and speed changes happen at a frame boundary.** A tick is atomic: a request to pause or to change speed is handled in step 1 of the next frame. A pause takes effect at the next frame boundary: the ticks of the frame already in progress (at most `MAX_TICKS_PER_FRAME`) complete, and no scheduled tick runs in later frames until resumed. A command submitted by the player at any time goes to the queue with the current tick (Simulation Core, Core Rule 5).

8. **Pause reasons from other systems.** Every open menu or modal panel (Menus & Settings) holds one token. Time Controls reference-counts these tokens: `menu` is active while at least one token is held. Opening acquires one token; closing releases only that panel's token, and only releasing the last token removes `menu`. The window focus (the setting `pause_on_focus_loss`, default on) adds `focus` when the window loses focus and removes it when it regains focus. Another system may add `alert`; player actions dismiss it only according to Rule 4. The set is kept by this system; the sources cannot read each other's reasons.

9. **Test driver (automated tests only).** Automated tests may use `step(n)` as test-driver notation for n calls to the existing single-tick core entry point, outside the frame sequence (Simulation Core AC 22: "no tick runs until Time Controls steps one"). Simulation Core does not define a callable named `step(n)`; a batch signature, if preferred by the core owner, is a proposal pending owner adoption. This driver is not an action, is not registered in the input map and is not a state of Time Controls. It defines no behavior for paused frames. Automated tests drive Time Controls with a **fake clock** (a function that returns the next `dt`); the playtest criterion uses the real clock (Acceptance Criteria).

10. **What Time Controls does not own.** It does not own the simulation state, the tick content, the command queue, the events (the core owns them), the drawing of `alpha` (rendering), the buttons (HUD & Era Panel), the key bindings screen (Menus & Settings), the camera (Camera & Input), the game clock display or the calendar (HUD, later systems). It does not save the speed in the state; whether the last speed is kept between sessions is a setting (Open Questions).

### States and Transitions

| State | Meaning | Enters when | Leaves when |
|---|---|---|---|
| No game | Nothing created; refused create/load stays here and runs no tick | Start of the session | A game is successfully created or loaded |
| Paused | At least one pause reason is active | Created or loaded (reason `player`), refused create/load with a previous game (adds `player`), the player pauses, a menu opens, the focus is lost, an alert | Every reason is removed according to Rule 4 or by its owner |
| Running | No reason is active; ticks run at the speed 1x, 2x or 3x | The last reason is removed | A reason is added |

The speed (1x, 2x, 3x) is a variable of the Running state and is kept while Paused. Creating or loading a game from any state goes to Paused with `player` (Rule 3); loading or creating while Running stops the ticks first. A refused load or new game with a previous state retains that game and its accumulator, adds `player` to the existing reasons and returns to Paused; with no previous game it stays No game.

### Interactions with Other Systems

Interfaces with HUD & Era Panel, Menus & Settings and Save/Load are **PROPOSED CONTRACTS pending owner adoption**. The Camera & Input forwarding contract in Rule 4 is also proposed; its approved modal-priority rule remains authoritative until adoption.

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Simulation Core | out | Calls "step one tick" and `clear_events`; reads the tick count if needed; the core has no run flag: its Running and Paused states are the modes of this system | Simulation Core (the calls), this document (the rhythm) |
| Voxel Rendering & Models | out | The value `alpha` of the frame (0 to less than 1; frozen while paused) and the derived presentation speed multiplier: 0 while paused, `SPEED` (1, 2 or 3) while running. The renderer must use this value, never retained `SPEED` while paused. Its Interactions contract reads: "The alpha value used to blend positions, and the game speed (0 paused, 1, 2 or 3) that scales `dt` for the walk cycle and the facing; both frozen while paused" | This document (the value), Simulation Core Formulas (its use) |
| Camera & Input | in / out | The input map holds the time actions; the camera runs in real time whether paused or not | Camera & Input (the map), this document (the actions) |
| HUD & Era Panel | out | The state (Paused or Running, the speed, the pause reasons) and the actions; the buttons are its own | HUD & Era Panel Its GDD does not exist yet (systems-index row Not Started); this interface is a proposed contract pending owner adoption. |
| Menus & Settings | in | Acquires and releases one token per open menu or modal panel; `menu` is active while any token is held; the setting `pause_on_focus_loss`; the default speed at start | Menus & Settings Its GDD does not exist yet (systems-index row Not Started); this interface is a proposed contract pending owner adoption. |
| Save/Load | in | A successful load creates the Paused state with `player` and resets the accumulator; a refused load follows the retained-game policy in States and Transitions; the speed is not in the save | Save/Load, this document Its GDD does not exist yet (systems-index row Not Started); this interface is a proposed contract pending owner adoption. |
| Audio, effects, notifications | out | Read the events of the frame once, after the ticks | Simulation Core |
| Combat, alerts (later) | in | May add the reason `alert` | This document |
| Co-op Networking (Full Vision) | in | A shared game speed would have to become a command (Open Questions) | later |

## Formulas

**Accumulator (integer arithmetic):** only when `paused_since_last_frame` is false (no pause reason added since the previous frame's step 4 and not already paused on entry to step 1) and running after step 1, `acc ← acc + dt_us × TICK_HZ × SPEED`, where `dt_us` is the real time of the frame in whole microseconds, `TICK_HZ` is 10 and `SPEED` is 1, 2 or 3. One tick is `1,000,000` micro-ticks (so one real second at 1x adds 10,000,000 micro-ticks, that is 10 ticks). Otherwise discard this frame's elapsed time and leave `acc` unchanged, including on every resume frame (Core Rule 5). A fresh game that has just been resumed discards the `dt` of its first running frame.

**Scheduled ticks of a running frame:** `due = acc // 1,000,000`; `n = min(due, MAX_TICKS_PER_FRAME)`; then `acc ← acc mod 1,000,000` (the same as `acc − n × 1,000,000` when `due = n`; the backlog beyond the cap is dropped).

**Alpha:** `alpha = acc / 1,000,000`, always 0 to less than 1; it is a float used only for drawing (Simulation Core, Formulas). While paused it keeps its last value.

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `dt_us` | int | 0 or more | real clock (or the fake clock in tests) | Real time of the frame in microseconds |
| `TICK_HZ` | int | 10 | registry `tick_hz` (Simulation Core) | Ticks per game second |
| `SPEED` | int | 1, 2 or 3 | setting of this system | Game speed multiplier |
| `paused_since_last_frame` | bool | false or true | state of this system, not saved | Latches every pause reason addition, even if removed in the same input batch; also set for paused entry to step 1; initialized and reset at frame end under Core Rule 5 |
| `acc` | int | 0 to 999,999 after every frame | state of this system, not saved | The accumulator in micro-ticks |
| `MAX_TICKS_PER_FRAME` | int | 8 (supported tuning range 4 to 30; tests may use other values) | constant (tuning) | Most ticks one frame may run |
| `pause_reasons` | set | subset of {player, menu, focus, alert, load} | state of this system, not saved | Why the game is paused |

**Examples (independent fixtures start with an existing game running at the end of the preceding frame (`paused_since_last_frame = false`), `acc = 0`, `alpha = 0`, no pause reasons, cap 8 and the stated speed; no reason is added or removed in step 1 of any fixture frame; exact, 60 frames of 16,667 µs, about one second):**
- 1x: each frame adds 166,670; after 6 frames the total is 1,000,020, so the 6th frame runs the first tick and `acc` is 20; after 60 frames: 10,000,200, so 10 ticks have run and `acc` is 200 (`alpha` 0.0002).
- 2x: 60 frames add 20,000,400: 20 ticks, `acc` 400. 3x: 30,000,600: 30 ticks, `acc` 600 (Simulation Core, AC 19: exactly 30 ticks at 3x).
- One frame of 1,000,500 µs at 3x: 30,015,000 micro-ticks are due; 30 ticks are due, the cap lets 8 run, and `acc` becomes 15,000 (`alpha` 0.015); the backlog of 22 ticks is lost, and the next normal frame runs as usual (no catch-up burst).
- At 3x the cap of 8 ticks per frame sustains 30 ticks per second down to a frame rate of 3.75 frames per second; below that the game runs slower than real time.

## Edge Cases

- **If a frame takes much longer than usual** (a window drag, a long pause of the process): at most `MAX_TICKS_PER_FRAME` ticks run and the rest of the time is dropped. There is no deferred backlog burst after a hitch. The hitch frame itself may run up to `MAX_TICKS_PER_FRAME` ticks, and drawing may advance by up to `ticks_run + 1` ticks (Voxel Rendering & Models, Edge Cases and AC 18).
- **If the first frame has `dt` 0 or the clock jumps back** (negative `dt`): it counts as 0 and no tick runs.
- **If the frame rate is above 60** (144 Hz): most frames run no tick and `alpha` advances smoothly; the result of the ticks is the same.
- **If the player presses a speed key while a menu is open**: when the menu forwards time actions under the proposed Rule 4 contract, the speed is set and both `player` and `alert` are removed, but `menu` stays, so the game stays paused until the menu closes. A non-forwarding modal dispatches no time action.
- **If two time actions arrive in the same frame** (for example `time_speed_3` and `time_pause_toggle`): they are applied in the order they were received; the last one wins for the speed, and a pause toggle after a speed key pauses.
- **If the window loses focus while the game is paused by the player**: `focus` is added and removed again on return; `player` stays, so the game stays paused when the window comes back.
- **If the `pause_on_focus_loss` setting is off**: losing focus adds no reason; the game keeps running behind another window.
- **If a game is loaded or created while running**: the ticks stop first, the new state is Paused with `player`, the accumulator is 0; if the load or new game is refused with a previous state, that game and its accumulator are retained and `player` is added to the existing reasons, returning it to Paused. With no previous game it stays No game (Simulation Core, Edge Cases and AC 16, 17, 25, 40).
- **If a time key is pressed while a text field has the focus**: it is a letter, not an action (the input map gives the text field the input first).
- **If a command is submitted while paused**: it is accepted and queued with the current tick, and applied on the first tick after the resume (Simulation Core, Core Rule 5); this system does nothing special.
- **If the computer is too slow even at 1x** (a tick costs more than a tenth of a second): the cap runs 8 ticks each frame at most and the game runs as fast as the machine can; the game stays correct, only slower.
- **If the player pauses in the middle of the frame**: the pause takes effect at step 1 of the next frame (Core Rule 7); the ticks of the frame already in progress (at most `MAX_TICKS_PER_FRAME`) complete, and no scheduled tick runs in later frames until resumed.

## Dependencies

| System | Type | Notes |
|---|---|---|
| Simulation Core | Hard | The "step one tick" and `clear_events` calls, the tick rate, the rule that a tick is identical at every speed; the core's Paused and Running states are the modes of this system. Its Tuning Knob "maximum ticks per frame: set by Time Controls" is answered here (8). |
| Voxel Rendering & Models | Soft downstream | Reads `alpha` for the interpolation and the derived presentation speed multiplier (0 paused, `SPEED` while running) for walk and facing; the renderer must use this value, never retained `SPEED` while paused. |
| Camera & Input | Soft | The input map for the time actions; the camera works in real time and does not depend on the pause. |
| HUD & Era Panel | Downstream | Shows the state and the buttons. Its GDD does not exist yet (systems-index row Not Started); this interface is a proposed contract pending owner adoption. |
| Menus & Settings | Downstream | Adds `menu`; settings `pause_on_focus_loss` and the starting speed. Its GDD does not exist yet (systems-index row Not Started); this interface is a proposed contract pending owner adoption. |
| Save/Load | Downstream | A successful load pauses the game and resets the accumulator; a refused load retains the accumulator and adds `player` if a previous game exists. Its GDD does not exist yet (systems-index row Not Started); this interface is a proposed contract pending owner adoption. |

The systems index lists Time Controls (row 6) as depending on Simulation Core only, which matches; Camera & Input is a soft reader of its actions.

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| `MAX_TICKS_PER_FRAME` | 8 | 4 to 30 | How slow a computer may get before the game runs slower than real time. Lower: the game slows earlier but each frame is shorter; higher: more catch-up per frame. Never changes a tick. |
| Speed multipliers | 1, 2, 3 | 1 to 3 in Milestone 1 | The speeds the player can pick; a faster one would need a performance check (Simulation Core AC 21). |
| `pause_on_focus_loss` | on | on / off | Whether the game waits while the window is in the background (a setting). |
| Starting speed | 1x | 1x to 3x | A fresh session uses this setting, default 1x; create/load within an existing session keeps its current speed (Open Questions). |

## Visual/Audio Requirements

- **Visual:** the HUD shows the state (a clear paused indicator and the current speed) so the player always knows whether time runs. A short, quiet visual change when pausing (a slight desaturation or a "paused" label) is the HUD's decision. Villagers stand still while paused (the interpolation is frozen).
- **Audio:** a soft cue when pausing and resuming is an Audio decision; the ambient sound keeps playing while paused unless Audio decides otherwise.

## Game Feel

A pause takes effect at the next frame boundary: the ticks of the frame already in progress (at most `MAX_TICKS_PER_FRAME`) complete, and no scheduled tick runs in later frames until resumed. A speed change shows on the next frame. At 1x the village moves at a calm walking pace (on flat unobstructed grass at default speed 27 sub-tile units per tick, a villager crosses one tile centre to centre in 10 ticks, one second: Pathfinding & Movement discards movement left over at a centre; terrain and slope change this time); 3x is three times that, never frantic. There is no deferred backlog burst after a hitch. The hitch frame itself may run up to `MAX_TICKS_PER_FRAME` ticks, and drawing may advance by up to `ticks_run + 1` ticks (Voxel Rendering & Models, Edge Cases and AC 18).

## UI Requirements

The HUD & Era Panel shows the pause and speed buttons (pause, 1x, 2x, 3x), the active state and, when paused, the reason in a short word when it is not the player (menu, focus, alert). The keys Space, 1, 2 and 3 appear in the key reminder. The accessibility floor (art bible): the buttons are usable by keyboard and not by colour alone.

## Cross-References

| This document says | Source | File |
|---|---|---|
| One tick is 1/10 s; 10, 20 or 30 ticks per second at 1x, 2x, 3x; the game speed is a setting of Time Controls, not state | Simulation Core, Core Rule 2 | `design/gdd/simulation-core.md` |
| Time Controls clears the events once per frame and runs the ticks due | Simulation Core, Core Rule 11 | `design/gdd/simulation-core.md` |
| A created or loaded game is Paused; commands while paused are queued and applied on the first tick after the resume | Simulation Core, States and Transitions and Core Rule 5 | `design/gdd/simulation-core.md` |
| `alpha` comes from the accumulator and is frozen while paused | Simulation Core, Formulas (drawn position) | `design/gdd/simulation-core.md` |
| Time Controls caps the ticks per frame; the game then runs slower, no tick is skipped | Simulation Core, Edge Cases and Tuning Knobs | `design/gdd/simulation-core.md` |
| `tick_hz` 10 | Entity registry | `design/registry/entities.yaml` |
| The prototype's speeds 1, 2, 3 and "unpause restores the last speed" | Prototype HUD | `src/ui/Hud.tsx` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) with a fake clock (AC 15 calls the core directly without a clock); **R** = review or screenshot; **N** = provisional test of the proposed synthetic routing adapter, pending Camera & Input contract adoption. Fixtures use frames of 16,667 µs unless stated.

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN independent fixtures with an existing game running at the end of the preceding frame (`paused_since_last_frame = false`), no reason added or removed in step 1 of any fixture frame, `acc = 0`, `alpha = 0`, no pause reasons, cap 8 and a fake clock, WHEN 60 frames of 16,667 µs pass at 1x, 2x and 3x, THEN exactly 10, 20 and 30 ticks run, `acc` ends at 200, 400 and 600, and the state hash after 30 ticks at 3x equals that of a 1x game run for 30 ticks with the same commands (this closes Simulation Core AC 19). | A |
| 2 | GIVEN independent fixtures with an existing game running at the end of the preceding frame (`paused_since_last_frame = false`), no reason added or removed in step 1 of any fixture frame, `acc = 0`, `alpha = 0`, no pause reasons, cap 8 at 1x, WHEN single frames of 16,667 µs pass, THEN frames 1 to 5 run no tick, frame 6 runs one tick and `acc` is 20 (alpha 0.00002). | A |
| 3 | GIVEN a paused game, WHEN 60 frames pass, THEN no tick runs, `acc` and `alpha` do not change, the events list of every frame is empty and the tick counter is unchanged. | A |
| 4 | GIVEN a paused game, WHEN the player submits a command and then resumes, THEN the command is accepted and queued while paused and is applied on the first tick after the resume (Simulation Core, AC 3 and the paused-command rule). | A |
| 5 | GIVEN independent fixtures with an existing game running at the end of the preceding frame (`paused_since_last_frame = false`), no reason added or removed in step 1 of any fixture frame, `acc = 0`, `alpha = 0`, no pause reasons, cap 8 at 3x, WHEN one frame of 1,000,500 µs passes, THEN exactly 8 ticks run, `acc` is 15,000 (alpha 0.015), and the next frame of 16,667 µs runs zero ticks with `acc = 515,010` and `alpha = 0.51501` (no deferred backlog burst). | A |
| 6 | GIVEN independent fixtures with an existing game running at the end of the preceding frame (`paused_since_last_frame = false`), no reason added or removed in step 1 of any fixture frame, `acc = 0`, `alpha = 0`, no pause reasons, cap 8 at 1x, WHEN a frame of 3,000,000 µs passes, THEN 8 ticks run and `acc` is 0; GIVEN separate reset fixtures with the same preconditions and a frame of 0 µs or a negative `dt`, THEN no tick runs. | A |
| 7a | GIVEN an existing controller at 3x, WHEN a game is successfully created or loaded, THEN it is Paused with `player`, `acc = 0`, `alpha = 0`, speed 3x, and no scheduled tick runs until resumed. | A |
| 7b | GIVEN a fresh session, WHEN its controller initializes, THEN it uses its starting-speed setting (default 1x); creating or loading a game keeps that speed and starts Paused with `player`, `acc = 0` and `alpha = 0`. | A |
| 8 | GIVEN a running game, WHEN `time_pause_toggle` is pressed, THEN `player` is added and no tick runs from the next frame; pressed again, THEN it is removed and the game resumes at the same speed; GIVEN a paused game, WHEN `time_speed_2` is pressed, THEN both `player` and `alert` are removed, every other reason is unchanged and the speed is 2x. | A |
| 9 | GIVEN the reasons `menu` and `player` both active, WHEN the menu closes, THEN the game stays paused; GIVEN a forwarding pause menu with `menu` active and `time_speed_3` pressed under the proposed Rule 4 contract, THEN the speed is 3x and the game stays paused until the menu closes. The forwarding portion tests the proposed synthetic routing adapter and remains provisional N pending Camera & Input adoption. | A (pause reasons); N (forwarding) |
| 10 | GIVEN `pause_on_focus_loss` on, WHEN the window loses focus and regains it, THEN `focus` is added and removed and the game resumes if no other reason is active; GIVEN the setting off, THEN no reason is added. | A |
| 11 | GIVEN identical initial seed/state, an identical recorded command list with fixed tick stamps, a recorded random schedule seed and recorded tick checkpoints, WHEN one run uses 1x and the other uses the generated speed/pause schedule, THEN full state hashes match at every checkpoint after the same number of ticks; commands are not stamped from wall time. Retain the fixture and schedule for replay. | A |
| 12 | GIVEN a frame that runs 3 ticks, WHEN it ends, THEN `clear_events` was called once at its start and the events list holds the events of all 3 ticks in tick order; GIVEN a paused frame, THEN the list is empty. | A |
| 13 | GIVEN a frame scheduled to run multiple ticks (at most `MAX_TICKS_PER_FRAME`), WHEN a pause request arrives between its first and second tick, THEN the current frame completes its scheduled ticks; step 1 of the next frame adds `player`, and no scheduled tick runs in that or later frames until resumed. | A |
| 14 | GIVEN a time key pressed while a text field has the focus, WHEN the frame runs, THEN the speed and the pause reasons do not change. | A |
| 15 | GIVEN separate core-only fixtures with event-producing ticks and an explicitly cleared events buffer, WHEN the automated test driver uses `step(1)` or `step(3)` as notation for respectively 1 or 3 calls to the existing single-tick core entry point outside the frame sequence, THEN respectively 1 or 3 ticks run, the tick counter advances by that count and the buffer contains all those tick events in tick order. This test invokes no Time Controls action or frame sequence. | A |
| 16 | GIVEN a real-clock playtest, WHEN pausing between ticks of a multi-tick frame and testing a hitch/window switch, THEN a retained frame/tick trace or short video demonstrates AC 13's boundary policy and no deferred backlog burst in the frame after the hitch; a retained screenshot demonstrates the HUD state. Evidence belongs in `production/qa/evidence/` when these tests are executed, not in this doc-fix. | R |
| 17 | GIVEN each independent reason set {alert}, {player, alert}, {menu, alert}, WHEN each speed action is dispatched, THEN respectively the resulting sets are {}, {}, {menu}, with the requested speed; WHEN pause-toggle is dispatched instead from each original set, THEN respectively the resulting sets are {}, {}, {menu, player, alert}, with speed unchanged. A second toggle from {menu, player, alert} yields {menu, alert}. Repeat with focus in place of menu. | A |
| 18 | GIVEN separate Running and No game fixtures, WHEN a load is refused, THEN Running retains its game's hash/tick and accumulator, adds `player` and returns to Paused without ticking; No game stays No game and runs no tick. Repeat for refused new-game creation and for an already paused game, preserving existing reasons and adding `player`. | A |
| 19 | GIVEN the proposed Rule 4 routing contract, WHEN a speed key is pressed in (a) a forwarding pause menu, (b) a non-forwarding modal, (c) a modal with a text field, or (d) a focused text field even in a forwarding menu, THEN (a) dispatches exactly one time action and preserves `menu`; (b), (c), (d) dispatch none and leave speed/reasons unchanged. In context `game` without a modal or text field, the key dispatches exactly once. Proposed routing portions test the synthetic routing adapter and remain provisional N pending Camera & Input adoption; text-field priority is already adopted. | N (proposed routing); A (text-field priority) |

| 20 | GIVEN separate fake-clock fixtures with `acc = 0`, speed 1 and reasons {focus} at the end of the previous frame (step 1 sets `paused_since_last_frame = true` because the game is paused on entry), WHEN a frame of 1,000,000 µs removes `focus` in step 1, THEN no tick runs and `acc` stays 0, including after a long process suspension; repeat with reasons {player} removed by `time_speed_1` with the same result. | A |
| 21 | GIVEN a fake-clock fixture running at the end of the previous frame with `acc = 0`, speed 1, WHEN step 1 of a 1,000,000-µs frame adds `player`, THEN no tick runs and `acc` stays 0. | A |
| 22 | GIVEN each resumed fixture from AC 20 and AC 24-26, now an existing game running at the end of the preceding frame (`paused_since_last_frame = false`), with `acc = 0`, `alpha = 0`, no pause reasons, speed 1x and cap 8, with no reason added or removed in step 1, WHEN the immediately following frame has fake-clock `dt_us = 100,000` and remains running, THEN it adds 1,000,000 micro-ticks normally, runs exactly one tick and leaves `acc = 0`. | A |

| 23 | GIVEN an existing game with no pause reasons, WHEN the pause menu and another modal each acquire one token, THEN `menu` is active with two tokens; closing either panel releases only its token, leaves one token and keeps the game paused with no ticks and an empty frame events list; closing the remaining panel releases the last token and removes `menu`, resuming only if no other reason is active and discarding the resume frame's elapsed time under Rule 5. | A |

| 24 | GIVEN the previous frame ended Running at 1x with `acc = 0`, `paused_since_last_frame = false`, no pause reasons and no menu tokens, WHEN focus is lost and regained (focus-loss pausing enabled), adding and removing `focus`, both handled in step 1 of one frame with `dt_us = 1,000,000`, THEN the pause reason addition latches `paused_since_last_frame = true` even though the game ends step 1 running, no tick runs and `acc` stays 0; the flag resets to false at frame end. The next normal frame adds its elapsed time normally (AC 22). | A |
| 25 | GIVEN the previous frame ended Running at 1x with `acc = 0`, `paused_since_last_frame = false`, no pause reasons and no menu tokens, WHEN two pause toggles occur in one input batch, adding and removing `player`, both handled in step 1 of one frame with `dt_us = 1,000,000`, THEN the pause reason addition latches `paused_since_last_frame = true` even though the game ends step 1 running, no tick runs and `acc` stays 0; the flag resets to false at frame end. The next normal frame adds its elapsed time normally (AC 22). | A |
| 26 | GIVEN the previous frame ended Running at 1x with `acc = 0`, `paused_since_last_frame = false`, no pause reasons and no menu tokens, WHEN a menu opens and closes, acquiring and releasing its only token and adding and removing `menu`, both handled in step 1 of one frame with `dt_us = 1,000,000`, THEN the pause reason addition latches `paused_since_last_frame = true` even though the game ends step 1 running, no tick runs and `acc` stays 0; the flag resets to false at frame end. The next normal frame adds its elapsed time normally (AC 22). | A |

Coverage: 1, 2, 5, 6 cover the accumulator, cap and drop; 3, 4 cover pause and queued commands; 7a, 7b cover session and game initialization; 8, 9, 10, 17 cover pause reasons and speed actions; 11 covers reproducible speed independence; 12 covers frame events; 15 covers the direct core test driver outside the frame sequence; 13 covers frame-boundary timing; 14 and the adopted portions of 19 cover text fields; the forwarding portion of 9 and proposed routing portions of 19 are provisional N tests of the proposed synthetic routing adapter pending Camera & Input adoption; 16 covers observed timing, hitch behavior and HUD evidence; 18 covers refused load/new-game transitions; 23 covers reference-counted menu tokens; 20-22 and 24-26 cover elapsed-time attribution across pause/resume, same-frame focus/toggle/menu transitions and normal accumulation on each next running frame (Core Rule 5).

## Open Questions

- **Keeping the speed between sessions (Owner: Menus & Settings).** A fresh session uses its starting-speed setting, default 1x. Whether to populate it from the last session and whether to change its default remain for Menus & Settings; neither changes speed preservation on create/load within a session.
- **Input routing (Owner: Camera & Input).** Adopt or revise the PROPOSED CONTRACT in Rule 4: context `game`, explicit modal forwarding by the pause menu, no forwarding by a modal with a text field, and text-field priority. Register the time actions; the illustrative `time_pause` name does not establish a conflicting binding.
- **Alerts.** The reason `alert` is reserved for later systems (Combat, rival attacks); which events pause the game, and whether it is a setting, is decided there.
- **Co-op.** In a shared game the speed and the pause must agree for all players, so they would have to become commands in the command queue and be hashed or synchronised (Co-op Networking, Full Vision). Milestone 1 is a local setting.
- **Time budget per frame.** The cap is a count of ticks (8). A time budget (stop running ticks when the frame has taken more than a given number of milliseconds) may protect the frame rate better on slow machines; decide after profiling (Simulation Core AC 21).
- **Game clock and calendar.** How game time is shown (days, seasons, the era timeline) is for the HUD and for later systems; this system only provides ticks.
- **Faster speeds and slow motion.** No 4x and no slow motion in Milestone 1; any new speed needs a performance check and a calm-pace review.
- **Simulation Core wording.** Its States table calls "Running" the state in which Time Controls steps ticks; the core has no run flag. Align the wording at its next revision (Owner: Simulation Core).
- **Systems index and registry.** The registry should list this document as referencing `tick_hz`; the Camera & Input document should list the time actions among the actions it holds and update its stale statement that Time Controls has no GDD (Owners: the next index and registry edit).
