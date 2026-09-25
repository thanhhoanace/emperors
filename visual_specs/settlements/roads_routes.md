# Roads and Routes

## Use When

Use for roads, route ribbons, bridges, paths inside settlements, supply lines, and route/terrain interaction.

## Read With

* `visual_specs/terrain/rivers.md`
* `visual_specs/settlements/city_footprint.md`
* `visual_specs/units_actions/movement_paths.md`

## Target Read

Roads explain connectivity. They should be visible, grounded, and narrower/subtler than rivers and borders.

## Three.js Implementation Notes

* Use spline/ribbon meshes following city/pass/bridge data.
* Road material should be dusty brown/tan with low contrast against land but visible at strategy zoom.
* Set a small Y offset or polygon offset above terrain.
* Use bridges or crossing markers where roads intersect rivers.
* Road width should be less visually dominant than major rivers and city walls.
* Avoid `depthTest: false` unless verified; prefer layer offsets.

## Data Inputs

* road/path polylines;
* city gates;
* mountain passes;
* river crossings;
* supply route state.

## Anti-patterns

* broad road ribbons like highways;
* road and river same color/value;
* road floating visibly over terrain;
* road hidden under border glow;
* road crossing river with no bridge/crossing cue.

## Audit Fields

```json
{
  "roads": {
    "roadSegmentCount": 0,
    "overwideRoadCount": 0,
    "riverCrossingWithoutBridgeCount": 0,
    "floatingRoadCount": 0,
    "grayRoadMaterialCount": 0
  }
}
```

## Required Evidence

* `screenshots/strategy.png` with city-road-river interaction
* road renderer function/group name
* `window.__visualAudit().roads`
