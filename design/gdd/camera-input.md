# Camera & Input

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-01
> **Last Verified**: 2026-12-01
> **Implements Pillar**: Pillar 1 (direct control: the mouse and keyboard are how the player points and moves), Pillar 5 (a believable diorama: a narrow-field camera that looks at a small world from above)

## Summary

Camera & Input is how the player looks at the world and points at things in it. It owns the strategy camera (an orbit camera around a point on the ground: pan, rotate, tilt and zoom, always kept above the ground), the input map (every named action with its default keys, mouse buttons and wheel, and the rule that typed text and interface panels get the input first), and the picking functions that turn a screen position into a tile, an entity or a box of entities. It never changes the game state: it only draws from a different place and reports what the player pointed at.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Voxel Rendering & Models, World & Map Generation`

## Overview

The game is seen from above, like a diorama: a narrow field of view (24°) and a camera that looks down at about 32° from the horizontal at a default distance of 87 m, so a villager (1.8 m) is about 45 pixels tall at a 1080 p screen (art bible, silhouette philosophy). The player moves the view with the keyboard (WASD or arrows, Q and E to turn, Page Up and Page Down to tilt), the mouse (screen edges, drag with the right button to grab the map, drag with the middle button or Alt + left button to turn and tilt) and the wheel (zoom). The camera orbits a **target point** on the ground; the point follows the height of the ground smoothly, stays inside the map and the camera itself never goes under the ground or into a mountain.

The second job is **input**: one place lists every action of the game (camera, selection, orders, time, interface) with its default binding, so a key is never bound twice by mistake and the player can rebind them later. Input goes first to a text field or a modal panel, then to the HUD, and only then to the world. The third job is **picking**: read-only picking functions (ground under the cursor, entities under the cursor, entities inside a box) that Selection & Commands uses to turn a click into a tile or a list of entities. Picking uses what the player **sees** (the interpolated drawing, one tick behind the simulation), not the simulation's exact position.

The camera and the input run in real time at the frame rate, not in simulation ticks. They work while the game is paused and at every game speed, and nothing here is part of the simulation state or the state hash.

## Player Fantasy

You are an unseen hand hovering over a small, warm, living map. The view moves where you ask it to, smoothly and without surprises: panning starts and stops immediately with the keys, zoom and focus glide smoothly, and the camera never dives into a hill. You can lean in to watch one villager at work, or pull back until the whole valley and the mountains beyond sit in the frame. A click lands exactly on what you pointed at.

## Detailed Design

### Core Rules

1. **Orbit camera.** The camera has a **target point** `T = (x, y, z)` on the ground (x and z in metres, y the ground height at that point), a **yaw** (turn around the vertical axis, 0 to 360°, unlimited), a **pitch** (angle above the horizontal) and a **distance** `D` from the target. Its position is `T + D × (cos(pitch) × sin(yaw), sin(pitch), cos(pitch) × cos(yaw))` and it always looks at `T`. The vertical field of view is fixed at **24°** (perspective, vertical FOV kept at any window shape; a wide window shows more at the sides).

2. **Ranges.** Pitch is kept between **25° and 55°** (default 32°, the art bible's strategy camera). Distance is kept between **15 m and 260 m** (default **87 m**, where a 1.8 m villager is about 45 px tall at 1080 p and 32° pitch; at 260 m, looking at the map centre, about 196 m horizontally at mid-screen and 236 m north–south are in view, framing most of the village and the surrounding mountains). Yaw has no limit; the default is 0 (the camera sits at +z of the target and looks toward decreasing z, so the screen's up is the map's north; Formulas).

3. **Panning.** The target moves on the ground plane, relative to the yaw (forward is where the camera looks, projected on the ground): by keys (W, A, S, D and the arrow keys), by moving the mouse to the screen edge (within `EDGE_PX = 10 px` of the window edge at 100% interface scale, a setting that can be turned off) and by **grabbing** the map (hold the right mouse button and move more than `DRAG_PX = 6 px`: the initial press picks the ground point at height `y_grab` via `pick_ground_hit` (using its returned world point and distance, the same first-hit result as `pick_ground`) — if the press misses the ground, grab-pan does nothing; on each drag frame the cursor ray is intersected with the horizontal plane `y = y_grab`, and `T.x` and `T.z` shift so that the grabbed point follows the cursor, ignoring any frame without a valid forward grab-plane intersection in the permitted downward direction). A drag over the threshold consumes the order even without displacement (Rule 14). The keyboard and edge speed is `PAN_SPEED_FACTOR × D` metres per second (0.35 per second: 30.45 m/s at 87 m, 5.25 m/s at 15 m), so closer means slower. Pan keys and edge scrolling add up (the sum of the directions, normalised so a diagonal is not faster).

4. **Rotating and tilting.** Q (`camera_rotate_left`) and E (`camera_rotate_right`) turn the yaw at `KEY_ROTATE_SPEED = 1.6 rad/s` (about 92°/s): Q increases yaw (the camera orbits counter-clockwise seen from above on a north-up map, from south toward east, turning the view left) and E decreases yaw (clockwise seen from above, from south toward west, turning the view right), matching the web prototype (`src/input/camera.ts`). Dragging with the middle mouse button, or with Alt and the left button, subtracts `DRAG_ROTATE_SPEED = 0.005 rad` per pixel horizontally from yaw (dragging right decreases yaw, orbiting clockwise) and adds `DRAG_ROTATE_SPEED = 0.005 rad` per pixel vertically to pitch (dragging down increases pitch, within the pitch range; Menus & Settings may invert either axis). Page Up (`camera_tilt_up`) increases pitch and Page Down (`camera_tilt_down`) decreases pitch at `KEY_TILT_SPEED = 0.6 rad/s`, clamped to 25° to 55°. Rotation is always around the target point.

5. **Zoom.** One wheel notch multiplies the wanted distance by `1 / 1.12` when zooming in and by `1.12` when zooming out. The `+` / `−` keys are continuous only: key-down adds no notch and operating-system key-repeat events are ignored. While a zoom key is held, `D_wanted` is multiplied each frame by `1.12^(±ZOOM_KEY_NOTCHES_PER_S × dt)` with `ZOOM_KEY_NOTCHES_PER_S = 5` notches per second (negative exponent for zoom in, positive for zoom out; about `1.76` per second). The wanted distance is clamped to the range; the real distance follows it with exponential smoothing `D += (D_wanted − D) × (1 − exp(−10 × dt))`, so the zoom glides. The zoom is **towards the target point** (the centre of the screen), not towards the cursor in Milestone 1 (Open Questions).

6. **Ground following and unit conversion.** World & Map Generation's `ground_height_at(position)` takes a position in **sub-tile units** (`0` to `MAP_SIZE × 256 − 1`, since 1 tile = 1.6 m = 256 sub-tile units, so 1 m = 160 sub-tile units) and returns a whole number of cubes (`4` to `HEIGHT_MAX`). To sample the visible surface height in metres at any world `(x, z)` in metres, convert and clamp to the valid map range (`sub = clamp(floor(coord × 160), 0, MAP_SIZE × 256 − 1)`, so `204.8 m` uses the last column `2047` and points outside the map use the nearest map edge column), take `max(ground_height_at((sub_x, sub_z)), WATER_LEVEL)` (`WATER_LEVEL = 8` cubes, so water tiles use the visible water surface at `0.8 m` rather than the riverbed; World & Map Generation, Core Rule 11, and Voxel Rendering & Models, Core Rule 17), and multiply by `0.1` (`surface_height_m(x, z)`, Formulas). Each frame the target's height `y` moves towards `surface_height_m(T.x, T.z)` with smoothing `y += (ground − y) × (1 − exp(−8 × dt))`, so the view does not jump on stairs of one cube. The target's x and z are clamped to the map: `0` to `MAP_SIZE × 1.6` m (204.8 m in Milestone 1).

7. **The camera stays above the ground.** After placing the camera by Core Rule 1, if its height is below `surface_height_m(cam_x, cam_z) + CLEARANCE` (`CLEARANCE = 1.5 m`, where `surface_height_m` converts metres to clamped sub-tile units — automatically using the nearest map edge column when the camera is outside the map — takes `max(ground_height_at, WATER_LEVEL)`, and multiplies cubes by `0.1` to get metres), its **height is raised to that value** and it keeps looking at `T` (the effective viewing angle becomes steeper for that frame). This adjustment is applied per frame to the placed camera position only and never overwrites the stored `pitch` or distance `D`, so moving off a hill restores the player's chosen tilt and distance. So the camera never enters a mountain, the ground or the water. The camera's own position may be outside the map when `D` is large.

8. **Draw distance (requirement from Voxel Rendering & Models, Core Rule 18).** The far plane is **600 m**. At the largest camera distance, `260 + 289.6 = 549.6 m` is a conservative horizontal bound; the conservative three-dimensional Euclidean-distance bound for the default map and height range is `260 + sqrt(204.8^2 + 204.8^2 + 9.6^2) = 549.79 m`. Euclidean distance is distance from the camera; forward depth `z_cam = dot(point − camera_position, camera_forward)` is its component along the actual placed camera's unit forward vector after clearance lift, distinct from unit-ray distance. Drawing and all picking restrict candidate hits or box centres to the inclusive forward-depth interval `[near, far] = [0.1 × D, 600 m]`. The near plane (1.5 m at 15 m, 8.7 m at 87 m, 26 m at 260 m) keeps depth-buffer precision. Distance fog is the only softening of the far ground (art bible); the ground never vanishes by culling.
9. **Real time, not ticks.** The camera and the input are updated once per rendered frame with the real elapsed time `dt` (clamped to at most `MAX_DT = 0.1 s`, so a long frame does not throw the camera). They work in the same way while the game is paused and at 1x, 2x or 3x. Nothing here touches Simulation Core's state, hash or command queue.

10. **Focus.** Other systems may ask the camera to **focus** on a tile or an entity (the H key returns to the Chief's Hut; the HUD, an alert or the minimap may ask for a place). The target point moves to the place along a smooth path in `FOCUS_DURATION = 0.4 s` using cubic ease-out (`1 − (1 − u)^3`, Formulas), keeping yaw, pitch and distance; any pan, rotate, tilt or zoom input by the player cancels the movement at once. Focus never starts a command.

11. **Input map.** Every action of the game is a **named action** (for example `camera_pan_up`, `camera_zoom_in`, `select_add`, `order_move`, `time_pause`) with one or more default bindings. Each system registers its own actions with the input map and owns their meaning; this system owns the map, the camera actions (Core Rule 12) and the rules of Core Rule 13. The player can rebind an action later (Menus & Settings owns the screen); a binding already used by another action in the same **context** (world, text field, modal panel) is refused or swapped explicitly, never silently doubled. Actions are looked up by name; no system reads a physical key directly.

12. **Default camera bindings.** `camera_pan_*`: W, A, S, D and the arrow keys. `camera_rotate_left` / `camera_rotate_right`: Q / E. `camera_tilt_up` / `camera_tilt_down`: Page Up / Page Down. `camera_zoom_in` / `camera_zoom_out`: the mouse wheel up / down, and `+` / `−`. `camera_grab_pan`: the right mouse button held and dragged. `camera_drag_rotate`: the middle mouse button, or Alt with the left button. `camera_home`: H. `camera_edge_scroll_toggle`: unbound by default (a setting). The camera is fully usable from the keyboard alone (accessibility floor of the art bible: no gamepad is planned).

13. **Who gets the input.** In order: (a) a focused **text field** or a **modal** panel takes keys and mouse and the world gets nothing (the camera keys are ignored while the player types); (b) the **HUD and panels**: a click or wheel over a panel is handled by the panel and never reaches the camera or picking; (c) the **world**: the camera first, then Selection & Commands. A key combination with Ctrl or Command is not a camera key (it is left to the interface). When the window loses focus, all held keys and buttons are cleared and the edge scroll stops, so the camera never keeps moving on its own.

14. **A right drag is not an order.** A right button press whose pointer moves more than 6 px (Euclidean distance, scaled by the interface scale) is a map drag; when it ends, the right-click order is skipped once whether or not the map moved (including missed-ground presses and invalid grab-plane intersections) (the input layer exposes `consume_right_drag()` to Selection & Commands). A short right click (6 px or less) is an order (Selection & Commands). The same threshold rule applies to the left button for a selection box: a left press that moves more than **6 px** starts a box (Selection & Commands owns what it selects; this system provides the box as a screen rectangle).

15. **Picking: ground.** `pick_ground_hit(screen_pos)` returns the first ground hit within the forward-depth interval of Rule 8 `{tile, point (x, y, z in metres), distance}` or none; distance is measured along the unit ray from the camera. `pick_ground(screen_pos)` returns the tile of that same hit or none. Grab-pan and ground picking use this same first-hit result. The exact column traversal is defined in Formulas; it never misses a grazing column. Rays missing the map bounding box, leaving it without a hit, or pointing above the horizon return none. Picking uses the visible surface `max(ground_height_at, WATER_LEVEL) × 0.1`, including water rather than the riverbed, without physics-engine or scene-node queries.

16. **Picking: entities.** `pick_entities(screen_pos)` returns every entity whose drawn model is under the cursor, with kind and id. Broad phase tests the occupied bounding box of the drawn pose. Narrow phase traverses the model cube grid inside that box and tests the ray against FILLED cubes only, using read-only posed filled-cube access under the NEW REQUIRED CONTRACT of Voxel Rendering & Models in Rule 18, PENDING upstream adoption (including interpolated position, facing, animation and presentation height). Empty space in the box never counts as a hit. Intersect each filled-cube ray interval with the forward-depth interval of Rule 8. Ignore geometry entirely before the near plane or beyond the far plane and continue to the first remaining hit; a crossing cube contributes only its retained portion. `t_near` is the unit-ray distance to that first remaining hit (the clipped entry, including the near-plane boundary for a crossing cube), not the box entry. Return hits sorted by `t_near`, ties by ascending entity id; reject hits behind the `distance` of `pick_ground_hit` on the same ray. Selection & Commands chooses among the returned hits.

17. **Picking: box.** The snapshot representation in Rule 18 is a NEW REQUIRED CONTRACT of Voxel Rendering & Models, PENDING upstream adoption; drawn positions and occupied bounds are already specified upstream. `pick_box(rect)` uses the projected centre of the occupied bounding box in its drawn pose, not a silhouette intersection with the rectangle. Return entities whose centre has `z_cam > 0`, lies within the forward-depth interval of Rule 8 and projects inside the rectangle, in ascending id order. Reject a centre behind the ground-hit distance on the ray to that centre, using the same exact ground traversal as `pick_ground_hit`. Selection & Commands decides what to do with them.

18. **Read-only and deterministic.** The immutable DRAW SNAPSHOT is a NEW REQUIRED CONTRACT of Voxel Rendering & Models, PENDING upstream adoption, not an existing supplied interface. It must be built once per rendered frame, after interpolation, remain immutable and valid until the next frame is built, and describe exactly the frame being drawn. For every drawn entity it must contain id, kind, interpolated position, facing, presentation height, model identity, the occupied bounding box, and read-only access to whether a given cube of the posed model grid is filled (or equivalently the list of filled cubes in the posed model's local grid). The posed grid incorporates animation; its local-to-world placement must match the drawn position, facing and presentation height. Ground heights are read through World's `ground_height_at`, not supplied by this snapshot. Picking is a pure function of that snapshot, the ground heights read through `ground_height_at`, the camera and the query pixel or rectangle. The same snapshot, ground heights, camera and query give the same answer; a different render alpha may produce a different snapshot even with unchanged simulation state. Picking never writes to the simulation and draws no random number. The camera also never writes to the simulation or draws random numbers; the state hash excludes the camera (Open Questions for saving the view).

### States and Transitions

| State | Meaning | Enters when | Leaves when |
|---|---|---|---|
| Free | The camera responds to the player's input | Always by default | A focus move starts, or a modal takes the input |
| Gliding | A focus move (0.4 s) to a place | An outside system calls `focus` | It ends, or the player pans, rotates, tilts or zooms (back to Free at once) |
| Input blocked | A text field or modal panel has the input | A text field is focused or a modal opens | It closes or loses focus |

Panning, rotating, tilting and zooming are not states: they are continuous inputs that add up in the same frame (for example panning by key while zooming by wheel).

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Voxel Rendering & Models | in | Existing drawn-model size and world position, occupied bounds and presentation transforms; NEW REQUIRED CONTRACT, PENDING upstream adoption: the per-frame immutable snapshot and read-only posed filled-cube access specified in Rule 18; the far plane and clearance requirements | Voxel Rendering & Models (the data), this document (the use) |
| World & Map Generation | in | `ground_height_at`, `in_bounds`, `MAP_SIZE`, `WATER_LEVEL`, `HEIGHT_MAX` for target following, clearance and ground picking | World & Map Generation |
| Simulation Core | in (read-only) | Read-only guarantee only (drawn positions come via Voxel Rendering & Models; nothing is written to state, hash or command queue) | Simulation Core |
| Selection & Commands | out | `pick_ground_hit`, `pick_ground`, `pick_entities`, `pick_box`, `consume_right_drag()`, the input map for its actions | This document (the functions), Selection & Commands (the meaning) |
| HUD & Era Panel, Selection & Danger Overlays, Time Controls, every system with hotkeys | in / out | Their actions registered in the input map; the HUD takes the input before the world; the HUD, the minimap and alerts ask for `focus` | This document (the map and the order), each system (its actions) |
| Menus & Settings | in | Rebinding, the edge-scroll and key speed settings, the invert options | Menus & Settings |
| Save/Load | out (optional) | The camera pose, if the view is saved with a save | Open Questions |

## Formulas

**Camera position:** `pos = T + D × (cos(pitch) × sin(yaw), sin(pitch), cos(pitch) × cos(yaw))`, `T` the target (metres), pitch and yaw in radians. At `yaw = 0`, `pos` sits at `+z` of `T` and looks toward decreasing `z` (map north). The screen's up on the ground is `forward = (−sin(yaw), 0, −cos(yaw))` and right is `(cos(yaw), 0, −sin(yaw))`.

**Surface height (unit conversion):** World & Map Generation's `ground_height_at` expects sub-tile units (`0` to `MAP_SIZE × 256 − 1`, where `1 m = 160` sub-tile units because 1 tile = 1.6 m = 256 sub-tile units) and returns whole cubes (`4` to `HEIGHT_MAX`). From world coordinates `(x, z)` in metres:
- `sub_x = clamp(floor(x × 160), 0, MAP_SIZE × 256 − 1)`
- `sub_z = clamp(floor(z × 160), 0, MAP_SIZE × 256 − 1)`
- `surface_height_m(x, z) = max(ground_height_at((sub_x, sub_z)), WATER_LEVEL) × 0.1`

At `x = 204.8 m`, `sub_x` clamps to `32,767`, which maps to the last column `2047`; positions outside the map clamp to the nearest map edge column. Taking `max(..., WATER_LEVEL)` (`WATER_LEVEL = 8` cubes = `0.8 m`) returns the visible water surface on water tiles instead of the submerged riverbed.

**Visible height and projected vertical height:** `visible_h(D) = 2 × D × tan(FOV / 2)` with `FOV = 24°`, so `2 × tan(12°) = 0.4251` and `visible_h(D) = 0.4251 × D` metres of vertical span perpendicular to the view ray at distance `D`. `visible_h(D)` alone ignores pitch foreshortening and perspective for a vertical object standing along world `+Y`. To project a 3D point `P` onto screen height `S` pixels, let `f = (T − pos) / |T − pos|` be the camera forward unit vector, `r = normalize(f × (0, 1, 0))` the camera right vector, `up = r × f` the camera up vector, `z_cam = (P − pos) · f`, and `y_cam = (P − pos) · up`. The projected vertical offset from screen centre is:

`proj_y(P) = (y_cam / z_cam) / tan(FOV / 2) × (S / 2)`

A vertical object of height `h` standing at `T` has screen height `|proj_y(T + (0, h, 0)) − proj_y(T)|`. At `1080 p` (`S = 1080`) and `pitch = 32°`, a `1.8 m` villager is **45.07 px** at the default `D = 87 m` (exact `45 px` requires `87.13 m`), **276.09 px** at `D = 15 m`, **39.15 px** at `D = 100 m`, and **14.97 px** at `D = 260 m`.

**Zoom step and held-key zoom:**
- Wheel notch: `D_wanted' = clamp(D_wanted × ZOOM_NOTCH_FACTOR^n, 15, 260)` for `n` notches out (`n` negative for zoom in; `ZOOM_NOTCH_FACTOR = 1.12`).
- Held zoom key (`+` or `−`; continuous only, key-down adds no notch and operating-system key-repeat events are ignored): each frame `D_wanted' = clamp(D_wanted × ZOOM_NOTCH_FACTOR^(±ZOOM_KEY_NOTCHES_PER_S × dt), 15, 260)` with `ZOOM_KEY_NOTCHES_PER_S = 5` notches/s (`1.12^5 ≈ 1.7623` per second; negative for zoom in, positive for zoom out).
- Smoothing per frame: `D' = D + (D_wanted − D) × (1 − exp(−ZOOM_SMOOTH × dt))` with `ZOOM_SMOOTH = 10` (`0.1535` of the remaining difference at `60 fps`).

