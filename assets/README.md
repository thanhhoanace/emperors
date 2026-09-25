# Assets

This folder is intentionally split for onboarding clarity.

## Use These

Runtime-approved assets live only in:

```text
assets/models/
assets/textures/
assets/licenses/
assets/manifest.json
assets/SOURCE.md
```

New sessions should use `assets/manifest.json` as the active asset list.

Current active model set:

| Category | Count | Notes |
|---|---:|---|
| Mountains / rocks | 10 | User-selected Three.js-ready `.glb` / `.gltf` assets |
| Rivers | 2 | User-selected ground river assets |
| Trees | 7 | User-selected tree assets plus required `.bin` / texture dependencies |

Current active texture set:

| Category | Count | Notes |
|---|---:|---|
| Terrain / water SVG textures | 11 | Project terrain and water materials |

## Do Not Use Without Approval

Archived assets live in:

```text
assets/archive/
```

Archived assets are retained only for reference or recovery. Do not import them into runtime code unless the user explicitly selects them again.

Archived non-selected groups include:

| Group | Files | Location |
|---|---:|---|
| Hex tiles / coast / river / road tiles | 115 | `assets/archive/*/models/hex/` |
| Old decoration props / nature candidates | 14 | `assets/archive/unused-models-2026-06-20/models/decoration/` |
| Old nature candidates | 13 | `assets/archive/unused-gallery-assets-2026-06-20/models/nature/` |
| Old props / trees / rocks candidates | 20 | `assets/archive/*/models/props/` |
| Old mountain candidates | 12 | `assets/archive/unused-gallery-assets-2026-06-20/models/mountains/` |
| Old roads | 6 | `assets/archive/unused-models-2026-06-20/models/roads/` |
| Old buildings | 6 | `assets/archive/unused-models-2026-06-20/models/buildings/` |

## Deleted Raw Packages

`assets/downloads/` was removed on 2026-06-20. It contained raw/source packages and invalid or non-runtime-ready formats:

- `.blend` Blender source files. Three.js cannot load these directly.
- `.fbx`, `.obj`, `.mtl` source/export variants. This project standardizes runtime assets on `.glb` / `.gltf`.
- `quaternius_nature.zip` and `stylized_nature_megakit.zip`. Both failed `unzip -l` with an invalid zip central directory error, and zip files are not loaded directly by Three.js.
- Downloaded package working directories and a cloned `.git` folder.

## Policy

- Prefer `.glb` for self-contained runtime models.
- `.gltf` is allowed only when its `.bin` / image dependencies are kept beside it.
- Do not use archived assets, raw downloads, or commercial game assets.
- Add new assets only with source and license notes in `assets/SOURCE.md`.
