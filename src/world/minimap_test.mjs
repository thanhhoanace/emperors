/**
 * Minimap Test — Phase 0 v2 Verification
 * Renders and validates the 160×120 Three Kingdoms landmask.
 * Run: node src/world/minimap_test.mjs
 * Output: src/world/minimap_test.png
 */
import { createCanvas } from 'canvas';
import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import {
  TK_MAP, PROVINCES, COMMANDERIES, PASSES,
  YELLOW_RIVER, YANGTZE_RIVER, MOUNTAINS,
  isLand, isMountainZone, isRiverHex, debugPrintWorld,
} from './threekingdoms_data.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Scale up for readability: each hex = 4px
const SCALE = 4;
const WIDTH = TK_MAP.COLS * SCALE;
const HEIGHT = TK_MAP.ROWS * SCALE;

const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext('2d');

function assert(condition, message) {
  if (!condition) {
    throw new Error(`[minimap_test] ${message}`);
  }
}

function rowEastLandQ(r) {
  for (let q = TK_MAP.COLS - 1; q >= 0; q--) {
    if (isLand(q, r)) return q;
  }
  return -1;
}

function landWidthAtRow(r) {
  let minQ = Infinity;
  let maxQ = -Infinity;
  for (let q = 0; q < TK_MAP.COLS; q++) {
    if (isLand(q, r)) {
      minQ = Math.min(minQ, q);
      maxQ = Math.max(maxQ, q);
    }
  }
  return maxQ >= minQ ? maxQ - minQ + 1 : 0;
}

function riverHexCount(polyline) {
  let count = 0;
  for (let r = 0; r < TK_MAP.ROWS; r++) {
    for (let q = 0; q < TK_MAP.COLS; q++) {
      for (let i = 0; i < polyline.length - 1; i++) {
        const a = polyline[i];
        const b = polyline[i + 1];
        const dx = b.q - a.q;
        const dy = b.r - a.r;
        const lenSq = dx * dx + dy * dy;
        const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((q - a.q) * dx + (r - a.r) * dy) / lenSq));
        const pq = a.q + t * dx;
        const pr = a.r + t * dy;
        const ds = Math.abs((-q - r) - (-pq - pr));
        if (Math.max(Math.abs(q - pq), Math.abs(r - pr), ds) <= 2) {
          count++;
          break;
        }
      }
    }
  }
  return count;
}

function validateWorld() {
  assert(TK_MAP.COLS === 160 && TK_MAP.ROWS === 120, `expected 160x120 map, got ${TK_MAP.COLS}x${TK_MAP.ROWS}`);
  assert(COMMANDERIES.length === 42, `expected 42 commanderies, got ${COMMANDERIES.length}`);

  const occupied = new Map();
  for (const cmd of COMMANDERIES) {
    const key = `${cmd.hex.q},${cmd.hex.r}`;
    assert(!occupied.has(key), `duplicate commandery hex ${key}: ${occupied.get(key)} and ${cmd.id}`);
    occupied.set(key, cmd.id);
    assert(isLand(cmd.hex.q, cmd.hex.r), `${cmd.id} is not on land at ${key}`);
  }

  const bohaiBay = rowEastLandQ(Math.round(TK_MAP.ROWS * 0.18));
  const shandongBulge = rowEastLandQ(Math.round(TK_MAP.ROWS * 0.35));
  const yangtzeMouth = rowEastLandQ(Math.round(TK_MAP.ROWS * 0.60));
  const lowerYangCoast = rowEastLandQ(Math.round(TK_MAP.ROWS * 0.56));
  assert(shandongBulge - bohaiBay >= 25, `Shandong coast should bulge east: bohai=${bohaiBay}, shandong=${shandongBulge}`);
  assert(lowerYangCoast - yangtzeMouth >= 3, `Yangtze estuary should indent: lowerYang=${lowerYangCoast}, mouth=${yangtzeMouth}`);

  const chengdu = COMMANDERIES.find((cmd) => cmd.id === 'chengdu');
  assert(chengdu && !isMountainZone(chengdu.hex.q, chengdu.hex.r), 'Chengdu must sit inside the Yi basin, not on a mountain hex');
  assert(isMountainZone(chengdu.hex.q - 9, chengdu.hex.r) || isMountainZone(chengdu.hex.q + 10, chengdu.hex.r), 'Chengdu basin should be enclosed by nearby mountain ring');

  const lingnanNeck = landWidthAtRow(Math.round(TK_MAP.ROWS * 0.90));
  const jingSouth = landWidthAtRow(Math.round(TK_MAP.ROWS * 0.76));
  assert(lingnanNeck < jingSouth * 0.45, `Jiaozhi corridor should be narrow: neck=${lingnanNeck}, Jing south=${jingSouth}`);

  const yellowLen = riverHexCount(YELLOW_RIVER);
  const yangtzeLen = riverHexCount(YANGTZE_RIVER);
  assert(yellowLen >= 500, `Yellow River should be long and wide enough, got ${yellowLen} river hexes`);
  assert(yangtzeLen >= 400, `Yangtze should be long and wide enough, got ${yangtzeLen} river hexes`);
  assert(isRiverHex(YELLOW_RIVER[0].q, YELLOW_RIVER[0].r) && isRiverHex(YELLOW_RIVER.at(-1).q, YELLOW_RIVER.at(-1).r), 'Yellow River endpoints must be river hexes');
  assert(isRiverHex(YANGTZE_RIVER[0].q, YANGTZE_RIVER[0].r) && isRiverHex(YANGTZE_RIVER.at(-1).q, YANGTZE_RIVER.at(-1).r), 'Yangtze endpoints must be river hexes');
}