**Pan speed:** `v = PAN_SPEED_FACTOR × D = 0.35 × D` metres per second (the sum of the active pan directions — keys and screen edges within `EDGE_PX` — normalised to length 1 first).

**Rotation and tilting:**
- Keys: `yaw' = yaw + KEY_ROTATE_SPEED × dt` while Q (`camera_rotate_left`) is held (increasing yaw orbits counter-clockwise seen from above, south → east), and `yaw' = yaw − KEY_ROTATE_SPEED × dt` while E (`camera_rotate_right`) is held (decreasing yaw orbits clockwise, south → west), with `KEY_ROTATE_SPEED = 1.6 rad/s`.
- Mouse drag (`camera_drag_rotate`): `yaw' = yaw − dx × DRAG_ROTATE_SPEED` and `pitch' = clamp(pitch + dy × DRAG_ROTATE_SPEED, PITCH_MIN, PITCH_MAX)` with `DRAG_ROTATE_SPEED = 0.005 rad/px` (`dx > 0` right, `dy > 0` down; either axis may be inverted by Menus & Settings).

- Keyboard tilt: `pitch' = clamp(pitch + direction × KEY_TILT_SPEED × dt, PITCH_MIN, PITCH_MAX)`, with direction +1 for Page Up (`camera_tilt_up`), −1 for Page Down (`camera_tilt_down`), 0 when both or neither are held, and `KEY_TILT_SPEED = 0.6 rad/s`.

