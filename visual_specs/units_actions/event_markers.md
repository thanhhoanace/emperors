# Event Markers

## Use When

Use for battle, siege, diplomacy, betrayal, intrigue, domestic policy, rebellion, major event banners, camera focus cues, and event marker priority.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-06
* `visual_specs/units_actions/armies.md`
* `visual_specs/ui/labels.md`

## Target Read

Major events must create map evidence. Text feed alone is not enough.

## Event Cue Matrix

| Event type | Map cue | Motion | Priority |
|---|---|---|---|
| battle_started | crossed weapons/burst marker + local ring | short pulse | high |
| siege_started | ring around city + besieger marker | slow pulse | high |
| diplomacy | soft curved line between capitals/leaders | traveling glint | medium |
| betrayal/intrigue | dark badge near city/leader | short flicker | medium |
| domestic_policy | edict/seal badge over capital | rise/fade | low/medium |
| rebellion | red/orange unrest marker on region | repeating pulse | high in region |
| supply_issue | broken route/dim supply line | dashed pulse | medium |

## Three.js Implementation Notes

* Parent markers under `actionGroup` or `eventMarkerGroup`.
* Use sprites/CSS2D for icon-like markers and simple meshes/rings for terrain-grounded markers.
* Battle/siege markers must not cover city labels or unit facing.
* Diplomacy/intrigue lines are lower intensity than battle.
* Major event banner can appear in UI, but map marker remains required.
* Use time-limited animation; dispose or recycle marker objects after event expiry.

## Data Inputs

* visible events;
* event type;
* severity/major flag;
* target city/army/faction;
* cameraFocus if present;
* event age/expiry.

## Anti-patterns

* event only in text log;
* same marker for every event type;
* marker hides the object it describes;
* particle effects that obscure terrain;
* permanent marker clutter after event expires.

## Audit Fields

```json
{
  "events": {
    "visibleEventCount": 0,
    "visibleMarkerCount": 0,
    "battleMarkerCount": 0,
    "siegeMarkerCount": 0,
    "diplomacyMarkerCount": 0,
    "expiredMarkerCount": 0
  }
}
```

## Required Evidence

* `screenshots/strategy.png` with active event marker
* sample event state
* event marker renderer function/group name
* `window.__visualAudit().events`
