# PLAN — Terrain visual fix C1–C5 (Codex execution spec)

> Goal: make the map match the target in `VISUAL_SOT.md` (Civ6 look + TW:3K geography).
> This plan is the authoritative task list for the next implementation pass. Each item
> states the file, the current code/values, the target, exact steps, and the
> acceptance check. Do NOT change scope beyond C1–C5. Read `VISUAL_SOT.md` first.
>
> Stack reminder: Vite + Three.js, entry `terrain.html` → `src/main.js`, grid pointy-top
> 140×150. Run `npm run dev` (http://localhost:5173 or 5174). Verify with
> `window.__setView('overview'|'strategy'|'close')` + `window.__visualAudit()` +
> screenshots to `screenshots/{overview,strategy,close}.png`.

---

## Diagnosis recap (what's wrong now)

From `screenshots/eval-overview.png` + `eval-strategy.png` + audit:
mountains are tiny dotted grey rocks sitting on flat grey/green ground mattes
(`maxRelief ≈ 2.9`); terrain is nearly flat; color is washed-out and mottled;
forests are ~488 single trees scattered over ~7,800 forest tiles. Net: a flat, pale,
dotted hex board. Fix order below is by visual impact.

---

# ROUND 2 — why round 1 still failed (READ FIRST, supersedes conflicting items below)

Round 1 hit the audit numbers (maxReliefHex 7.2, snowCapCount 254, etc.) but the
output is still wrong because the audit measured the wrong things. Concrete causes
found in code + screenshots (`screenshots/diag-*.png`):

### R2-A — Mountains became thin spikes + "two mismatched assets" (user #2/#4)
- **Vertical stretch bug.** `mountains.js` does `dummy.scale.set(p.footprint, p.relief, p.footprint)`
  with `relief (≈6.8×HEX) ≫ footprint (≈2.85×HEX)`. The Group/Single assets are already
  nicely proportioned peaks; stretching Y to ~2.4× their width turns them into thin
  brown spikes. **FIX: scale (near-)uniformly.** Pick ONE `scale` per placement
  (`footprint`), and only allow vertical exaggeration ≤ 1.25×. Control "tall range vs
  low range" by choosing a bigger uniform scale, NOT by stretching Y.
- **Each drive asset ships its own tan hex base plate.** Instanced densely, the bases
  overlap into the grey hex-platform smudge the user sees. **FIX: on load, drop the base
  sub-mesh and keep only the rock peak mesh(es)** (in `extractTemplates`, skip meshes whose
  bounding box is a thin wide slab / whose name matches `base|ground|plate|hex`), OR place
  one cluster per spine *segment* instead of per hex so bases don't pile up.
- **Snow cap is a separate 0.45-scaled floating mesh** → reads as a second, mismatched
  asset stacked on the peak. **FIX: integrate snow into the peak** — paint the upper
  vertices of the peak geometry white (by world-Y threshold) in a single material, or
  fit the cap exactly to the peak silhouette; do not float a smaller different blob.
- **Role confusion.** Group_1/2 are ALREADY multi-peak ranges; Single/Large are lone
  peaks. Mixing all of them + snow at every placement = clutter. Use the role table below.

### R2-B — Ground hexagons chaotic + dark gaps (user #3)
- `tileField.js` lowland is over-stepped: `LOWLAND_STEP = HEX_SIZE*0.18`, up to 5 bands →
  `lowlandTopHex = 1.12` vs `BASE_HEIGHT 0.40`. Every flat-ground tile lands on a random
  height → jagged crevices, and the dark navy in the gaps is the sea plane showing through
  the height steps. **FIX: lowland is essentially FLAT** — `LOWLAND_STEP = HEX_SIZE*0.04`,
  max 1–2 bands, so plains read as one clean surface. Only hills (`elevation`-based) get a
  small rise, mountains get the plinth. Keep `heightVariationHex` on lowland < ~0.25.

### R2-C — Square corners are BACK (user #1) — geography shape
- `threekingdoms_data.js`: `isLand = _isFrontierLand() || _inOutline()`. `_isFrontierLand`
  returns `qf <= Q_OFF+0.012 || rf <= R_OFF+0.008` → a straight strip of land along the
  WHOLE west and north grid edges = the square corners.
- **Coordinate-space bug:** `isLand()` feeds `_inOutline()` raw grid fractions
  `qf=q/(COLS-1)`, but `CHINA_OUTLINE` and `geo()` (cities/rivers) live in INSET land-space
  (`Q_OFF + qf*Q_SPAN`). So the coastline polygon is offset/scaled vs the actual content.
- **FIX:**
  1. Delete `_isFrontierLand` and the `||` — land is the outline only.
  2. Convert to land-space before the outline test:
     `qfLand = (q/(COLS-1) - Q_OFF)/Q_SPAN; rfLand = (r/(ROWS-1) - R_OFF)/R_SPAN;`
     then `_inOutline(qfLand + jitter, rfLand + jitter)`.
  3. Extend `CHINA_OUTLINE` so the **north and west** edges are organic (wavy, following
     the steppe/Tibet frontier) and reach near — but not exactly to — the grid edge.
  4. Classify non-land: **E/S of the outline = sea (blue tiles)**; **W/N of the outline =
     frontier (desaturated parchment land tiles, low, flat)**, NOT blue, NOT a straight cut.
     Add `isSea(q,r)` / `isFrontier(q,r)` exports; `tileField` colors frontier parchment.
  5. Result: organic silhouette on all four sides, no rectangle, W/N reads as faded
     "unknown" land exactly like the TW:3K map the user linked.

### R2-D — Mountain asset role table (answers "which asset for which case")
| Asset | Use for | Notes |
|---|---|---|
| `Mountain_Group_1.gltf`, `Mountain_Group_2.gltf` | **RANGES (dãy núi)** | multi-peak clusters; place along each `MOUNTAINS[*].spine`, near-uniform scale, base stripped |
| `Mountain_Single.gltf` | **single / accent peak (núi đơn)** | common lone peak, range ends, isolated hills→peak |
| `MountainLarge_Single.gltf` | **landmark hero peak** | rare; one per major massif (e.g. a signature Qinling/Taishan summit) |
| `prop_low_poly_mountain.glb` | alt single peak for silhouette variety | clean, no base plate |
| `prop_mountain_a.glb` | far-distance LOD only | 194 tris, too crude up close — usually skip |
| `prop_rocks.glb`, `prop_rocky_desert.glb`, `prop_rough_mountaintop_landscape.glb`, `prop_mountain_road.glb` | **DO NOT place on the map** | realistic photoscans 160k–985k tris: wrong (non-stylized) art style + FPS killers. At most ONE as a cinematic hero backdrop, otherwise leave archived |

Placement rule: a range = `Mountain_Group_*` clusters spaced ~`HEX_SIZE*2` along the
spine (overlapping into a ridgeline) + occasional `Mountain_Single` accents at the ends;
`MountainLarge_Single` only at 1–2 signature summits. One coherent grey stone palette +
integrated snow on the tall ranges. Never stretch Y.

The C1–C5 items below remain valid for intent, but where they conflict with R2-A..D,
**R2 wins** (esp. "raise relief" must be done by uniform scale, not Y-stretch).

---

# ROUND 3 — corrected from user close-up screenshots (SUPERSEDES the hex-prism model)

Verified against `images/image copy 3.png` + close-ups (`screenshots/diag-closeup.png`).
Three things rounds 1–2 got fundamentally wrong:

### R3-A — Ground must be a CONTINUOUS surface, not separated hex prisms (user #3)
In Civ6 the ground is ONE continuous surface; hexes show only as faint outlines, with
gentle rolling elevation, **no vertical tile walls and no gaps**. Our `tileField.js`
renders each hex as an independent prism (top + 6 side walls) at slightly different
heights, so the sea plane shows through as **dark-navy slots between every tile** — that
is the "messy hex" the user sees.
**FIX (architectural — this is the big one):**
- Render the ground as a **single continuous mesh**. Each hex keeps a flat top with its
  biome color (flat per-cell vertex color is fine), but **adjacent cells share edge
  vertices** → no side walls, no slots, no sea showing through.
- Elevation smooth and gentle: lowland essentially flat, hills a soft rise. No per-tile
  random stepping (delete the band quantization that creates plates).
- Coast = the edge of this mesh; sea no longer peeks through interior gaps.
- Optional Civ6 touch: a subtle hex-grid line overlay (thin, ~10% opacity, drawn on the
  surface), NOT geometry walls.
- This **overrides** the "discrete stacked-plate prism" wording in VISUAL_SOT §2. The
  earlier rejection was of a *blurry* surface; the goal now is a *crisp, per-hex-colored
  continuous* surface (= Civ6).

### R3-B — Remove the mountain plinth (user #2)
`tileField._columnHeight` raises mountain tiles by `MOUNTAIN_STEP` (up to ~2.6×HEX) →
the grey raised hex blocks under the peaks. The mountain GLB is already tall, so the
plinth is redundant and ugly.
**FIX:** mountain tiles stay at normal ground height (flat, like neighbours); ALL
mountain height comes from the GLB prop on the flat ground. Remove the `hasMountain`
height branch in `_columnHeight`.

### R3-C — Kill the rectangular map frame (user #1, the real one)
The "square corners" = the whole landmass fills the grid as a hard rectangle (straight
N/E/W edges + dark border frame), not an organic China silhouette. After R2-C (organic
outline + land-space fix):
- Ensure nothing draws a full-grid rectangle: no border frame mesh, no rectangular
  frontier/water matte. Water + frontier must follow the **organic coastline**, not the
  grid edge.
- W/N frontier fades out (alpha/fog) before the grid edge — no straight edge or corner
  visible when orbiting to any corner at overview.

### R3-D — Verify by ZOOMING IN
Every change must be checked with a close-up (camera ~15–25 units above terrain), not
just whole-map overview, or tile gaps / plinths / stretched assets stay invisible in the
audit. Add a `closeup` view preset.

These supersede the prism/stacked-plate assumptions everywhere above.

---

---

## C1 — Mountains read as tall connected RANGES (not dotted rocks + grey mattes)

**Files:** `src/render/mountains.js`, `src/world/threekingdoms_data.js`

**Current problems (verified in code):**
- `_gatherPlacements()` (line ~233): `relief: s.cfg.relief * sizeJitter * (isLarge ? 0.75 : 0.58)`
  → effective relief ≈ 1.1–2.4 × `HEX_SIZE`. Peaks are short.
- `_addInstancedAsset()` (line ~306): `dummy.scale.set(p.footprint, p.relief, p.footprint)`
  with `footprint ≈ 3.8–4.6 × HEX_SIZE` but small `relief` → wide, flat rocks.
- `_addRidgeBody()` (line ~239–289): builds a grey ribbon mesh `color 0x7a7466`,
  `emissive 0x332f28` lying on the ground = the grey "smudge".
- `_addFoothills()` (line ~315): flat `CylinderGeometry(1,1,HEX_SIZE*0.08,8)` discs
  `color 0x7b8764` = green smudge discs.
- `cloneMaterial()` (line ~48): lerps any dirt/ground/base submesh toward `0x53623d`,
  `opacity 0.42`, `depthWrite false` → translucent green ground patches.

**Target (VISUAL_SOT C1/C2):** peaks ≥ ~6 × `HEX_SIZE` tall at the highest range;
connected ridgelines following the spine; NO flat ground mattes/smudges; light grey
stone body; snow caps on high peaks.

**Steps:**
1. **Delete the flat mattes.** Remove the `_addRidgeBody()` call (line ~128) and the
   `_addFoothills()` usage. Do not render any ground-plane ribbon or disc under ranges.
   Keep only the instanced glTF peaks. (If a soft base is wanted later, do it as a dark
   ring on the tile color, not a separate translucent mesh.)
2. **Use the cluster assets for body, single for accents.** Load
   `Mountain_Group_1.gltf` and `Mountain_Group_2.gltf` (in `drive-strategy-kit/glTF/`)
   for the ridge body — they are multi-peak clusters that read as ranges — and keep
   `Mountain_Single.gltf` / `MountainLarge_Single.gltf` only as sparse accent summits.
   Update `ASSETS` (line ~15) accordingly.
3. **Raise relief.** In `_gatherPlacements()` set effective relief so the tallest range
   (`qinling`) reaches ≈ `HEX_SIZE * 6.5` and the lowest (`nanling`/`southeast`) ≈
   `HEX_SIZE * 4.0`. Concretely: bump `RANGE_CONFIG[*].relief` to ~`HEX_SIZE * 5–7`
   and change the multiplier from `(isLarge ? 0.75 : 0.58)` to `(isLarge ? 1.0 : 0.8)`.
   Keep `footprint` ≈ `HEX_SIZE * 2.2–3.0` (narrower than now so peaks are taller-than-wide).
4. **Place peaks denser along the spine** so they overlap into a continuous ridge:
   sample spacing ~`HEX_SIZE * 1.6` along each `MOUNTAINS[*].spine` (not the current
   sparse `spacing 8.8–11`). Jitter position < `HEX_SIZE * 0.4` so they stay on the spine.
5. **Widen the mountain footprint band in data** so a range is 2–3 hexes wide:
   in `threekingdoms_data.js` `MOUNTAINS`, set `width` to 2 for major ranges
   (qinling, taihang, yi_ring), 1–2 for minor. (It was reduced too far.)
6. Keep `MAX`-style caps for perf: target ≤ ~1,500 peak instances total across all
   InstancedMeshes; keep `renderer.triangles` (audit) under ~2.5M.

**Acceptance:** `__visualAudit().mountains.maxRelief ≥ HEX_SIZE * 6` (report raw and
÷HEX_SIZE), `floatingPeakCount 0`, no `_addRidgeBody`/`_addFoothills` meshes in the
group; at `strategy` and `close` the ranges look like continuous snowy ridgelines, not
dots; no grey/green flat patches on the ground under them.

---

## C2 — Snow caps + light stone (not dark dots)

**File:** `src/render/mountains.js`

**Current:** glTF materials kept mostly as-is; accent fallback `0xb5aa9d`; ridge body
dark `0x7a7466` + emissive. Peaks read dark at overview.

**Steps:**
1. In `cloneMaterial()`, force the rock body to a light warm grey (≈ `0x9a948c`),
   `roughness ≥ 0.85`, `metalness 0`, `emissive 0x000000`. Remove the dirt/ground
   transparency branch entirely (no translucent base).
2. Add **snow caps**: after placing each peak, tint the upper portion white. Simplest
   robust approach — add a second InstancedMesh using the same peak geometry scaled to
   the top ~35% (a smaller cap mesh at `y = base + relief*0.62`, scale ~0.5) with white
   material `0xeef2f5`. Apply snow only when the peak's `relief ≥ HEX_SIZE * 5` (high
   ranges: qinling, taihang, west_liang, yi_ring, yunnan), skip low coastal ranges.
