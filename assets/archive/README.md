# Asset Archive

Assets in this folder are not approved for runtime use.

Archive folders:

```text
unused-gallery-assets-2026-06-20/
unused-models-2026-06-20/
```

These files were moved out of `assets/models/` because they were not in the user-selected active set or were inactive candidates from older sessions.

Rules:

- Do not import anything from `assets/archive/` in app code.
- If an archived asset is selected again, move it back to `assets/models/`, update `assets/manifest.json`, and verify runtime loading.
- Keep archive paths out of `src/assetGallery.js`.
