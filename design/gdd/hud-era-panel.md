# HUD & Era Panel

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-02
> **Last Verified**: 2026-12-02
> **Implements Pillar**: Pillar 2 (physical logistics: numbers and commands live in the HUD, goods and work live in the world), Pillar 3 (slow progression: the era requirements are always in view), Pillar 5 (a believable diorama: a quiet screen layer that takes little room), Pillar 1 (direct control: the buttons are another way to give the same orders)

## Summary

HUD & Era Panel is the flat layer of numbers and buttons drawn over the world. It shows the faction's goods against their storage capacity, the population against its housing, the game speed and pause buttons, the era and its requirements with the Advance button, the idle villagers, the selection panel (what the selected villagers or building are doing), the build menu, and a short message line that tells the player what happened and why. It reads the game through queries and the events of each frame and gives orders only through the actions and commands of the systems that own them; it never changes the game state and never keeps game state of its own.

> **Quick reference** — Layer: `Presentation` · Priority: `MVP` · Key deps: `Housing & Population Growth, Resources & Goods, Era Progression, Content Database`

## Overview

The art bible sets the tone: a thin screen-space layer in the style of a cartographer's archive (dark parchment, aged leather, burnished brass, ink), flatter than the world and kept small, so the diorama stays the hero. Information the world already shows (a stack at the store, a load on a back, smoke over a working camp) stays in the world; **numbers and commands** live here. The HUD is read between actions at a calm pace, so it favours clear numbers and short sentences over alarms, and it keeps the art bible's accessibility floor: data text at least 16 px at 1080 p, scalable to 125 % and 150 %, contrast of at least 4.5:1, nothing that relies on colour alone, no strong flashing.

This document is the **home of every HUD requirement** that the other design documents left to it. It lists the elements and their data (the **data contract**), the rules for the **message line** (which event becomes which sentence, how repeats are folded), the rules for **who gets the input**, and the **scale and readability** rules. How the elements are built in Godot (Control nodes, themes, fonts) is an ADR; this document states only what the player sees and can do.

## Player Fantasy

A glance tells you how the village is doing: wood and food in the bars, people and roofs counted, the clock and the era at the corner. When something needs you, one quiet line says what and why; when you have nothing to do, the screen stays out of the way. Every button does what the world already lets you do with the mouse, and every number matches what you can see standing at the store.

## Detailed Design

### Core Rules

1. **Read-only over the game.** The HUD reads the state through queries and reads the **events of the frame once per frame, after the ticks have run** (Simulation Core, Core Rule 11: the list is a per-frame buffer; consumers read it once and never clear it). It never writes the state, never calls the simulation's step, and keeps no game state: everything it shows is recomputed from the state, the events and the interface settings. It gives orders **only** by submitting commands through Simulation Core's command path (as defined by Selection & Commands and Era Progression) and by calling the actions of Time Controls and Save/Load; the Advance and Unassign buttons submit `advance_era` and `unassign` through that command path (the HUD is the only player trigger for both: Era Progression, Core Rule 5; Selection & Commands, Core Rule 11), while the pause and speed buttons call exactly the same actions as the time keys; a HUD button never produces a different command than the owning system's own action (Simulation Core, Core Rule 8: one road for every faction).

2. **Update rhythm.** Numbers are read every rendered frame from the state's queries (which change at tick boundaries, at most 10 times a second at 1x and up to 30 at 3x) and **drawn so that they never flicker**: a displayed value changes at most once per rendered frame and only when the underlying value changed. Animated bars follow their value over 150 to 250 ms (the art bible's UI animation), never bouncing. While the game is paused the HUD still works fully (it is real-time like the camera, Camera & Input, Core Rule 9) and shows the paused state.

3. **The elements.** The HUD has these elements, each with its own rules below; the panels other than the top bar open on demand (the art bible: thin bars and panels that open only when needed): (a) the **top bar**; (b) the **era panel**; (c) the **selection panel**; (d) the **build menu**; (e) the **message line**; (f) the **idle villagers button**; (g) the **time controls** (part of the top bar); (h) the **key reminders**.

