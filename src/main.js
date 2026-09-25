/**
 * Main entry — Emperors 3D tile diorama map.
 *
 * Architecture: continuous hex-celled terrain surface + bounded east/south sea
 * extension + batched terrain props. This follows VISUAL_SOT.md §2.
 */
import * as THREE from 'three';
import { TKTerrainGenerator } from './world/tk_terrain.js';
import { TileField } from './render/tileField.js';
import { MountainRenderer } from './render/mountains.js';
import { RiverRenderer } from './render/rivers.js';
import { RoadRenderer } from './render/roads.js';
import { BridgeRenderer } from './render/bridges.js';
import { SettlementRenderer } from './render/settlements.js';
import { WaterRenderer } from './water.js';
import { VegetationRenderer } from './vegetation.js';
import { CameraController } from './camera.js';
import { InteractionManager } from './interaction.js';
import { UIManager } from './ui.js';
import { MAP_COLS, MAP_ROWS, HEX_SIZE } from './constants.js';
import {
  SimulationEngine,
  HUDManager,
  createOverlayGroups,
  renderArmies,
  renderMovementPaths,
  renderEventMarkers,
  updateOverlayAnimations,
  getVisualAudit,
  renderBorders,
  createBattleEffect,
} from './simulation/index.js';

// ─── Renderer ───────────────────────────────────────────────
const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
window.__SCENE_READY = false;

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

// ─── Scene ──────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14304f);
scene.fog = new THREE.FogExp2(0x8fa8c8, 0.0018);

// ─── Lighting (key sun + soft fill so SLOPES shade and relief reads) ───
const ambient = new THREE.AmbientLight(0xffffff, 0.32);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffeacc, 1.85);
sun.position.set(-50, 55, -35); // lower angle (~30°) casts longer shadows, relief pops
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 400;
sun.shadow.camera.left = -180;
sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180;
sun.shadow.camera.bottom = -180;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.04;
scene.add(sun);

// Sky/ground bounce — neutral sky, faint warm ground (no blue cast on tops)
const bounce = new THREE.HemisphereLight(0xc8e0ff, 0xb08a50, 0.45);
scene.add(bounce);

// ─── Generate Terrain Data ──────────────────────────────────
console.time('terrain-gen');
const terrainGen = new TKTerrainGenerator(42);
const tiles = terrainGen.generate();
console.timeEnd('terrain-gen');

// ─── Continuous Tile Field (shared-edge hex terrain) ───────
console.time('tilefield');
const tileField = new TileField(terrainGen);
const terrainMesh = tileField.create();
scene.add(terrainMesh);
console.timeEnd('tilefield');

const bounds = tileField.getBounds();

// ─── Infinite Water ─────────────────────────────────────────
const water = new WaterRenderer();
const waterMesh = water.create(bounds);
// East/south sea extension sits below in-map water cells from TileField.
waterMesh.position.y = -HEX_SIZE * 0.07;
scene.add(waterMesh);

// ─── Rivers (thin ribbons along historical polylines) ───────
const rivers = new RiverRenderer(tileField);
scene.add(rivers.create());

// ─── Roads (earthen ribbons between capitals) ───────────────
const roads = new RoadRenderer(tileField);
scene.add(roads.create());

// ─── Settlements (KayKit meshes — commanderies by tier + pass gate-forts) ──
const settlements = new SettlementRenderer(tileField);

// ─── Bridges (GLB at road/river crossings, async) ───────────
const bridges = new BridgeRenderer(tileField);

// ─── Mountains (Quaternius glTF, instanced along ranges) ────
const mountains = new MountainRenderer(tileField);

// ─── Vegetation (Quaternius glTF clusters, instanced) ───────
const veg = new VegetationRenderer(tileField);
let requiredAssetsReady = false;