validateWorld();

// --- Background (water) ---
ctx.fillStyle = '#1a3a5c';
ctx.fillRect(0, 0, WIDTH, HEIGHT);

// --- Draw landmask ---
for (let r = 0; r < TK_MAP.ROWS; r++) {
  for (let q = 0; q < TK_MAP.COLS; q++) {
    if (isLand(q, r)) {
      ctx.fillStyle = '#4a7a3a'; // green land
      ctx.fillRect(q * SCALE, r * SCALE, SCALE, SCALE);
    }
  }
}

// --- Draw mountain zones (brown overlay) ---
ctx.fillStyle = 'rgba(100, 70, 40, 0.6)';
for (let r = 0; r < TK_MAP.ROWS; r++) {
  for (let q = 0; q < TK_MAP.COLS; q++) {
    if (isLand(q, r) && isMountainZone(q, r)) {
      ctx.fillRect(q * SCALE, r * SCALE, SCALE, SCALE);
    }
  }
}

// --- Draw rivers ---
function drawRiver(polyline, color) {
  if (polyline.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(polyline[0].q * SCALE + SCALE / 2, polyline[0].r * SCALE + SCALE / 2);
  for (let i = 1; i < polyline.length; i++) {
    ctx.lineTo(polyline[i].q * SCALE + SCALE / 2, polyline[i].r * SCALE + SCALE / 2);
  }
  ctx.stroke();
}

drawRiver(YELLOW_RIVER, '#d4a843');  // yellow-brown for Hoang Ha
drawRiver(YANGTZE_RIVER, '#4fc3f7'); // blue for Truong Giang

// --- Draw commanderies ---
for (const cmd of COMMANDERIES) {
  const cx = cmd.hex.q * SCALE + SCALE / 2;
  const cy = cmd.hex.r * SCALE + SCALE / 2;
  const radius = cmd.tier === 'capital' ? 5 : cmd.tier === 'major' ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = cmd.tier === 'capital' ? '#ff4444' : cmd.tier === 'major' ? '#ffffff' : '#aaaaaa';
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

// --- Draw passes (diamond markers) ---
for (const pass of PASSES) {
  const cx = pass.hex.q * SCALE + SCALE / 2;
  const cy = pass.hex.r * SCALE + SCALE / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 4);
  ctx.lineTo(cx + 4, cy);
  ctx.lineTo(cx, cy + 4);
  ctx.lineTo(cx - 4, cy);
  ctx.closePath();
  ctx.fillStyle = '#ffaa00';
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

// --- Labels for capitals ---
ctx.font = 'bold 10px sans-serif';
ctx.fillStyle = '#fff';
ctx.strokeStyle = '#000';
ctx.lineWidth = 2.5;
const capitals = COMMANDERIES.filter(c => c.tier === 'capital');
for (const city of capitals) {
  const tx = city.hex.q * SCALE + SCALE / 2 + 6;
  const ty = city.hex.r * SCALE + SCALE / 2 + 4;
  ctx.strokeText(city.nameHV, tx, ty);
  ctx.fillText(city.nameHV, tx, ty);
}

// --- Province labels (small) ---
ctx.font = '8px sans-serif';
ctx.fillStyle = 'rgba(255,255,200,0.7)';
for (const prov of PROVINCES) {
  const px = prov.anchor.q * SCALE + SCALE / 2;
  const py = prov.anchor.r * SCALE + SCALE / 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeText(prov.nameVi, px + 4, py + 2);
  ctx.fillText(prov.nameVi, px + 4, py + 2);
}

// --- Save ---
const outPath = join(__dirname, 'minimap_test.png');
const buffer = canvas.toBuffer('image/png');
writeFileSync(outPath, buffer);
console.log(`Minimap saved to: ${outPath} (${WIDTH}x${HEIGHT}px)`);

// --- Run debug ---
debugPrintWorld();
