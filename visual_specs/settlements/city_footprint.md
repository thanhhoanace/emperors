# City Footprint

## Use When

Use for cities, citadels, capitals, wonders, city labels, settlement clusters, city scale, and city-ground integration.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-04
* `visual_specs/settlements/walls_gates.md`
* `visual_specs/settlements/houses_districts_farms.md`
* `visual_specs/settlements/roads_routes.md`

## Target Read

A city is a place, not an icon.

From strategy/close view, it should read as:

* city core;
* walls/gates or boundary;
* houses/district blocks;
* roads connected to map routes;
* farms or improvements around it;
* faction banner/plaque;
* local shadow and footprint on terrain.

## Three.js Implementation Notes

* Use a `settlementGroup` per city, parented under a stable map group.
* Compose cities from reusable instanced/merged primitives or licensed GLBs.
* Ground all child meshes to terrain height. No floating city objects.
* Scale by city importance: capital > major city > minor city > camp.
* Use a city base/plaza/farm/road footprint to visually anchor buildings.
* Use faction color on banner/plaque, not every building surface.
* Do not use one giant pagoda/tower as the whole city.

## Data Inputs

* city position;
* city tier/importance;
* owner faction;
* population/prosperity/damage/siege state;
* road/river adjacency;
* selected/focused state.

## Anti-patterns

* standalone brown monolith;
* one oversized building as city;
* city marker floating above terrain;
* rectangular placeholder slabs without meaning;
* city label covering the city footprint;
* city smaller than nearby tree clutter.

## Audit Fields

```json
{
  "settlements": {
    "cityCount": 0,
    "clusteredCityCount": 0,
    "singleIconCityCount": 0,
    "floatingCityCount": 0,
    "placeholderBlockCount": 0,
    "cityWithRoadConnectionCount": 0,
    "cityWithFactionBannerCount": 0
  }
}
```

## Required Evidence

* `screenshots/strategy.png` near city cluster
* `screenshots/close.png` near selected city or wonder
* settlement renderer function/group name
* `window.__visualAudit().settlements`
