# Rivers

## Use When

Use for river paths, banks, crossings, bridges, water color, river-road interaction, and river continuity.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-01
* `visual_specs/terrain/coast_sea_lakes.md`

## Target Read

Rivers are continuous geographic features. They should curve through terrain and visually explain movement constraints, supply, city placement, and battle fronts.

## Three.js Implementation Notes

* Prefer spline/ribbon meshes over disconnected per-tile segments.
* Use `CatmullRomCurve3` or equivalent path smoothing from data points.
* River mesh should sit slightly above terrain or be cut into a shallow channel.
* Use separate bank/shore blend material with lower opacity.
* Use blue/teal water, not gray/yellow unless explicitly representing muddy river water with readable blue-green undertone.
* Disable `depthTest: false` unless there is a proven reason; solve z-fighting with offsets/material polygon offset.
* Width must be readable but not road-like. Major rivers can be wider than minor tributaries.

## Data Inputs

* river path control points;
* river type/importance;
* coast/lake connection;
* bridges/crossings;
* city/road intersection points.

## Anti-patterns

* broken river segments;
* rivers that do not connect to lake/coast;
* gray road-like river material;
* oversized river ribbon covering terrain;
* z-fighting flicker with roads/borders.

## Audit Fields

```json
{
  "water": {
    "riverSegmentCount": 0,
    "brokenRiverCount": 0,
    "coastConnectedRiverCount": 0,
    "grayRiverMaterialCount": 0,
    "riverRoadOverlapCount": 0
  }
}
```

## Required Evidence

* `screenshots/overview.png`
* `screenshots/strategy.png` around a river-city-road area
* river renderer function/group name
* `window.__visualAudit().water`
