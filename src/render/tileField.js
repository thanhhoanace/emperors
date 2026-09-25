/**
 * TileField — continuous hex-celled terrain surface.
 *
 * The terrain is one shared BufferGeometry: adjacent cells reuse averaged edge
 * vertices so the ground reads as a connected landform, while a faint line
 * overlay keeps the strategy hex grid legible. Props query this surface height.
 */
import * as THREE from 'three';
import { HEX_SIZE, BIOME_COLORS } from '../constants.js';
import { hexToWorld, hexKey, worldToHex } from '../hex.js';
import { settlementClearings } from '../world/threekingdoms_data.js';

const LAND_BASE = HEX_SIZE * 0.30;
const LAND_RELIEF = HEX_SIZE * 1.5;    // real rolling hills/valleys (was ~flat)
const HIGHLAND_GAIN = HEX_SIZE * 0.95; // hills/highland tower above the plains
const WATER_LEVEL = -HEX_SIZE * 0.055;
const FRONTIER_LEVEL = HEX_SIZE * 0.30;
const RIVER_CUT = HEX_SIZE * 0.30;     // rivers sit in a real valley with banks
const GRID_LINE_OPACITY = 0; // hex grid hidden by default (no hexagon look)

function hexCorners(x, z) {
  const corners = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    corners.push({
      x: x + HEX_SIZE * Math.cos(a),
      z: z + HEX_SIZE * Math.sin(a),
    });
  }
  return corners;
}

function vertexKey(x, z) {
  return `${x.toFixed(4)},${z.toFixed(4)}`;
}

function edgeKey(a, b) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

// Position-based smooth noise for per-vertex color micro-variation.
// Uses a 2D hash that produces continuous, organic jitter (adjacent vertices
// get similar values) — avoids harsh per-vertex randomness.
function terrainNoise(x, z) {
  // Two-octave sine-based hash for smooth spatial variation
  const freq1 = 0.07, freq2 = 0.17;
  const n1 = Math.sin(x * freq1 + z * 0.13) * Math.cos(z * freq1 - x * 0.09);
  const n2 = Math.sin(x * freq2 + 1.7) * Math.cos(z * freq2 + 2.3);
  // Combine octaves, range roughly [-1, 1]
  return n1 * 0.6 + n2 * 0.4;
}

// Apply micro-variation jitter to a color [r, g, b] based on world position.
// Jitter ±9% per channel, slightly different phase per channel for chromatic variety.
function jitterColor(color, wx, wz) {
  const JITTER = 0.09;
  const n0 = terrainNoise(wx, wz);
  const n1 = terrainNoise(wx + 31.5, wz + 17.3);
  const n2 = terrainNoise(wx - 12.7, wz + 43.1);
  return [
    Math.max(0, Math.min(1, color[0] * (1 + n0 * JITTER))),
    Math.max(0, Math.min(1, color[1] * (1 + n1 * JITTER))),
    Math.max(0, Math.min(1, color[2] * (1 + n2 * JITTER))),
  ];
}