// ─── Camera ─────────────────────────────────────────────────
const mapCenter = {
  x: bounds.width / 2 + bounds.offsetX,
  z: bounds.depth / 2 + bounds.offsetZ,
};
const cameraCtrl = new CameraController(renderer, mapCenter);
const camera = cameraCtrl.getCamera();

// ─── Interaction ────────────────────────────────────────────
const ui = new UIManager(terrainGen);

// Invisible ground plane for raycasting
const groundPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(bounds.width * 2, bounds.depth * 2),
  new THREE.MeshBasicMaterial({ visible: false })
);
groundPlane.rotation.x = -Math.PI / 2;
groundPlane.position.set(mapCenter.x, 0, mapCenter.z);
scene.add(groundPlane);

const interaction = new InteractionManager(
  camera, groundPlane, tiles,
  (tile) => ui.showTooltip(tile),
  (tile) => { /* future click logic */ }
);
scene.add(interaction.getHighlightMesh());

// ─── Minimap + Loading ──────────────────────────────────────
ui.renderMinimap(tiles);
Promise.all([
  mountains.create().then((group) => scene.add(group)),
  veg.create(tiles).then((group) => scene.add(group)),
  bridges.create().then((group) => scene.add(group)),
  settlements.create().then((group) => { scene.add(group); window.__toggleSettlements = (on) => { group.visible = on !== false; }; }),
])
  .catch((error) => {
    console.warn('[Terrain assets] failed to load async visual layers', error);
  })
  .finally(() => {
    requiredAssetsReady = true;
    ui.hideLoading();
    // Sun + scene are static → render the shadow map ONCE more after assets load,
    // then freeze it. Avoids regenerating a 2048² shadow map every frame (big
    // GPU/heat saver on integrated GPUs like the Mac mini M4).
    sun.shadow.needsUpdate = true;
    sun.shadow.autoUpdate = false;
  });

window.__scene = { camera, bounds, tileField, renderer, scene };
window.__THREE = THREE;
window.__toggleGrid = (on) => { if (tileField.grid) tileField.grid.visible = on !== false; };
window.__lookAt = (tx, ty, tz, dist, polar) => {
  const p = polar ?? 0.85;
  const y = ty + dist * Math.cos(p);
  const horiz = dist * Math.sin(p);
  cameraCtrl.controls.target.set(tx, ty, tz);
  camera.position.set(tx, y, tz + horiz);
  camera.lookAt(tx, ty, tz);
  cameraCtrl.controls.update();
};

// ─── Verification presets (VISUAL_SOT.md §8) ────────────────
const VIEW_PRESETS = {
  overview: { distance: 300, polar: 0.50 },
  strategy: { distance: 140, polar: 0.70 },
  close:    { distance: 45,  polar: 0.92 },
  closeup:  { distance: 25,  polar: 0.98 },
};
window.__setView = (preset) => {
  const v = VIEW_PRESETS[preset] || VIEW_PRESETS.overview;
  cameraCtrl.applyView(mapCenter, v.distance, v.polar);
  window.__currentView = preset in VIEW_PRESETS ? preset : 'overview';
  return preset;
};
window.__visualAudit = () => {
  let instancedMeshes = 0, totalInstances = 0;
  scene.traverse((o) => {
    if (o.isInstancedMesh) {
      instancedMeshes++;
      totalInstances += o.count;
    }
  });
  let land = 0, playableLand = 0, waterTiles = 0, frontierTiles = 0, voidTiles = 0, mountainTiles = 0, forestTiles = 0;
  for (const tile of tiles.values()) {
    if (tile.isVoid) voidTiles++;
    else if (tile.isWater) waterTiles++;
    else {
      land++;
      if (tile.isFrontier) frontierTiles++;
      else playableLand++;
    }
    if (tile.hasMountain) mountainTiles++;
    if (tile.hasForest) forestTiles++;
  }
  return {
    sceneReady: !!window.__SCENE_READY,
    view: window.__currentView || 'overview',
    terrain: {
      landTileCount: land,
      playableLandTileCount: playableLand,
      waterTileCount: waterTiles,
      frontierTileCount: frontierTiles,
      voidTileCount: voidTiles,
      mountainTileCount: mountainTiles,
      forestTileCount: forestTiles,
      ...tileField.getAudit(),
    },
    mountains: mountains.getAudit(),
    forests: veg.getAudit(),
    water: { ...water.getAudit(), ...rivers.getAudit() },
    roads: roads.getAudit(),
    bridges: bridges.getAudit(),
    settlements: settlements.getAudit(),
    renderer: {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    },
    instancedMeshes,
    totalInstances,
    bounds,
    cameraPos: camera.position.toArray().map((n) => +n.toFixed(1)),
    simulation: getVisualAudit(overlayGroups),
  };
};

