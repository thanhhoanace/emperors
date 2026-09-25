# VISUAL_SOT.md — Emperors: Land of Chaos

> Single source of truth for how the map LOOKS. If any other doc, shard, or code
> comment disagrees with this file, **this file wins** and the other must be fixed.
> Last reconciled with the running build: 2026-06-20.

---

## 1. Target in one sentence

A **Civilization VI–style stylized 3D hex diorama** (look) of **Total War: Three
Kingdoms China** (geography), rendered as a living Three Kingdoms war-room sa-bàn.

Two **hard gates**, neither sacrificed for the other:

- **G-VIS — Civ6 look.** Match the art direction in `images/` (see §3): saturated
  terrain in clean biome bands, strong 3D relief, **sharp snow-capped mountain
  ranges**, dense forest canopy, rivers in valleys, organic coast. Readable in 3s.
- **G-GEO — TW:3K geography.** Coastline, Yellow/Yangtze courses, 13 provinces,
  42 commanderies, 7 passes, mountain spines must match Han-era China at the
  fidelity of `IMRZ/twtk-interactive-map` (extracted to `tools/twtk_ref/`).

If the two conflict, **stop and ask** — never silently trade one off.

---

## 2. Current technical reality (do not describe the old app)

The map is a **Vite + Three.js** app. There is no `index.html` single-page app and
no Express map server anymore (those were removed).

