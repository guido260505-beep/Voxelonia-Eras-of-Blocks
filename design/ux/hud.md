# HUD Design

> **Status**: Draft, revised after /ux-review 2026-12-02 (derived from the approved HUD & Era Panel GDD; owner review pending)
> **Author**: Claude (ux-designer role)
> **Last Updated**: 2026-12-02
> **Platform Targets**: PC (Windows), keyboard and mouse, 1920x1080 reference, 1280x720 minimum
> **Template**: HUD Design

> **Source of truth**: `design/gdd/hud-era-panel.md` owns every rule, number and message sentence. This file is the layout and interaction view of it and must not contradict it; where they differ, the GDD wins and this file is corrected. Accessibility commitments: `design/accessibility-requirements.md` (tier Standard). Patterns: `design/ux/interaction-patterns.md`.

---

## HUD Philosophy

The HUD is a thin cartographer's-archive layer (dark parchment, aged leather, burnished brass, ink) over a calm diorama. The world is the hero: anything the world can show (a stack at the store, a load on a back, smoke over a camp) stays in the world; **numbers and commands** live in the HUD. The game is slow and pausable, so the HUD is read between actions: clear numbers, short sentences, no alarms, no flashing. It reads the game and gives orders only through the commands of the systems that own them; it keeps no game state (GDD Core Rule 1).

Rules of thumb: always-visible parts are small (top bar, message line); everything else opens on demand and closes when empty; the centre of the screen is never covered; nothing depends on colour alone.

---

## Information Architecture

### Full Information Inventory

| Information | Source system | Shown in |
|---|---|---|
| Stock and capacity per resource, full mark | Resources & Goods, Storage & Stockpiles | Top bar counters |
| Population / housing | Housing & Population Growth | Top bar |
| Game clock (mm:ss from tick) | Simulation Core | Top bar |
| Pause state, speed, pause reason | Time Controls | Top bar time controls |
| Era name and short progress | Era Progression | Top bar, opens era panel |
| Era requirements, missing items, Advance | Era Progression | Era panel |
| Idle villager count | Villager Jobs | Top bar idle button |
| Selection details: job, load, activity, building state, workers | Selection & Commands, Villager Jobs, Gathering & Carrying, Construction, Workplaces | Selection panel |
| Buildings unlocked, cost, footprint, what it gives, shortfall | Content Database, Construction, Resources | Build menu |
| What happened or why something was refused | Frame events, pre-check answers, Save/Load calls | Message line |
| Key reminders | Input map | Help panel |
| Autosave in progress, saved, load result | Save/Load | Message line and a small indicator |
| Input map screen (actions, bindings, conflicts) | Camera & Input, Menus & Settings | Not in the HUD: a Menus & Settings screen (Vertical Slice) |
| Save and load screens, overwrite and delete dialogs | Save/Load, Menus & Settings | Not in the HUD: Menus & Settings screens; only F5 and F9 and the message line live here |
| Selection and danger rings, placement ghost mark | Selection & Danger Overlays | Not in the HUD: drawn in the world; the HUD supplies only reason text |
| Minimap | Minimap (Vertical Slice) | Not in M1; a corner is reserved in the layout when it is designed |
| Terrain, biome and altitude modifiers of a selected unit's tile or a hovered tile (each modifier with its source and percentage) | Terrain, Biomes & Modifiers | On demand: tooltip (Tooltip pattern). Deferred past M1 by the HUD GDD (Open Questions); trigger and text format to be decided with Terrain, Biomes & Modifiers |
| Systems with UI Requirements but no player readout (Simulation Core, Pathfinding, Voxel Rendering, World, Content Database) | Various | No HUD element; their UI notes are accessibility or input rules already covered |

### Categorization

| Category | Items | Rule |
|---|---|---|
| Always on, glanceable | Counters, population, clock, time controls, era, idle count, message line | Never hidden |
| On demand | Era panel, selection panel, build menu, help | Open by button, key or selection; close when empty or closed |
| Transient | Messages, tooltips, autosave indicator | Fade in and out in 200 ms; real-time timers |
| Not in the HUD | Stacks, loads, working smoke, rings, placement ghost | World or overlays (Selection & Danger Overlays) |

---

