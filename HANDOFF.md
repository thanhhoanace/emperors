# TAM QUOC LOAN NHAP — HANDOFF

**Project:** Three Kingdoms multi-agent simulation (web)
**Location:** `/Users/hoannt1/1-Projects/2.claw/emperors/`
**Last Updated:** 2026-06-20
**Current Focus:** Map terrain base — Civ6 look + TW:3K geography
**Status:** Terrain base renders but is visually far from target (see Evaluation)

---

## Source of truth (read these first, in order)

1. `DESIGN.md` — product vision, map-first UX, UI target.
2. `VISUAL_SOT.md` — **authoritative visual spec** (look, geography, assets, calibration targets C1–C8). If anything disagrees, this file wins.
2b. `PLAN_TERRAIN_C1C5.md` — **active implementation task list** (detailed, file-level steps for the C1–C5 fixes). Execute this next.
3. `assets/README.md` + `assets/manifest.json` + `assets/SOURCE.md` — the only approved runtime assets.
4. `tools/twtk_ref/anchors.json` — TW:3K geographic anchors.

Older docs (`TECH_DESIGN.md`, `AGENTS.md`, `LOOP_RUNBOOK.md`, `README.md`,
`visual_specs/**`, `gates/VISUAL_GATES.md`) still contain **stale references**
(`index.html`, `scripts/server.js`, `localhost:3000`, `160×120`, KayKit ground,
`hexSurface`). Reconcile them to `VISUAL_SOT.md` before trusting them.

---

## How to run & verify

```bash
npm run dev          # Vite dev server → http://localhost:5173/terrain.html (may bump to 5174)
npm run build        # production build
```

Runtime verification hooks (in `src/main.js`):
- `window.__SCENE_READY` — true when async layers loaded.
- `window.__setView('overview'|'strategy'|'close')` — camera presets.
- `window.__visualAudit()` — terrain/mountain/forest/water/renderer metrics.

Capture evidence to `screenshots/{overview,strategy,close}.png` + `.audit.json`.

---

## Architecture (current)

- **Entry:** `terrain.html` → `src/main.js`. No `index.html`, no Express map server.
- **Grid:** pointy-top odd-r, **140 × 150** (`src/constants.js`, `TK_MAP`).
- **Geo data:** `src/world/threekingdoms_data.js` — landmass inset into grid, E/S sea +
  W/N land frontier, Yellow/Yangtze rivers, mountain spines, 42 commanderies / 13
  provinces / 7 passes, all from TW anchors.
- **Renderers:** `src/render/tileField.js` (continuous hex-celled surface), `src/render/mountains.js`
  (glTF peaks), `src/render/rivers.js` (ribbons), `src/vegetation.js` (instanced trees),
  `src/water.js` (E/S sea extensions only; in-map water is tile surface).
- **Active assets:** `assets/models/props/drive-strategy-kit/glTF/*` (mountains, pine),
  KayKit/Quaternius trees, Kenney `ground_river*`, terrain/water SVG textures. Everything
  else is in `assets/archive/**` and must not be used.

---

## Evaluation — why the current build is far from target (2026-06-20)

Evidence: `screenshots/eval-overview.png`, `screenshots/eval-strategy.png`, audit JSON.

1. **Mountains regressed (biggest issue).** `src/render/mountains.js` places small
   `Mountain_Single.gltf`/`MountainLarge_Single.gltf` instances (`maxRelief ≈ 2.9`,
   tiny vs `HEX_SIZE`) plus flat grey "ridge body / foothill" ground mattes. Result:
   isolated grey pebbles in a dotted line over grey smudges — not snow-capped ranges.
   → Fails VISUAL_SOT C1/C2.
2. **No real relief.** `tileField` elevation steps were shrunk (`LOWLAND_STEP 0.09`,
   `MOUNTAIN_STEP 0.13`). Terrain reads as a flat board; mountains don't tower. → C3.
3. **Washed-out, mottled color.** Low saturation + noisy per-tile jitter → patchwork,
   not clean saturated biome bands. → C4.
4. **Forests too sparse.** ~488 single-tree instances over ~7,800 forest tiles ⇒ dotted,
   not canopy masses. → C5.
5. **OK:** rivers (thin blue, continuous), organic coast (no square corners), E/S-sea /
   W/N-frontier framing, perf (~416k tris). Keep these.

Net: the build reads as a flat, pale, dotted hex board — neither the vibrant Civ6
diorama nor the TW watercolor map.

---

## Next worker tasks (priority order)

1. **Mountains** — replace dotted small peaks + grey mattes with tall connected ranges
   (use `Mountain_Group_1/2` along spines, scale relief to C1, add snow caps C2, delete
   the flat ground mattes).
2. **Relief** — restore terrain elevation stepping so plains/hills/mountains separate (C3).
3. **Color** — raise saturation, reduce per-tile jitter, clean biome bands (C4).
4. **Forests** — denser canopy on forest tiles (C5).
5. Re-verify all three presets against `VISUAL_SOT.md §6` and refresh screenshots/audit.

Do NOT: reintroduce discrete hex prisms, terrain side walls, mountain plinths,
rectangular frontier/water mattes, KayKit hex ground, archived/photoscan assets,
sea on all four sides, or the deleted `index.html`/Express app.

---

## LOOP_MEMORY — 2026-06-20 C1-C5 terrain pass

### Attempts

