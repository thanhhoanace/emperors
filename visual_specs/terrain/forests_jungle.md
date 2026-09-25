# Forests and Jungle

## Use When

Use for forest, jungle, bamboo, tree props, canopy density, tree scale, biome masses, and vegetation performance.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-03
* `visual_specs/terrain/terrain_base.md`

## Target Read

Forests and jungles must read as biome masses from overview, not as evenly spaced decorative dots.

Forest:

* darker green mass;
* conifer/broadleaf silhouette;
* visible canopy cluster.

Jungle/bamboo:

* denser, warmer, thicker foliage;
* irregular edge;
* higher density near center.

## Three.js Implementation Notes

* Use `InstancedMesh` for repeated tree variants when possible.
* Use 4-6 variants via geometry/material scale, rotation, or asset variants.
* Place instances with density falloff: dense center, sparse irregular edge.
* Avoid grid-aligned placement. Add seeded jitter.
* Keep tree scale below city/wonder dominance.
* For distant overview, consider merged canopy mass/LOD instead of all individual trees.
* Reuse materials; do not clone unique materials per tree unless needed for variation.

## Data Inputs

* biome areas/polygons;
* forest/jungle density;
* city/road/river clearance;
* camera/view mode for LOD.

## Anti-patterns

* one tiny tree per hex;
* cyan/bright particle-like tree dots;
* evenly spaced tree grid;
* trees larger than citadels/city blocks;
* too many cloned GLBs causing FPS collapse.

## Audit Fields

```json
{
  "forests": {
    "clusterCount": 0,
    "instanceCount": 0,
    "evenGridPatternCount": 0,
    "oversizedTreeCount": 0,
    "variantCount": 0,
    "lodActive": false
  }
}
```

## Required Evidence

* `screenshots/overview.png`
* `screenshots/strategy.png` around a dense forest/jungle
* forest renderer function/group name
* `window.__visualAudit().forests`
