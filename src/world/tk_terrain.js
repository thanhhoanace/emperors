import { NoiseGenerator } from '../noise.js';
import { MAP_COLS, MAP_ROWS, BIOME_COLORS } from '../constants.js';
import { hexToWorld, hexKey, worldToHex, hexNeighbors } from '../hex.js';
import {
  TK_MAP, PROVINCES, CITIES, PASSES,
  YELLOW_RIVER, YANGTZE_RIVER, MOUNTAINS,
  isLand, isFrontier, isSea, isMountainZone, getCityAt, getPassAt, getRiver, isLakeHex,
} from './threekingdoms_data.js';

const PROVINCE_BY_HEX = buildProvinceMap();

function buildProvinceMap() {
  const map = new Map();
  for (const prov of PROVINCES) {
    map.set(`${prov.anchor.q},${prov.anchor.r}`, prov);
  }
  return map;
}

function getRegionAt(q, r) {
  let closest = null;
  let minDist = Infinity;
  for (const prov of PROVINCES) {
    const dq = q - prov.anchor.q;
    const dr = r - prov.anchor.r;
    const dist = Math.sqrt(dq * dq + dr * dr);
    if (dist < minDist) {
      minDist = dist;
      closest = prov;
    }
  }
  return closest;
}

function distToMountainCenter(q, r) {
  let minDist = Infinity;
  for (const m of MOUNTAINS) {
    for (let i = 0; i < m.spine.length - 1; i++) {
      const a = m.spine[i];
      const b = m.spine[i + 1];
      const d = _hexDistToSeg(q, r, a.q, a.r, b.q, b.r) / m.width;
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

function _hexDistToSeg(pq, pr, aq, ar, bq, br) {
  const dx = bq - aq, dy = br - ar;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.max(Math.abs(pq - aq), Math.abs(pr - ar));
  let t = ((pq - aq) * dx + (pr - ar) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projQ = aq + t * dx;
  const projR = ar + t * dy;
  const dq = Math.abs(pq - projQ);
  const dr = Math.abs(pr - projR);
  const ds = Math.abs((-pq - pr) - (-projQ - projR));
  return Math.max(dq, dr, ds);
}

function distToCoast(q, r, tiles) {
  const dirs = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const visited = new Set();
  let queue = [{ q, r, d: 0 }];
  visited.add(hexKey(q, r));

  while (queue.length > 0) {
    const { q: cq, r: cr, d } = queue.shift();
    if (d > 4) return 5;
    if (isSea(cq, cr)) return d;
    for (const [dq, dr] of dirs) {
      const nq = cq + dq, nr = cr + dr;
      const k = hexKey(nq, nr);
      if (!visited.has(k)) {
        visited.add(k);
        queue.push({ q: nq, r: nr, d: d + 1 });
      }
    }
  }
  return 5;
}

export class TKTerrainGenerator {
  constructor(seed = 42) {
    this.noise = new NoiseGenerator(seed);
    this.detailNoise = new NoiseGenerator(seed + 300);
    this.moistureNoise = new NoiseGenerator(seed + 100);
    this.tiles = new Map();
  }

  generate() {
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let q = 0; q < MAP_COLS; q++) {
        const { x, z } = hexToWorld(q, r);
        const tile = {
          q, r, x, z,
          elevation: 0,
          moisture: 0,
          biome: '',
          color: [0, 0, 0],
          isWater: false,
          isFrontier: false,
          isVoid: false,
          hasForest: false,
          hasMountain: false,
          hasRiver: false,
          isCoast: false,
          hasCity: false,
          hasPass: false,
          riverType: null,
        };
        this.tiles.set(hexKey(q, r), tile);
      }
    }

    for (const tile of this.tiles.values()) this._assignFromData(tile);
    this._markCoastTiles();
    this._assignFoothills();
    this._logStats();

    return this.tiles;
  }

  _assignFromData(tile) {
    const { q, r } = tile;
    if (isLakeHex(q, r)) {
      this._assignLake(tile);
      return;
    }
    if (isLand(q, r)) {
      this._assignLand(tile);
      return;
    }
    if (isFrontier(q, r)) {
      this._assignFrontier(tile);
      return;
    }
    if (isSea(q, r)) {
      this._assignWater(tile);
      return;
    }
    this._assignVoid(tile);
  }

  _assignLand(tile) {
    const { q, r } = tile;
    const onRiver = getRiver(q, r);
    const mountain = isMountainZone(q, r);
    const city = getCityAt(q, r);
    const pass = getPassAt(q, r);
    const province = getRegionAt(q, r);

    tile.hasCity = !!city;
    tile.hasPass = !!pass;

    if (onRiver) {
      tile.hasRiver = true;
      tile.riverType = onRiver === 'yellow_river' ? 'yellow'
        : (onRiver === 'yangtze' ? 'yangtze' : 'tributary');
    }

    if (mountain && !tile.hasCity) {
      this._assignMountain(tile);
    } else {
      this._assignLowland(tile, province);
    }
  }

  // Inland freshwater lake (Dongting/Poyang) — rendered as in-map water that
  // sits in a low basin, slightly greener-blue than the sea.
  _assignLake(tile) {
    tile.isWater = true;
    tile.isLake = true;
    tile.biome = 'LAKE';
    tile.elevation = -0.05;
    tile.color = [0.20, 0.46, 0.56];
  }

  _assignFrontier(tile) {
    const n = this.detailNoise.fbm(tile.x, tile.z, { octaves: 2, persistence: 0.5, lacunarity: 2, scale: 0.045 });
    tile.isFrontier = true;
    tile.biome = 'FRONTIER';
    tile.elevation = 0.03 + Math.abs(n) * 0.08;
    tile.moisture = 0.2;
    // Greener inner frontier fading to parchment cream toward the rim.
    tile.color = this._lerp(BIOME_COLORS.FRONTIER_LO, BIOME_COLORS.FRONTIER_HI, Math.min(1, Math.abs(n) * 1.4));
  }

  _assignVoid(tile) {
    tile.isVoid = true;
    tile.biome = 'VOID';
    tile.elevation = -1;
    tile.moisture = 0;
    tile.color = [0, 0, 0];
  }

  _assignWater(tile) {
    const { q, r } = tile;
    tile.isWater = true;

    const coastDist = this._waterDepth(q, r);
    if (coastDist <= 1) {
      tile.biome = 'COAST';
      tile.elevation = -0.12;
      tile.color = [...BIOME_COLORS.COAST];
    } else if (coastDist <= 3) {
      tile.biome = 'SHALLOW_OCEAN';
      tile.elevation = -0.3;
      tile.color = [...BIOME_COLORS.SHALLOW_OCEAN];
    } else {
      tile.biome = 'DEEP_OCEAN';
      tile.elevation = -0.6;
      tile.color = [...BIOME_COLORS.DEEP_OCEAN];
    }

    const n = this.detailNoise.fbm(tile.x, tile.z, { octaves: 2, persistence: 0.5, lacunarity: 2, scale: 0.05 });
    tile.elevation += n * 0.05;
  }

  _waterDepth(q, r) {
    let minDist = 99;
    const queue = [{ q, r, d: 0 }];
    const visited = new Set([hexKey(q, r)]);

    while (queue.length > 0) {
      const { q: cq, r: cr, d } = queue.shift();
      if (d > 5) break;
      if (!isSea(cq, cr) && d > 0) {
        minDist = Math.min(minDist, d);
        break;
      }
      const neighbors = hexNeighbors(cq, cr);
      for (const { q: nq, r: nr } of neighbors) {
        const k = hexKey(nq, nr);
        if (!visited.has(k) && nq >= 0 && nq < TK_MAP.COLS && nr >= 0 && nr < TK_MAP.ROWS) {
          visited.add(k);
          queue.push({ q: nq, r: nr, d: d + 1 });
        }
      }
    }
    return minDist;
  }

  _assignMountain(tile) {
    const { q, r } = tile;
    tile.hasMountain = true;
    tile.biome = 'MOUNTAINS';

    const centerDist = distToMountainCenter(q, r);
    const normalizedDist = Math.min(centerDist, 1.0);
    // Spine center towers (~0.92); the OUTER mountain-zone edge drops to ~0.68 so
    // it lands at the same height as the foothill inner ring → no cliff/shelf.
    const baseElev = 0.92 - normalizedDist * 0.20;

    const n = this.noise.fbm(tile.x, tile.z, { octaves: 3, persistence: 0.55, lacunarity: 2.2, scale: 0.08 });
    tile.elevation = Math.max(0.68, Math.min(0.95, baseElev + n * 0.08));

    tile.color = [...BIOME_COLORS.MOUNTAINS];
  }

  _assignLowland(tile, province) {
    const { q, r } = tile;
    const region = province ? province.region : 'central';
    const provId = province ? province.id : '';

    const n = this.detailNoise.fbm(tile.x, tile.z, { octaves: 3, persistence: 0.5, lacunarity: 2, scale: 0.06 });
    const m = this.moistureNoise.fbm01(tile.x, tile.z, { octaves: 3, persistence: 0.5, lacunarity: 2, scale: 0.04 });
    // Medium-frequency roll so ADJACENT lowland tiles differ in height → the
    // plains gently undulate (facets under flatShading) instead of a flat sheet.
    const roll = this.noise.fbm(tile.x, tile.z, { octaves: 3, persistence: 0.5, lacunarity: 2.1, scale: 0.12 });

    // Gentle low-gradient plain: lower amplitude + longer wavelength (roll scale
    // 0.12) so adjacent tiles differ little and the plain slopes smoothly.
    tile.elevation = Math.max(0.03, 0.08 + Math.abs(n) * 0.05 + roll * 0.07);
    tile.moisture = m;
    const moistureBand = m > 0.66 ? 'wet' : (m > 0.38 ? 'mid' : 'dry');

    if (tile.hasRiver) {
      tile.elevation = Math.max(0.03, tile.elevation - 0.03);
    }

    if (provId === 'liang') {
      tile.biome = moistureBand === 'wet' ? 'PLAINS' : 'DESERT';
      tile.color = moistureBand === 'wet' ? [...BIOME_COLORS.PLAINS] : [...BIOME_COLORS.DESERT];
      tile.hasForest = false;
    } else if (provId === 'jiao') {
      tile.biome = 'FOREST';
      tile.color = [...BIOME_COLORS.FOREST];
      tile.hasForest = true;
    } else if (region === 'south') {
      if (moistureBand !== 'dry') {
        tile.biome = 'FOREST';
        tile.color = [...BIOME_COLORS.FOREST];
        tile.hasForest = true;
      } else {
        tile.biome = 'GRASSLAND';
        tile.color = [...BIOME_COLORS.GRASSLAND];
        tile.hasForest = false;
      }
    } else if (region === 'north') {
      if (moistureBand === 'wet') {
        tile.biome = 'GRASSLAND';
        tile.color = [...BIOME_COLORS.GRASSLAND];
        tile.hasForest = false;
      } else {
        tile.biome = 'PLAINS';
        tile.color = [...BIOME_COLORS.PLAINS];
      }
    } else {
      if (moistureBand === 'wet') {
        tile.biome = 'FOREST';
        tile.color = [...BIOME_COLORS.FOREST];
        tile.hasForest = true;
      } else if (moistureBand === 'mid') {
        tile.biome = 'GRASSLAND';
        tile.color = [...BIOME_COLORS.GRASSLAND];
      } else {
        tile.biome = 'PLAINS';
        tile.color = [...BIOME_COLORS.PLAINS];
      }
    }

    // Distinct micro-relief per biome (shape, not just color): desert = flatter
    // long low dunes; forest = lumpier undulating floor. Additive so the river
    // cut above is preserved.
    if (tile.biome === 'DESERT') {
      const dune = this.noise.fbm(tile.x * 0.6, tile.z * 0.6, { octaves: 2, persistence: 0.5, lacunarity: 2.0, scale: 0.10 });
      tile.elevation = Math.max(0.03, tile.elevation * 0.7 + 0.02 + dune * 0.04);
    } else if (tile.biome === 'FOREST') {
      const und = this.noise.fbm(tile.x, tile.z, { octaves: 3, persistence: 0.55, lacunarity: 2.1, scale: 0.18 });
      tile.elevation = Math.max(0.05, tile.elevation + Math.abs(und) * 0.06);
    }

    // Per-tile variation so a biome reads as many shades (like image.png), not a
    // flat sheet: brightness from the roll + a faint warm/cool hue shift. Kept <8%.
    const bright = 0.95 + ((roll + 1) * 0.5) * 0.10;          // 0.95..1.05
    const hue = this.detailNoise.fbm(tile.x + 500, tile.z - 500, { octaves: 2, persistence: 0.5, lacunarity: 2, scale: 0.18 }) * 0.035;
    tile.color[0] = Math.max(0, Math.min(1, tile.color[0] * bright + hue));      // warmer
    tile.color[1] = Math.max(0, Math.min(1, tile.color[1] * bright + hue * 0.4));
    tile.color[2] = Math.max(0, Math.min(1, tile.color[2] * bright - hue));      // cooler
  }

  _markCoastTiles() {
    for (const tile of this.tiles.values()) {
      if (tile.isWater || tile.isVoid) continue;
      const neighbors = hexNeighbors(tile.q, tile.r);
      for (const { q, r } of neighbors) {
        const n = this.tiles.get(hexKey(q, r));
        if (n && n.isWater) {
          tile.isCoast = true;
          break;
        }
      }
    }
  }

  // Build a foothill belt ringing every mountain spine: a distinct HILLS zone
  // (own color + stepped elevation) so geology reads plains(low) → hills(mid)
  // → mountains(high), matching the TW:3K reference and image copy 3.png.
  _assignFoothills() {
    // Multi-source BFS: ring distance from the nearest mountain tile.
    const ringOf = new Map();
    let frontier = [];
    for (const tile of this.tiles.values()) {
      if (tile.hasMountain) {
        ringOf.set(hexKey(tile.q, tile.r), 0);
        frontier.push(tile);
      }
    }

    const MAX_RING = 8;
    for (let ring = 1; ring <= MAX_RING; ring++) {
      const next = [];
      for (const tile of frontier) {
        for (const { q, r } of hexNeighbors(tile.q, tile.r)) {
          const k = hexKey(q, r);
          if (ringOf.has(k)) continue;
          const n = this.tiles.get(k);
          if (!n || n.isWater || n.isVoid || n.isFrontier || n.hasMountain) continue;
          ringOf.set(k, ring);
          next.push(n);
        }
      }
      frontier = next;
    }

    // CONTINUOUS plateau-shoulder ramp: inner ring meets the mountain-zone edge
    // (~0.68) and falls off to the plains (~0.28) over the 8-hex belt, driven by
    // both ring (monotonic by BFS) and distance-to-spine (smooth), so the land
    // climbs gradually into the massif like a cao nguyên instead of spiking.
    const INNER_HILL = [...BIOME_COLORS.HILLS_DRY];
    const OUTER_HILL = [...BIOME_COLORS.HILLS];

    for (const [key, ring] of ringOf) {
      if (ring === 0) continue;
      const tile = this.tiles.get(key);
      if (!tile || tile.hasCity) continue; // keep city sites on flat lowland

      const cd = Math.min(distToMountainCenter(tile.q, tile.r), 1.0);
      const ringFrac = (ring - 1) / (MAX_RING - 1);     // 0 inner → 1 outer
      const rampByRing = 0.68 - ringFrac * 0.40;        // 0.68 → 0.28
      const rampByDist = 0.68 - cd * 0.40;
      const ramp = rampByRing * 0.6 + rampByDist * 0.4; // blend (both anchored 0.68)
      // Gentle roll (0.06) so the shoulder undulates but stays a smooth ramp.
      const roll = this.noise.fbm(tile.x, tile.z, { octaves: 3, persistence: 0.5, lacunarity: 2.1, scale: 0.22 });
      const n = this.detailNoise.fbm(tile.x, tile.z, { octaves: 2, persistence: 0.5, lacunarity: 2, scale: 0.07 });
      tile.biome = 'HILLS';
      tile.isHill = true;
      tile.elevation = Math.max(0.26, Math.min(0.68, ramp + roll * 0.06));

      // Bare rocky/grassy hills hug the peaks; forest only returns on outer hills.
      if (ring <= 2) tile.hasForest = false;

      const t = (ring - 1) / (MAX_RING - 1); // 0 inner → 1 outer
      const moistGreen = Math.max(0, Math.min(1, (tile.moisture || 0.4) * 0.45 + t * 0.55));
      tile.color = this._lerp(INNER_HILL, OUTER_HILL, moistGreen);
      const jitter = 0.97 + ((n + 1) * 0.5) * 0.06;
      tile.color = tile.color.map((c) => Math.max(0, Math.min(1, c * jitter)));
    }
  }

  _lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  _logStats() {
    let water = 0, frontier = 0, voidTiles = 0, plains = 0, grass = 0, forest = 0, desert = 0, mountain = 0, coast = 0, river = 0;
    for (const tile of this.tiles.values()) {
      if (tile.isVoid) voidTiles++;
      else if (tile.isWater) water++;
      else if (tile.isFrontier) frontier++;
      else if (tile.hasMountain) mountain++;
      else if (tile.biome === 'FOREST') forest++;
      else if (tile.biome === 'GRASSLAND') grass++;
      else if (tile.biome === 'DESERT') desert++;
      else plains++;
      if (tile.isCoast) coast++;
      if (tile.hasRiver) river++;
    }
    const total = this.tiles.size;
    const playableLand = total - water - frontier - voidTiles;
    console.log(`[TK Terrain] ${total} hexes — Playable land: ${playableLand} (${(playableLand/total*100).toFixed(1)}%), Frontier: ${frontier}, Water: ${water}, Void: ${voidTiles}`);
    console.log(`[TK Terrain] Land breakdown — Plains: ${plains}, Grassland: ${grass}, Forest: ${forest}, Desert: ${desert}, Mountain: ${mountain}`);
    console.log(`[TK Terrain] Mountain: ${(mountain/playableLand*100).toFixed(1)}% of playable land, Coast tiles: ${coast}, River tiles: ${river}`);
  }

  getElevationAt(wx, wz) {
    const { q, r } = worldToHex(wx, wz);
    const tile = this.tiles.get(hexKey(q, r));
    return tile ? tile.elevation : -0.5;
  }

  getColorAt(wx, wz) {
    const { q, r } = worldToHex(wx, wz);
    const tile = this.tiles.get(hexKey(q, r));
    return tile ? tile.color : [...BIOME_COLORS.DEEP_OCEAN];
  }

  getTileInfo(q, r) {
    const tile = this.tiles.get(hexKey(q, r));
    if (!tile || tile.isVoid) return null;
    const province = getRegionAt(q, r);
    return {
      title: tile.biome,
      elevation: tile.elevation.toFixed(2),
      biome: tile.biome,
      province: province ? province.nameVi : '',
      hasForest: tile.hasForest,
      hasRiver: tile.hasRiver,
      hasMountain: tile.hasMountain,
      hasCity: tile.hasCity,
      hasPass: tile.hasPass,
    };
  }
}
