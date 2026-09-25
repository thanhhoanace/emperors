/**
 * Raycasting interaction — hover highlight on continuous surface.
 */
import * as THREE from 'three';
import { worldToHex, hexToWorld, hexKey } from './hex.js';
import { HEX_SIZE } from './constants.js';

export class InteractionManager {
  constructor(camera, terrainMesh, tiles, onHover, onClick) {
    this.camera = camera;
    this.terrainMesh = terrainMesh;
    this.tiles = tiles;
    this.onHover = onHover;
    this.onClick = onClick;

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredHex = null;

    // Highlight ring — flat hex outline
    const ringGeo = new THREE.RingGeometry(HEX_SIZE * 0.7, HEX_SIZE * 0.82, 6);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthTest: true,
    });
    this.highlight = new THREE.Mesh(ringGeo, ringMat);
    this.highlight.visible = false;

    window.addEventListener('mousemove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });
    window.addEventListener('click', () => {
      if (this.hoveredHex && this.onClick) this.onClick(this.hoveredHex);
    });
  }

  getHighlightMesh() { return this.highlight; }

  update() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const hits = this.raycaster.intersectObject(this.terrainMesh, false);

    if (hits.length > 0) {
      const p = hits[0].point;
      const hex = worldToHex(p.x, p.z);
      const tile = this.tiles.get(hexKey(hex.q, hex.r));

      if (tile) {
        this.hoveredHex = tile;
        const { x, z } = hexToWorld(tile.q, tile.r);
        this.highlight.position.set(x, p.y + 0.05, z);
        this.highlight.visible = true;
        if (this.onHover) this.onHover(tile);
      } else {
        this.highlight.visible = false;
        if (this.onHover) this.onHover(null);
      }
    } else {
      this.highlight.visible = false;
      this.hoveredHex = null;
      if (this.onHover) this.onHover(null);
    }
  }
}