3. Ensure peaks `castShadow = true`, `receiveShadow = false` (avoid self-black blobs).

**Acceptance:** add `snowCapCount` to `mountains` audit (> 0). Visually: high ranges
have white caps over light-grey stone; no near-black masses; `pureBlackMaterialCount 0`.

---

## C3 — Real terrain relief (plains < hills < mountains)

**File:** `src/render/tileField.js`

**Current values (verified):** `BASE_HEIGHT = HEX_SIZE*0.45`, `LOWLAND_STEP = HEX_SIZE*0.09`,
`LOWLAND_STEP_ELEV = 0.055`, `MOUNTAIN_STEP = HEX_SIZE*0.13`, mountain bands capped at 3
→ mountain tile top ≈ `HEX_SIZE*0.84`, barely above lowland. Flat.

**Steps (in `_columnHeight()`):**
1. Keep `BASE_HEIGHT = HEX_SIZE * 0.40` for sea-level lowland.
2. Increase hill stepping: `LOWLAND_STEP = HEX_SIZE * 0.18`, allow up to 5 bands so
   hilly lowland visibly rises.
3. Increase mountain base height so the glTF peaks sit on a raised plinth:
   `MOUNTAIN_STEP = HEX_SIZE * 0.55`, allow up to 4 bands → mountain tile top ≈
   `HEX_SIZE * 0.4 + 4*0.55 = HEX_SIZE*2.6` before the glTF peak on top.
