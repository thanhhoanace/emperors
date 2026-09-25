# Movement Paths

## Use When

Use for army movement, arrows, route progress, retreat paths, supply lines, and travel animation.

## Read With

* `visual_specs/units_actions/armies.md`
* `visual_specs/settlements/roads_routes.md`
* `gates/VISUAL_GATES.md` VIS-06

## Target Read

Movement must be visible on the map. The user should not need the event log to know who is moving where.

## Three.js Implementation Notes

* Use path ribbon/line plus arrow head or repeated chevrons.
* Path should follow roads/passes when data exists.
* Show progress with a moving pulse, dashed offset, or marker interpolation.
* Retreat paths use dashed/desaturated or warning color.
* Supply lines are thinner and lower priority than active movement.
* Parent visuals under `actionGroup`.
* Avoid creating/destroying path meshes every frame; update uniforms/progress values.

## Data Inputs

* active action path points;
* start/target;
* progress 0..1;
* action type: march, retreat, supply, reinforce;
* faction owner.

## Anti-patterns

* movement only in event feed text;
* path hidden under terrain/border;
* giant arrow covering cities;
* path ignores roads/passes when available;
* no distinction between march/retreat/supply.

## Audit Fields

```json
{
  "actions": {
    "activeMovementCount": 0,
    "visibleMovementCueCount": 0,
    "pathWithArrowHeadCount": 0,
    "pathWithProgressCount": 0,
    "hiddenPathCount": 0
  }
}
```

## Required Evidence

* `screenshots/strategy.png` with active movement
* sample active action state
* movement renderer function/group name
* `window.__visualAudit().actions`
