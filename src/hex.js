/**
 * Hex grid math utilities — offset rectangular coordinates (odd-r, flat-top).
 *
 * Data uses offset grid: q = column (0..99), r = row (0..69).
 * Odd rows (r & 1 === 1) are shifted +0.5 columns to the right.
 */
import { HEX_SIZE } from './constants.js';

const SQRT3 = Math.sqrt(3);

/**
 * Convert offset (q, r) to world (x, z).
 * Odd rows shift half a hex width to the right.
 */
export function hexToWorld(q, r) {
  const x = SQRT3 * HEX_SIZE * (q + 0.5 * (r & 1));
  const z = 1.5 * HEX_SIZE * r;
  return { x, z };
}

/**
 * Convert world (x, z) back to offset (q, r).
 */
export function worldToHex(x, z) {
  const r = Math.round(z / (1.5 * HEX_SIZE));
  const q = Math.round(x / (SQRT3 * HEX_SIZE) - 0.5 * (r & 1));
  return { q, r };
}

/**
 * Get 6 neighbors of a hex in offset coordinates (odd-r).
 */
const EVEN_R_DIRS = [[-1, -1], [0, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]];
const ODD_R_DIRS  = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 0]];

export function hexNeighbors(q, r) {
  const dirs = (r & 1) === 0 ? EVEN_R_DIRS : ODD_R_DIRS;
  return dirs.map(([dq, dr]) => ({ q: q + dq, r: r + dr }));
}

/**
 * Hex distance (convert to cube coords internally for accuracy).
 */
export function hexDistance(a, b) {
  const ac = offsetToCube(a.q, a.r);
  const bc = offsetToCube(b.q, b.r);
  return Math.max(Math.abs(ac.x - bc.x), Math.abs(ac.y - bc.y), Math.abs(ac.z - bc.z));
}

function offsetToCube(q, r) {
  const x = q - (r - (r & 1)) / 2;
  const z = r;
  const y = -x - z;
  return { x, y, z };
}

/**
 * Generate hex key string for Map lookups.
 */
export function hexKey(q, r) {
  return `${q},${r}`;
}

/**
 * Create flat-top hex shape vertices (for BufferGeometry).
 */
export function createHexVertices(radius) {
  const vertices = [];
  const center = [0, 0, 0];

  for (let i = 0; i < 6; i++) {
    const angle1 = (Math.PI / 3) * i;
    const angle2 = (Math.PI / 3) * ((i + 1) % 6);
    vertices.push(
      ...center,
      radius * Math.cos(angle1), 0, radius * Math.sin(angle1),
      radius * Math.cos(angle2), 0, radius * Math.sin(angle2),
    );
  }
  return new Float32Array(vertices);
}

/**
 * Get the 6 corner positions of a hex at world position.
 */
export function hexCorners(worldX, worldZ, radius) {
  const corners = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    corners.push({
      x: worldX + radius * Math.cos(angle),
      z: worldZ + radius * Math.sin(angle),
    });
  }
  return corners;
}

/**
 * Get the midpoint of edge i (between corner i and corner i+1).
 */
export function hexEdgeMidpoint(worldX, worldZ, radius, edgeIndex) {
  const a1 = (Math.PI / 3) * edgeIndex;
  const a2 = (Math.PI / 3) * ((edgeIndex + 1) % 6);
  return {
    x: worldX + radius * (Math.cos(a1) + Math.cos(a2)) / 2,
    z: worldZ + radius * (Math.sin(a1) + Math.sin(a2)) / 2,
  };
}
