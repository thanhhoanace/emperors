/**
 * Procedural ribbon river renderer — terrain-following rivers.
 * 
 * Replaces hex-tile river models with continuous ribbon meshes
 * that follow the terrain surface. More Civ6-like: smooth, flowing,
 * terrain-hugging water bodies.
 */
import * as THREE from 'three';
import { HEX_SIZE } from './constants.js';
import { hexKey, hexNeighbors } from './hex.js';

export class RiverRenderer {
  constructor(hexSurface, terrainMesh) {
    this.hexSurface = hexSurface;
    this.terrainMesh = terrainMesh;
    this.raycaster = new THREE.Raycaster();
    this._down = new THREE.Vector3(0, -1, 0);
    this.group = new THREE.Group();
    this.group.name = 'rivers';
  }

  _surfaceY(x, z) {
    this.raycaster.set(new THREE.Vector3(x, 100, z), this._down);
    const hit = this.raycaster.intersectObject(this.terrainMesh, false);
    if (hit.length > 0) return hit[0].point.y;
    return this.hexSurface.getHeightAt(x, z);
  }

  async create(tiles) {
    this._buildRiverPaths(tiles);
    return this.group;
  }

  _buildRiverPaths(tiles) {
    // Trace connected river segments from sources to sea
    const riverTiles = [];
    for (const tile of tiles.values()) {
      if (tile.hasRiver && !tile.isWater) riverTiles.push(tile);
    }
    if (riverTiles.length === 0) return;

    // Build adjacency graph of river tiles
    const riverSet = new Set(riverTiles.map(t => hexKey(t.q, t.r)));
    const visited = new Set();
    const paths = [];

    // Find sources (river tiles with only 1 river neighbor)
    const sources = riverTiles.filter(t => {
      const nbs = hexNeighbors(t.q, t.r);
      let riverNeighbors = 0;
      for (const nb of nbs) {
        const key = hexKey(nb.q, nb.r);
        if (riverSet.has(key)) riverNeighbors++;
        // Also count water neighbors as downstream
        const nbTile = tiles.get(key);
        if (nbTile && nbTile.isWater) riverNeighbors++;
      }
      return riverNeighbors <= 2; // source or mid with few connections
    });

    // Sort sources by elevation (highest first = true sources)
    sources.sort((a, b) => b.elevation - a.elevation);

    // Trace paths from each source
    for (const src of sources) {
      if (visited.has(hexKey(src.q, src.r))) continue;
      const path = this._traceDownstream(src, tiles, riverSet, visited);
      if (path.length >= 2) paths.push(path);
    }

    // Also trace any unvisited river tiles (cycles/branches)
    for (const tile of riverTiles) {
      const key = hexKey(tile.q, tile.r);
      if (visited.has(key)) continue;
      const path = this._traceDownstream(tile, tiles, riverSet, visited);
      if (path.length >= 2) paths.push(path);
    }

    console.log(`[Rivers] ${paths.length} river paths, ${riverTiles.length} total river tiles`);

    // Render each path as a ribbon
    for (const path of paths) {
      this._createRibbon(path);
    }
  }

  _traceDownstream(start, tiles, riverSet, visited) {
    const path = [start];
    visited.add(hexKey(start.q, start.r));

    let current = start;
    for (let i = 0; i < 80; i++) {
      const nbs = hexNeighbors(current.q, current.r);
      let next = null;
      let lowestElev = current.elevation;

      // Pick lowest-elevation unvisited river neighbor
      for (const nb of nbs) {
        const key = hexKey(nb.q, nb.r);
        if (visited.has(key)) continue;
        const nbTile = tiles.get(key);
        if (!nbTile) continue;

        if (riverSet.has(key) && nbTile.elevation <= lowestElev) {
          next = nbTile;
          lowestElev = nbTile.elevation;
        }
      }

      if (!next) break;
      visited.add(hexKey(next.q, next.r));
      path.push(next);
      current = next;
    }
    return path;
  }