// ─── Simulation Engine ──────────────────────────────────────
const simEngine = new SimulationEngine({
  tickIntervalMs: 2000,
  daysPerTick: 5,
  startYear: 200,
  getCost: (q, r) => {
    const key = `${q},${r}`;
    const tile = tiles.get(key);
    if (!tile || tile.isVoid || tile.isWater) return Infinity;
    if (tile.hasMountain) return Infinity;
    if (tile.hasForest) return 1.5;
    if (tile.isFrontier) return 2.0;
    return 1.0;
  },
});

// ─── Overlay Groups (armies, paths, events, borders) ────────
const overlayGroups = createOverlayGroups();
scene.add(overlayGroups.borderGroup);
scene.add(overlayGroups.unitGroup);
scene.add(overlayGroups.actionGroup);
scene.add(overlayGroups.eventMarkerGroup);
scene.add(overlayGroups.labelGroup);

// hexToWorld helper for overlays
function hexToWorld(q, r) {
  const x = q * Math.sqrt(3) * HEX_SIZE + (r % 2) * (Math.sqrt(3) / 2) * HEX_SIZE;
  const z = r * 1.5 * HEX_SIZE;
  const key = `${q},${r}`;
  const tile = tiles.get(key);
  const y = tile ? (tile.elevation || 0) * 0.25 : 0;
  return { x, y, z };
}

// ─── HUD ────────────────────────────────────────────────────
const hud = new HUDManager(document.body, simEngine.eventBus);

// Start simulation
simEngine.start();

// Initial border render
renderBorders(overlayGroups.borderGroup, simEngine.territoryMap, hexToWorld);

// Spawn battle effects when battles start
simEngine.eventBus.on('battle_started', (event) => {
  if (event.location) {
    const worldPos = hexToWorld(event.location.q, event.location.r);
    const effect = createBattleEffect(new THREE.Vector3(worldPos.x, worldPos.y + 1.5, worldPos.z));
    overlayGroups.eventMarkerGroup.add(effect);
  }
});

// Expose for debugging/verification
window.__simEngine = simEngine;
window.__hud = hud;
window.__overlayGroups = overlayGroups;

// ─── Render Loop ────────────────────────────────────────────
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  water.update(t);
  rivers.update(t);
  cameraCtrl.update();
  interaction.update();

  // Update simulation overlays
  const snapshot = simEngine.getSnapshot();
  renderArmies(overlayGroups.unitGroup, snapshot.armies, hexToWorld, t);
  renderMovementPaths(overlayGroups.actionGroup, snapshot.activeActions, hexToWorld);
  renderEventMarkers(overlayGroups.eventMarkerGroup, simEngine.eventBus.getRecent(10).filter(e => e.location), hexToWorld, snapshot.day);
  updateOverlayAnimations(overlayGroups, t);

  // Update HUD
  hud.updateTopBar({ year: snapshot.year, month: snapshot.month, running: snapshot.running, speed: snapshot.speed });
  hud.updateFactionBar(snapshot.factions);

  renderer.render(scene, camera);
  if (requiredAssetsReady && !window.__SCENE_READY) window.__SCENE_READY = true;
}
animate();
