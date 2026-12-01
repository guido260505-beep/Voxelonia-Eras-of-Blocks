# Time Controls auto decisions

## 2026-12-01 — tc-fix-r1

Resolved the 8 blocking and 4 recommended items in the supplied tc-review-r1 review against the allowed Simulation Core, Camera & Input, Voxel Rendering & Models and registry sources. Approved siblings and the registry were not edited.

1. Rule 4 defines the action transitions once. Speed actions remove both `player` and `alert`, leaving every other reason unchanged. Pause-toggle adds `player` when running, removes both `player` and `alert` when those are the only active reasons, and otherwise toggles only `player`. AC 17 covers each speed action and pause-toggle from {alert}, {player, alert}, {menu, alert}, and equivalent focus cases. The reserved `load` reason is not activated.
2. Refused load and refused new-game creation retain the previous game and accumulator, add `player` to the existing reasons and return to Paused; with no previous game they stay No game. This follows Simulation Core States and Transitions, Edge Cases and AC 16, 17, 25, 40. AC 18 covers these paths.
3. Development step requests are queued and executed in frame step 5, after `clear_events` and before publication. Their events survive for consumers; only paused frames without step requests have the zero-tick/empty-events invariant. AC 15 covers both the input action and `step(3)` using event-producing ticks. Requests that are not eligible at execution are discarded.
4. Pause takes effect at the next frame boundary. The current scheduled batch may complete up to the cap; later frames run no scheduled tick until resumed. AC 13 places the request between ticks; development steps remain an explicit exception.
5. Hitch protection promises no deferred backlog burst. The hitch frame may run up to the cap and drawing may advance up to `ticks_run + 1` ticks, consistent with rendering Edge Cases and AC 18. AC 5 checks the next frame explicitly; AC 16 requires temporal evidence rather than a screenshot alone.
6. Numeric fixtures specify zero accumulator/alpha, no pause reasons, cap 8 and speed. Scratch Node assertions verify AC 1, 2, 5 and 6 arithmetic, including the post-hitch remainder 515,010.
7. Fresh sessions use the starting-speed setting, default 1x; existing controllers preserve speed on successful create/load. AC 7 became 7a and 7b; Coverage was updated. Whether to remember speed between sessions remains owned by Menus & Settings.
8. Context `game` and explicit modal forwarding are a PROPOSED CONTRACT pending Camera & Input adoption. The pause menu forwards; a modal with a text field does not; text-field priority always wins. AC 19 covers forwarding, non-forwarding, text-field and unobstructed game contexts. The approved input sibling is not changed or claimed to implement this proposal.
9. HUD & Era Panel, Menus & Settings and Save/Load interfaces are proposed contracts pending owner adoption. Corrected the Simulation Core cap locator to Tuning Knobs. Supported cap tuning is 4 to 30, default 8; tests may use other values.
10. Retained registry/index follow-up for `tick_hz` and input registration. The illustrative `time_pause` name is not treated as an established conflicting binding. AC 11 requires recorded initial state/seed, tick-stamped commands, schedule seed and checkpoints rather than inventing project fixture values.

Validation: reread the edited document; ran scratch Node arithmetic assertions and acceptance-table checks (20 unique rows). No gdUnit4/game tests, performance profiling, independent reviewer run, screenshots or playtests were executed. Future QA evidence remains a criterion, not a file written by this task. Owner adoption of the proposed interfaces remains outstanding; no missing latency threshold, default override or implementation value was invented.


## 2026-12-01 — tc-fix-r2

- Fixed paused-time attribution with transient `was_running`, lifecycle initialization and a guard requiring running before and after input. Resume-frame elapsed time is discarded.
- Added fake-clock AC 20–22 for focus/speed-key resume, pausing in step 1 and normal accumulation on the following frame; extended Coverage without renumbering existing criteria.
- Added the renderer's derived presentation speed, quoted its Interactions wording exactly and required use of 0 while paused rather than retained SPEED.
- Marked absent HUD & Era Panel, Menus & Settings and Save/Load GDDs beside both sets of interface rows, using the review's Not Started finding; contracts await owner adoption.
- Restricted the fake-clock claim to automated tests; recorded Simulation Core's development-step wording follow-up as an owner question.
- Documentation changes only; no engine tests, playtest or independent review executed.

## 2026-12-01 — tc-fix-r3

- Addressed 2 blocking findings: explicitly established previous-frame running history and unchanged step-1 reasons for steady-running numerical fixtures; preserved the specified tick totals, remainders and hitch numbers. Clarified fresh-game resume-frame elapsed-time discard.
- Removed the development action and all paused-frame stepping exceptions. Rule 9 and AC 15 now cover only the core test driver outside the frame sequence. Removed the obsolete development-step question and updated coverage.
- Addressed 3 recommendations: reference-counted menu/modal tokens with AC 23; provisional N synthetic routing-adapter portions of AC 9 and 19; retained registry and Camera & Input adoption/stale-GDD follow-ups.
- Preserved existing criterion numbers and added AC 23 (24 criteria including 7a/7b). Approved sibling documents were read only. Appended this entry without reading the decision log because it is outside the task's read allowlist.
- Validation performed: searched the revised document for obsolete stepping terminology; checked integer arithmetic in PowerShell for all 3 speed totals/remainders, the sixth-frame result, hitch/follow-up and three-second cap remainder. No runtime gdUnit4, state-hash, event, integration, playtest or independent reviewer execution was performed.

## 2026-12-01 - tc-fix-r4

- Fixed the blocking elapsed-time attribution item with unsaved `paused_since_last_frame`: latch every pause reason addition, including transient reasons; reset at frame end after step 4. Step 1 also latches an already paused game to preserve resume-frame discard. New/load adds `player` and sets the flag true. Updated Rule 5, Formulas, variables and all old-flag fixtures.
- Added AC 24-26 for same-frame focus loss/return, two pause toggles and menu open/close; extended AC 22 to check normal next-frame accumulation and updated Coverage without renumbering.
- Addressed both recommendations: `step(n)` is test-driver notation for n existing single-tick entry-point calls; a batch signature remains a proposal for the core owner. Qualified the walking example with flat unobstructed grass, default speed 27, centre-to-centre travel in 10 ticks, discarded leftover movement, and terrain/slope variation.
- The decision log was appended without reading it, per the read allowlist. No implementation tests or independent review were run.