4. Re-confirm river channel cut still keeps rivers in valleys (the `channelCut` term);
   keep it but scale with the new steps.
5. Verify mountain glTF placement reads `tileField.getHeightAt()` for its base Y so peaks
   sit on the raised plinth, not the flat plane.

**Acceptance:** at `strategy`/`close`, plains, hills, and mountain plinths are visibly
3 distinct height tiers; mountains clearly tower. No z-fighting, no gaps between tiles.

---

## C4 — Saturated, clean biome bands (not washed-out mottle)

**Files:** `src/world/tk_terrain.js` (biome color assignment), `src/render/tileField.js`
(`_tileColor`), `src/constants.js` (`BIOME_COLORS`).

**Current:** per-tile moisture noise + a `jitter = 0.92 + n*0.16` (±8%) plus many biome
branches → noisy patchwork; overall low saturation, periphery parchment dominates.

**Steps:**
1. In `BIOME_COLORS` (constants.js) raise saturation of GRASSLAND, PLAINS, FOREST so
   in-play land is vivid (e.g. grassland ≈ `#5a8f37`, plains ≈ `#b9a martian`→ keep tan
   but richer, forest ≈ `#2f6b2c`). Keep DESERT/parchment for frontier only.
2. Reduce per-tile jitter from ±8% to ±4% (`0.96 + n*0.08`) so bands stay clean.
3. Quantize moisture into 2–3 bands per biome instead of continuous lerp so adjacent
   tiles share color (less mottling).
