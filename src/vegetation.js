/**
 * Vegetation renderer — Quaternius strategy-kit tree clusters instanced over
 * forest biome tiles. Each glTF is loaded once, normalized, then drawn through
 * InstancedMesh to keep the map layer cheap at overview zoom.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HEX_SIZE } from './constants.js';
import { hexToWorld } from './hex.js';
import { settlementClearings } from './world/threekingdoms_data.js';

// Tree variety: 5 broadleaf shapes (single + clusters) + 2 pines, mixed per
// placement so the canopy isn't monotonous. All recoloured green/brown by
// cloneMaterial for a cohesive stylized look; variety comes from the SHAPES.
// Cluster models (trees_A_small/medium/large) were dropped — too many triangles.
const TREE_ASSETS = [
  { id: 'single_A', url: '/assets/models/decoration/nature/tree_single_A.gltf', pine: false },
  { id: 'single_B', url: '/assets/models/decoration/nature/tree_single_B.gltf', pine: false },
  { id: 'pine_drive', url: '/assets/models/props/drive-strategy-kit/glTF/Resource_PineTree.gltf', pine: true },
  { id: 'pine_prop', url: '/assets/models/props/trees/pine_trees.glb', pine: true },
];
const PINE_IDS = TREE_ASSETS.filter((a) => a.pine).map((a) => a.id);
const LEAF_IDS = TREE_ASSETS.filter((a) => !a.pine).map((a) => a.id);
const MAX_TREE_INSTANCES = 14000;
// Fraction of forest tiles left as clearings (no trees) so the canopy reads as
// a living forest with gaps, not a solid wall.
const CLEARING_FRACTION = 0.15;

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function cloneMaterial(material) {
  if (Array.isArray(material)) return material.map((m) => cloneMaterial(m));
  const cloned = material.clone();
  cloned.map = null;
  if ('flatShading' in cloned) cloned.flatShading = true;
  if ('roughness' in cloned) cloned.roughness = Math.max(cloned.roughness ?? 0.8, 0.8);
  if ('metalness' in cloned) cloned.metalness = 0;
  if ('emissive' in cloned) cloned.emissive.setHex(0x0d1f0d);
  if ('emissiveIntensity' in cloned) cloned.emissiveIntensity = 0.12;
  if (cloned.color) {
    const name = cloned.name || '';
    cloned.color.setHex(/trunk|bark|wood/i.test(name) ? 0x6b4520 : 0x4f8f3d);
  }
  cloned.vertexColors = false;
  return cloned;
}

function extractTemplates(root) {
  root.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const footprint = Math.max(size.x, size.z, 0.001);
  const normalize = new THREE.Matrix4()
    .makeScale(1 / footprint, 1 / footprint, 1 / footprint)
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));

  const templates = [];
  root.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    const geometry = child.geometry.clone();
    geometry.applyMatrix4(child.matrixWorld);
    geometry.applyMatrix4(normalize);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    templates.push({
      geometry,
      material: cloneMaterial(child.material),
      name: child.name || root.name || 'tree-asset',
    });
  });
  return templates;
}

function loadGltf(url) {
  return new Promise((resolve, reject) => {
    new GLTFLoader().load(url, resolve, undefined, reject);
  });
}

export class VegetationRenderer {
  constructor(hexSurface) {
    this.hexSurface = hexSurface;
    this.group = new THREE.Group();
    this.group.name = 'forests';
    this.audit = {
      assetPaths: TREE_ASSETS.map((a) => a.url),
      assetLoaded: false,
      clusterCount: 0,
      instanceCount: 0,
      evenGridPatternCount: 0,
      oversizedTreeCount: 0,
      variantCount: 0,
      lodActive: true,
      forestTileCount: 0,
      instancesPerTile: 0,
      coverageRatio: 0,
    };
  }

  async create(tiles) {
    const forestTiles = [];
    for (const tile of tiles.values()) {
      if (tile.hasForest && !tile.isWater && !tile.hasMountain && !tile.hasRiver) forestTiles.push(tile);
    }
    if (forestTiles.length === 0) return this.group;

    const placements = this._buildPlacements(forestTiles);
    this.audit.forestTileCount = forestTiles.length;
    this.audit.clusterCount = forestTiles.length;
    this.audit.instanceCount = placements.length;
    this.audit.instancesPerTile = +(placements.length / forestTiles.length).toFixed(2);
    this.audit.coverageRatio = +this._estimateCoverageRatio(placements, forestTiles.length).toFixed(2);
    this.audit.oversizedTreeCount = placements.filter((p) => p.scale > HEX_SIZE * 0.85).length;
    this.audit.lodActive = false;

    const loaded = await Promise.all(
      TREE_ASSETS.map((a) => loadGltf(a.url).then((g) => ({ a, g })).catch((e) => {
        console.warn(`[VegetationRenderer] failed ${a.id}`, e); return null;
      }))
    );
    const ok = loaded.filter(Boolean);
    if (ok.length) {
      this.audit.assetLoaded = true;
      for (const { a, g } of ok) this._addInstancedTemplates(a.id, extractTemplates(g.scene), placements);
      this.audit.variantCount = this.group.children.length;
    } else {
      console.warn('[VegetationRenderer] all tree glTFs failed, using procedural fallback');
      this._addFallbackTrees(placements);
      this.audit.variantCount = 2;
    }

    return this.group;
  }

  getAudit() {
    return { ...this.audit };
  }

  _buildPlacements(tiles) {
    const rand = rng(54321);
    const placements = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    // Keep trees out of settlement footprints so towns aren't buried in forest.
    const clears = settlementClearings().map((c) => {
      const { x, z } = hexToWorld(c.q, c.r);
      const r = c.radius * 0.95;
      return { x, z, r2: r * r };
    });
    const inSettlement = (x, z) => clears.some((c) => {
      const dx = x - c.x, dz = z - c.z;
      return dx * dx + dz * dz <= c.r2;
    });

    for (let i = 0; i < tiles.length; i++) {
      if (placements.length >= MAX_TREE_INSTANCES) break;
      const tile = tiles[i];
      // Leave clearings so the forest has gaps instead of a solid wall.
      if (rand() < CLEARING_FRACTION) continue;
      if (inSettlement(tile.x, tile.z)) continue;

      // 2–4 trees per wooded tile for dense Civ6-style canopy coverage.
      const treeCount = 2 + Math.floor(rand() * 3);
      const centerBias = 0.12 + rand() * 0.16;
      for (let j = 0; j < treeCount; j++) {
        const angle = (i * 0.37 + j) * goldenAngle + rand() * 0.5;
        const dist = (centerBias + j * 0.2 + rand() * 0.1) * HEX_SIZE;
        const x = tile.x + Math.cos(angle) * Math.min(dist, HEX_SIZE * 0.46);
        const z = tile.z + Math.sin(angle) * Math.min(dist, HEX_SIZE * 0.46);
        const regionPineBias = tile.r < 56 || tile.q < 32 ? 0.6 : 0.32;
        // Pick one of the 7 tree shapes (north/west leans pine) so the canopy varies.
        const pool = rand() < regionPineBias ? PINE_IDS : LEAF_IDS;
        const kind = pool[Math.floor(rand() * pool.length)];
        // Wide scale variation so the canopy has small + tall trees, not a uniform carpet.
        const scale = HEX_SIZE * (0.42 + rand() * rand() * 0.62);
        placements.push({
          x,
          z,
          y: this.hexSurface.getHeightAt(x, z),
          yaw: rand() * Math.PI * 2,
          scale,
          colorJitter: 0.84 + rand() * 0.3,
          hue: rand(), // 0=yellow-green .. 1=blue-green, varies canopy per tree
          kind,
        });
      }
    }
    return placements;
  }

  _estimateCoverageRatio(placements, forestTileCount) {
    const hexArea = (3 * Math.sqrt(3) / 2) * HEX_SIZE * HEX_SIZE;
    const canopyArea = placements.reduce((sum, p) => {
      const radius = p.scale * 0.65;
      return sum + Math.PI * radius * radius;
    }, 0);
    return Math.min(1, canopyArea / Math.max(1, forestTileCount * hexArea));
  }

  _addInstancedTemplates(kind, templates, placements) {
    const selected = placements.filter((p) => p.kind === kind);
    if (selected.length === 0) return;

    const dummy = new THREE.Object3D();
    for (const template of templates) {
      const mesh = new THREE.InstancedMesh(template.geometry, template.material, selected.length);
      mesh.name = `forest_${kind}_${template.name}`;
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      const tint = new THREE.Color();
      selected.forEach((p, i) => {
        const yStretch = 0.85 + (p.scale / HEX_SIZE) * 0.35; // taller trees stretch a bit
        dummy.position.set(p.x, p.y + HEX_SIZE * 0.02, p.z);
        dummy.rotation.set(0, p.yaw, 0);
        dummy.scale.set(p.scale, p.scale * yStretch, p.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        // Per-tree brightness + hue jitter so the canopy reads as many shades of
        // green (yellow-green → deep → blue-green), not a uniform carpet.
        const j = Math.min(1.10, p.colorJitter);
        const h = (p.hue ?? 0.5) - 0.5;            // -0.5..0.5
        const rTint = j * (1 + h * 0.30);          // warm/yellow-green when h>0
        const gTint = j * (1 + Math.abs(h) * 0.06);
        const bTint = j * (1 - h * 0.28);          // cool/blue-green when h<0
        tint.setRGB(rTint, gTint, bTint);
        mesh.setColorAt(i, tint);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.group.add(mesh);
    }
  }

  _addFallbackTrees(placements) {
    const trunkGeo = new THREE.CylinderGeometry(0.025, 0.04, HEX_SIZE * 0.32, 5);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3015 });
    const canopyGeo = new THREE.DodecahedronGeometry(HEX_SIZE * 0.16, 0);
    const canopyMat = new THREE.MeshLambertMaterial({ color: 0x2d6b3a });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, placements.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, placements.length);
    const dummy = new THREE.Object3D();

    placements.forEach((p, i) => {
      dummy.position.set(p.x, p.y + HEX_SIZE * 0.16, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.setScalar(0.9 + p.scale / HEX_SIZE * 0.16);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.y = p.y + HEX_SIZE * 0.42;
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);
    });

    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    this.group.add(trunks, canopies);
  }
}