**Ground following (outside a focus glide):** `y' = y + (surface_height_m(T.x, T.z) − y) × (1 − exp(−GROUND_SMOOTH × dt))` with `GROUND_SMOOTH = 8`.

**Clearance:** `cam_y' = max(cam_y, surface_height_m(cam_x, cam_z) + CLEARANCE)` in metres (`CLEARANCE = 1.5 m`), applied per frame to the placed camera position without modifying stored `pitch` or `D`. Clamping in `surface_height_m` automatically uses the nearest map edge column for a camera outside the map.

During focus, the full-vector ease below owns `T.y`; Rule 6 ground-height smoothing is suspended. `T_goal.y` is the destination visible surface height. At completion resume ground following from that height, avoiding a second smoothing pass.

**Focus glide:** `T(elapsed) = T_start + (T_goal − T_start) × (1 − (1 − u)^3)` where `u = clamp(elapsed / FOCUS_DURATION, 0, 1)` (cubic ease-out over `FOCUS_DURATION = 0.4 s`).

**Picking ground:** Cast the unit ray `pos + s × d` through pixel centre `(u + 0.5) / W`, `(v + 0.5) / H`. Clip to `[0, MAP_SIZE × 1.6] × [0, HEIGHT_MAX × 0.1] × [0, MAP_SIZE × 1.6]`. Use exact Amanatides–Woo style grid traversal over the 0.1 m xz columns: visit every crossed column in ray order and intersect the ray with its occupied vertical interval from 0 to its visible surface height (top face and four vertical side faces). Restrict each candidate intersection to the forward-depth interval of Core Rule 8; ignore clipped geometry and continue traversal to the first remaining hit. The first column with an eligible hit gives the result. Include columns touched at an exact edge or corner; process equal-distance hits by lower z column, then lower x column (including rays lying on a grid boundary). This never misses a grazing column; no sampling or refinement step is needed. The hit point is `pos + s × d`, distance is `s`, and the tile comes from the winning column (16 columns per tile), clamped to `0..MAP_SIZE − 1` at the outer boundary. `pick_ground_hit` returns `{tile, point, distance}`; `pick_ground` returns the tile of that same hit. Grab-pan stores this point and `y_grab = point.y`; each drag frame intersects the cursor ray with `y = y_grab` as in Core Rule 3. Entity occlusion uses this same ground hit distance.

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `T` | vector (m) | inside the map | state of the camera | Target point |
| `yaw` | angle | unlimited (default 0) | state of the camera | Turn around the vertical axis (increasing = counter-clockwise from above) |
| `pitch` | angle | 25° to 55° (default 32°) | state of the camera | Angle above the horizontal |
| `D` | float (m) | 15 to 260 (default 87) | state of the camera | Distance to the target |
| `FOV` | angle | 24° (fixed) | constant | Vertical field of view |
| `PAN_SPEED_FACTOR` | float | 0.35 per second | constant (tuning) | Keyboard and edge-scroll pan speed per metre of distance |
| `KEY_ROTATE_SPEED` | float | 1.6 rad/s | constant (tuning) | Yaw turn rate while Q or E is held (about 92°/s) |
| `KEY_TILT_SPEED` | float | 0.6 rad/s | constant (tuning) | Keyboard tilt rate, Page Up increases pitch and Page Down decreases it, clamped to 25° to 55° |
| `DRAG_ROTATE_SPEED` | float | 0.005 rad/px | constant (tuning) | Mouse-drag yaw and pitch sensitivity (`camera_drag_rotate`) |
| `ZOOM_NOTCH_FACTOR` | float | 1.12 | constant (tuning) | Distance multiplier per wheel notch |
| `ZOOM_KEY_NOTCHES_PER_S` | float | 5 notches/s | constant (tuning) | Continuous-only zoom rate while `+`/`−` is held; key-down adds no notch, OS repeat ignored (`1.12^5 ≈ 1.76`/s) |
| `ZOOM_SMOOTH` | float | 10 per second | constant (tuning) | Exponential smoothing rate for zoom distance |
| `GROUND_SMOOTH` | float | 8 per second | constant (tuning) | Exponential smoothing rate for target ground height |
| `CLEARANCE` | float (m) | 1.5 | constant (tuning) | Minimum camera height above the surface |
| `EDGE_PX` | int | 10 | constant (tuning) | Edge-scroll band width from window edge (at 100% interface scale) |
| `DRAG_PX` | int | 6 | constant (tuning) | Click versus drag threshold (Euclidean px at 100% scale) |
| `FOCUS_DURATION` | float (s) | 0.4 | constant (tuning) | Duration of a cubic ease-out `focus` glide |
| `MAX_DT` | float (s) | 0.1 | constant | Maximum per-frame `dt` clamp |
| `FAR` | float (m) | 600 | constant | Far plane |
| `WATER_LEVEL` | int (cubes) | 8 (0.8 m) | World & Map Generation | Water surface height (registered as `water_level_cubes`) |
| `HEIGHT_MAX` | int (cubes) | 96 (9.6 m) | World & Map Generation | Maximum terrain column height |

