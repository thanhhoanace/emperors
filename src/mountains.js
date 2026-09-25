/**
 * Mountain renderer — Low Poly Mountain GLB asset (Sketchfab CC-BY).
 * Clones a single stylized low-poly mountain model across mountain tiles.
 * Only places on ~50% highest mountain tiles with spacing to avoid crowding.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HEX_SIZE, ELEV_SCALE } from './constants.js';
import { hexKey } from './hex.js';

const MTN_MODEL_PATH = 'assets/models/props/mountains/low_poly_mountain.glb';

export class MountainRenderer {
  constructor(hexSurface) {
    this.hexSurface = hexSurface;
    this.group = new THREE.Group();
    this.group.name = 'mountains';
    this.loader = new GLTFLoader();
  }

  create(tiles) {
    this._loadAndPlace(tiles);
    return this.group;
  }

  async _loadAndPlace(tiles) {
    const mountainTiles = [];
    for (const tile of tiles.values()) {
      if (tile.hasMountain && !tile.isWater) mountainTiles.push(tile);
    }
    if (mountainTiles.length === 0) return;

    let gltf;
    try {
      gltf = await this.loader.loadAsync(MTN_MODEL_PATH);
    } catch (e) {
      console.warn('[Mountains] Failed to load model:', e.message);
      return;
    }

    const baseScene = gltf.scene;
    const box = new THREE.Box3().setFromObject(baseScene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const modelWidth = Math.max(size.x, size.z);

    baseScene.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material && child.material.map) {
          child.material.map.colorSpace = THREE.SRGBColorSpace;
        }
      }
    });

    // Sort by elevation, place on top 50% with minimum spacing
    mountainTiles.sort((a, b) => b.elevation - a.elevation);
    const maxCount = Math.floor(mountainTiles.length * 0.50);
    const placeTiles = this._selectSpaced(mountainTiles, maxCount);

    const rng = this._rng(77777);

    for (const tile of placeTiles) {
      const clone = baseScene.clone(true);

      const elevNorm = (tile.elevation - 0.5) / 0.5;
      const targetWidth = HEX_SIZE * (1.0 + elevNorm * 0.8) * (0.8 + rng() * 0.4);
      const scaleFactor = targetWidth / modelWidth;
      const yScale = scaleFactor * (1.0 + elevNorm * 0.4);
      clone.scale.set(scaleFactor, yScale, scaleFactor);

      const groundY = this.hexSurface.getHeightAt(tile.x, tile.z);
      const ox = (rng() - 0.5) * HEX_SIZE * 0.15;
      const oz = (rng() - 0.5) * HEX_SIZE * 0.15;
      clone.position.set(
        tile.x + ox,
        groundY - box.min.y * yScale,
        tile.z + oz
      );

      clone.rotation.y = rng() * Math.PI * 2;
      this.group.add(clone);
    }

    console.log(`[Mountains] ${placeTiles.length} low-poly mountain props placed`);
  }

  _selectSpaced(sortedTiles, maxCount) {
    const selected = [];
    const minDist = HEX_SIZE * 1.8;

    for (const tile of sortedTiles) {
      if (selected.length >= maxCount) break;
      let tooClose = false;
      for (const s of selected) {
        const dx = tile.x - s.x;
        const dz = tile.z - s.z;
        if (dx * dx + dz * dz < minDist * minDist) { tooClose = true; break; }
      }
      if (!tooClose) selected.push(tile);
    }
    return selected;
  }

  _rng(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }
}