4. Keep frontier (W/N) tiles desaturated parchment, but ensure the in-play core is
   clearly saturated — the contrast is the point.
5. In `tileField._tileColor`, do not darken lowland; keep mountain rock light (C2).

**Acceptance:** overview shows clean saturated green/tan regions with readable bands;
no salt-and-pepper mottle; frontier reads as pale "unknown" vs vivid core.

---

## C5 — Dense forest canopy (not scattered dots)

**File:** `src/vegetation.js`

**Current:** `MAX_CLUSTER_TILES = 520`; `stride` downsamples forest tiles to ≤520;
`_buildPlacements` puts **one** tree per used tile → ~488 trees over ~7,800 forest tiles.

**Steps:**
1. Raise coverage: place trees on **most** forest tiles, multiple per tile. Target
   `TREES_PER_TILE = 5–8` and cap total instances ~12,000–16,000 (instanced, 2–4 draw
   calls, fine for perf).
2. In `_buildPlacements`, for each forest tile emit N placements in a jittered cluster
   (poisson-ish: golden-angle spiral within `HEX_SIZE*0.45`) so canopy fills the tile.
3. Keep two variants (broadleaf + pine) mixed by region; vary scale `HEX_SIZE*0.5–0.8`
   (smaller than now so density doesn't look like giant trees). `scale.y` ~0.95.
4. Slight canopy color variation per instance (hue jitter ±0.03) for depth.
5. Keep instancing; verify `renderer.triangles` stays under budget (~2.5M with C1).

**Acceptance:** add `instancesPerTile` + `coverageRatio` to `forests` audit;
`coverageRatio ≥ 0.4`. Visually forest biomes read as continuous canopy masses with
irregular edges, trees smaller than cities-to-be; `oversizedTreeCount 0`.

---

## Audit additions (so each gate is machine-checkable)

Extend `window.__visualAudit()` (in `src/main.js`) / the renderer `getAudit()`s:
- `mountains`: `maxReliefHex` (= maxRelief / HEX_SIZE), `snowCapCount`, `flatMatteMeshCount` (must be 0).
- `forests`: `instancesPerTile`, `coverageRatio`.
- `terrain`: `lowlandTopHex`, `hillTopHex`, `mountainPlinthTopHex` (the 3 tiers for C3).
- keep existing `renderer.triangles`, `calls`.

---

## Verification protocol (run for every change)

1. `npm run dev`; open `terrain.html`.
2. For each preset: `window.__setView(p)`, wait, screenshot to `screenshots/<p>.png`,
   dump `window.__visualAudit()` to `screenshots/<p>.audit.json`.
3. Check the acceptance line of each C-item against the audit + the screenshot.
4. Console must have 0 errors except the favicon 404.
5. Subjective art quality → mark `NEEDS_HUMAN_REVIEW` in the loop note.

## Guardrails (do NOT do)

- No flat ground mattes/discs/ribbons under mountains.
- No continuous vertex-color surface, no KayKit hex ground, no `assets/archive/**`, no
  heavy Sketchfab photoscans, no sea on all four sides.
- Do not touch simulation/server code or the data geography anchors (only mountain
  `width` in `MOUNTAINS` is in scope, per C1 step 5).
- Keep all three view presets and the verification hooks working.
