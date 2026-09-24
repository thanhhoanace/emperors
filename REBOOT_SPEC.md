# Emperors — Reboot specification (2026-09-24)

This is the working product and visual specification for the new `index.html` experience. The older terrain-first direction in `DESIGN.md` and `VISUAL_SOT.md` describes the preserved prototype, not this reboot.

## Assumptions

1. Keep the story premise and historical characters from `DESIGN.md`: four emperors arrive in the late Eastern Han around 200 CE and alter the Three Kingdoms struggle.
2. “Real” means a believable Three Kingdoms world, with the cinematic atmosphere of Total War: Three Kingdoms and the immediate strategic readability of Civilization VI. It does not mean photographic accuracy or copying either game's assets.
3. The viewer observes a living simulation; there are no turns and no player-controlled faction.
4. Keep the existing Vite + Three.js stack for the first slice. Preserve the current dirty checkout while the replacement is evaluated.

## Objective

Build a new map-first spectator experience. The first reviewable slice is a dense, explorable ancient Chinese city with a focused war event. It must communicate the place, its controlling faction, and the changing situation in the 3D scene and in a restrained UI.

The first slice establishes art direction and interaction. It is not evidence of a complete China map, historical simulation, or photorealism.

## Experience contract

- Open the app directly into a living 3D city; no setup or debug screen.
- The city reads as a settlement with walls, gate, streets, residential blocks, market, palace, farms, and surrounding landscape.
- Click a world location, a faction, or a timeline event to focus the camera and show relevant information.
- Play/pause and speed controls visibly change the time and event state.
- UI remains subordinate to the scene, readable at desktop and phone widths.
- No turn-based controls, fake backend data claim, or unrelated SaaS cards.

## Visual direction

- Grounded late Han atmosphere: dusty stone, weathered plaster, dark timber, grey clay roof tiles, muted banners, river mist, warm late afternoon sun.
- Strong visual hierarchy: landscape → walls and streets → palace and districts → event focus → labels → HUD.
- Richness comes from repeated buildings with variation, paths, vegetation, shadows, and atmospheric depth, rather than a single large city model.
- Avoid copying visual assets from Civilization VI or Total War. Any future external asset must have documented source and license.

## Tech stack and commands

- Vite 5, Three.js 0.164, vanilla JavaScript and CSS. No new dependency in this slice.
- `npm run dev -- --host 127.0.0.1` serves `index.html`.
- `npm run build` verifies production bundling.
- `node --check src/reboot/main.js` checks module syntax.

## Project structure

- `index.html`: new app entry and semantic HUD markup.
- `src/reboot/main.js`: new scene, city generation, camera, interaction, and demo time state.
- `src/reboot/style.css`: new visual language and responsive layout.
- `terrain.html` and old `src/` modules stay available for comparison until this slice is accepted.

## Code style

Use named constants and explicit state transitions. Example:

```js
function setPlayback(nextPlaying) {
  state.playing = Boolean(nextPlaying);
  playButton.setAttribute('aria-pressed', String(state.playing));
  playButton.textContent = state.playing ? 'Tạm dừng' : 'Tiếp tục';
}
```

## Testing strategy

- Build and syntax checks catch import and bundling errors.
- Browser runtime check catches WebGL failures, missing resources, and UI interaction failures.
- Capture desktop and phone screenshots for visual review. Inspect both screenshots, not just audit metrics.
- Human art approval remains necessary for “đẹp” and “real”.

## Boundaries

- Always: preserve story premise, mark demo data as a staged scene, keep current work recoverable, document future assets.
- Ask first: a new engine/framework, paid assets, or irreversible removal of the previous work.
- Never: use game assets from Civilization VI or Total War, reintroduce turns, claim this slice is a real historical simulation.

## Success criteria for first slice

1. The app opens at `/` with an interactive city scene and no fatal browser errors.
2. At least three distinct locations can be focused from world or UI controls.
3. Play/pause and speed visibly change the timeline state.
4. City silhouette is made of districts and repeated architecture, not one standalone icon.
5. Desktop and phone screenshots show legible UI and a dominant 3D world.

## Open questions

- Final art approval of the first slice.
- Which city and which first historical incident should anchor the full product after this visual direction is approved?
- Fidelity, geography, and simulation model for the eventual full China map.