  /**
   * Create a terrain-following ribbon mesh for a river path.
   */
  _createRibbon(path) {
    if (path.length < 2) return;

    // Build smooth curve through tile centers with added sinuosity
    const points = path.map(tile => {
      const y = this._surfaceY(tile.x, tile.z);
      return new THREE.Vector3(tile.x, y + 0.015, tile.z);
    });

    // Add meander points between segments for natural curves
    const meanderPoints = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mid = new THREE.Vector3().lerpVectors(a, b, 0.5);
      // Perpendicular offset for meander
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.sqrt(dx * dx + dz * dz);
      if (len > 0.01) {
        const perpX = -dz / len;
        const perpZ = dx / len;
        const amplitude = HEX_SIZE * 0.15 * (Math.sin(i * 2.7 + path.length) * 0.5 + 0.5);
        const sign = (i % 2 === 0) ? 1 : -1;
        mid.x += perpX * amplitude * sign;
        mid.z += perpZ * amplitude * sign;
        mid.y = Math.max(this.hexSurface.getHeightAt(mid.x, mid.z) - 0.02, -0.05);
      }
      meanderPoints.push(mid);
      meanderPoints.push(b);
    }

    const curve = new THREE.CatmullRomCurve3(meanderPoints, false, 'catmullrom', 0.4);
    const divisions = path.length * 8;
    const curvePoints = curve.getPoints(divisions);

    // Width tapers: wider downstream
    const baseWidth = HEX_SIZE * 0.38;

    // Create ribbon geometry manually
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i < curvePoints.length; i++) {
      const p = curvePoints[i];
      const t = i / (curvePoints.length - 1);

      // Direction tangent
      let tangent;
      if (i < curvePoints.length - 1) {
        tangent = new THREE.Vector3().subVectors(curvePoints[i + 1], p).normalize();
      } else {
        tangent = new THREE.Vector3().subVectors(p, curvePoints[i - 1]).normalize();
      }

      // Perpendicular in XZ plane
      const perp = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      // Width grows downstream (60% → 120% of base)
      const width = baseWidth * (0.6 + t * 0.6);

      // Two vertices per cross-section
      const left = p.clone().add(perp.clone().multiplyScalar(width));
      const right = p.clone().add(perp.clone().multiplyScalar(-width));

      left.y = this._surfaceY(left.x, left.z) + 0.015;
      right.y = this._surfaceY(right.x, right.z) + 0.015;

      positions.push(left.x, left.y, left.z);
      positions.push(right.x, right.y, right.z);
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, t, 1, t);

      // Triangles
      if (i > 0) {
        const base = (i - 1) * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    // River material — blue-teal with specular
    const mat = new THREE.MeshStandardMaterial({
      color: 0x3a8ad4,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.95,
      depthWrite: true,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  /**
   * Subtle bank blend layer — wider, semi-transparent brown/green.
   */
  _createBankBlend(curvePoints, baseWidth) {
    const positions = [];
    const normals = [];
    const indices = [];

    for (let i = 0; i < curvePoints.length; i++) {
      const p = curvePoints[i];
      const t = i / (curvePoints.length - 1);

      let tangent;
      if (i < curvePoints.length - 1) {
        tangent = new THREE.Vector3().subVectors(curvePoints[i + 1], p).normalize();
      } else {
        tangent = new THREE.Vector3().subVectors(p, curvePoints[i - 1]).normalize();
      }

      const perp = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const width = baseWidth * (1.2 + t * 1.0); // wider than river

      const left = p.clone().add(perp.clone().multiplyScalar(width));
      const right = p.clone().add(perp.clone().multiplyScalar(-width));

      left.y = this.hexSurface.getHeightAt(left.x, left.z) + 0.01;
      right.y = this.hexSurface.getHeightAt(right.x, right.z) + 0.01;

      positions.push(left.x, left.y, left.z);
      positions.push(right.x, right.y, right.z);
      normals.push(0, 1, 0, 0, 1, 0);

      if (i > 0) {
        const base = (i - 1) * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshLambertMaterial({
      color: 0x4a6b3a,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    this.group.add(mesh);
  }
}
