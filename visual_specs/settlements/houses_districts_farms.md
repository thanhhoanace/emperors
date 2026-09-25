# Houses, Districts, Farms, Improvements

## Use When

Use for residential clusters, district buildings, markets, farms, camps, mines, wonders, scaffolding, and local city detail.

## Read With

* `visual_specs/settlements/city_footprint.md`
* `visual_specs/terrain/terrain_base.md`

## Target Read

Settlement detail should make the map feel inhabited while keeping strategic readability.

## Three.js Implementation Notes

* Cluster small buildings around a city core with irregular spacing.
* Use farms and improvements as ground-footprint props, not floating icons.
* Keep district/wonder scale intentional and grounded on a plaza/base.
* Use repeated legal assets through instancing/merging when counts grow.
* Use roads/paths to connect houses, farms, gates, and main routes.
* Use small prop variation: roof color, rotation, scale, layout.

## Data Inputs

* city tier;
* faction owner;
* city prosperity/damage;
* nearby biome;
* improvement/resource type.

## Anti-patterns

* scattered props with no road/base relationship;
* farms as flat unreadable stickers;
* wonder floating or disconnected from city;
* too many unique meshes/materials;
* detail density hiding unit/action markers.

## Audit Fields

```json
{
  "settlements": {
    "houseClusterCount": 0,
    "districtCount": 0,
    "farmPatchCount": 0,
    "improvementCount": 0,
    "ungroundedBuildingCount": 0
  }
}
```

## Required Evidence

* `screenshots/strategy.png`
* `screenshots/close.png`
* district/improvement renderer function/group name
* `window.__visualAudit().settlements`