| Thing | Value |
|---|---|
| Entry | `terrain.html` → `src/main.js` |
| Run | `npm run dev` (http://localhost:5173, may bump to 5174+) |
| Build | `npm run build` |
| Grid | **pointy-top, 140 × 150**, odd-r offset (`src/constants.js`, `TK_MAP`) |
| Landmass | inset into grid; **E/S = sea, W/N = land frontier** (not an island) |
| Geo data | `src/world/threekingdoms_data.js` (+ `tools/twtk_ref/` TW anchors) |
| Verify | `window.__SCENE_READY`, `window.__setView('overview'|'strategy'|'close')`, `window.__visualAudit()` |

### Scene-graph groups (stable names; leave room for later layers)
`terrain` → `water` → `rivers` → `mountains` → `forests` → `settlements` →
`roads` → `borders` → `units` → `actions` → `labels` → `ui`.

### Renderer modules
- `src/render/tileField.js` — ground terrain. TARGET/current: a single **continuous** hex-celled surface (shared edge vertices, no walls/gaps/plinth) per C3.
- `src/render/mountains.js` — mountain ranges from glTF peaks.
- `src/render/rivers.js` — river ribbons along polylines.
- `src/vegetation.js` — instanced trees (forest canopy).
- `src/render/roads.js` / `src/render/bridges.js` — earthen road ribbons + procedural stone arch bridges at crossings.
- `src/render/settlements.js` — settlements layer (POPULATED). Each settlement is a **multi-building CLUSTER** (palace/keep + houses in concentric rings + market + pagoda + city wall + gate towers), NOT one keep — matching the Civ6 SOT (`image.png`). Stylized ancient-Chinese forms are procedural (tiered terracotta-tile roofs with overhanging eaves), merged to one vertex-coloured geometry per building type and instanced. Provinces are label/territory centroids, NOT placed footprints. (KayKit European meshes were dropped; a CC0/era-appropriate Chinese asset set is being sourced — when found, swap per-type meshes into the same tier/cluster framework.)
- `src/water.js` — bounded E/S sea extensions only; in-map sea is part of the continuous tile surface and W/N frontier is terrain data, not a matte.

### Settlement tiers (binding — 5 levels, Total War: 3K-style growth)

A settlement's **level** drives its building mix + cluster sprawl + wall, escalating
like the TW:3K Settlement Administration chain (Small Town → Imperial City). Level is
derived in `settlements.js` (`settlementLevel`): the two great capitals (Luoyang,
Chang'an) = 5; other capital-tier commanderies = 4; major = 3; minor split 1/2 by a
stable id hash. Passes are gate-forts (level-independent).

| Lvl | Name (Hán-Việt) | TW analogue | ~Count | Cluster contents | Wall |
|---|---|---|---|---|---|
| 5 | Đô (kinh đô) | Imperial City / Metropolis | 2 | 3-tier palace + 2 halls + ~22 houses + market + pagoda + temple + 6 towers | grand crenellated |
| 4 | Quận thành | City | 3 | palace + 1 hall + ~15 houses + market + pagoda + 4 towers | crenellated |
| 3 | Huyện thành | Small City | 23 | keep + ~11 houses + market + 2 gate towers | plain ring |
| 2 | Ấp / Thị trấn | Town | 23 | hall + ~7 houses + market | none |
| 1 | Thôn trại | Small Town / hamlet | 15 | ~4 scattered houses | none |
| — | Ải quan (pass) | gate fort | 7 | 2 flanking towers + gate wall | gate |

Rules: higher tier = wider sprawl (houses ring out over more hexes) + more building
types + better walls. Labels show for tier ≥ 2 + passes (capitals largest). Building
types: `palace / keep / hall / house / market / pagoda / tower` — one instanced mesh each.

**Map scale (decided 2026-06-21):** grid stays **140×150** (~11,229 land hexes). It comfortably holds the **73 footprint settlements** (66 commanderies + 7 passes) at TW-like density (~150 land hexes per city, ~6–9 hex spacing) with room for army movement. Grow the grid only if pursuing the full ~150–200 TW region count.

---

## 3. Reference images (art direction — never runtime assets)

```text
images/image.png        # close: city footprint, dense canopy, river on hex edges
images/image copy.png   # operational: borders, units, fronts, resource icons
images/image copy 2.png # close: city/wonder architecture cluster, walls, districts
images/image copy 3.png # overview: territories, sea, snow mountain ranges  ← terrain SOT
images/image copy 4.png # strategy: movement routes, borders, fog
images/image copy 5.png # overview: coast, lakes, mountain spine, borders
```

**Terrain read from `image copy 3.png` (binding):**
- Mountains = clusters of **sharp peaks with snow caps** forming continuous ranges
  along a spine. Tall, light, clearly 3D. NOT scattered grey rocks, NOT flat plates,
  NOT grey ground smudges.
- Terrain = **saturated** greens/tans in clean bands with strong relief; subtle
  per-tile variation only (no mottled noise).
- Forests = **dense canopy masses** with irregular edges, not sparse dots.
- Rivers = thin water lines sitting in valleys; occasional lake.
- Coast = organic; in-play land saturated, periphery fades to parchment "unknown".

Do not copy Civilization VI assets, UI, icons, textures, or composition.

**Terrain zones (binding — plains / hills / mountains must read as distinct bands
in both COLOR and HEIGHT, per the TW:3K campaign-map reference):**

| Zone | Where | Ground color | Rendered height (hex) | Source |
|---|---|---|---|---|
| Đồng bằng / plains | low farmland away from ranges | warm tan / saturated green | ~0.4–0.6 (flat, low) | `_assignLowland` |
| Đồi / hills (foothills) | 5-ring belt around every mountain spine | khaki-olive (browner by peaks, greener toward plains) | ~0.9–1.8 (raised, rolling) | `_assignFoothills` |
| Núi / mountains | along the 8 spines | grey stone + snow caps (GLB peaks) | tower above hills | `_assignMountain` + `mountains.js` |

Rules: hills are a real raised, undulating region (medium-freq roll so adjacent
tiles differ), NOT a flat plateau; the ground material uses `flatShading: true`
so slopes facet and relief reads; mountains always highest, plains always lowest.

---

## 4. Geography source of truth (G-GEO)

- Authoritative anchors: `tools/twtk_ref/anchors.json` (extracted from
  `IMRZ/twtk-interactive-map` `regions.json`, 201 regions).
- Normalized fractions: `qf` 0=West→1=East, `rf` 0=North→1=South (TW y is north-up,
  so `rf = 1 − ny`). `geo(qf,rf)` in `threekingdoms_data.js` insets these into the grid.
- Encoded: coastline outline, Yellow River 几-loop, Yangtze via Three Gorges/Kui pass,
  13 provinces, 42 commanderies, 7 passes, 8 mountain spines, **offshore islands**
  (Taiwan = reference `yizhou_island`; Hainan = designer addition, no TW anchor).
- **Land model (single source):** `isLand` = inside the mainland `CHINA_OUTLINE`
  polygon OR any `ISLANDS[i].poly`. **Sea is the residual** (`!land && !frontier &&
  !void`); `isVoid` is the explicit off-map N/W rim. There is exactly ONE coastline
  definition. `debugPrintWorld()` asserts: per-island tile counts + sea-surround,
  0 land/sea/void conflicts, 0 anchors off-land, coastal anchors coast-adjacent.
- G-GEO check each round: overview silhouette + river/province placement must match
  `threekingdoms_data.js` and the TW reference (compare with the minimap).

---

## 5. Active asset set (the ONLY runtime assets)

Source of truth: `assets/README.md`, `assets/manifest.json`, `assets/SOURCE.md`.
Do **not** reference archived/deleted assets in code or docs.

| Use | Files |
|---|---|
| Mountains | `assets/models/props/drive-strategy-kit/glTF/Mountain_Group_1.gltf`, `Mountain_Group_2.gltf`, `Mountain_Single.gltf`, `MountainLarge_Single.gltf` |
| Trees | `Resource_PineTree.gltf`; KayKit `decoration/nature/tree_single_A/B`, `trees_A_small/medium/large`; `props/trees/pine_trees.glb` |
| Rivers | `assets/models/nature/ground_riverStraight.glb`, `ground_riverBend.glb` |
| Textures | terrain/water SVGs in `assets/textures/` (see manifest) |

Rules: prefer `.glb`; `.gltf` only with its `.bin`/textures beside it; new assets need
source+license in `assets/SOURCE.md`; never use `assets/archive/**` without explicit
user reselection; never use commercial-game assets.

**Deleted/quarantined (do NOT cite again):** `index.html`, `scripts/server.js`,
`src/hexSurface.js`, `src/hexTileRenderer.js`, KayKit hex-tile ground, and the heavy
Sketchfab photoscans (`rough_mountaintop_landscape`, `mountain_road`, `rocks`,
`dead_sea_qumran`, `rocky_desert`) — too heavy to instance; not in the active set.

---

## 6. Calibration targets (measurable — so the build can't drift "far" again)

These exist because the current build reads as a flat, pale, dotted board. Each is
checkable via `window.__visualAudit()` or screenshot review.

| # | Target | Why |
|---|---|---|
| C1 | **Mountain relief**: tallest peaks ≥ ~6× `HEX_SIZE` above their base; ranges read as connected ridgelines, not isolated rocks. No flat grey ground "matte/smudge" under ranges. | Current `maxRelief ≈ 2.9` → mountains look like pebbles. |
| C2 | **Snow caps** on high peaks; mountain body light grey stone (not near-black, not dark dots). | Matches `image copy 3`. |
| C3 | **Continuous ground** (CORRECTED): the ground is ONE continuous surface — adjacent hexes share edge vertices, NO per-tile side walls, NO navy gaps, NO raised plinth under mountains. Hex shows only as faint outlines (like `image copy 3.png`). Elevation smooth/gentle; mountains tower via the GLB prop, not via a raised tile. | Current = separated hex prisms at random heights → sea shows through as gaps; grey plinth under peaks. See `PLAN_TERRAIN_C1C5.md` R3. |
| C4 | **Saturated, clean biome bands**; per-tile color jitter < ~8%. No mottled patchwork. | Current is washed-out and noisy. |
| C5 | **Forest density**: forest tiles read as continuous canopy (≈ ≥40% visual coverage on forest tiles), irregular edges. | Current ~488 dotted trees over ~7,800 forest tiles. |
| C6 | **Rivers** thin, blue, continuous, sitting in valleys, reaching the sea. | Mostly OK; keep. |
| C7 | **Coast organic**, no rectangular grid-edge corners; periphery fades to parchment. | Keep. |
| C8 | **Perf**: interactive at overview; ground/props instanced; render triangles within budget. | `renderer.triangles` in audit. |

---

## 7. View presets (all three must be supported & verified)

```text
overview  # macro geography: territories, sea, major ranges, big cities/fronts
strategy  # army movement, roads, chokepoints, borders, action cues
close     # city/battle/wonder detail while keeping map context
```

---

## 8. Phasing

**Active phase: TERRAIN BASE** — land tiles, elevation, mountains, rivers, sea/coast,
forests must hit §6 calibration at all 3 presets. Strategic layers (settlement
footprints, borders, armies, labels, events) come later, but their scene-graph groups
(§2) already exist and must stay empty-but-reserved, not repurposed.

---

## 9. Acceptance / evidence

A visual change is done only with:

```text
screenshots/overview.png + overview.audit.json
screenshots/strategy.png + strategy.audit.json
screenshots/close.png    + close.audit.json
```

Plus: G-VIS (3s readability + §6 calibration) and G-GEO (silhouette/river/province
match) both checked. Subjective art quality → mark `NEEDS_HUMAN_REVIEW` even when
mechanical audit passes.

> Note: the `visual_specs/**` shards and `gates/VISUAL_GATES.md` predate this rewrite
> and may still mention the old app/grid/assets. Treat them as secondary; reconcile
> them to this file before relying on them.
