/**
 * Shared constants — Civ6-style continuous hex terrain.
 */

// Map dimensions (hex grid for game logic) — matches TK_MAP in threekingdoms_data.js
// Aspect tuned to the TW:3K landmass (~1.07 W/H).
export const MAP_COLS = 140;
export const MAP_ROWS = 150;

// Flat-top hex outer radius derived from KayKit tile GLTF bbox: Z ∈ [-2/√3, 2/√3]
export const HEX_SIZE = 2 / Math.sqrt(3);

// Terrain mesh resolution
// The continuous surface is a subdivided plane; this controls vertex density.
export const MESH_SEGMENTS_PER_HEX = 3; // vertices per hex ~3x3

// World dimensions derived from hex grid
export const WORLD_WIDTH = MAP_COLS * Math.sqrt(3) * HEX_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * 1.5 * HEX_SIZE;

// Elevation scaling — gentle undulation for land, mountains protrude
export const ELEV_SCALE = {
  LAND: 0.25,      // max height for plains/hills (subtle rolling terrain)
  MOUNTAIN: 4.5,   // mountain massif height — terrain itself IS the mountain
  RIDGE: 3.2,      // connected ridge height
};

// Civ6-saturated palette (single source of truth — see VISUAL_SOT G-VIS).
// All terrain ground color flows from here; no biome RGB is hardcoded elsewhere.
export const BIOME_COLORS = {
  DEEP_OCEAN:    [0.090, 0.280, 0.470],  // bright sea blue (was near-black navy)
  SHALLOW_OCEAN: [0.180, 0.480, 0.600],  // teal
  COAST:         [0.300, 0.620, 0.660],  // bright coastal teal
  BEACH:         [0.860, 0.800, 0.600],
  GRASSLAND:     [0.420, 0.640, 0.235],  // vivid grass
  PLAINS:        [0.715, 0.625, 0.330],  // richer golden farmland (less washed-out)
  FOREST:        [0.160, 0.420, 0.150],  // deep forest green (darker, undulating floor)
  HILLS:         [0.520, 0.585, 0.260],  // saturated olive highland (outer)
  HILLS_DRY:     [0.400, 0.330, 0.210],  // darker warm rock (inner) — was washing to cream under sun
  MOUNTAINS:     [0.270, 0.250, 0.230],  // dark stone ground (matched to GLB foot; was pale grey halo)
  MOUNTAIN_HI:   [0.400, 0.380, 0.360],  // upper stone before snow
  SNOW_PEAK:     [0.950, 0.960, 0.975],
  DESERT:        [0.840, 0.730, 0.430],  // pale bright sand (distinct from forest)
  FRONTIER_LO:   [0.560, 0.600, 0.430],  // greener inner frontier
  FRONTIER_HI:   [0.720, 0.700, 0.560],  // parchment cream toward the rim
};

// Noise parameters
export const NOISE_CONFIG = {
  ELEVATION: { octaves: 6, persistence: 0.5, lacunarity: 2.0, scale: 0.032 },
  MOISTURE:  { octaves: 4, persistence: 0.6, lacunarity: 2.0, scale: 0.045 },
  DETAIL:    { octaves: 2, persistence: 0.5, lacunarity: 2.0, scale: 0.12 },
  RIDGE:     { octaves: 4, persistence: 0.55, lacunarity: 2.2, scale: 0.025 },
};

// Camera — locked 50-60° view, no horizon visible
export const CAMERA = {
  FOV: 35,
  NEAR: 1,
  FAR: 800,
  INITIAL_HEIGHT: 45,
  MIN_POLAR: 0.52,
  MAX_POLAR: 1.05,
  DEFAULT_POLAR: 0.70,
  MIN_ZOOM: 15,
  MAX_ZOOM: 360,
  PAN_SPEED: 0.8,
};
