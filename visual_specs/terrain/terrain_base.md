# Terrain Base

## Use When

Use for plains, hills, desert, neutral/unknown terrain tint, map-wide color, terrain mesh, elevation, fog, and grid dominance.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-01
* `TECH_DESIGN.md` Rendering Pipeline

## Target Read

The first read must be a bright 3D terrain diorama, not a beige board.

Active/known territory:

* saturated greens, warm earth, blue water, readable shadows;
* local features visible at overview;
* terrain relief visible without labels.

Unknown/neutral territory:

* can be desaturated, sepia, parchment-like, or lower detail;
* must still preserve coast, river, mountain, forest, desert, and hill shapes;
* must not make the whole map look flat beige.

## Three.js Implementation Notes

* Prefer one merged `BufferGeometry` terrain mesh or chunked meshes by map region.
* Use vertex colors or small repeatable legal textures per biome.
* Use `MeshStandardMaterial` with `vertexColors: true`, high roughness, low metalness.
* Compute normals after elevation changes.
* Use broad color bands plus elevation before adding props.
* Keep hex/grid as a faint overlay above terrain, not the primary surface.
* Use deterministic height offsets for overlay layers to avoid z-fighting.

Recommended material baseline:

```js
new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.85,
  metalness: 0,
  flatShading: true
});
```

## Data Inputs

* biome per province/hex/tile;
* elevation/terrain class;
* ownership/known/unknown state;
* selected/focused faction state.

## Anti-patterns

* full-map parchment background as final render;
* terrain identifiable only through labels;
* visible debug grid stronger than terrain;
* one flat material for all land;
* fog or grading that hides biome identity.

## Audit Fields

```json
{
  "terrain": {
    "biomeCount": 0,
    "heightVariation": 0,
    "paleOrGrayDominanceRatio": 0,
    "gridDominanceRatio": 0,
    "knownRegionSaturationRatio": 0
  }
}
```

## Required Evidence

* `screenshots/overview.png`
* `screenshots/strategy.png`
* `window.__visualAudit().terrain`
