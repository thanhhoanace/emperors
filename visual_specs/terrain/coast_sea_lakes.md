# Coast, Sea, Lakes

## Use When

Use for ocean, coastlines, lakes, shoreline transitions, islands, naval markers, and water depth colors.

## Read With

* `VISUAL_SOT.md`
* `visual_specs/terrain/rivers.md`
* `gates/VISUAL_GATES.md` VIS-01

## Target Read

Sea and lakes anchor the map shape. Coastlines must be obvious from overview and detailed enough at strategy zoom.

## Three.js Implementation Notes

* Use darker water in deep sea/lake centers and lighter shallows near coast.
* Add a narrow shore transition band: sand/grass/water, foam, or light edge.
* Keep water material calm and readable; avoid high-frequency animated noise.
* If using transparency, ensure depth sorting does not hide units/borders/shore.
* Use broad water surfaces, not many tiny water tiles with visible seams.

## Data Inputs

* coastline polygons or water tiles;
* lake polygons;
* river endpoints;
* ports/naval army positions;
* shore biome.

## Anti-patterns

* water same value as land;
* harsh hard edge with no shore transition;
* visible seams between water tiles;
* bloom/reflection so bright it hides map info;
* coast hidden by UI panels.

## Audit Fields

```json
{
  "water": {
    "seaMeshCount": 0,
    "lakeMeshCount": 0,
    "coastTransitionCount": 0,
    "waterTileSeamCount": 0,
    "overbrightWaterRatio": 0
  }
}
```

## Required Evidence

* `screenshots/overview.png`
* `screenshots/strategy.png` at coast or lake
* water renderer function/group name
* `window.__visualAudit().water`
