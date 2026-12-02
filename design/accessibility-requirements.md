# Accessibility Requirements

> **Status**: Committed
> **Author**: owner (tier choice) + Claude (ux-designer role)
> **Last Updated**: 2026-12-02
> **Accessibility Tier Target**: Standard
> **Platform(s)**: PC (Windows; keyboard and mouse)
> **External Standards Targeted**:
> - WCAG 2.1 Level AA (text size, contrast) - Yes
> - AbleGamers CVAA Guidelines - N/A (no chat or voice features in M1; revisit with Co-op)
> - Xbox Accessibility Guidelines (XAG) - N/A
> - PlayStation Accessibility (Sony Guidelines) - N/A
> - Apple / Google Accessibility Guidelines - N/A
> **Accessibility Consultant**: None engaged
> **Linked Documents**: `design/gdd/systems-index.md`, `design/ux/interaction-patterns.md`, `design/art/art-bible.md` (Section 4 colour, Section 7 UI)
> **Template**: Accessibility Requirements

> **Why this document exists**: project-wide accessibility commitments. Per-screen notes live in
> the UX specs. If a feature conflicts with a commitment here, this document wins unless the
> owner approves a formal revision. Update it after each `/gate-check`, after any audit and
> whenever a system is added to `systems-index.md`.

---

## Accessibility Tier Definition

### This Project's Commitment

**Target Tier**: Standard (chosen by the owner on 2026-12-02).

**Rationale**: Voxelonia is a slow, calm strategy game with a pause and no reflex input, so the
main barriers are reading small text, telling colours apart, and the many mouse and keyboard
actions of a camera-and-selection game. Standard covers exactly these: adjustable interface size,
colour backups, full key remapping and no forced timing. The GDDs already set the floor (16 px at
1080p, 100/125/150 % scale, 4.5:1 contrast, nothing by colour alone, no flashing), so Standard
formalises what is designed. Comprehensive (screen reader, high-contrast mode, movable HUD) is
too costly for one developer now and is kept as an Alpha-or-later option.

**Features explicitly in scope (beyond the Standard baseline)**:
- Shape backups for every colour-coded overlay and faction mark (already required by the Selection & Danger Overlays and Voxel Rendering GDDs).
- Every game action reachable with the keyboard alone as well as the mouse (the input map already lists keyboard selection and camera keys).

**Features explicitly out of scope** (also in Known Intentional Limitations):
- Screen reader for menus (Comprehensive; Godot 4.7 AccessKit may make it cheap later).
- High-contrast mode and HUD repositioning (Comprehensive; high contrast is noted as a later setting in Selection & Danger Overlays).
- Gamepad and touch (not targeted in M1).

### Tier Definitions

| Tier | Core Commitment |
|------|----------------|
| **Basic** | Readable text, no colour-only signals, independent volume controls, no photosensitivity risk |
| **Standard** | Basic plus input remapping, adjustable text and interface size, a colourblind mode, no timed input that cannot be extended |
| **Comprehensive** | Standard plus screen reader, mono audio, reduced motion, high contrast, HUD repositioning |
| **Exemplary** | Comprehensive plus full subtitle styling, cognitive assist tools, external audit |

---

## Visual Accessibility

| Feature | Target Tier | Scope | Status | Implementation Notes |
|---------|-------------|-------|--------|---------------------|
| Minimum text size | Standard | All HUD and menu text | Designed | 16 px at 1080p (HUD GDD, art bible Section 7); scales with the interface scale (ADR-0014) |
| Text contrast | Standard | All UI text | Designed | At least 4.5:1 body text, 3:1 large text; checked on final palette values |
| Interface scale | Standard | HUD and menus | Designed | 100 / 125 / 150 %, one policy for the whole interface (ADR-0014); layouts must hold at 150 % |
| Colourblind safety | Standard | All colour-coded gameplay | Designed | Shape backup for every colour signal (art bible Section 4); a palette check in the three colourblind simulations replaces a separate mode in M1 |
| Colour-as-only-indicator audit | Basic | All UI and world | Partly designed | Table below |
| Flash / strobe | Basic | All effects | Designed | No flashing content at all (art bible Section 7); no photosensitivity warning screen needed while this holds |
| Reduced motion | Comprehensive | Danger pulse, camera and UI transitions | Designed for overlays | Selection & Danger Overlays GDD defines a `reduce_motion` setting (Menus & Settings) that replaces the pulse (at most 1 Hz) with a thick static outline; camera moves only by player input; UI fades are 150 to 250 ms |
| High contrast mode | Comprehensive | Overlays and HUD | Deferred | Noted in Selection & Danger Overlays as a later setting |