function mixColor(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export class TileField {
  constructor(terrainGen) {
    this.terrainGen = terrainGen;
    this.tiles = terrainGen.tiles;
    this.group = new THREE.Group();
    this.group.name = 'terrain';
    this.heightByKey = new Map();
    this.audit = {
      meshType: 'continuous_hex_surface',
      renderedTileCount: 0,
      prismInstanceCount: 0,
      sideWallCount: 0,
      gridLineOpacity: GRID_LINE_OPACITY,
      mountainPlinthRemoved: true,
      lowlandTopHex: 0,
      hillTopHex: 0,
      mountainGroundTopHex: 0,
      mountainPlinthTopHex: 0,
      landHeightVariationHex: 0,
      waterSurfaceTiles: 0,
      frontierTileCount: 0,
      voidTileCount: 0,
    };
  }

  _surfaceHeight(tile) {
    if (tile.isVoid) return null;
    if (tile.isWater) {
      const depthOffset = tile.biome === 'COAST'
        ? HEX_SIZE * 0.018
        : (tile.biome === 'SHALLOW_OCEAN' ? -HEX_SIZE * 0.01 : -HEX_SIZE * 0.035);
      return WATER_LEVEL + depthOffset;
    }
    if (tile.isFrontier) {
      return FRONTIER_LEVEL + Math.max(0, tile.elevation) * HEX_SIZE * 0.05;
    }

    const highland = Math.max(0, tile.elevation - 0.24);
    const channelCut = tile.hasRiver ? RIVER_CUT : 0;
    return LAND_BASE + tile.elevation * LAND_RELIEF + highland * HIGHLAND_GAIN - channelCut;
  }

  _tileColor(tile) {
    if (tile.isWater) return tile.color;
    if (tile.isFrontier) {
      const n = Math.max(0, Math.min(1, tile.elevation * 6));
      return mixColor(BIOME_COLORS.FRONTIER_LO, BIOME_COLORS.FRONTIER_HI, n);
    }
    if (tile.hasMountain || tile.elevation >= 0.70) {
      const t = Math.min(1, Math.max(0, (tile.elevation - 0.70) / 0.25));
      return mixColor(BIOME_COLORS.MOUNTAINS, BIOME_COLORS.MOUNTAIN_HI, t);
    }
    return tile.color;
  }

  create() {
    const cells = [];
    const shared = new Map();
    let voidTileCount = 0;
    let waterSurfaceTiles = 0;
    let frontierTileCount = 0;

    // Flatten a level pad under each settlement (center natural height), so hilly
    // terrain doesn't poke up through the walled city. Shared-vertex averaging at
    // the pad edge gives a smooth ramp up to the plateau.
    const pads = [];
    for (const cl of settlementClearings()) {
      const ct = this.tiles.get(hexKey(cl.q, cl.r));
      if (!ct) continue;
      const h = this._surfaceHeight(ct);
      if (h == null) continue;
      const { x: cx, z: cz } = hexToWorld(cl.q, cl.r);
      pads.push({ cx, cz, r2: cl.radius * cl.radius, h });
    }

    for (const tile of this.tiles.values()) {
      let y = this._surfaceHeight(tile);
      if (y == null) {
        voidTileCount += 1;
        continue;
      }
      const { x, z } = hexToWorld(tile.q, tile.r);
      if (!tile.isWater && !tile.isFrontier) {
        for (const pad of pads) {
          const dx = x - pad.cx, dz = z - pad.cz;
          if (dx * dx + dz * dz <= pad.r2) { y = pad.h; break; }
        }
      }
      const corners = hexCorners(x, z);
      const color = this._tileColor(tile);
      const cornerKeys = corners.map((corner) => vertexKey(corner.x, corner.z));

      cornerKeys.forEach((key, i) => {
        const corner = corners[i];
        const entry = shared.get(key) || {
          x: corner.x,
          z: corner.z,
          y: 0,
          color: [0, 0, 0],
          count: 0,
        };
        entry.y += y;
        entry.color[0] += color[0];
        entry.color[1] += color[1];
        entry.color[2] += color[2];
        entry.count += 1;
        shared.set(key, entry);
      });

      this.heightByKey.set(hexKey(tile.q, tile.r), y);
      if (tile.isWater) waterSurfaceTiles += 1;
      if (tile.isFrontier) frontierTileCount += 1;
      cells.push({ tile, x, z, y, color, cornerKeys });
    }

    const positions = [];
    const colors = [];
    const indices = [];
    const cornerIndex = new Map();

    for (const [key, entry] of shared.entries()) {
      const inv = 1 / entry.count;
      const idx = positions.length / 3;
      cornerIndex.set(key, idx);
      positions.push(entry.x, entry.y * inv, entry.z);
      const avgC = [entry.color[0] * inv, entry.color[1] * inv, entry.color[2] * inv];
      const jC = jitterColor(avgC, entry.x, entry.z);
      colors.push(jC[0], jC[1], jC[2]);
    }

    let minLandHeight = Infinity;
    let maxLandHeight = -Infinity;
    let lowlandTop = 0;
    let hillTop = 0;
    let mountainTop = 0;
    const linePositions = [];
    const lineEdges = new Set();

    for (const cell of cells) {
      const centerIndex = positions.length / 3;
      positions.push(cell.x, cell.y, cell.z);
      const jC = jitterColor(cell.color, cell.x, cell.z);
      colors.push(jC[0], jC[1], jC[2]);

      for (let i = 0; i < 6; i += 1) {
        const j = (i + 1) % 6;
        indices.push(centerIndex, cornerIndex.get(cell.cornerKeys[j]), cornerIndex.get(cell.cornerKeys[i]));

        const eKey = edgeKey(cell.cornerKeys[i], cell.cornerKeys[j]);
        if (!lineEdges.has(eKey)) {
          lineEdges.add(eKey);
          const a = shared.get(cell.cornerKeys[i]);
          const b = shared.get(cell.cornerKeys[j]);
          const ay = a.y / a.count + HEX_SIZE * 0.012;
          const by = b.y / b.count + HEX_SIZE * 0.012;
          linePositions.push(a.x, ay, a.z, b.x, by, b.z);
        }
      }

      const { tile, y } = cell;
      if (!tile.isWater && !tile.isFrontier) {
        minLandHeight = Math.min(minLandHeight, y);
        maxLandHeight = Math.max(maxLandHeight, y);
        if (tile.hasMountain) {
          mountainTop = Math.max(mountainTop, y);
        } else if (tile.elevation > 0.26 || tile.hasForest) {
          hillTop = Math.max(hillTop, y);
        } else {
          lowlandTop = Math.max(lowlandTop, y);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0,
      flatShading: false, // smooth shading → rolling terrain, not flat hex plates
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.name = 'terrain-continuous-surface';
    this.mesh = mesh;
    this.group.add(mesh);

    // Hex grid overlay — OFF by default (the smooth surface should read as
    // terrain, not hexagons). Built but hidden so it can be toggled back on.
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x0e2631,
      transparent: true,
      opacity: Math.max(0.04, GRID_LINE_OPACITY),
      depthWrite: false,
    });
    const grid = new THREE.LineSegments(lineGeo, lineMat);
    grid.name = 'terrain-faint-hex-grid';
    grid.renderOrder = 2;
    grid.visible = GRID_LINE_OPACITY > 0;
    this.grid = grid;
    this.group.add(grid);

    this.audit.renderedTileCount = cells.length;
    this.audit.lowlandTopHex = +(lowlandTop / HEX_SIZE).toFixed(2);
    this.audit.hillTopHex = +(hillTop / HEX_SIZE).toFixed(2);
    this.audit.mountainGroundTopHex = +(mountainTop / HEX_SIZE).toFixed(2);
    this.audit.mountainPlinthTopHex = +(mountainTop / HEX_SIZE).toFixed(2);
    this.audit.landHeightVariationHex = Number.isFinite(minLandHeight)
      ? +((maxLandHeight - minLandHeight) / HEX_SIZE).toFixed(2)
      : 0;
    this.audit.heightVariationHex = this.audit.landHeightVariationHex;
    this.audit.waterSurfaceTiles = waterSurfaceTiles;
    this.audit.frontierTileCount = frontierTileCount;
    this.audit.voidTileCount = voidTileCount;

    console.log(`[TileField] ${cells.length} continuous hex cells, ${shared.size} shared vertices`);
    return this.group;
  }

  getHeightAt(wx, wz) {
    const { q, r } = worldToHex(wx, wz);
    const h = this.heightByKey.get(hexKey(q, r));
    return h == null ? 0 : h;
  }

  getBounds() {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const tile of this.tiles.values()) {
      if (tile.isVoid) continue;
      const { x, z } = hexToWorld(tile.q, tile.r);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    const pad = HEX_SIZE * 3;
    return {
      width: maxX - minX + pad * 2,
      depth: maxZ - minZ + pad * 2,
      offsetX: minX - pad,
      offsetZ: minZ - pad,
    };
  }

  getAudit() {
    return { ...this.audit };
  }
}
