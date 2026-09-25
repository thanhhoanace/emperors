# Walls and Gates

## Use When

Use for city walls, gates, towers, citadel boundaries, siege rings, and wall scale.

## Read With

* `visual_specs/settlements/city_footprint.md`
* `visual_specs/units_actions/event_markers.md`

## Target Read

Walls and gates should communicate fortified control without becoming rectangular placeholder blocks.

## Three.js Implementation Notes

* Build walls as low segments following city footprint, not as tall slabs.
* Use towers/gates at logical entrances and route connections.
* Keep wall height below major city core/wonder focal points.
* Use warm stone/wood material with bevel/facet variation.
* Siege marker should wrap outside wall footprint, not cover wall geometry.
* Reuse wall segment geometry and material.

## Data Inputs

* city tier;
* city footprint radius/polygon;
* road entry direction;
* siege/selected/damage state.

## Anti-patterns

* huge rectangular wall slabs;
* wall ring floating above ground;
* walls that hide houses or labels;
* identical block repeated with no gates/towers;
* siege ring and wall z-fighting.

## Audit Fields

```json
{
  "settlements": {
    "walledCityCount": 0,
    "gateCount": 0,
    "oversizedWallCount": 0,
    "floatingWallCount": 0,
    "wallPlaceholderBlockCount": 0
  }
}
```

## Required Evidence

* `screenshots/close.png` at a fortified city
* wall/gate renderer function/group name
* `window.__visualAudit().settlements`