### Color-as-Only-Indicator Audit

| Location | Color Signal | What It Communicates | Non-Color Backup | Status |
|----------|-------------|---------------------|-----------------|--------|
| Selection and danger overlays | Overlay colours | Selected, hostile, danger, ghost placement | Ring, dashed ring, diamond, corner brackets, ring with centre dot (Selection & Danger Overlays accessibility paragraph) | Designed |
| Faction ownership | Tribe colours (red, blue, plum, green) | Who owns a unit or building | Faction mark shape on banner and HUD name text | To confirm in Voxel Rendering & Models |
| Resource and era HUD readouts | Green/red change tints | Gain or loss | Counters show `stock / capacity` with a fill bar and a full mark shape; gains and losses are not shown as tints in M1 | Designed (HUD GDD) |
| Placement ghost | Green/red tint | Valid or invalid position | Icon (tick or cross) and refusal reason text | To design in the build-placement spec |
| Terrain and water on the map | Palette bases | Biome, deep and shallow water | Texture of shape (voxel pattern) and Minimap legend | To confirm in Terrain GDD |

---

## Motor Accessibility

| Feature | Target Tier | Scope | Status | Implementation Notes |
|---------|-------------|-------|--------|---------------------|
| Full input remapping | Standard | Every gameplay and camera action | Planned | Godot InputMap actions only (ADR-0013); remap screen in Menus & Settings (Vertical Slice); no hard-coded keys; conflicts refused with a message |
| Keyboard-only play | Standard | All gameplay | Designed | Camera keys, `select_next` / `select_prev` (Tab), command keys; verify in the UX specs |
| Hold-to-press alternatives | Standard | Any hold input (camera drag, box select) | Planned | Camera drag and box select get a click-click alternative or keyboard equivalent |
| Rapid input | Standard | Whole game | Met by design | Nothing needs more than 3 presses per second |
| Input timing | Standard | Whole game | Met by design | No timed or reflex input; pause is always available (Time Controls) |
| Mouse-only comfort | Standard | Camera edge pan | Planned | Edge panning can be turned off; keys and drag remain |
| One-hand mode, HUD repositioning | Comprehensive | | Deferred | See limitations |

---

## Cognitive Accessibility

| Feature | Target Tier | Scope | Status | Implementation Notes |
|---------|-------------|-------|--------|---------------------|
| Pause anywhere | Basic | Whole game | Designed | Pause and speed controls always available (Time Controls); menu, focus and alert pauses exist |
| Slow pace and speed choice | Standard | Simulation | Designed | 1x, 2x, 3x speeds; the sim never forces action |
| Tutorial persistence | Standard | Tutorial & Onboarding (Vertical Slice) | Planned | Every tutorial hint can be reopened from a Help entry |
| No auto-dismiss of actionable text | Standard | Alerts and notices | Designed | Warnings and refusals stay 6 s in the message line (`WARN_SECONDS`), above the 5 s floor; purely informational notices stay 4 s (`INFO_SECONDS`) and are never the only route to an actionable fact; a log of recent alerts is an open design question |
| Objective clarity | Standard | Era goals | Designed | Current era requirements always visible in the era panel (HUD & Era Panel) |
| Cognitive load | Comprehensive | Per system | Deferred | Count of things tracked per system to be listed later |

---

## Auditory Accessibility

M1 has no voiced dialogue and Audio is an Alpha system, so only the principles are fixed now.

| Feature | Target Tier | Scope | Status | Implementation Notes |
|---------|-------------|-------|--------|---------------------|
| Independent volume controls | Basic | Music, SFX, UI buses | Planned | Menus & Settings; separate sliders persisted in settings |
| Sound never the only signal | Standard | All gameplay-relevant audio | Planned | Every alert sound has a visual alert in the HUD or on the overlay |
| Subtitles | Basic | Voiced content | N/A in M1 | Required if voiced content is ever added |

### Gameplay-Critical SFX Audit

