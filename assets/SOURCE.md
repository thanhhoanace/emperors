# Asset Sources

This project keeps only runtime-approved assets in `assets/models/` and `assets/textures/`.

Archived assets under `assets/archive/` are not approved for new runtime use.

## Active Runtime Assets

### Quaternius Ultimate Platformer Pack

- Source: https://drive.google.com/drive/folders/1h7sztlZyavWla-JDk3jp6KiWDdMh08yd
- Author: Quaternius
- License: CC0 1.0 Universal / Public Domain Dedication
- Local license copy: `assets/licenses/quaternius_ultimate-platformer-pack-cc0.txt`
- Active runtime subset:
  - `assets/models/props/drive-strategy-kit/glTF/Mountain_Group_1.gltf`
  - `assets/models/props/drive-strategy-kit/glTF/Mountain_Group_2.gltf`
  - `assets/models/props/drive-strategy-kit/glTF/Mountain_Single.gltf`
  - `assets/models/props/drive-strategy-kit/glTF/MountainLarge_Single.gltf`
  - `assets/models/props/drive-strategy-kit/glTF/Resource_PineTree.gltf`

### KayKit Medieval Hexagon Pack

- Source: https://kaylousberg.itch.io/kaykit-medieval-hexagon
- GitHub: https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0
- License: CC0 1.0 Universal
- Author: Kay Lousberg
- Active runtime subset:
  - `assets/models/decoration/nature/tree_single_A.gltf`
  - `assets/models/decoration/nature/tree_single_B.gltf`
  - `assets/models/decoration/nature/trees_A_small.gltf`
  - `assets/models/decoration/nature/trees_A_medium.gltf`
  - `assets/models/decoration/nature/trees_A_large.gltf`
  - Buildings (promoted from archive 2026-06-21, CC0) — currently UNUSED at runtime:
    the settlement layer was switched to procedural ancient-Chinese structures
    (`src/render/settlements.js`) because these KayKit meshes read as European, not
    Three Kingdoms. Kept available for future use:
    - `assets/models/buildings/green/building_castle_green.gltf` (walled keep)
    - `assets/models/buildings/green/building_tower_B_green.gltf` (gate/watch tower)
    - `assets/models/buildings/green/building_home_B_green.gltf` (house)
    - texture URI rewritten to sibling `hexagons_medieval.png` (was `../../hex/base/...`)
  - Required dependencies beside them: `.bin` files and `hexagons_medieval.png`

### Chinese Architecture — Settlements (CC-BY, runtime)

Used by `src/render/settlements.js` for the walled cities, rural houses and border
passes. All require **attribution** in any shipped build (keep this section).
Files live in `assets/models/buildings/chinese/`.

- **city_lowpoly.glb** — "Low poly Chinese city" by **smooth998**, CC-BY 4.0.
  https://sketchfab.com/3d-models/low-poly-chinese-city-faf480ecd57d4c8e9a2836f5c02c4d00
  Complete walled city (城墙 + gate towers + gridded streets). Used for tier 3-5.
- **house_siheyuan.glb** — "Siheyuan" by **kenjin** (@kenjin.p), CC-BY 4.0.
  https://sketchfab.com/3d-models/siheyuan-7c87603f97ed44a794e030db9055d8bd
  Courtyard hall; used for villages (tier 1-2) + rural houses around cities.
- **wall_greatwall.glb** — "Design - Great wall low poly" by **Naffis Tang** (@feelspecial), CC-BY 4.0.
  https://sketchfab.com/3d-models/design-great-wall-low-poly-6d3cc525469d4a268b847c9bdf71c7b5
  Great-Wall segment + watchtowers; used for border passes.

- **palace.glb** — "Chinese Palace" by **Lol-pop**, CC-BY 4.0. NOT currently used (baked flat it read as a jumbled mess; kept for future use).
- **traditional_siheyuan_courtyard.glb** — "Traditional Chinese Siheyuan Courtyard" by **andertan**, CC-BY 4.0 (~595k tris, heavy; kept textured). Grand estate at the 2 imperial capitals only.

Downloaded, not yet wired — record before shipping:

- **low_bridge.glb** — user-added; source/author TBD (confirm license before shipping). Intended to replace the procedural bridge in `src/render/bridges.js`.

Selection notes and the full evaluated shortlist: `assets/CHINESE_ARCH_SHORTLIST.md`.

### Kenney Nature Kit

- Source: https://kenney.nl/assets/nature-kit
- License: CC0 1.0 Universal
- Local license copy: `assets/licenses/kenney_nature-kit-license.txt`
- Active runtime subset:
  - `assets/models/nature/ground_riverStraight.glb`
  - `assets/models/nature/ground_riverBend.glb`

### Quaternius / Poly Pizza CC0 Props

- Source: https://poly.pizza
- License: CC0 / Public Domain
- Active runtime subset:
  - `assets/models/props/trees/pine_trees.glb`
  - `assets/models/props/mountains/mountain_a.glb`

### User-Curated Sketchfab Mountain / Terrain Assets

These files are active because the user selected them for the mountain/range review set. Verify each individual Sketchfab license before shipping outside development.

- `assets/models/props/mountains/low_poly_mountain.glb`
- `assets/models/props/mountains/mountain_road.glb`
- `assets/models/props/mountains/rough_mountaintop_landscape.glb`
- `assets/models/props/mountains/rocky_desert.glb`
- `assets/models/props/mountains/rocks.glb`

Known source URLs from prior notes:

- Low Poly Mountain: https://sketchfab.com/3d-models/low-poly-mountain-free-dabda46f9be2416c93a4b584be17786b
- Mountain Road: https://sketchfab.com/3d-models/mountain-road-cce43e46ce02493da56f2696ba6eac59
- Rough Mountaintop Landscape: https://sketchfab.com/3d-models/rough-mountaintop-landscape-89e204d7ae52460fbcb50b44d85a309b
- Rocky Desert Terrain: https://sketchfab.com/3d-models/rocky-desert-terrain-0abbd5ee9c404913bc815b7d59a505e3
- Rocks: https://sketchfab.com/3d-models/rocks-630c92c7ad7343a3b04b187f60965856

### Generated Terrain / Water Textures

- Location: `assets/textures/terrain/` and `assets/textures/water/`
- License: Project generated
- Active runtime subset is listed in `assets/manifest.json`.

## Removed Raw Downloads

`assets/downloads/` was deleted on 2026-06-20 because it contained raw packages and non-runtime-ready formats:

- Blender `.blend` files. Three.js cannot load these directly.
- `.fbx`, `.obj`, `.mtl` source variants. Runtime standard is `.glb` / `.gltf`.
- `quaternius_nature.zip` and `stylized_nature_megakit.zip`. Both failed `unzip -l` with an invalid zip central directory error.
- Package working folders and cloned `.git` metadata.

## Policy

Do not add assets extracted from Civilization or other commercial games.

Commercial game screenshots or references in `images/` are art-direction references only, not asset sources.

When adding new assets:

1. Place only runtime-ready files under `assets/models/` or `assets/textures/`.
2. Put unused candidates under `assets/archive/`.
3. Update `assets/manifest.json`.
4. Update this file with source/license notes.

### Bridge (road/river crossings)
- No external asset. `src/render/bridges.js` builds a procedural single-arch stone
  bridge from Three.js primitives (ExtrudeGeometry arch + abutments + parapets).
  The Kenney City Kit Roads `stone_bridge.glb` was dropped — it read as a modern
  road bridge, wrong for the Three Kingdoms era.