**Examples (verified using the functions of `production/pathfinding-ref/camera_ref.py` with `t = (100.0, 0.9, 100.0)` and `gy = 0.9`, screen 1920 × 1080, flat land of 9 cubes = `0.9 m`):**
- Test fixture `D = 100`, yaw 0, pitch 32° on flat land of 9 cubes (`T = (100, 0.9, 100) m`): the camera is at `(100.0, 53.89, 184.80)`; with yaw 90° it is at `(184.80, 53.89, 100.0)`.
- Projected villager height (1.8 m, pitch 32°, 1080 p): at default `D = 87 m`, `visible_h = 36.98 m` and a villager is **45.07 px**; at `D = 15 m`: **276.09 px**; at `D = 100 m`: **39.15 px**; at `D = 260 m`: **14.97 px**; exact 45 px requires **87.13 m**.
- Pan speed: `5.25 m/s` at 15 m, **`30.45 m/s` at 87 m** (`35 m/s` at 100 m), `91 m/s` at 260 m. The 204.8 m map side takes about `6.7 s` to cross at 87 m (about `6 s` at 100 m).
- Ground picking (test fixture `D = 100`, yaw 0, pitch 32°, flat land of 9 cubes = `0.9 m`, `T = (100, 0.9, 100) m`): pixel (959, 539) at the screen centre picks tile (62, 62) (target `(100, 0.9, 100)` is in tile 62); pixel (960, 100) at the top picks tile (62, 34); pixel (960, 1000) at the bottom picks tile (62, 79); pixel (100, 539) at the left picks tile (41, 62).
- Zoom: from default `87 m`, one notch out gives `97.44 m`, one in gives `77.68 m`, and `87 → 260` takes `9.7` notches. From the AC 4 fixture `100 m`, one notch out gives `112.0 m`, one in gives `89.29 m`, `100 → 260` takes `8.4` notches, and holding zoom-out for `1 s` (`5` notches) multiplies `D_wanted` by `1.12^5 = 1.7623` (`100 → 176.23 m`; zoom-in `100 → 56.74 m`).
- On raised ground at height `3.9 m` (39 cubes, `3.0 m` above the `0.9 m` target plane, test fixture `D = 100`), the centre ray hits at `(99.98, 3.9, 104.77)` (tile `(62, 65)`): the ray meets the higher ground earlier and nearer to the camera than on the `0.9 m` flat ground.
- Clearance fixture: target on lowland `y = 0.9 m`, `D = 15 m`, pitch 25° gives unraised `cam_y = 0.9 + 15 × sin(25°) = 7.24 m`; over a 96-cube (`9.6 m`) mountain column, `cam_y` is raised to `9.6 + 1.5 = 11.1 m`.