4. **The top bar (always visible).** From left to right: (a) one **counter per resource kind** of the Content Database (name, an icon, the faction's stock and its capacity as `stock / capacity`, for example "Wood 42 / 150"; Resources & Goods, Core Rule 2; Storage & Stockpiles, Core Rule 3); when a stock is above 0 and at least its capacity (`stock > 0 and stock ≥ capacity`, covering `stock = capacity`, `capacity = 0` with `stock > 0`, and any over-capacity state where `stock > capacity`; `0 / 0` shows no full mark) the counter shows a **full mark** (a shape, not only a colour) and the event "storage full" produces a message (Rule 9); (b) the **population** `population / housing` (Housing & Population Growth, Core Rule 1), for example "Villagers 6 / 8"; (c) the **game clock**: the game time as `minutes:seconds` of the tick count (`tick / 10` seconds, Simulation Core), for example "12:30"; (d) the **time controls**: pause, 1x, 2x, 3x, with the active state marked and, when paused for a reason other than the player, the reason in one short word ("menu", "focus", "alert"; if multiple non-player reasons are active at once, shown in the priority order `menu` > `focus` > `alert`); the buttons call the actions `time_pause_toggle`, `time_speed_1`, `time_speed_2`, `time_speed_3` (Time Controls, Core Rule 4); (e) the **era** name with a small progress summary ("Stone Age, 3 of 5 met", or the era name alone such as "Bronze Age" when the era has no requirements) that opens the era panel.

5. **The era panel.** A panel opened from the top bar (and by a key from the input map, `hud_toggle_era`, an action owned here) that shows: the **current era name**; the **next era name** when it exists; **one line per requirement** of the current era (the stocks, the population and each building type: Era Progression, Core Rule 10) as `Name current / needed` with a **met mark** (a tick-shaped symbol and the word "met", not colour alone) and a bar of `percent` (Era Progression, Formulas); and the **Advance** button, which submits `advance_era`. The button is **enabled only when every line is met**; when not, it is disabled and the line below says what is missing ("Missing: 50 wood, 1 Gatherers' Camp") from the typed missing-items list of the pre-check. In an era that cannot be left (the Bronze Age in Milestone 1) the panel shows the current era with the note "No further requirements yet" and **no Advance button**; once in that era in Milestone 1 it also shows "Milestone 1 complete" (Era Progression, Core Rule 7). The panel closes with its close control, or with Esc when focused (`HUD` input context active, Rule 12; otherwise Esc follows the world-context precedence), and never blocks the world.

6. **The selection panel.** Shown when the selection is not empty (Selection & Commands, Core Rule 2), over the bottom of the screen: (a) **one villager**: its name or number, its job in words built from its job record and target ("Gathering wood at fir 12", "Carrying 5 wood to the Chief's Hut", "Building a Hut", "Working at the Gatherers' Camp", "Idle"), its **load** (kind and amount), and its **activity label** (`walking`, `carrying`, `working`, or `idle`, Villager Jobs, Core Rule 8); (b) **several own units**: the total count, counts grouped by **job** (words built from the job kind and its target, for example "3 gathering wood, 1 building, 1 idle"), the **activity label** counts (`walking`, `carrying`, `working`, `idle`, Villager Jobs, Core Rule 8) shown separately, and a small list; (c) **one own building**: its name, for a **site** the progress bar and the number of builders (`progress / build_ticks`, Construction), for a **built** building the housing it offers, the capacity it adds if it is a store, and for a **workplace** `workers / max_workers`, the radius ring request, the list of workers with a short state ("gathering wood", "carrying", "waiting: no resources in range") (Workplaces & Assigned Workers), and an **Unassign** button for its workers (disabled when `workers` is empty; Selection & Commands, Core Rule 11 and UI Requirements); (d) **one inspected entity** (a resource node, a rival's unit or building): its name and, for a node, the units left; no orders are offered. Buttons in the panel are only those with a command: "Unassign" for a selection of assigned villagers or a selected workplace with assigned workers; it submits the `unassign` command through Simulation Core's command path (the HUD is the only trigger for `unassign`, Selection & Commands, Core Rule 11; Rule 1).

7. **The build menu.** A panel opened from a button or the key `hud_toggle_build` (an action owned here) that lists the buildings **unlocked in the faction's current era or an earlier one** (the Content Database one-way unlock query read with the faction's era, Construction, Core Rule 4(b)): the name, the cost per resource, the footprint, and (from the Content Database and Storage & Stockpiles) what it gives ("Houses 3", "+100 of each stored", "4 workers, radius 10"). An entry the faction **cannot afford** is greyed, **disabled** (cannot start placement mode, matching the prototype `src/ui/Hud.tsx`), **and** shows what is missing ("10 stone short", from the shortfall of `can_afford`, Resources & Goods, Core Rule 7); a building that the player cannot build (the Chief's Hut) is not listed. Choosing an affordable entry starts **placement mode** (Selection & Commands, Core Rule 15); the placement ghost, its validity mark and its reason line are drawn by Selection & Danger Overlays, and the HUD supplies the reason text (the adopted `can_place(f, building_type, tile, rotation)` pre-check's reason, Construction, Core Rules 4–5).

8. **The idle villagers button.** The top bar shows the **number of idle own villagers** (`idle_count`, Villager Jobs, Core Rule 7), for example "Idle 2"; clicking it, or the action `select_idle`, selects the next idle villager and focuses the camera on it (Selection & Commands, Core Rule 7). With 0 idle villagers the button is hidden or disabled.

9. **The message line.** A strip below the top bar shows **short messages** that tell the player what just happened or what is missing, built from the events of the frame, from the pre-check answers of commands, and from **Save/Load notification calls** (which reach the HUD through a direct notification call of Save/Load, not through Simulation Core's per-frame events buffer; Save/Load also drives a brief autosave-in-progress indicator while an autosave is written, Save/Load Visual/Audio Requirements) (Rule 11). Rules: (a) at most **3 messages are visible**, newest at the bottom, each fading in and out over 200 ms; (b) a message stays **4 seconds** (informational) or **6 seconds** (a warning or a refusal; for world order refusals this runs alongside Selection & Commands' `REFUSAL_MARKER_S = 1.0 s` cursor marker, drawn by Selection & Danger Overlays, so the reason remains readable after the marker fades), real time, counted while the game is paused too; (c) a repeat of a message with the same **key** (the kind of event and its subject, for example "birth skipped: no housing") is **folded** into the existing one **only while that message is still visible** (it refreshes its remaining life to `INFO_SECONDS` or `WARN_SECONDS` from the latest arrival and increments its count "×2", "×3"); once a message has faded out, a repeat creates a **new** message; (d) when more than 3 would show, the oldest informational message leaves first and a warning is kept longer; (e) messages are plain sentences in the interface language with the reason, wrapping up to **2 lines**; a dynamic payload (such as a long load refusal or a multi-item missing list) is truncated with an ellipsis (`…`) at **90 characters**, with the full text available in a tooltip; (f) a warning is marked by a **shape** (a small triangle) as well as its colour; (g) messages never move the world camera and never take the input.

10. **The key reminders.** A discreet line or panel (toggled with `hud_toggle_help`, an action owned here) lists the main keys: the camera keys, Space and 1, 2, 3 for time, Tab, Shift+Tab, `.` and Ctrl+A for selection, Enter for order at centre, R and Esc for placement, F5 and F9 for save and load, F6 for HUD keyboard focus (`hud_focus`), and the HUD panel keys; it reads them from the input map so a rebinding shows (Camera & Input, Core Rule 11).

11. **The message catalog.** The HUD turns these HUD-visible sources into messages (the wording is a default: Menus & Settings may localise it later; each row gives the source, the sentence and the kind: **I** informational, **W** warning or refusal):

    | Source | Sentence (default) | Kind |
    |---|---|---|
    | Command rejected, "not walkable" / "blocked" / "unreachable" / "target gone" / "not owner" | "Cannot go there: not walkable", "…: blocked", "…: no way there", "That is gone", "Not yours" | W |
    | Command rejected, "invalid command" (Construction, Era Progression) | "Invalid order" | W |
    | Right-click refusal (without a command), "nothing to do there" (rival entity, Selection & Commands, Core Rule 8 item 4) / "blocked" (own non-workplace building, Selection & Commands, Core Rule 8 item 5) | "Nothing to do there", "Cannot go there: blocked" | W |
    | Command rejected, "not enough [good]" with the shortfall | "Not enough wood: 30 short" | W |
    | Command rejected, the reasons of `can_place` (Construction, Core Rule 4) | "Cannot build here: the ground is too steep" (the reason text) | W |
    | Command rejected, "it would block the Chief's Hut" (Construction 4(h)); same text supplied to the placement cursor line | "Cannot build here: it would block the Chief's Hut" | W |
    | `assign` "no free place"; "workers skipped" | "No free place in the camp", "2 villagers did not fit" | W |
    | `advance_era` "requirements not met" / "cannot be left yet" / "no next era" | "Missing: 50 wood, 1 Gatherers' Camp", "Nothing further to reach yet", "No further era" | W |
    | "villager idle" with a HUD-visible reason (Villager Jobs, Core Rule 5) | "A villager is idle: its target is gone" (`target gone`), "A villager is idle: no way there" (`unreachable`), "A villager is idle: the way is blocked" (`blocked`), "A villager is idle: no room or no way to a store" (`no store`); more specific wording is used only if an event payload explicitly names the cause (Villager Jobs carries only the villager id and reason) | I |
    | "storage full" (faction, kind) | "Wood storage is full: build a Stockpile" | W |
    | "birth skipped" with a reason | "No housing: build a Hut", "Not enough food for a new villager", "No room beside the Chief's Hut" | W |
    | "villager born" | "A villager was born" | I |
    | "building completed" | "A Hut was built" | I |
    | "era advanced" | "You enter the Bronze Age" | I |
    | Save/Load notification (via Save/Load's notification call, not the frame events buffer): saved, autosaved, content changed on load, refused load with reason, failed save with reason | "Game saved", "Autosaved", "Content changed since this save", "Could not load: [reason]", "Could not save: [reason]" | I / W |

    **HUD-silent events** (produce no message and are **not** a catalog gap): `command applied` (Simulation Core, Core Rule 11), `entity created` (Simulation Core, Core Rule 11; Construction, Core Rule 5), `entity removed` (Simulation Core, Core Rule 11), `goods deposited` (Resources & Goods, Core Rule 11), `goods spent` (Resources & Goods, Core Rule 11), `node depleted` (Resources & Goods, Core Rule 11), `arrived` (Pathfinding & Movement, Core Rules 7, 10 and 11), `move stopped` (Pathfinding & Movement, Core Rules 7 and 9; Selection & Commands, Core Rule 12), and `villager idle` with reason `finished` or `stopped` (Villager Jobs, Core Rule 5). Any HUD-visible event or rejection reason (not in this silent list) that has no catalog row is a **test failure** (Edge Cases, Acceptance Criteria AC 5).

    Only events of the **player's faction** are shown (an event carries its faction; a proposed detail of Simulation Core's event payloads, Selection & Commands, Core Rule 14).

12. **Who gets the input.** The HUD takes the input **before** the world (Camera & Input, Core Rule 13): a click or the wheel over a panel or a button is handled by the HUD and never reaches the camera or the picking; a text field (the save name, later) takes keys first. Keyboard use: every panel and button — including the always-visible top bar and the selection panel (with `Unassign`) — can be reached and used **with the keyboard**. The HUD action **`hud_focus`** (default key **`F6`**, owned here and proposed for the input map of Camera & Input; `F6` does not conflict with Save/Load's `F5`/`F9` or any action in Camera & Input or Selection & Commands) moves keyboard focus into the HUD and activates the **`HUD` input context** (proposed extension of Camera & Input, Core Rule 11): focus cycles first through the **top bar** controls, then the **selection panel** (when open), then the **open panels** (era panel, build menu, help). `Tab` and `Shift+Tab` move focus between HUD controls **only while the `HUD` context is active** (the `world` context keeps `select_next` on `Tab` and `select_prev` on `Shift+Tab`, without conflict: one action per key per context). `Enter` activates the focused control; `Esc` closes the focused toggleable panel (if any) and returns focus to the world; pressing `hud_focus` (`F6`) again returns focus to the world without closing open panels. In the `Normal` state (`world` context active, even if a panel is open without keyboard focus), `Esc` follows Selection & Commands' world-context precedence (box → placement → clear selection → pause menu).

13. **Scale and readability.** The interface scale is a setting of 100 %, 125 % or 150 % (Menus & Settings): the base data text is **16 px at 1080 p** (so 20 and 24 px at the larger scales), titles are larger; all **pixel thresholds** in the interface (Selection & Commands: the click radius and drag thresholds) scale with it; a button hit target is at least **32 px** at 100 %; text contrast on its panel is at least **4.5:1**; **nothing relies on colour alone** (a mark, a word or a shape backs every colour); there is **no flashing** and no motion faster than the 150 to 250 ms fades. On screens narrower than 1280 px the panels stack rather than shrink the text.

14. **Screen economy.** The top bar and the message line are always visible and small; the era panel, the selection panel and the build menu take at most **a third of the screen width** each and close when their content is empty or the player closes them; the HUD never covers the centre of the screen.

15. **Same for every faction view.** The HUD shows the **player's faction** only (its goods, villagers, era); a co-op or spectator view that shows another faction is a later design (Open Questions). Rival information that the game chooses to show (a rival's tribe name next to its colour, from the art bible) is for Combat and later systems.

### States and Transitions

| State | Meaning | Enters when | Leaves when |
|---|---|---|---|
| Normal | The top bar, the message line and any open panels (`world` context active) | Always | The player focuses the HUD, or a modal opens |
| HUD focused | Keyboard focus is in the HUD (`HUD` input context active: top bar, then selection panel, then open panels) | The player presses `hud_focus` (`F6`) or opens/focuses a panel | `Esc` (closes any focused toggleable panel and returns to the world), `hud_focus` (`F6`) again, clicking outside the HUD, or a modal opens |
| Modal | A menu or a dialog holds the input (the pause menu, a confirmation) | Menus & Settings opens one | It closes |

The panels (era, selection, build menu, help) are independent: each is open or closed.

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Simulation Core | in | State queries (stocks, population, buildings, the faction's era), the tick count for the clock, the events of the frame | Simulation Core |
| Resources & Goods, Storage & Stockpiles | in | `stock`, `capacity`, `free_space`, the "storage full" event, `can_afford` and its shortfall | Those systems |
| Housing & Population Growth | in | `population`, `housing`, the events "villager born" and "birth skipped" | Housing & Population Growth |
| Era Progression | both | The era, the requirement lines, the missing items; the command `advance_era` (the Advance button) | Era Progression (the data and the command), this document (the panel) |
| Construction | in | `can_place` reasons, the build list (through the Content Database and the era), site progress, "building completed" | Construction |
| Workplaces & Assigned Workers | in | `workers / max_workers`, the worker states, "workers skipped" | Workplaces & Assigned Workers |
| Villager Jobs, Gathering & Carrying | in | The jobs and activities, loads, `idle_count`, "villager idle" with its reason | Villager Jobs |
| Time Controls | both | The speed, the pause reasons (read); the time actions (called by the buttons) | Time Controls |
| Selection & Commands | both | The selection (read); the commands the buttons submit; `select_idle`; placement mode | Selection & Commands |
| Camera & Input | both | The input priority (the HUD first), the input map (the HUD actions are registered here), `focus` | Camera & Input |
| Save/Load | both | Notification calls (saved, autosaved, autosave-in-progress indicator, content-changed warning, refused load, failed save — outside Simulation Core's frame events buffer) and the actions F5 and F9 | Save/Load |
| Content Database | in | Names, costs, footprints, housing, capacities (`store_capacity` is a proposed Content Database field, Storage & Stockpiles) | Content Database |
| Selection & Danger Overlays | peer | The placement ghost and its mark; the rings and markers drawn in the world; the HUD supplies the reason text | Selection & Danger Overlays (*not yet designed: proposed contract*) |
| Menus & Settings | in | The interface scale, the language, the HUD key bindings, the modal state | Menus & Settings (*not yet designed*) |

## Formulas

**Clock:** `seconds = tick // TICK_HZ` (integer), shown as `seconds // 60` and `seconds % 60` with two digits for the seconds ("12:30"); at 1x a game second is a real second.

**Counter text:** `"{name} {stock} / {capacity}"`; **fill percent** for the bar `stock × 100 // capacity` for `capacity ≥ 1`, and 0 when `stock = 0`, 100 when `stock > 0` and `capacity = 0` (Storage & Stockpiles, Formulas); the drawn bar width clamps at `100 %` (`min(100, fill_percent)`) in an over-capacity state where `stock > capacity ≥ 1`. **Full mark:** `full_mark = (stock > 0 and stock ≥ capacity)` (true for `150 / 150`, `5 / 0`, and any over-capacity state `stock > capacity`; false for `0 / 0` and `42 / 150`).

**Requirement line percent:** `min(100, current × 100 // needed)` for a need above 0 (Era Progression, Formulas); the met mark is shown when `current ≥ needed`.

**Message life and folding:** `life = INFO_SECONDS` (`4 s`, I) or `WARN_SECONDS` (`6 s`, W) from the latest arrival, counted in real time (also while paused); a repeat with the same key folds into an existing message **only while that message is still visible** (refreshing its remaining life to `4 s` or `6 s` and incrementing the count `×2`, `×3`, …); once faded out, a repeat creates a new message; at most `MESSAGES_VISIBLE` (`3`) visible; fade `FADE_MS` (`200 ms`).

**Scaled text:** `font_px = 16 × scale / 100` rounded to a whole pixel: 16, 20, 24 at 100, 125, 150 %; hit target `≥ 32 × scale / 100`.

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `MESSAGES_VISIBLE` | int | 3 (1 to 5) | constant (tuning) | Messages on screen at once |
| `INFO_SECONDS`, `WARN_SECONDS` | float | 4 and 6 (2 to 10) | constant (tuning) | How long a message stays visible from its latest arrival |
| `FADE_MS` | int | 200 (150 to 250) | constant (tuning) | Panel and message fade |
| `interface_scale` | int | 100, 125, 150 | setting (Menus & Settings) | Percent scale of text and thresholds (Selection & Commands writes this as float `1.0, 1.25, 1.5`; Menus & Settings defines one canonical representation) |
| `MIN_TEXT_PX` | int | 16 at 1080 p | constant (art bible) | Smallest data text |
| `MIN_CONTRAST` | float | 4.5 | constant (art bible) | Smallest text contrast ratio |

**Examples:**
- A stock of 42 and capacity 150: the top bar shows "Wood 42 / 150" and a bar at 28 %; a stock of 150: "Wood 150 / 150" with the full mark; a stock of 5 and capacity 0: "Wood 5 / 0" with the full mark (whereas "Wood 0 / 0" has no full mark); the event "storage full" gives "Wood storage is full: build a Stockpile" once (warning, `6 s`), folded ("×2") if it repeats while still visible and refreshing its `6 s` life.
- The era panel with 150 wood of 200, 15 villagers of 15, 1 Camp of 2 and food and stone met: lines "Wood 150 / 200" (75 %), "Villagers 15 / 15" (met), "Gatherers' Camps 1 / 2" (50 %); the Advance button is disabled with "Missing: 50 wood, 1 Gatherers' Camp".
- Tick 7,500 at 1x: the clock shows "12:30".
- Three "birth skipped: no housing" events in 90 s (one per 30 s beat at 1x): the first shows for `6 s` and fades out; the next arrives 30 s later (after it has faded), so it shows as a new message (a count appears only when a repeat arrives while the message is still visible).

## Edge Cases

- **If a value is not available** (no store built: capacity 0): the counter shows "Wood 0 / 0" with no full mark when stock is 0, and shows the full mark when stock is above 0 (`stock > 0 and stock ≥ capacity`, for example "Wood 5 / 0"); the capacity is never hidden.
- **If many events arrive in one frame** (a 3x frame with several ticks): they are processed in tick order, folded by key, and at most `MESSAGES_VISIBLE` show; the rest are dropped after folding (the world shows the facts).
- **If a command is rejected at apply time** (the world changed): the message line shows the reason; the world marker is Selection & Danger Overlays'; a rejection with no world target (`advance_era`) appears **only** in the message line and the era panel (`place_building` carries a `tile` target, Construction, Core Rule 5).
- **If the player has nothing selected**: the selection panel is closed; the idle button and the top bar remain.
- **If the faction's era has no buildings listed** (an empty unlock list): the build menu shows "Nothing to build yet".
- **If the screen is smaller than the panels need**: the panels stack, the text keeps its size and the build menu scrolls.
- **If the window loses focus or a modal opens**: the HUD stops taking world input (Camera & Input, Core Rule 13); the messages keep their real-time clock.
- **If the game is paused**: the HUD works, shows the paused state and the reason, and the messages continue to age in real time.
- **If a game is loaded or created**: the messages are cleared, the panels keep their open or closed state, the selection panel closes (the selection is cleared, Selection & Commands, Core Rule 1).
- **If a number overflows the text box** (a stock in the millions): values up to 9,999 are shown with a thousands separator; values above 9,999 are shortened with "K" (thousands) and "M" (millions) floored to one decimal place (for example `12,340` → "12.3K", `1,250,000` → "1.2M"); the exact value is in a tooltip.
- **If the text would be shorter than 16 px at 1080 p because of a layout**: the layout changes, never the text size (Rule 13).
- **If a HUD-visible event or rejection reason has no sentence in the catalog**: the HUD shows nothing for it (it never invents text); the missing row is a test failure (Acceptance Criteria, AC 5). Listed **HUD-silent** events (Rule 11) produce no message and are not a failure.

## Dependencies

| System | Type | Notes |
|---|---|---|
| Housing & Population Growth, Resources & Goods, Era Progression, Content Database | Hard | The data of the top bar, the era panel and the build menu; the systems index lists them as upstream. |
| Simulation Core | Hard | The state, the tick count and the events of the frame. |
| Construction, Workplaces & Assigned Workers, Villager Jobs, Gathering & Carrying, Storage & Stockpiles, Time Controls | Soft (read and call) | The values and events of their documents; the time actions. |
| Selection & Commands | Hard | The selection, the commands the buttons submit, placement mode and `select_idle`. |
| Camera & Input | Hard | The input priority and the input map. |
| Save/Load | Soft | The messages and the actions F5 and F9. |
| Selection & Danger Overlays, Menus & Settings | Soft (not yet designed) | The ghost and markers; the scale, language and key bindings. |

The systems index lists HUD & Era Panel (row 23) as depending on Housing & Population Growth, Resources & Goods, Era Progression and Content Database; it also reads Simulation Core, Selection & Commands, Camera & Input and the systems named above, see Open Questions.

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| `MESSAGES_VISIBLE` | 3 | 1 to 5 | How many messages share the strip: more is noisier. |
| `INFO_SECONDS` / `WARN_SECONDS` | 4 / 6 | 2 to 10 | How long a message stays visible (and therefore how long repeats fold into it): long enough to read up to 2 lines (90 characters), short enough to stay calm. |
| `FADE_MS` | 200 | 150 to 250 | The softness of the panels and messages (art bible). |
| Panel width limit | one third of the screen | 20 % to 40 % | How much of the diorama the HUD covers. |

## Visual/Audio Requirements

- **Visual:** dark parchment panels with thin straight rules and small brass corner pieces; a serif for titles and a clear sans for data; line or stamp icons of one stroke weight; the full mark, the met mark and the warning triangle are shapes with the same stroke weight; the selection panel and the era panel unfurl or fade over 150 to 250 ms; no bounce, no shake, no flashing. The HUD uses its own palette (brass for the interface accents) and never the selection or danger colours except for the overlays of Selection & Danger Overlays.
- **Audio:** soft interface sounds for opening a panel, pressing Advance and a refusal are Audio's decision; a message never plays a sound by itself except "era advanced" and "storage full" (Audio decides).

## Game Feel

The HUD should feel like a well-kept ledger: calm, exact and quick to read. A number changes the moment the world changes (at the tick of the deposit), a refusal explains itself in one line, and nothing jumps, blinks or pops. The era panel is the reward screen of a session: the lines turn to "met" one by one and the Advance button wakes up; pressing it is a moment, not a menu.

## UI Requirements

This document is the UI specification of the HUD itself; the items above are the requirements. Open points for the screen layout (positions, exact sizes, icons) are for the UX design of the screens (`design/ux/hud.md`, to be authored with the UX skill before implementation): the top bar along the top edge, the message line under it, the selection panel at the bottom, the era panel and the build menu opening on the right.

## Cross-References

| This document says | Source | File |
|---|---|---|
| The art direction of the HUD, the palette, the accessibility floor (16 px at 1080 p, 100/125/150 %, contrast 4.5:1, nothing on colour alone, no flashing), the feedback rule | Art bible, Section 7 | `design/art/art-bible.md` |
| Events are read once per frame; a per-frame buffer; the faction on events | Simulation Core, Core Rule 11; Selection & Commands, Core Rule 14 | `design/gdd/simulation-core.md`, `design/gdd/selection-commands.md` |
| The HUD takes the input first; the input map and its contexts | Camera & Input, Core Rules 11 and 13 | `design/gdd/camera-input.md` |
| The time buttons and the pause reasons | Time Controls, Core Rules 2 and 4 | `design/gdd/time-controls.md` |
| The era panel lines, the Advance command and the missing items | Era Progression, Core Rules 5 and 10 and Formulas | `design/gdd/era-progression.md` |
| `population / housing`, "villager born" and "birth skipped" | Housing & Population Growth, Core Rules 1 to 6 | `design/gdd/housing-population.md` |
| `stock / capacity`, "storage full", `can_afford` shortfall | Storage & Stockpiles, Core Rules 3 to 6; Resources & Goods, Core Rule 7 | `design/gdd/storage-stockpiles.md`, `design/gdd/resources-goods.md` |
| The `can_place` reasons, the site progress and builders, the build list by era | Construction, Core Rules 4 to 8 | `design/gdd/construction.md` |
| Workers lists, "workers skipped", the radius ring | Workplaces & Assigned Workers, Core Rules 2 and 3, Visual/Audio Requirements and UI Requirements | `design/gdd/workplaces-workers.md` |
| `idle_count`, "villager idle" and its reasons | Villager Jobs, Core Rules 5 and 7 | `design/gdd/villager-jobs.md` |
| The selection panel and the placement mode | Selection & Commands, Core Rules 2, 7 and 15 | `design/gdd/selection-commands.md` |
| The prototype's HUD | Prototype | `src/ui/Hud.tsx`, `src/ui/hud.css` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) on the HUD's data layer (the view model: what each element shows for a given state and events, with the drawing replaced by a recorder); **R** = review or screenshot; **N** = provisional until an owner document of an interface exists.

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN a state with wood 42, capacity 150, villagers 6, housing 8, tick 7,500 and the era `stone`, WHEN the top bar's view model is built, THEN it holds "Wood 42 / 150" with a 28 % bar, "Villagers 6 / 8", the clock "12:30" and the era "Stone Age"; with wood 150 the full mark is set; with capacity 0 and wood 5 it shows "5 / 0" and the full mark; with capacity 0 and wood 0 it shows "0 / 0" with no full mark; with capacity 150 and wood 160 the full mark is set and the drawn bar clamps at 100 %. | A (Simulation Core's proposed `current_era` field and Content Database's proposed `store_capacity` field are N) |
| 2 | GIVEN 150 wood of 200, 15 villagers of 15, 1 built Camp of 2 and food and stone met, WHEN the era panel's view model is built, THEN the lines are 75 %, met, 50 % and met, the Advance button is disabled and its text lists the missing items; with every line met it is enabled and submits `advance_era`; in an era with no requirements there are no lines, no Advance button, the top bar shows the era name alone, and in the Bronze Age "Milestone 1 complete" is present. | A (Simulation Core's proposed `current_era` field is N) |
| 3 | GIVEN a selection of one villager gathering wood with a load of 3, of several units in three jobs and distinct activity labels (`walking`, `carrying`, `working`, `idle`), of a site with progress 75 of 150 and 3 builders, of a camp with 3 of 4 workers (offering an enabled Unassign button), and of a resource node, WHEN the selection panel's view model is built, THEN each shows the content of Rule 6 (multi-unit selection grouping by job and showing activity labels separately) and the node shows no order buttons. | A |
| 4 | GIVEN the faction's era (`stone`), 40 wood and 0 stone, WHEN the build menu's view model is built, THEN it lists the three buildable Stone Age buildings (Hut 30 wood, Stockpile 20 wood, Gatherers' Camp 40 wood and 10 stone; Chief's Hut excluded), shows each cost, enables Hut and Stockpile, greys and disables Gatherers' Camp with the shortfall ("10 stone short") so it cannot start placement mode, and choosing an affordable entry starts placement mode with that building. | A (Simulation Core's proposed `current_era` field is N) |
| 5 | GIVEN events and notifications for each row of the message catalog plus each listed HUD-silent event (`command applied`, `entity created`, `entity removed`, `goods deposited`, `goods spent`, `node depleted`, `arrived`, `move stopped`, and `villager idle` with reason `finished` or `stopped`), WHEN the frame's events are processed, THEN each catalog row produces its sentence and kind, each listed HUD-silent event produces no message and passes, an event of another faction produces none, and any HUD-visible event or rejection reason with no catalog row is a test failure. | A (proposed event payloads are N) |
| 6 | GIVEN an informational event with the same key arriving at `0 s`, `1 s` and `2 s`, WHEN they are processed, THEN they fold into one message with count "×3" that stays visible until `6 s` (the `2 s` arrival refreshes its `4 s` life); GIVEN the same key again at `6.5 s` (after it has faded), THEN a new message shows; GIVEN a warning event, THEN it stays `6 s` from its last arrival; GIVEN 5 different messages in one frame, THEN at most 3 are visible, the oldest informational one leaves first, and a warning is kept longer; messages age in real time while the game is paused. | A |
| 7 | GIVEN the interface scale 100 %, 125 % and 150 %, WHEN the text sizes and hit targets are computed, THEN the data text is 16, 20 and 24 px and the hit targets are at least 32, 40 and 48 px; the click radius and drag thresholds of Selection & Commands scale with it. | A |
| 8 | GIVEN every colour pair of the HUD palette used for text, WHEN the contrast is computed, THEN it is at least 4.5:1; GIVEN each warning, met mark and full mark, THEN it has a shape or a word as well as a colour. | A |
| 9 | GIVEN the top bar, the selection panel (including Unassign) and each open panel, WHEN only the keyboard is used starting from the world context, THEN `hud_focus` (`F6`) activates the `HUD` context and moves focus to the top bar, `Tab` and `Shift+Tab` cycle through the top bar, selection panel and open panels without triggering `select_next` or `select_prev`, `Enter` activates controls, and `Esc` or `hud_focus` (`F6`) returns focus to the world without triggering a world action. | A (Camera & Input's proposed `HUD` input context and `hud_focus` action are N) |
| 10 | GIVEN a click over a panel, WHEN it is handled, THEN neither the camera nor the picking receives it (Camera & Input, AC 11); GIVEN a text field with the focus, THEN the HUD and world keys do nothing. | A |
| 11 | GIVEN the Advance, the pause/speed and the Unassign buttons, WHEN each is pressed, THEN Advance submits `advance_era` and Unassign submits `unassign` through Simulation Core's command path (matching Era Progression Core Rule 5 and Selection & Commands Core Rule 11, where the HUD is the only trigger), the pause and speed buttons call exactly the same actions as the time keys (`time_pause_toggle`, `time_speed_1`, `time_speed_2`, `time_speed_3`), no button produces a different command than the owning system's action, and the HUD never changes the state itself (the hash is unchanged by drawing). | A |
| 12 | GIVEN a loaded or new game, WHEN it starts, THEN the messages are cleared, the selection panel is closed and the panels keep their open or closed state. | A (the proposed game-replacement notification is N) |
| 13 | GIVEN a value that changes and then returns in one frame, WHEN the frame is drawn, THEN the displayed text changes at most once and never flickers. | A |
| 14 | GIVEN a screenshot at 1080 p of the HUD with the era panel open, a selection and a message, retained in `production/qa/evidence/`, WHEN reviewed, THEN the text is readable at 16 px, the panels take no more than a third of the width each and the centre of the screen is free. | R |

Coverage: 1-4 cover the elements and their data; 5-6 cover the message line, including the adopted Chief’s Hut placement refusal; 7-8 cover scale and readability; 9-10 cover the input; 11-13 cover read-only behaviour, loading and flicker; 14 covers the look.

## Open Questions

- **Screen layout.** The exact positions, sizes and icons (mapped by entity `id` in `design/ux/hud.md`; Content Database holds no icon field) belong to the UX design of the screens (`design/ux/hud.md`), authored before implementation.
- **Localisation.** The sentences are English defaults; a string table and the language setting belong to Menus & Settings.
- **A mini-map.** Not in Milestone 1; if added it is a new element that asks `focus` of Camera & Input.
- **Other factions in the view.** Co-op and a rival's information are later (Combat, Co-op Networking).
- **Alerts in combat.** Danger alerts use the overlay colour and shape (art bible); their messages and sounds belong to Combat and Selection & Danger Overlays.
- **Terrain, biome and altitude modifier tooltips.** `design/gdd/terrain-biomes-modifiers.md` (UI Requirements) and `design/gdd/content-database.md` (Interactions) assign terrain/biome/altitude modifier tooltips on selected units or hovered tiles to HUD & Era Panel; their presentation and trigger are deferred to the UX design (`design/ux/hud.md`) / a later milestone pass.
- **Proposed contracts.** The faction on every event; the events and payloads of the other documents (`building completed`, `era advanced`, `workers skipped`, `birth skipped`, `storage full`, `villager idle` with its reason); Content Database's `store_capacity` field on buildings (proposed by Storage & Stockpiles); the HUD actions and `HUD` input context in the input map of Camera & Input (`hud_focus` default `F6`, plus `hud_toggle_era`, `hud_toggle_build`, `hud_toggle_help` whose default keys are to be assigned in `design/ux/hud.md` / Menus & Settings without conflicting with Camera & Input, Selection & Commands, Time Controls, or Save/Load); the game-replacement notification proposed by Selection & Commands Core Rule 1 (used by Edge Cases and AC 12); one canonical representation for `interface_scale` (`int` 100/125/150 vs `float` 1.0/1.25/1.5) in Menus & Settings; the ghost and its reason line (Selection & Danger Overlays); aligning Selection & Commands Core Rule 14(b) / Tuning Knobs so `REFUSAL_MARKER_S` (1.0 s) governs the cursor marker while HUD `WARN_SECONDS` (6 s) governs the message-line text.
- **Systems index and registry.** Row 23 should also list Simulation Core, Selection & Commands, Camera & Input and Construction; `design/gdd/hud-era-panel.md` should be appended to `referenced_by` of `tick_hz` in `design/registry/entities.yaml` (used in Core Rule 4(c) and Formulas).