## Layout Zones

Reference 1920x1080 at 100 % scale; all sizes scale with the interface scale (100 / 125 / 150 %).

```
+----------------------------------------------------------------------------+
| TOP BAR: [Wood 42/150][Stone..][Food..] [Villagers 6/8] [12:30] [|| 1x 2x 3x] [Idle 2] [Stone Age 3 of 5] |
| MESSAGE LINE (up to 3 lines, newest at the bottom)                          |
|                                                              +-------------+|
|                                                              | ERA PANEL   ||
|                    WORLD (centre kept clear)                 | (right, on  ||
|                                                              |  demand)    ||
| +-------------+                                              +-------------+|
| | BUILD MENU  |                                                             |
| | (left, on   |   +-------------------------------------------+             |
| |  demand)    |   | SELECTION PANEL (bottom centre, when       |  [?] help  |
| +-------------+   | something is selected)                     |             |
+----------------------------------------------------------------------------+
```

| Zone | Position | Content | Visibility |
|---|---|---|---|
| Top bar | Full width, top | Counters, population, clock, time controls, idle button, era button | Always |
| Message line | Under the top bar, left of centre | Up to 3 messages | Always (empty when quiet) |
| Era panel | Right edge, at most one third of the width | Requirements and Advance | Toggle `hud_toggle_era` or the era button |
| Build menu | Left edge, at most one third of the width | Unlocked buildings | Toggle `hud_toggle_build` or a button |
| Selection panel | Bottom, over the lower part only | What the selection does | While the selection is not empty |
| Help panel | Corner, small | Key reminders from the input map | Toggle `hud_toggle_help` |
| Autosave indicator | Top right, under the top bar, small (provisional) | A brief "saving" mark while an autosave is written | Shown only while Save/Load's autosave-in-progress call is active |

Screen economy: each on-demand panel takes at most one third of the screen width; the centre of the screen is never covered (GDD Core Rule 14). Below 1280 px width the panels stack instead of shrinking text (Core Rule 13).

Safe zones: none are needed on PC (windowed or full screen); a margin of 8 px at 100 % scale keeps the bars off the window edge.

Exact placement (left or right of each panel) is a layout choice for the owner to confirm; see Open Questions.

---

## HUD Element Specifications

| Element | Content and behaviour | Input | Rules from the GDD |
|---|---|---|---|
| Resource counter | Icon, name, `stock / capacity`, fill bar; full mark (a shape) when `stock > 0 and stock >= capacity` | Hover shows a tooltip with the full name; values above 9,999 are shortened with K and M, the exact value in the tooltip (GDD Edge Cases) | Core Rule 4, Formulas |
| Population | `Villagers population / housing` | None | Rule 4 |
| Clock | `mm:ss` from `tick / 10` | None | Formulas |
| Time controls | Pause, 1x, 2x, 3x; active one marked; non-player pause reason as one word (`menu` > `focus` > `alert`) | Click, or `time_pause_toggle`, `time_speed_1..3` | Rule 4(d) |
| Idle button | `Idle N`; hidden or disabled at 0 | Click or `select_idle`: selects the next idle villager and focuses the camera | Rule 8 |
| Era button and panel | Era name and "x of y met"; panel lists requirements with a tick-shaped met mark plus the word "met", a percent bar, the Advance button (enabled only when all met; otherwise the missing list) | Click, `hud_toggle_era`, Esc closes it only while the HUD context has focus (otherwise Esc follows the world precedence: box, placement, selection, pause menu) | Rule 5 |
| Selection panel | One villager, several units, one building (site, built, workplace) or an inspected entity; Unassign button only where a command exists | Click; Tab inside HUD context | Rule 6 |
| Build menu | Unlocked buildings with cost, footprint, gives; unaffordable entries greyed, disabled, with "N short"; choosing starts placement mode | Click, Enter on focus, `hud_toggle_build` | Rule 7 |
| Message line | At most 3, 4 s info and 6 s warning, folded repeats `x2`, 2 lines max, truncation at 90 characters with a tooltip; warning has a triangle | None (never takes input or moves the camera) | Rule 9, 11 |
| Key reminders | Reads the input map, so rebinding shows | `hud_toggle_help` | Rule 10 |
| Autosave indicator | Small icon plus the word "Saving" (shape and text, not colour); zone: top right under the top bar (provisional); priority CAN HIDE; non-interactive, never takes input or focus; shown while Save/Load's autosave-in-progress call is active, then the message "Autosaved" | None | Rule 9 (Save/Load calls) |

