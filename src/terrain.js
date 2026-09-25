/**
 * Procedural terrain data generation.
 * Generates per-hex biome + elevation using multi-layer noise.
 * This is the DATA layer — rendering is done by hexSurface.js.
 */
import { NoiseGenerator } from './noise.js';
import { MAP_COLS, MAP_ROWS, NOISE_CONFIG, BIOME_COLORS } from './constants.js';
import { hexToWorld, hexKey } from './hex.js';

/**
 * @typedef {Object} HexTile
 * @property {number} q - Axial q
 * @property {number} r - Axial r
 * @property {number} x - World x
 * @property {number} z - World z
 * @property {number} elevation - Raw height [-1, 1]
 * @property {number} moisture - [0, 1]
 * @property {string} biome
 * @property {number[]} color - RGB [0-1]
 * @property {boolean} isWater
 * @property {boolean} hasForest
 * @property {boolean} hasMountain
 * @property {boolean} hasRiver
 */

export class TerrainGenerator {
  constructor(seed = 42) {
    this.noise = new NoiseGenerator(seed);
    this.moistureNoise = new NoiseGenerator(seed + 100);
    this.detailNoise = new NoiseGenerator(seed + 300);
    this.ridgeNoise = new NoiseGenerator(seed + 400);
    this.temperatureNoise = new NoiseGenerator(seed + 500);
    /** @type {Map<string, HexTile>} */
    this.tiles = new Map();
  }

