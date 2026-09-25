# Mountains

> ⚠️ **Consistency note (2026-06-20):** superseded for the current build by `VISUAL_SOT.md §6` (C1/C2) and `PLAN_TERRAIN_C1C5.md`. Mountains are glTF peak ranges from `assets/models/props/drive-strategy-kit/glTF/` (Mountain_Group_1/2 + Single), not procedural cones or KayKit rocks. Follow the plan, not this shard, where they differ.

## Use When

Use for mountain ranges, cliffs, passes, ridge silhouettes, snow caps, foothills, and mountain collision with roads/rivers/cities.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-02
* `visual_specs/terrain/terrain_base.md`
* `TECH_DESIGN.md` Rendering Pipeline

## Target Read

Mountains must read as strategic terrain barriers, not decorative props.

From overview:

* connected ridge/chains visible from 30-degree strategy camera;
* visible passes/chokepoints (gap in ridge where roads pass through);
* foothill transition blending ridges into surrounding terrain;
* light and shadow creases giving depth;
* no isolated cone, black shard, or giant base plate.

From strategy view:

* ridge silhouettes readable without zoom — minimum relief must exceed terrain noise;
* pass gaps visibly open at chokepoint positions;
* mountain labels sit above ridge crests, not occluded.

From close view:

* varied peak heights and widths with faceted low-poly style;
* rocky color with warm gray/brown base (base ~`0xb5aa9d`, peaks ~`0xc4bdb2`);
* snow or bright caps only on ranges marked `snowCap: true`;
* city/road/river clearance is obvious (no mountain mesh within clearance radius).

## Architecture (Current Implementation)

Scene graph group: `mountainGroup` (name: `'mountainGroup'`).

Three mesh layers built by `buildMountainMeshes()` → `gatherMountainInstances()`:

| Layer | Mesh name | Type | Role |
|---|---|---|---|
| Foothill slopes | `mtn_foothill_base` | BufferGeometry (quads) | Broad side slopes blending ridge into terrain |
| Ridge body | `mtn_ridge_body` | BufferGeometry (quads) | Continuous stone ridge strips with shoulder-to-crest faces |
| Accent peaks | `mtn_peaks` | InstancedMesh (custom 8-sided geometry) | Sparse faceted peaks placed along ridge and at waypoints |

Placement is path-sampled from `MOUNTAINS[].peaks` polylines. Each segment is subdivided into steps, with ridge/foothill quads connecting consecutive samples and accent peaks placed sparsely along segments.

## Three.js Implementation Notes

* `InstancedMesh` for peaks with per-instance color (snow vs stone).
* `BufferGeometry` with manually pushed quad positions for ridge body and foothills.
* All meshes built once at init, no per-frame allocation.
* Separate conceptual layers:
  * `mtn_foothill_base`: semi-transparent (`opacity: 0.82`) green-gray slopes;
  * `mtn_ridge_body`: opaque warm gray stone, casts shadow;
  * `mtn_peaks`: faceted accent peaks, no receiveShadow (prevents dark blob).
* Drive placement from `MOUNTAINS[].peaks` path data — NOT random independent props.
* Preserve `STRATEGIC_PASSES` as explicit gaps via `isPointNearAnyPass()` with threshold ~0.42.
* Collision avoidance: cities (r=0.6), rivers (r=0.35), roads (r=0.25), passes (r=0.5).
* Materials: `MeshStandardMaterial` with `flatShading: true`, emissive fill to prevent dark reads.
  * Peak: color `0xc4bdb2`, emissive `0x8a8278` @ 0.34
  * Ridge body: color `0xb5aa9d`, emissive `0x746b61` @ 0.28
  * Foothill: color `0x7f8b65`, no emissive, transparent
* No material value below RGB(60,60,60).
* Custom peak geometry: 8-sided base ring + shoulder ring + summit vertex.
* `HEIGHT_CONFIG` per range height class (tall/medium/low) controls ridge height, shoulder, body width, foot width, peak scale, accent frequency.

## Data Inputs

* `MOUNTAINS[]` — array of range objects with `peaks` polyline, `height` class, `snowCap` flag, `ridgeDensity`, `color`;
* `STRATEGIC_PASSES[]` — pass/chokepoint positions for gap generation;
* `CITADELS[]`, `RIVERS[]`, `HISTORICAL_ROADS[]` — collision avoidance sources;
* `sampleTerrainElevation(worldX, worldZ)` — terrain-following Y for ridge and peak base placement.

## Anti-patterns

* standalone cone/pyramid mountain (`ConeGeometry` detected → `coneLikeCount > 0`);
* black or near-black mountain material (RGB < 0.02 → `pureBlackMaterialCount > 0`);
* floating mountain object (peak base below terrain → `floatingPeakCount > 0`);
* large circular/rectangular base plate (`BoxGeometry` width > 3× HEX_SIZE → `giantBasePlateCount > 0`);
* broken shard (height/width ratio > 4 → `brokenShardLikeCount > 0`);
* continuous wall with no readable pass (`passGapCount === 0` when passes exist);
* random rocks unrelated to terrain geography (placement not driven by `MOUNTAINS` data);
* ridge height too small to read from strategy camera (`maxRelief < 3.0`).

## Audit Fields

```json
{
  "mountains": {
    "ridgeCount": "number — total mesh count in mountainGroup (or ridgeBodySegments if > 0)",
    "ridgeBodyCount": "number — ridge body quad-strip segments",
    "foothillBaseCount": "number — foothill quad-strip segments",
    "accentPeakCount": "number — InstancedMesh peak instances",
    "standalonePeakCount": "number — peaks not attached to any ridge (should be 0)",
    "passGapCount": "number — unique strategic passes with ridge gaps (should match pass count)",
    "floatingPeakCount": "number — peaks whose base is below terrain (should be 0)",
    "maxRelief": "number — tallest ridge/peak height above terrain in world units (should be > 3.0)",
    "avgPeakHeight": "number — average peak scaleY",
    "minSettlementClearance": "number — closest mountain sample to any citadel (should be > 0.5)",
    "coneLikeCount": "number — ConeGeometry detected (should be 0)",
    "pureBlackMaterialCount": "number — materials with RGB < 0.02 (should be 0)",
    "giantBasePlateCount": "number — BoxGeometry > 3×HEX_SIZE (should be 0)",
    "brokenShardLikeCount": "number — meshes with height/width > 4 (should be 0)"
  }
}
```

### Pass / Fail Criteria

| Field | PASS condition |
|---|---|
| `ridgeBodyCount` | > 0 |
| `foothillBaseCount` | > 0 |
| `accentPeakCount` | > 0 |
| `standalonePeakCount` | === 0 |
| `passGapCount` | > 0 (when STRATEGIC_PASSES exist) |
| `floatingPeakCount` | === 0 |
| `maxRelief` | >= 3.0 |
| `minSettlementClearance` | >= 0.5 |
| `coneLikeCount` | === 0 |
| `pureBlackMaterialCount` | === 0 |
| `giantBasePlateCount` | === 0 |
| `brokenShardLikeCount` | === 0 |

## Required Evidence

* `screenshots/overview.png` — ridges visible as connected chains
* `screenshots/strategy.png` — near a main range, passes readable
* `screenshots/close.png` — near a mountain pass, detail visible
* Mountain renderer: `buildMountainMeshes()` → `gatherMountainInstances()` in `index.html`
* Scene group: `mountainGroup`
* `window.__visualAudit().mountains`