All sentences are in the GDD message catalog (Rule 11); an event or refusal with no catalog row is a test failure.

---

## HUD States by Gameplay Context

| Context | Top bar | Message line | Panels | Notes |
|---|---|---|---|---|
| Normal play | On | On | As opened | `world` input context |
| Paused (player) | On, pause marked | On (timers keep counting in real time) | All work | HUD stays fully usable while paused |
| Paused (menu, focus, alert) | On, reason word shown | On | As opened | Reason priority `menu` > `focus` > `alert` |
| Placement mode | On | Normal behaviour: a refusal sentence only when a placement is refused | Build menu may stay open | The ghost, its mark and its live reason line next to the cursor are drawn by Selection & Danger Overlays using text the HUD supplies; R rotates, Esc cancels; a right drag pans without leaving the mode |
| HUD focused (`F6`) | On, keyboard focus ring | On | Tab moves top bar, selection panel, open panels | `HUD` input context active |
| Modal (pause menu, dialog) | Dimmed; the time controls work only if the modal forwards time actions (the pause menu does, a modal with a text field does not; Time Controls Core Rule 4) | Hidden or dimmed | Panels stay as they were but take no world input | Modal takes all input (Camera & Input Rule 13) |
| Combat, dialogue and cutscenes | Not in Milestone 1 | | | Add rows when Combat (Vertical Slice) and Tutorial are designed; alert-driven pause already exists |
| Era 'no further requirements' | Era button shows the name | "You enter..." message once | Era panel shows "Milestone 1 complete", no Advance button | M1 end state |

---

## Information Hierarchy

| Element | Tier |
|---|---|
| Resource counters, population, pause state and speed controls | MUST KEEP |
| Clock, era button, idle button, message line (warnings) | SHOULD KEEP |
| Era panel, selection panel, build menu, informational messages, autosave indicator | CAN HIDE (on demand or fading) |
| Key reminders (help panel), tooltips | CAN HIDE (only when asked) |
| Debug or developer readouts, rival information (Combat and later) | ALWAYS HIDE in M1 |

If space runs out at 150 % scale on a narrow screen, CAN HIDE elements yield first and then SHOULD KEEP; MUST KEEP never shrinks below 16 px at 1080p equivalent.

---

## Visual Budget

- Maximum simultaneous elements: the top bar (about 8 groups), the message line (3 messages), at most 2 on-demand panels, 1 tooltip and 1 autosave indicator.
- At most one top bar and one message strip permanently on screen; at most two on-demand panels open at once without a deliberate player choice (era panel and selection panel, or build menu and selection panel).
- Panels never take more than one third of the width each; the world centre stays free.
- Text: 16 px at 1080p at 100 %, 20 and 24 px at 125 and 150 %; contrast 4.5:1; hit target at least 32 px at 100 %.
- Motion: only 150 to 250 ms fades; no flashing, no looping animation.
- Draw cost: part of the 1 ms HUD share in the performance envelope (ADR-0017, provisional).

---

## Feedback & Notification Systems

| Event | Where | Form | Duration |
|---|---|---|---|
| Order accepted | World marker (overlays) | Marker on target | `ORDER_MARKER_S` = 1.5 s; not in the message line |
| Order refused | Cursor marker plus message line | Marker with shape backup; sentence with the reason | 1 s marker, 6 s message |
| Storage full | Counter full mark plus message | Shape mark and warning sentence | Message 6 s, folded |
| No housing or food for a birth | Message | Warning sentence | 6 s |
| Villager born, building completed, era advanced | Message | Information sentence | 4 s |
| Save and load results | Message from a direct Save/Load call | Information or warning sentence; brief autosave indicator | 4 or 6 s |

Queue behaviour: all sources (frame events, command refusals, Save/Load calls) go into the same message line; at most 3 show, the oldest informational one leaves first and warnings are kept longer; repeats fold by key only while visible (GDD Core Rule 9). Messages from different sources never replace each other except by this rule.

