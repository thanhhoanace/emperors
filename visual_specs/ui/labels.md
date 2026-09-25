# Labels

## Use When

Use for city labels, province labels, faction plaques, army labels, event labels, collision, zoom-level priority, and CSS2D/sprite label rendering.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-05
* `visual_specs/ui/borders_ownership.md`

## Target Read

Labels explain the map; they must not become the map.

## Zoom Priority

* Overview: major cities, major regions, faction/city banners only.
* Strategy: cities, selected factions, active front/action labels.
* Close: selected city/army/leader/action detail.

## Implementation Notes

* Use faction-colored plaques/banners for city labels.
* Use white or light text with dark outline/drop shadow.
* Use collision avoidance or strict label caps.
* Hide lower-priority labels when zoomed out.
* Keep labels above terrain/actions but below modal/major UI.
* Never let labels cover city cores, army facing, battle markers, or mountain passes.

## Data Inputs

* camera zoom/view;
* city/army/event priority;
* selected/focused object;
* faction owner;
* screen-space bounding boxes if collision exists.

## Anti-patterns

* all labels visible at once;
* floating plain debug text as final UI;
* label overlap clusters;
* labels without contrast on terrain;
* labels hiding active movement/battle.

## Audit Fields

```json
{
  "labels": {
    "labelCount": 0,
    "majorLabelCount": 0,
    "minorLabelCount": 0,
    "labelOverlapCount": 0,
    "debugLabelCount": 0,
    "hiddenByZoomCount": 0
  }
}
```

## Required Evidence

* `screenshots/overview.png`
* `screenshots/strategy.png`
* label renderer function/group name
* `window.__visualAudit().labels`