| Sound Effect | What It Communicates | Visual Backup | Caption Required | Status |
|-------------|---------------------|--------------|-----------------|--------|
| Alert for danger to villagers or buildings | Something needs attention | Danger overlay and HUD alert entry | No (visual backup exists) | Planned |
| Era advance | A milestone was reached | Era panel change and notice text | No | Planned |

---

## Platform Accessibility API Integration

| Platform | API / Standard | Features Planned | Status | Notes |
|----------|---------------|-----------------|--------|-------|
| PC (screen reader) | Godot 4.7 AccessKit | None in M1 | Deferred | `Control.accessibility_live` and names may be added when Accessibility (Alpha) is designed; keep control names meaningful meanwhile |
| Steam (PC) | Steam Input | None | N/A | Keyboard and mouse only in M1 |
| Consoles, mobile | - | - | N/A | Not targeted |

---

## Per-Feature Accessibility Matrix

| System | Visual Concerns | Motor Concerns | Cognitive Concerns | Auditory Concerns | Addressed | Notes |
|--------|----------------|---------------|-------------------|------------------|-----------|-------|
| Camera & Input | Camera motion | Many keys, drag | Camera orientation | None | Partly | Remapping and edge-pan switch to implement |
| Selection & Commands | Selection marks | Box select, drag | Group handling | None | Partly | Keyboard selection exists; click alternative to add |
| Selection & Danger Overlays | Colour-coded rings | None | None | None | Yes | Shape backups designed |
| HUD & Era Panel | Text size, contrast | Small buttons | Information density | Alerts | Yes | Scale, 16 px floor, glyph backups |
| Time Controls | None | Hotkeys | None | None | Yes | Always pausable |
| Voxel Rendering & Models | Faction colours | None | None | None | Partly | Faction mark shapes to confirm |
| Save/Load | None | None | None | None | Yes | Menus use standard focus and scale |
| Other simulation systems | None directly | None | Economy complexity | None | Yes | No direct UI |

---

## Accessibility Test Plan

| Feature | Test Method | Test Cases | Pass Criteria | Responsible | Status |
|---------|------------|------------|--------------|-------------|--------|
| Text contrast | Contrast checker on screenshots | All HUD states | Body at least 4.5:1, large at least 3:1 | Owner + Claude | Not Started |
| Colourblind safety | Coblis simulation of screenshots | Overlays, factions, ghost | Every signal readable without colour | Owner + Claude | Not Started |
| Interface scale | Manual at 100/125/150 % | Every screen | No clipping or overlap | Claude | Not Started |
| Input remapping | Manual rebind of all actions | Play a first session | No conflicts; all actions reachable | Owner | Not Started |
| Keyboard-only | Play without a mouse | Build, select, command | All MVP actions possible | Owner | Not Started |

---

## Known Intentional Limitations

| Feature | Tier Required | Why Not Included | Risk / Impact | Mitigation |
|---------|--------------|-----------------|--------------|------------|
| Screen reader | Comprehensive | Cost; one developer | Blind players cannot play | Meaningful control names; revisit in Alpha |
| High contrast mode | Comprehensive | Later setting | Low-vision players rely on 150 % scale | Scale and strong dark outlines on overlays |
| HUD repositioning, one-hand mode | Comprehensive | Cost | Some motor needs unmet | Remapping and keyboard-only play |
| Gamepad, touch | - | Not targeted | PC keyboard and mouse only | Revisit with a port |
| Reduced-motion switch | Comprehensive | Little motion exists | Minimal | Camera moves only on input |

---

## Audit History

| Date | Auditor | Type | Scope | Findings Summary | Status |
|------|---------|------|-------|-----------------|--------|
| 2026-12-02 | Claude | Document creation | Tier choice | Standard committed by the owner | Done |

---

## External Resources

| Resource | URL | Relevance |
|----------|-----|-----------|
| WCAG 2.1 | https://www.w3.org/TR/WCAG21/ | Contrast and text sizing |
| Game Accessibility Guidelines | https://gameaccessibilityguidelines.com | Checklist by category |
| Coblis | https://www.color-blindness.com/coblis-color-blindness-simulator/ | Colourblind simulation of screenshots |

---

## Open Questions

| Question | Owner | Deadline | Resolution |
|----------|-------|----------|-----------|
| Confirm faction mark shapes and terrain/water backups | Claude | Voxel Rendering follow-up | Open |
| Add a screen reader later (Godot 4.7 AccessKit)? | Owner | Alpha | Open |
