# Drop Chinese architecture GLB files here

Download each model from Sketchfab (free, needs a free Sketchfab account → "Download 3D Model"
→ pick the **glTF / glb** option), then save it in THIS folder using the EXACT filename below.
Claude's integration code looks for these exact names.

| Save as (exact)        | Model | Link | License |
|------------------------|-------|------|---------|
| `city_lowpoly.glb`     | Low poly Chinese city (smooth998) | https://sketchfab.com/3d-models/low-poly-chinese-city-faf480ecd57d4c8e9a2836f5c02c4d00 | CC-BY 4.0 |
| `wall_greatwall.glb`   | Design - Great wall low poly (Naffis Tang) | https://sketchfab.com/3d-models/design-great-wall-low-poly-6d3cc525469d4a268b847c9bdf71c7b5 | CC-BY 4.0 |
| `house_siheyuan.glb`   | Siheyuan (kenjin) | https://sketchfab.com/3d-models/siheyuan-7c87603f97ed44a794e030db9055d8bd | CC-BY 4.0 |
| `pagoda.glb`           | Chinese pagoda Low Poly (Niko313) | https://sketchfab.com/3d-models/chinese-pagoda-low-poly-db941b806e4b4c8995e729fe0d4d28c4 | CC-BY 4.0 |
| `palace.glb`           | Chinese Palace (Lol-pop) | https://sketchfab.com/3d-models/chinese-palace-04c66c0a2c764b2fafc5a77b201741b1 | CC-BY |

Optional (test the Unity→glb workflow, itch.io, free): CS Studio "Building Set 1"
→ https://cs-studio.itch.io/cs-building-set1

## After dropping the files
Tell Claude "đã tải xong" (or list which ones you got). Claude will:
1. Inspect each glb (mesh names, scale, poly count, whether it actually has Han walls/gates).
2. Wire them into `src/render/settlements.js` (swap procedural primitives → real meshes).
3. Record CC-BY attribution in `assets/SOURCE.md` (all 5 require crediting the author).

> CC-BY = free to use commercially BUT you must credit the author. Claude will add the
> attribution block; keep it in any shipped build.
