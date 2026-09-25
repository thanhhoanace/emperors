# HUD Layout

## Use When

Use for top bar, side panels, bottom timeline/control panel, minimap, event feed layout, inspector placement, and visual density.

## Read With

* `DESIGN.md` UI Requirements
* `VISUAL_SOT.md`
* `TECH_DESIGN.md` Target UI Renderer Requirements

## Target Read

The UI is a grand strategy spectator HUD, not a SaaS dashboard and not a landing page.

It should feel like a dark war-room/sanh-chau overlay around a bright map.

## Layout Rules

* Map remains center and largest viewport element.
* Top bar is thin, edge-docked, information-dense.
* Left panel: world tracker and event feed.
* Right panel: faction/character/object status.
* Bottom panel: selected action, controls, replay, timeline.
* Minimap: optional small corner element.
* Major event banner may appear temporarily, but should not become default layout.

## Implementation Notes

* UI reads `appState`; it must not own simulation resolution logic.
* Use compact panels with dark translucent background and bronze/old-gold trim.
* Avoid nested cards and central decorative cards.
* Panels should be collapsible or modest in width if they block map reading.
* Use icons/seals/badges for repeated action/status concepts.
* Keep text small but legible; no instructional marketing copy in the main screen.

## Data Inputs

* running/paused;
* simulation time and speed;
* visible events;
* selected object;
* factions/agents status;
* camera focus/current view.

## Anti-patterns

* map used as background behind large cards;
* oversized hero text;
* white dashboard panels;
* panel covering active event/front;
* empty inspector taking large space when nothing is selected.

## Audit Fields

```json
{
  "ui": {
    "mapViewportCoverageRatio": 0,
    "topBarHeightRatio": 0,
    "leftPanelWidthRatio": 0,
    "rightPanelWidthRatio": 0,
    "bottomPanelHeightRatio": 0,
    "centralCardCount": 0
  }
}
```

## Required Evidence

* `screenshots/overview.png`
* `screenshots/strategy.png`
* UI renderer function names
* `window.__visualAudit().ui`