No audio is required for any feedback (Audio is an Alpha system); when sounds are added, each alert keeps its visual form.

---

## Platform Adaptation

PC keyboard and mouse only for the Milestone 1 target. Layout holds at 1280x720 and above; panels stack below 1280 px. No safe-area margins are needed on PC windowed or full screen. Gamepad and touch are not targeted; if added later, the HUD focus model (`F6`, Tab, Enter, Esc) is the base for gamepad navigation.

---

## Accessibility

Meets the Standard tier (`design/accessibility-requirements.md`):

- Interface scale 100 / 125 / 150 %; every panel must be checked at 150 %.
- 16 px text floor, 4.5:1 contrast, nothing by colour alone (full mark, met mark, warning triangle, refusal shapes).
- Every control reachable and usable from the keyboard: `F6` enters the HUD, Tab and Shift+Tab move, Enter activates, Esc closes and returns to the world.
- Actionable messages (warnings and refusals) stay `WARN_SECONDS` = 6 s, above the 5 s floor of the accessibility file; purely informational notices stay `INFO_SECONDS` = 4 s and are never the only way to learn something actionable (the `villager idle` reasons are informational but the villager itself shows the Idle state in the selection panel). A repeat folds rather than flashing; a log to reopen recent messages is not in the HUD GDD (see Open Questions).
- Control names must be meaningful so a later screen reader (AccessKit) can read them.

---

## Tuning Knobs

From the GDD: `MESSAGES_VISIBLE` (3, range 1 to 5), `INFO_SECONDS` 4 and `WARN_SECONDS` 6 (range 2 to 10), `FADE_MS` 200 (150 to 250), `interface_scale` 100 / 125 / 150, `MIN_TEXT_PX` 16, `MIN_CONTRAST` 4.5, panel width limit one third of the screen (safe range 20 % to 40 %). Panel placement (left or right) is a layout setting, not a rule.

---

## Acceptance Criteria

1. At 1920x1080 and 100 % scale, the top bar, message line and any open panels never cover the centre of the screen, and each panel is at most one third of the width.
2. At 125 % and 150 % scale, every panel in every state has no clipped, overlapping or unreachable control; data text is at least 20 and 24 px.
3. With the mouse unplugged, a tester can pause, change speed, open the era panel, press Advance, open the build menu and start placement, select the idle villager, and use Unassign, using only the keyboard.
4. In a colourblind simulation of a screenshot, the full mark, the met mark, the warning triangle and the disabled build entries are all still distinguishable without colour.
5. A storage-full event shows the sentence once as a warning with a triangle; a repeat while visible shows `x2` and refreshes its life; a repeat after it faded creates a new message.
6. The HUD works while the game is paused and shows the paused state and reason.
7. Nothing in the HUD flashes or moves faster than a 150 to 250 ms fade.
8. A screenshot of each state in the states table is retained in `production/qa/evidence/` before the HUD stories close.

---

## Open Questions

| Question | Owner | Resolution |
|---|---|---|
| Which side for the era panel and the build menu? The HUD GDD suggests both opening on the right; this spec shows right and left | Owner | Open; owner decides |
| Is the idle button a separate control or part of the top bar group? | Owner | Shown in the top bar; confirm in review |
| An alert log to reopen recent messages (accessibility reading-time rule) | Claude with the GDD | Not in the HUD GDD; propose a small log or the Help panel |
| Tooltip behaviour with keyboard focus and at 150 % | Claude | Define in the pattern library |
| Autosave indicator final shape and position (provisional: top right) | Claude | Define with Save/Load notes |
| Default keys of `hud_toggle_era`, `hud_toggle_build`, `hud_toggle_help` (must not clash with Camera & Input, Selection & Commands, Time Controls, Save/Load) | Claude | Delegated to this spec by the HUD GDD; decide at the HUD key audit |
| Icon mapping by entity id (Content Database holds no icon field) | Claude | Delegated to this spec by the HUD GDD; decide with the art bible |
| Modifier tooltip for terrain, biome and altitude, and cursor changes in placement mode and over valid targets | Claude | Deferred past M1; Selection & Commands UI Requirements and Terrain GDD |