| Loop | Scope | Result | Notes |
| --- | --- | --- | --- |
| Baseline observation | VIS-01, VIS-02, VIS-03 | FAIL | `maxRelief≈2.9`, only single/large mountain assets, flat grey ridge mattes, ~488 forest instances over ~7.8k forest tiles. |
| 1 | C1-C5 structural patch | PARTIAL | Group mountain assets, stronger tile relief, saturated biome palette, denser forest canopy. Failed perf budget with ~3.17M triangles and forest material read too black. |
| 2 | C1-C5 correction | PASS with runtime evidence | Forest cap reduced to 11k instances, material no longer multiplies texture/base/instance colors, runtime captures clean. Overview audit: `maxReliefHex=7.21`, `snowCapCount=254`, `flatMatteMeshCount=0`, `coverageRatio=0.44`, `triangles=2458980`. |

### Failed Approaches To Avoid

- Do not restore flat ridge/foothill matte bodies for mountain mass; they read as grey smudges and fail C1/C2.
- Do not return to sparse one-tree sampling (~488 instances); it fails C5 canopy mass.
- Do not use a 16k forest instance cap with current assets; it pushes renderer triangles above the 2.5M visual budget.
- Do not multiply forest material color by per-instance green color while retaining dark glTF material/texture colors; it makes trees visually black.

### Current State

- Evidence refreshed: `screenshots/overview.png`, `screenshots/strategy.png`, `screenshots/close.png` plus matching `.audit.json` files.
- Selected gates passed mechanically: VIS-01 terrain readability, VIS-02 mountain barriers, VIS-03 forest biome mass.
- Remaining review is subjective art direction only: user should approve whether the denser forest visual is acceptable for the Civ6-like diorama target.

---

## LOOP_MEMORY — 2026-06-20 Terrain R3 continuous-ground correction

### Decision Update

- `PLAN_TERRAIN_C1C5.md` Round 3 supersedes the old discrete prism model.
- Ground must remain a continuous shared-vertex hex-celled surface with faint outlines only.
- Mountain height comes from glTF peak assets and near-uniform scale; do not add raised terrain plinths under mountains.
- W/N frontier and E/S sea are data classifications (`isFrontier`, `isSea`, `isVoid`), not rectangular overlay meshes.

### Attempts

| Loop | Scope | Result | Notes |
| --- | --- | --- | --- |
| 1 | R3-A/B/D | PARTIAL | Replaced tileField prism instances with continuous mesh; removed mountain plinth; added `closeup` capture. Closeup passed, but overview still showed a rectangular north/east sea frame. |
| 2 | R3-C | PARTIAL | Added ragged W/N frontier and void classifications. Reduced frame, but north/right water still formed a straight full-grid band. |
| 3 | R3-C final | PASS with runtime evidence | Tightened `isSea()` to east/south organic masks. Final audit: `meshType=continuous_hex_surface`, `prismInstanceCount=0`, `sideWallCount=0`, `mountainPlinthRemoved=true`, `frontierMatteCount=0`, `fullGridWaterPlane=false`, `waterTileCount=5974`, `voidTileCount=2761`, `maxReliefHex=7.01`, `triangles=2035601`. |

### Evidence

- `screenshots/r3-loop3-overview.png` + `.audit.json`
- `screenshots/r3-loop3-strategy.png` + `.audit.json`
- `screenshots/r3-loop3-close.png` + `.audit.json`
- `screenshots/r3-loop3-closeup.png` + `.audit.json`

### Failed Approaches To Avoid

- Do not rebuild ground as independent top + side-wall hex prisms.
- Do not use a raised grey terrain plinth under mountain assets.
- Do not draw full-grid water planes or rectangular `frontier_north` / `frontier_west` mattes.
- Do not classify all off-land right/bottom grid cells as sea with broad `qf/rf` thresholds; it recreates a rectangular frame.

---

## LOOP_MEMORY — 2026-06-24 Asset Gallery Complete Folder Sweep

### Scope

- Updated `asset-gallery.html` / `src/assetGallery.js` coverage so artist review includes both approved active assets and archive candidates.
- Added previously missing folder coverage:
  - `assets/archive/unused-models-2026-06-20/models/decoration`
  - `assets/archive/unused-models-2026-06-20/models/roads`
  - `assets/models/buildings/chinese`
  - `assets/models/buildings/green`
  - `assets/models`

### Current Gallery Inventory

- Total: 42 Three.js-loadable assets.
- Active: 28.
- Archive candidates: 14.
- Runtime categories: mountains 10, rivers 2, trees 7, buildings 6, Chinese buildings 6, props 5, decoration 2, road pieces 4.

### Verification

- `npm run build` passed.
- `node tools/capture.js --url http://127.0.0.1:5173/asset-gallery.html --view overview --out screenshots/asset-gallery-cleaned-42.png --width 1600 --height 1000 --timeout 120000 --settle 2500` passed.
- Audit: `loaded=42`, `failed=0`, `total=42`, `consoleErrors=[]`, `pageErrors=[]`, `assetErrors=[]`.

### Notes

- Fixed archive cloud GLTF texture references to point at the active nature texture: `../../../../../models/decoration/nature/hexagons_medieval.png`.
- Removed archive hex assets plus `stone_bridge.glb` and `pagoda.glb` per user cleanup request.
- Archive assets remain visibly marked as `ARCHIVE` in the gallery sidebar/index.