  generate() {
    // Pass 1: generate raw data
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let q = 0; q < MAP_COLS; q++) {
        const offsetQ = q - Math.floor(r / 2);
        const { x, z } = hexToWorld(offsetQ, r);
        const elev = this._elevation(x, z);
        const moisture = this._moisture(x, z);

        const tile = {
          q: offsetQ, r, x, z,
          elevation: elev,
          moisture,
          biome: '', color: [0, 0, 0],
          isWater: false, hasForest: false, hasMountain: false, hasRiver: false,
        };
        this.tiles.set(hexKey(offsetQ, r), tile);
      }
    }

    // Pass 2: biome assignment
    for (const tile of this.tiles.values()) this._assignBiome(tile);

    // Pass 2.5: smooth mountain bases — raise neighbors for gradual massif
    this._smoothMountainBases();

    // Pass 2.6: mark coastal tiles (land with ≥1 water neighbor)
    this._markCoastTiles();

    // Pass 3: rivers
    this._generateRivers();

    return this.tiles;
  }

  /**
   * Continent-shaped elevation with ridge mountains.
   * Returns value in ~[-0.6, 1.0] where <0 = water, >0.6 = mountains.
   */
  _elevation(x, z) {
    // Continent mask: elliptical falloff to create central landmass
    const cx = MAP_COLS * 0.87;
    const cz = MAP_ROWS * 0.75;
    const dx = (x - cx) / (MAP_COLS * 0.85);
    const dz = (z - cz) / (MAP_ROWS * 0.85);
    const dist = Math.sqrt(dx * dx + dz * dz);
    const mask = 1.0 - Math.pow(Math.min(dist * 1.3, 1.0), 2.0);

    // Base terrain noise
    let elev = this.noise.fbm(x, z, NOISE_CONFIG.ELEVATION);
    elev = elev * 0.55 + mask * 0.6 - 0.2;

    // Ridge noise for mountain ranges (connected ridges, not isolated peaks)
    const ridgeRaw = this.ridgeNoise.fbm(x, z, NOISE_CONFIG.RIDGE);
    const ridge = 1.0 - Math.abs(ridgeRaw); // peaks at fold lines
    // Only add mountain ridges where base elevation is already medium-high
    if (elev > 0.15) {
      const ridgeStrength = Math.pow(Math.min((elev - 0.15) / 0.4, 1.0), 1.5);
      elev += ridge * ridgeStrength * 0.5;
    }

    return elev;
  }

  _moisture(x, z) {
    return this.moistureNoise.fbm01(x, z, NOISE_CONFIG.MOISTURE);
  }

  _assignBiome(tile) {
    const { elevation: e, moisture: m } = tile;
    const detail = this.detailNoise.fbm(tile.x * 2, tile.z * 2, NOISE_CONFIG.DETAIL) * 0.04;
    // Temperature channel (independent noise)
    const temp = this.temperatureNoise.fbm01(tile.x + 5000, tile.z + 5000, {
      octaves: 3, persistence: 0.5, lacunarity: 2.0, scale: 0.038,
    });

    if (e < -0.25) {
      tile.biome = 'DEEP_OCEAN'; tile.isWater = true;
      tile.color = [...BIOME_COLORS.DEEP_OCEAN];
    } else if (e < -0.08) {
      tile.biome = 'SHALLOW_OCEAN'; tile.isWater = true;
      tile.color = [...BIOME_COLORS.SHALLOW_OCEAN];
    } else if (e < 0.0) {
      tile.biome = 'COAST'; tile.isWater = true;
      tile.color = [...BIOME_COLORS.COAST];
    } else if (e < 0.03) {
      tile.biome = 'BEACH';
      tile.color = [...BIOME_COLORS.BEACH];
    } else if (e >= 0.70) {
      tile.biome = 'MOUNTAINS'; tile.hasMountain = true;
      if (e > 0.85) {
        tile.color = [...BIOME_COLORS.SNOW_PEAK];
      } else if (e > 0.7) {
        tile.color = this._lerp(BIOME_COLORS.MOUNTAINS, BIOME_COLORS.SNOW_PEAK, (e - 0.7) / 0.15 * 0.3);
      } else {
        tile.color = [...BIOME_COLORS.MOUNTAINS];
      }
    } else if (e >= 0.25) {
      tile.biome = 'HILLS';
      tile.color = m > 0.5
        ? this._lerp(BIOME_COLORS.HILLS, BIOME_COLORS.FOREST, 0.3)
        : [...BIOME_COLORS.HILLS];
      if (m > 0.6) tile.hasForest = true;
    } else {
      // Lowlands — use moisture + temperature for biome diversity
      if (m < 0.35 && temp > 0.55) {
        tile.biome = 'DESERT';
        tile.color = [...BIOME_COLORS.DESERT];
      } else if (m > 0.65) {
        tile.biome = 'FOREST'; tile.hasForest = true;
        tile.color = [...BIOME_COLORS.FOREST];
      } else if (m > 0.45) {
        tile.biome = 'GRASSLAND';
        tile.color = [...BIOME_COLORS.GRASSLAND];
      } else {
        tile.biome = 'PLAINS';
        tile.color = [...BIOME_COLORS.PLAINS];
      }
    }

    // Per-tile color jitter — stronger variation for natural patchiness
    const jitter = 0.88 + detail * 5.0;
    tile.color[0] = Math.max(0, Math.min(1, tile.color[0] * jitter));
    tile.color[1] = Math.max(0, Math.min(1, tile.color[1] * jitter));
    tile.color[2] = Math.max(0, Math.min(1, tile.color[2] * jitter));
  }

  _lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  /**
   * Raise elevation of land tiles adjacent to mountains for smooth massif transition.
   * Creates gradual slope instead of abrupt mountain base.
   */
  _smoothMountainBases() {
    const dirs = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
    const boosts = new Map(); // key → elevation boost

    for (const tile of this.tiles.values()) {
      if (!tile.hasMountain) continue;

      // Boost immediate neighbors
      for (const [dq, dr] of dirs) {
        const nKey = hexKey(tile.q + dq, tile.r + dr);
        const neighbor = this.tiles.get(nKey);
        if (!neighbor || neighbor.isWater || neighbor.hasMountain) continue;

        // Boost proportional to mountain elevation, falloff by 1 ring
        const boost = 0.15 * (1.0 - 0.0); // direct neighbor = full ring factor
        const existing = boosts.get(nKey) || 0;
        boosts.set(nKey, Math.max(existing, boost));

        // Second ring (neighbors of neighbors) — weaker boost
        for (const [dq2, dr2] of dirs) {
          const n2Key = hexKey(neighbor.q + dq2, neighbor.r + dr2);
          const n2 = this.tiles.get(n2Key);
          if (!n2 || n2.isWater || n2.hasMountain || n2Key === hexKey(tile.q, tile.r)) continue;
          const boost2 = 0.15 * 0.4; // second ring = 40% strength
          const ex2 = boosts.get(n2Key) || 0;
          boosts.set(n2Key, Math.max(ex2, boost2));
        }
      }
    }

    // Apply boosts
    for (const [key, boost] of boosts) {
      const tile = this.tiles.get(key);
      if (tile) {
        tile.elevation += boost;
      }
    }
  }

  /**
   * Mark land tiles adjacent to water as coastal.
   * Used by hexSurface for sand ring + height falloff.
   */
  _markCoastTiles() {
    const dirs = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
    for (const tile of this.tiles.values()) {
      if (tile.isWater) continue;
      tile.isCoast = false;
      for (const [dq, dr] of dirs) {
        const n = this.tiles.get(hexKey(tile.q + dq, tile.r + dr));
        if (n && n.isWater) {
          tile.isCoast = true;
          break;
        }
      }
    }
  }

  _generateRivers() {
    const sources = [];
    for (const tile of this.tiles.values()) {
      if (tile.elevation > 0.65 && tile.elevation < 0.85 && !tile.isWater) {
        const chance = this.detailNoise.fbm01(tile.x * 5, tile.z * 5, {
          octaves: 1, persistence: 0.5, lacunarity: 2, scale: 0.5,
        });
        if (chance > 0.80) sources.push(tile);
      }
    }
    for (const src of sources.slice(0, 12)) this._traceRiver(src);
  }

  _traceRiver(start) {
    let current = start;
    const visited = new Set();
    for (let i = 0; i < 60 && current && !current.isWater; i++) {
      current.hasRiver = true;
      visited.add(hexKey(current.q, current.r));
      const neighbors = this._neighbors(current.q, current.r);
      let next = null, lowest = current.elevation;
      for (const n of neighbors) {
        if (!visited.has(hexKey(n.q, n.r)) && n.elevation < lowest) {
          next = n; lowest = n.elevation;
        }
      }
      current = next;
    }
  }

  _neighbors(q, r) {
    const dirs = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
    return dirs.map(([dq,dr]) => this.tiles.get(hexKey(q+dq, r+dr))).filter(Boolean);
  }

  /** Get elevation at arbitrary world position (interpolated from nearby hexes). */
  getElevationAt(wx, wz) {
    // Find nearest hex
    const { q, r } = this._worldToHexApprox(wx, wz);
    const tile = this.tiles.get(hexKey(q, r));
    if (!tile) return -0.5; // ocean default
    return tile.elevation;
  }

  /** Get color at arbitrary world position. */
  getColorAt(wx, wz) {
    const { q, r } = this._worldToHexApprox(wx, wz);
    const tile = this.tiles.get(hexKey(q, r));
    if (!tile) return [...BIOME_COLORS.DEEP_OCEAN];
    return tile.color;
  }

  _worldToHexApprox(x, z) {
    const SQRT3 = Math.sqrt(3);
    const qf = (SQRT3 / 3 * x - 1 / 3 * z) / 1.0;
    const rf = (2 / 3 * z) / 1.0;
    const s = -qf - rf;
    let rq = Math.round(qf), rr = Math.round(rf), rs = Math.round(s);
    const dq = Math.abs(rq - qf), dr = Math.abs(rr - rf), ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) rq = -rr - rs;
    else if (dr > ds) rr = -rq - rs;
    return { q: rq, r: rr };
  }

  getTileInfo(q, r) {
    const tile = this.tiles.get(hexKey(q, r));
    if (!tile) return null;
    const names = {
      DEEP_OCEAN: 'Deep Ocean', SHALLOW_OCEAN: 'Shallow Ocean',
      COAST: 'Coastal Waters', BEACH: 'Beach', GRASSLAND: 'Grassland',
      PLAINS: 'Plains', FOREST: 'Forest', HILLS: 'Hills', MOUNTAINS: 'Mountains',
    };
    return {
      title: names[tile.biome] || tile.biome,
      elevation: tile.elevation.toFixed(2),
      biome: tile.biome,
      hasForest: tile.hasForest, hasRiver: tile.hasRiver, hasMountain: tile.hasMountain,
    };
  }
}