## Edge Cases

- **If the target would leave the map**: it is clamped to the map; the camera may look at the very edge and sees the sea or sky beyond (the ground beyond the edge is not drawn).
- **If the camera would be under the ground or inside a mountain**: it is raised (Core Rule 7). If this changes the pitch beyond 55°, the pitch limit does not apply to the clearance: the clearance wins.
- **If the camera is outside the map** (large `D`, yaw looking from outside): the clearance uses the nearest edge column's height; the far plane is large enough to include the whole map.
- **If the window loses focus or the mouse button is released outside the window**: all held keys and buttons are cleared (Core Rule 13), so no pan or drag stays active.
- **If the mouse is at the screen edge and a selection box or a drag is active**: edge scrolling is suspended while a drag or a box is active.
- **If the mouse leaves the window or is on another monitor**: no edge scrolling.
- **If a text field has the focus**: W, A, S, D, Q, E, H, `+`, `−` are letters, not camera keys.
- **If two inputs conflict** (a key pan and a grab drag): both apply and add up; no priority is needed.
- **If the player zooms while a focus move is running**: the focus move is cancelled (the player's input wins) and the camera zooms from where it is.
- **If a frame is very long** (more than 0.1 s): `dt` is clamped to 0.1 s, so the camera moves at most 0.1 s worth.
- **If the ray points above the horizon or leaves the map**: `pick_ground` returns none.
- **If two entities overlap on screen**: `pick_entities` returns both, nearest first (Selection & Commands chooses).
- **If an entity is hidden by a mountain**: it is not returned by `pick_entities` or `pick_box` (Core Rules 16 and 17); whether the player may see through relief is Selection & Danger Overlays' decision (Open Questions of Voxel Rendering & Models).
- **If the game is paused**: the camera, the picking and the input work as usual (real time).
- **If the resolution or the window size changes**: the vertical FOV stays 24°; pixel-based thresholds (6 px, 10 px) are scaled by the interface scale (100 / 125 / 150 %).
- **If a binding conflict is created by rebinding**: the change is refused or the other action is cleared after the player is told; never two actions on one key in one context.
- **If the player picks a tile at the very edge of the map**: the tile is returned only if it is inside the map; otherwise none.

## Dependencies

| System | Type | Notes |
|---|---|---|
| Voxel Rendering & Models | Hard | Existing drawn-model size/position, occupied bounds and presentation transforms. NEW REQUIRED CONTRACT, PENDING upstream adoption: the snapshot lifetime, per-entity fields and read-only posed filled-cube access specified in Core Rule 18 here (Open Questions). The requirements of its Core Rule 18 (far plane, clearance) are fulfilled here. |
| World & Map Generation | Hard | `ground_height_at`, `in_bounds`, `MAP_SIZE`, `WATER_LEVEL` and `HEIGHT_MAX`. |
| Simulation Core | Soft (read-only) | Read-only guarantee only (drawn positions are read via Voxel Rendering & Models; nothing is written to state, hash or command queue). |
| Selection & Commands | Downstream (depends on this) | Uses the picking functions, `consume_right_drag()` and the input map. |
| HUD & Era Panel, Selection & Danger Overlays, Time Controls, Villager Jobs and every system with hotkeys | Downstream | Register actions in the input map; the HUD takes the input before the world. |
| Menus & Settings | Downstream | Rebinding, edge-scroll and speed settings. |
| Save/Load | Soft downstream | May store the camera pose (Open Questions). |

The systems index lists Camera & Input (row 4) as depending on Voxel Rendering & Models only; it also reads World & Map Generation (the ground height, water level and map size), see Open Questions.

## Tuning Knobs

| Knob | Default | Safe range | What it changes |
|---|---|---|---|
| `PAN_SPEED_FACTOR` | 0.35 /s | 0.15 to 0.80 /s | Keyboard and edge-scroll pan speed per metre of distance `D` |
| `KEY_ROTATE_SPEED` | 1.6 rad/s | 0.8 to 3.2 rad/s | Yaw rotation speed while Q or E is held |
| `KEY_TILT_SPEED` | 0.6 rad/s | Not specified; tune after playtest | Keyboard tilt rate, clamped by `PITCH_MIN`, `PITCH_MAX` |
| `DRAG_ROTATE_SPEED` | 0.005 rad/px | 0.002 to 0.015 rad/px | Mouse-drag yaw and pitch sensitivity (`camera_drag_rotate`) |
| `ZOOM_NOTCH_FACTOR` | 1.12 | 1.05 to 1.25 | Distance multiplier per wheel notch |
| `ZOOM_KEY_NOTCHES_PER_S` | 5 notches/s | 2 to 10 notches/s | Continuous zoom rate while `+` or `−` is held (`ZOOM_NOTCH_FACTOR^(±rate × dt)`) |
| `ZOOM_SMOOTH` | 10 /s | 4 to 20 /s | Exponential smoothing rate of `D` towards `D_wanted` (higher = snappier) |
| `GROUND_SMOOTH` | 8 /s | 3 to 20 /s | Exponential smoothing rate of target height `T.y` towards `surface_height_m` |
| `CLEARANCE` | 1.5 m | 0.5 to 5.0 m | Minimum vertical margin kept between camera and terrain/water surface |
| `EDGE_PX` | 10 px | 4 to 32 px | Screen-edge scroll band width at 100% interface scale |
| `DRAG_PX` | 6 px | 3 to 16 px | Euclidean pointer movement threshold separating a click from a drag or box (at 100% scale) |
| `FOCUS_DURATION` | 0.4 s | 0.2 to 0.8 s | Duration of the cubic ease-out `focus` glide |
| `PITCH_MIN`, `PITCH_MAX` | 25°, 55° | 15° to 75° (`PITCH_MIN < PITCH_MAX`, default 32° inside) | Allowed camera tilt above the horizontal |
| `DIST_MIN`, `DIST_MAX` | 15 m, 260 m | 10 m to 300 m (`DIST_MIN < DIST_MAX`, default 87 m inside, `DIST_MAX + 289.6 < FAR`) | Allowed orbit distance range |

## Visual/Audio Requirements

- **Visual:** a soft, damped camera with no stepping; distance fog and the narrow field of view follow the art bible (long soft shadows, a diorama look). The ground beyond the map edge is not drawn. A cursor or marker on the ground for the picked tile is the interface's decision (Selection & Danger Overlays).
- **Audio:** none owned here; the listener follows the camera target (an audio decision for Audio, later).

## Game Feel

The camera must feel calm and heavy, not twitchy: panning ramps are immediate for keys (no acceleration in Milestone 1) but stop at once on release; the zoom glides over about 0.3 s (the smoothing of 10 per second); a focus move takes 0.4 s (cubic ease-out). At the default zoom (`D = 87 m`) a villager is about 45 px tall; at the closest zoom (`D = 15 m`) a villager is about 276 px tall (the player can watch one unit work); at the farthest (`D = 260 m`) about 196 m horizontally and 236 m north–south are in view, framing most of the village and the surrounding mountains. A click must land on a filled cube of the drawn pose, within the forward-depth interval of Core Rule 8, ignoring clipped cubes and using the first remaining hit, so the hit region equals the visible silhouette up to cube precision. Box selection likewise accepts only centres in that interval and in front of the camera.

## UI Requirements

The input map screen (Menus & Settings) lists every action by context with its binding and a conflict warning. The edge-scroll toggle and the pan speed multiplier are settings. A **key reminder** for the camera keys is shown on a first-time hint (Tutorial & Onboarding).

## Cross-References

| This document says | Source | File |
|---|---|---|
| The far plane at least 290 m, the camera above the ground and never inside a mountain | Voxel Rendering & Models, Core Rule 18 | `design/gdd/voxel-rendering-models.md` |
| One cube 10 cm, one tile 16 cubes = 1.6 m; occupied bounding box; water surface at `WATER_LEVEL` | Voxel Rendering & Models, Core Rules 3, 5 and 17 | `design/gdd/voxel-rendering-models.md` |
| The strategy camera about 32° pitch, FOV 24°, a unit about 45 px tall; keyboard use for camera and selection | Art bible | `design/art/art-bible.md` |
| `ground_height_at` (sub-tile units → cubes), `MAP_SIZE`, `WATER_LEVEL` (8 cubes), `HEIGHT_MAX` (96 cubes), the map 204.8 m on a side | World & Map Generation | `design/gdd/world-map-generation.md` |
| The drawing lags the simulation by one tick; `prev_pos`, `curr_pos` | Simulation Core, Core Rule 10 and Game Feel | `design/gdd/simulation-core.md` |
| The web prototype's camera (pan, grab drag threshold 6 px, rotate, zoom) | Prototype | `src/input/camera.ts` |
| Orbit placement (`cam_pos`), screen ray (`ray`), unbounded flat-plane intersection (`hit_flat`), tile conversion (`tile`), vertical projection (`project_y`, `villager_px`) and distance for projected height (`dist_for_px`); span helpers `visible_h`, `px_per_m` | Implemented reference helpers; scope and fixture overrides below | `production/pathfinding-ref/camera_ref.py` |
| NEW REQUIRED CONTRACT, PENDING upstream adoption: per-frame immutable snapshot and posed filled-cube access (Core Rule 18 here); current upstream promises cover drawn size/position, occupied bounds and presentation transforms only | Voxel Rendering & Models, Interactions and Rules 5, 9, 10, 17; adoption tracked in Open Questions | `design/gdd/voxel-rendering-models.md` |

The fixtures with ground height `0.9 m` override the older zero-height target and flat-plane defaults in the reference's main block: use `t = (100.0, 0.9, 100.0)` and `hit_flat(..., gy=0.9)`. Use `villager_px` and `dist_for_px` for vertical-object heights; the older main-block `1.8 * px_per_m` output omits vertical foreshortening. Analytic fixtures for terrain traversal, snapshot picking, box picking, clearance, focus and input dispatch are not implemented in the reference and must be added when those criteria are implemented, including ACs 13, 18, 21 and 22.

## Acceptance Criteria

Type: **A** = automated test (gdUnit4), **R** = review or screenshot, **N** = provisional pending upstream contract adoption (intended automated test). “Testable now” means criteria needing only ground, camera, input and synthetic data can be tested independently of the pending renderer contract; it does not mean tests have been implemented or run. Every criterion using the draw snapshot or filled-cube access (13, 14a, 14b, 22 and 24) is provisional N until Voxel Rendering & Models adopts the Rule 18 contract, even if a synthetic snapshot adapter could exercise its geometry in isolation. Fixtures use the screen 1920 × 1080 and, where implemented, the helpers of `production/pathfinding-ref/camera_ref.py` (with `t = (100.0, 0.9, 100.0)` and `gy = 0.9` for the flat-land test fixture). Where a fixture uses `D = 100 m`, it is a test fixture distance (the default camera distance is `87 m`).

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN flat land of 9 cubes (`surface_height_m = 0.9 m`), the target `T = (100, 0.9, 100) m`, yaw 0, pitch 32° and test fixture `D = 100 m`, WHEN the camera is placed, THEN its position is `(100.0, 53.89, 184.80)` within `0.01 m`, and with yaw 90° it is `(184.80, 53.89, 100.0)` within `0.01 m`. | A |
| 2 | GIVEN the same test-fixture camera on flat land of 9 cubes (`surface_height_m = 0.9 m`, `T = (100, 0.9, 100) m`), WHEN `pick_ground` is called for the pixels (959, 539), (960, 100), (960, 1000) and (100, 539), THEN the tiles are (62, 62), (62, 34), (62, 79) and (41, 62). | A |
| 3 | GIVEN a ray that points above the horizon or leaves the map, WHEN `pick_ground` is called, THEN it returns none; GIVEN a ground that rises to a hill, THEN `pick_ground_hit` returns the first ground point and `pick_ground` returns its tile (a hill hides the ground behind it); GIVEN a river tile (`column_height < WATER_LEVEL`), THEN the ray hits the water surface at `0.8 m` (`WATER_LEVEL × 0.1`). | A |
| 4 | GIVEN independent in/out cases each reset to `D = D_wanted = 100 m`, WHEN one wheel notch out and one in are applied from rest and the smoothing has settled for `1 s` (60 frames of 1/60 s), THEN the distances are `112.0 m` and `89.29 m` within `0.01 m`; GIVEN `D` 260 m and a notch out, THEN it stays 260 m; GIVEN `D` 15 m and a notch in, THEN it stays 15 m. | A |
| 5 | GIVEN one frame of 1/60 s with a wanted distance 112 m and a real distance 100 m, WHEN the camera updates, THEN the distance becomes `100 + 12 × 0.1535 = 101.84 m` within 0.01 m. | A |
| 6 | GIVEN independent cases at `D = D_wanted` 15 m, 87 m and 100 m, flat height 0.9 m, target `(100, 0.9, 100) m`, yaw 0, no other input and 60 frames of 1/60 s, WHEN W is held for 1 s, THEN the target moves `5.25 m`, `30.45 m` and `35.0 m` forward on the ground within `0.01 m`, and W with D together moves `1 / √2` (`0.7071`) of each per axis (`3.71 m`, `21.53 m` and `24.75 m` per axis, within `0.01 m`; a diagonal is not faster). | A |
| 7 | GIVEN a target on lowland with `y = 0.9 m`, `D = 15 m` and pitch `25°` (unraised camera `y = 7.24 m`), and ground at the camera's xz reaching `9.6 m` (96 cubes), WHEN the camera is placed, THEN its height is raised to `9.6 + 1.5 = 11.1 m` and it still looks at the target; GIVEN a camera outside the map, THEN the nearest map edge column's height (clamped to sub-tile bounds `0..MAP_SIZE × 256 − 1`) is used. | A |
| 8 | GIVEN the target at the map edge and a pan outward, WHEN the camera updates, THEN the target's x and z stay within 0 and 204.8 m, and `surface_height_m` at `204.8 m` clamps to the last column (`2047`) without an out-of-bounds query. | A |
| 9 | GIVEN a right press at 100% interface scale whose pointer moves 6 px or less (Euclidean distance) and is released, WHEN the input is read, THEN it is an order click and `consume_right_drag()` returns false; GIVEN a press with a valid ground hit, every later drag frame with a valid forward grab-plane intersection in the permitted downward direction, no other camera input and room to pan within the map, WHEN it moves 7 px, THEN it pans the map and `consume_right_drag()` returns true once and then false; GIVEN instead a press over sky or outside the map with no ground hit followed by 7 px of motion, THEN there is no camera displacement and `consume_right_drag()` still returns true once and then false. Any drag over 6 px consumes the order whether or not it moved the map; invalid grab-plane frames cause no grab-pan displacement. | A |
| 10 | GIVEN a text field with the focus, WHEN W, Q or H is pressed, THEN the camera does not move; GIVEN the focus leaves, THEN the keys work again; GIVEN the window loses focus while W is held, THEN the camera stops. | A |
| 11 | GIVEN a click over a HUD panel, WHEN it is handled, THEN neither the camera nor the picking receives it. | A |
| 12 | GIVEN two actions bound to the same key in the same context by a rebinding attempt, WHEN it is applied, THEN it is refused or the other binding is cleared after a warning, and the input map never holds two actions on one key in one context. | A |
| 13 | GIVEN an immutable draw snapshot on flat 0.9 m ground, camera target `(100, 0.9, 100) m`, yaw 0, pitch 32°, `D = 87 m`, previous villager position `(100, 0.9, 100)`, current simulation position `(101.25, 0.9, 100)` (200 sub-tile units/tick east), alpha 0.5 gives drawn position `(100.625, 0.9, 100)`. Use a synthetic filled 6 × 18 × 6 cube villager test model, centred in xz with bottom at 0.9 m (0.6 m wide, 1.8 m tall); the sibling specifies height and cube scale but does not specify villager width, so 0.6 m is a fixture assumption. THEN horizontal projected bounds are previous `[950.6163, 968.3837]`, drawn `[968.9627, 986.8915]`, current `[987.1602, 1005.3992]` px (pixel-index coordinates, about 29.2012 px/m at target depth). Pixel `(978, 515)` hits a filled cube of the drawn model; the ray passes `(100.630906, 1.8, 99.863600) m`. Negative controls: the same query with the model placed at either previous or current position returns no entity. Repeating the query on the same snapshot returns the same answer without changing simulation/hash/RNG; changing alpha requires a new snapshot. | N |
| 14a | GIVEN entities whose filled cubes the query ray crosses within the Rule 8 depth interval and no nearer ground occlusion, WHEN `pick_entities` is called, THEN every such entity is returned nearest first by clipped `t_near`, ties by ascending id. For near entity id 20 and farther entity id 10, the result is `[20, 10]`; equal `t_near` gives `[10, 20]`. A unit behind nearer mountain ground on the same ray is excluded. | N |
| 14b | GIVEN near entity id 20 and farther entity id 10 whose occupied-box centres are inside the rectangle, in front of the camera, within the Rule 8 depth interval and not occluded by nearer ground along each ray to its centre, WHEN `pick_box` is called, THEN it returns `[10, 20]` in ascending id order. A centre outside the rectangle or depth interval, behind the camera or behind nearer mountain ground on its centre ray is excluded. | N |
| 15 | GIVEN a focus request from `(100, 0.9, 100) m` to `(110, 3.9, 100) m` while the camera is at rest, with Rule 6 height smoothing suspended during full-vector focus easing, WHEN 0.4 s have passed, THEN the target is at the requested place (following cubic ease-out) and yaw, pitch and distance are unchanged; GIVEN the player pans in the middle, THEN the focus is cancelled at once. | A |
| 16 | GIVEN a paused game, WHEN the player pans, rotates and zooms, THEN the camera moves as usual, the simulation state hash is unchanged and no command is queued. | A |
| 17 | GIVEN a frame of 0.5 s, WHEN the camera updates, THEN `dt` is clamped to 0.1 s. | A |
| 18 | GIVEN `D = 260 m`, a target at each map corner and all allowed yaw/pitch values, WHEN the placed camera includes clearance lift, THEN every map bounding-box vertex has forward camera depth below `FAR = 600 m` (geometric containment check; lateral frustum containment is not required). Retain a screenshot to check visible ground does not vanish from clipping. | A + R |
| 19 | GIVEN the default camera (`D` 87 m, pitch 32°) and a villager (1.8 m) standing at the target, WHEN a screenshot is taken at 1080 p, THEN the villager is about 45 px tall (within 5 px) and the lead confirms the diorama look; GIVEN `D` 15 m, THEN about 276 px (within 15 px). | R |
| 20 | GIVEN independent cases reset to `D = D_wanted = 100 m`, WHEN the zoom-out key (`−`) is held for 1 s (60 frames of 1/60 s), THEN `D_wanted` becomes `100 × 1.12^5 = 176.23 m` within `0.01 m`; WHEN the zoom-in key (`+`) is held for 1 s from 100 m, THEN `D_wanted` becomes `100 / 1.12^5 = 56.74 m` within `0.01 m`; a 0.1 s tap (six frames of 1/60 s) multiplies `D_wanted` by exactly `1.12^0.5` out or `1.12^-0.5` in, with no initial notch and identical results with OS key-repeat events injected. | A |
| 21 | GIVEN a low-level column-traversal fixture (local traversal distances, before applying camera-depth clipping), ray start `(0.095, 0.999, 0.190) m`, direction `(2/3, −1/3, 2/3)`, column `[0.1,0.2) × [0.1,0.2)` at surface 1.0 m and neighbours at 0.9 m, THEN the first hit is that raised column at `s = 0.0075 m`, point `(0.1, 0.9965, 0.195) m`; it is never skipped despite being exited at `s = 0.015 m`. Test exact edge/corner equal hits resolve lower z, then lower x. | A |
| 22 | GIVEN a model with an empty corner inside its occupied box, THEN a ray through that empty corner returns no entity, while a ray through a filled cube returns it unless nearer ground occludes it. | N |
| 23 | GIVEN pitch 32° and keyboard-only input at 60 fps, THEN Page Up increases pitch at 0.6 rad/s and clamps exactly at 55° after a 1 s hold; Page Down from 32° clamps exactly at 25° after a 1 s hold; continued holds never exceed either limit. Pan, Q/E rotation, tilt, continuous zoom and H home all work without a mouse. | A |

| 24 | GIVEN a synthetic posed filled-cube snapshot, `D = 87 m` and an unobstructed centre ray (forward depth equals unit-ray distance), with one filled cube intersecting the ray only at depths 5.0–5.1 m and the next crossing the near plane at depths 8.65–8.75 m, WHEN `pick_entities` is called, THEN the first cube is ignored and the crossing cube is returned with clipped `t_near = 8.7 m`; removing the crossing cube returns the next filled cube behind the near boundary, if any. Geometry wholly beyond the far plane is excluded. A box centre before the near plane or beyond the far plane is excluded; centres on either boundary are depth-eligible. Ground-hit candidates use the same clipping interval and first-remaining-hit rule. This criterion is provisional N until renderer contract adoption, even with a synthetic snapshot adapter. | N |

Coverage: 1, 4, 5, 6, 20 cover the camera, pan and zoom formulas (wheel and held key); 2, 3, 21 cover ground and water picking; 7, 8 cover clearance and the map/sub-tile clamp; 9-12 cover the input rules; 14a and 14b provisionally cover separate entity-ray and box ordering, containment and occlusion; 13, 22 and 24 provisionally cover snapshot repeatability, filled-cube picking and clipping (all five are N, pending renderer contract adoption); criteria needing only ground, camera, input and synthetic data are testable now as defined above; 23 covers keyboard tilt and limits; 15, 16, 17 cover focus, real time and the frame clamp; 18, 19 cover the draw distance and the look.

## Open Questions

- **Renderer snapshot contract adoption (owner: Voxel Rendering & Models).** At its next revision, adopt the NEW REQUIRED CONTRACT in Core Rule 18 here and add it to its Camera & Input Interactions row and its Dependencies: once-per-rendered-frame construction after interpolation, immutability and validity until the next frame is built, all drawn-entity fields, occupied bounds and read-only posed filled-cube access. Ground heights remain World's `ground_height_at`. Until upstream adoption, every criterion using the draw snapshot or filled-cube access is provisional, typed N: AC 13 (snapshot repeatability), AC 14a and 14b (entity and box picking), AC 22 (filled cubes and the empty-corner control) and AC 24 (clipping). A synthetic snapshot adapter may exercise isolated geometry but does not remove this provisional status. Criteria needing only ground, camera, input and synthetic data are testable now as defined in Acceptance Criteria. Align this contract before implementing those picking criteria.

- **Missing downstream GDDs.** Selection & Commands, HUD & Era Panel, Selection & Danger Overlays, Time Controls, Villager Jobs, Menus & Settings and Save/Load have no GDD in the top-level inventory and are Not Started in the systems index. Their owners must specify their downstream contracts when those GDDs are written; index/registry and World Interactions alignment remain the separate follow-ups below.

- **Zoom towards the cursor.** Milestone 1 zooms towards the screen centre (the target). Zooming towards the cursor is common in strategy games; it changes the target on every zoom. Decide after the first playtest.
- **Saving the camera.** Whether the camera pose is saved with a save (Save/Load, UI data outside the state hash) or the view always starts at the Chief's Hut.
- **Edge scrolling default.** On by default in the prototype; in a windowed game it can be annoying. The default and the setting are for Menus & Settings.
- **Pitch and zoom limits.** 25° to 55° and 15 m to 260 m are starting values to confirm with a prototype and the art bible's screenshots (criteria 18, 19).
- **Seeing through mountains.** Whether units and buildings behind relief are shown (a silhouette) is Selection & Danger Overlays' decision (Open Questions of Voxel Rendering & Models). This document picks only what is visible.
- **Camera follow.** A "follow the selected unit" mode is not in Milestone 1.
- **Systems index and registry alignment.** Row 4 of `systems-index.md` lists only Voxel Rendering & Models as a dependency; World & Map Generation should be added at the next index edit (and `world-map-generation.md` Interactions can list Camera & Input at its next revision). Upon approval, `design/registry/entities.yaml` `referenced_by` lists for `sub_tile_units`, `tile_cubes`, `cube_size_m`, `map_size_tiles`, `water_level_cubes` and `ground_column_height` should add `design/gdd/camera-input.md`.
- **Touch and gamepad.** Not planned (art bible). The input map is built so that a controller scheme could be added as new bindings.
