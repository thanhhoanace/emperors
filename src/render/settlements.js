/**
 * SettlementRenderer — real ancient-Chinese architecture (downloaded CC-BY glb
 * assets), Three Kingdoms era, across 5 Total-War-style tiers, tuned for a
 * modest GPU (Mac mini M4): the heavy 350k-tri walled city is reserved for the
 * few capitals only; everything else uses lighter models.
 *
 *   Tier 5 (imperial: Luoyang, Chang'an): full WALLED CITY (city_lowpoly) +
 *     imperial palace at its heart + a grand siheyuan estate (textured).
 *   Tier 4 (capital): full WALLED CITY + palace centre.
 *   Tier 3 (major): a PALACE compound centre + a small house cluster (NO heavy
 *     city) — keeps these light while still reading as a town.
 *   Tier 1-2 (towns/villages): clusters of a courtyard hall.
 *   Border PASSES: a Great-Wall segment with watchtowers.
 *
 * Colour-only models (city, house, wall, palace — colour lives in
 * material baseColorFactor) are BAKED to one vertex-coloured geometry and drawn
 * as a single InstancedMesh each (1 draw call, plane/props stripped). The
 * textured siheyuan estate keeps its materials and is placed as a few clones.
 * Farmland (rice paddies) = instanced textured quads. Snap to terrain; labels
 * for tier ≥ 3 and passes.
 *
 * Assets (assets/models/buildings/chinese/, CC-BY — credit in assets/SOURCE.md).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HEX_SIZE } from '../constants.js';
import { hexToWorld, worldToHex, hexKey } from '../hex.js';
import { COMMANDERIES, PASSES, GREAT_WALL } from '../world/threekingdoms_data.js';

const H = HEX_SIZE;
const ASSET = '/assets/models/buildings/chinese/';
// colour-only models → merged + instanced (cheap)
const MODELS = {
  city:   { url: `${ASSET}city_lowpoly.glb`,   drop: true, brighten: 1.22 },
  house:  { url: `${ASSET}house_siheyuan.glb`, drop: true, heightTone: { roof: 0x3e434b, wall: 0xd8c39c, split: 0.52 } }, // dark tiled roof + warm walls
  wall:   { url: `${ASSET}wall_greatwall.glb`, drop: true,  color: 0x9c8268 },
};

// Palace (tier-3 towns): loaded once, baked into 2-3 COLOUR VARIANTS assigned per
// town by seed so the 23 towns don't all look identical. drop:false keeps the
// base/courtyard platform (dropping it left the gallery halls floating). Each
// named material gets a colour so it reads as a real palace.
const PALACE_URL = `${ASSET}palace.glb`;
const PALACE_BASE = { SandConcrete_MAT: 0xe3d7bb, lily_MAT: 0x5c7a44, Water_MAT: 0x3f7fa6 };
const PALACE_VARIANTS = [
  { ...PALACE_BASE, Tile_MAT: 0x74808f, Trim_MAT: 0x9c4234 },                              // slate roof + red columns
  { ...PALACE_BASE, Tile_MAT: 0x4f7a52, Trim_MAT: 0x6e4a2c },                              // green-glazed roof + brown timber
  { ...PALACE_BASE, Tile_MAT: 0x595f6a, Trim_MAT: 0x7a2e26, SandConcrete_MAT: 0xece4ce },  // dark roof + deep-red + white walls
];

// Per-house tint MULTIPLIERS (≈1) applied over the baked roof+wall 2-tone, so
// each home varies in warmth (warm/neutral/amber/grey) without washing it out.
const HOUSE_PALETTE = [
  [1.00, 0.96, 0.88], [0.92, 0.93, 0.96], [1.00, 0.90, 0.74],
  [0.88, 0.86, 0.90], [0.98, 0.84, 0.70], [0.93, 0.89, 0.84],
];

const LV = {
  1: { kind: 'village', houses: 3, spacing: 2.4, houseFP: 1.25, fields: 4, fieldR: 1.8, label: 0 },
  2: { kind: 'village', houses: 5, spacing: 2.4, houseFP: 1.25, fields: 6, fieldR: 2.1, label: 0 },
  3: { kind: 'town',    palaceFP: 6.0, fields: 11, fieldR: 2.8, label: 0.024 },
  4: { kind: 'capital', cityFP: 11.0, fields: 14, fieldR: 3.6, label: 0.030 },
  5: { kind: 'imperial', cityFP: 13.0, courtFP: 6.5, fields: 18, fieldR: 4.6, label: 0.038 },
};
const IMPERIAL = new Set(['luoyang', 'changan']);

function settlementLevel(c) {
  if (IMPERIAL.has(c.id)) return 5;
  if (c.tier === 'capital') return 4;
  if (c.tier === 'major') return 3;
  return (idSeed(c.id) % 2) ? 2 : 1;
}
function idSeed(id) { let h = 2166136261; for (let i = 0; i < String(id).length; i++) { h ^= String(id).charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = Math.imul(s, 16807) % 2147483647; return (s & 0x7fffffff) / 2147483647; }; }
function loadGLTF(url) { return new Promise((res, rej) => new GLTFLoader().load(url, res, undefined, rej)); }

/**
 * Bake a colour-only gltf scene to one vertex-coloured, non-indexed geometry.
 * Drops the model's big flat ground/water plane; optionally keeps only the mesh
 * cluster around the tallest mesh.
 * Folds each material colour (or override) into vertices, merges, centres on
 * footprint with base at y=0.
 */
function bakeModel(scene, { drop = true, color = null, brighten = 1.0, isolateAround = false, matColors = null, heightTone = null } = {}) {
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position) meshes.push(o); });
  if (!meshes.length) throw new Error('no meshes');

  const c0 = new THREE.Vector3();
  const infos = meshes.map((m) => {
    const b = new THREE.Box3().setFromObject(m);
    const s = b.getSize(new THREE.Vector3()), c = b.getCenter(c0.clone());
    return { m, area: s.x * s.z, h: s.y, span: Math.max(s.x, s.z), cx: c.x, cz: c.z, by: b.min.y, ty: b.max.y };
  });
  const maxArea = Math.max(...infos.map((i) => i.area), 1e-6);

  let keepCenter = null, keepR = Infinity;
  if (isolateAround) {
    const tall = infos.reduce((a, b) => (b.h > a.h ? b : a));
    keepCenter = { x: tall.cx, z: tall.cz }; keepR = Math.max(tall.span * 2.2, 1);
  }

  const kept = (info) => !(drop && info.area > 0.30 * maxArea && info.h < info.span * 0.08) &&
    !(keepCenter && Math.hypot(info.cx - keepCenter.x, info.cz - keepCenter.z) > keepR);

  // heightTone: split vertices into roof (upper) vs wall (lower) → a 2-tone
  // building from a single-material model (tiled roof + warm walls).
  let ySplit = 0, roofC = null, wallC = null;
  if (heightTone) {
    let yMin = Infinity, yMax = -Infinity;
    for (const info of infos) { if (!kept(info)) continue; yMin = Math.min(yMin, info.by); yMax = Math.max(yMax, info.ty); }
    ySplit = yMin + (yMax - yMin) * (heightTone.split ?? 0.5);
    const bake = (hex) => { const c = new THREE.Color(hex); return [Math.min(1, c.r * brighten), Math.min(1, c.g * brighten), Math.min(1, c.b * brighten)]; };
    roofC = bake(heightTone.roof); wallC = bake(heightTone.wall);
  }

  const geos = [];
  const cBake = new THREE.Color();
  for (const info of infos) {
    if (!kept(info)) continue;
    const m = info.m;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, arr = new Float32Array(n * 3);
    if (heightTone) {
      const pos = g.attributes.position;
      for (let i = 0; i < n; i++) { const c = pos.getY(i) >= ySplit ? roofC : wallC; arr[i * 3] = c[0]; arr[i * 3 + 1] = c[1]; arr[i * 3 + 2] = c[2]; }
    } else {
      const mname = m.material && m.material.name;
      if (matColors && mname && matColors[mname] != null) cBake.set(matColors[mname]);
      else if (color != null) cBake.set(color);
      else if (m.material && m.material.color) cBake.copy(m.material.color);
      else cBake.set(0xffffff);
      const r = Math.min(1, cBake.r * brighten), gg = Math.min(1, cBake.g * brighten), bb = Math.min(1, cBake.b * brighten);
      for (let i = 0; i < n; i++) { arr[i * 3] = r; arr[i * 3 + 1] = gg; arr[i * 3 + 2] = bb; }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    geos.push(g);
  }
  if (!geos.length) throw new Error('all meshes dropped');
  const merged = mergeGeometries(geos, false);
  merged.computeBoundingBox();
  const bb = merged.boundingBox, size = bb.getSize(new THREE.Vector3());
  merged.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  merged.computeBoundingSphere();
  merged.userData.footprint = Math.max(size.x, size.z) || 1;
  merged.userData.height = size.y;
  return merged;
}

/** Normalize a textured scene for cloning: center XZ, base y=0, report footprint. */
function normalizeScene(scene) {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  scene.position.set(-c.x, -box.min.y, -c.z);
  const wrap = new THREE.Group(); wrap.add(scene);
  wrap.userData.footprint = Math.max(size.x, size.z) || 1;
  wrap.userData.height = size.y;
  wrap.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  return wrap;
}

// Neat centered grid (a planned town block) — tidy, no overlap. Small jitter
// keeps it organic without buildings colliding.
function gridPlace(cx, cz, count, spacing, rand) {
  const cols = Math.max(1, Math.round(Math.sqrt(count)));
  const out = [];
  for (let n = 0; n < count; n++) {
    const col = n % cols, row = Math.floor(n / cols);
    const gx = cx + (col - (cols - 1) / 2) * spacing + (rand() - 0.5) * spacing * 0.18;
    const gz = cz + (row - (cols - 1) / 2) * spacing + (rand() - 0.5) * spacing * 0.18;
    out.push({ x: gx, z: gz });
  }
  return out;
}

function ringPlace(cx, cz, count, r0, rStep, rand) {
  const out = []; let placed = 0, ring = 1;
  while (placed < count) {
    const perRing = Math.min(count - placed, 5 + ring * 3), rad = r0 + (ring - 1) * rStep;
    for (let i = 0; i < perRing; i++) {
      const a = (i / perRing) * Math.PI * 2 + rand() * 0.6 + ring * 0.4, rr = rad * (0.82 + rand() * 0.34);
      out.push({ x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr }); placed++;
    }
    ring++;
  }
  return out;
}

function fieldTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = 'rgba(40,60,25,0.35)'; x.lineWidth = 2;
  for (let i = 5; i < 64; i += 7) { x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
  x.strokeStyle = 'rgba(110,92,55,0.85)'; x.lineWidth = 5; x.strokeRect(2, 2, 60, 60);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

export class SettlementRenderer {
  constructor(tileField) {
    this.tileField = tileField;
    this.group = new THREE.Group(); this.group.name = 'settlements';
    this.labelGroup = new THREE.Group(); this.labelGroup.name = 'settlement-labels';
    this.group.add(this.labelGroup);
    this.audit = { settlementCount: 0, byLevel: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, passCount: 0, greatWallSegments: 0, instances: {}, courtyards: 0, fieldCount: 0, labelCount: 0, modelsLoaded: [] };
  }

  _tileAt(x, z) { const { q, r } = worldToHex(x, z); return this.tileField.tiles.get(hexKey(q, r)); }
  _isFarmable(x, z) { const t = this._tileAt(x, z); return !!t && !t.isWater && !t.isVoid && !t.isFrontier && !t.hasMountain; }

  async create() {
    const gy = (px, pz) => this.tileField.getHeightAt(px, pz);

    // ── load + bake source models (skip any that fail) ──
    const geom = {};
    await Promise.all([
      ...Object.entries(MODELS).map(async ([key, cfg]) => {
        try { geom[key] = bakeModel((await loadGLTF(cfg.url)).scene, cfg); this.audit.modelsLoaded.push(key); }
        catch (err) { console.warn(`[Settlements] failed ${key} (${cfg.url})`, err); }
      }),
      (async () => {
        try {
          const ps = (await loadGLTF(PALACE_URL)).scene;
          geom.palace = PALACE_VARIANTS.map((mc) => bakeModel(ps, { drop: false, brighten: 1.05, matColors: mc }));
          this.audit.modelsLoaded.push(`palace×${geom.palace.length}`);
        } catch (err) { console.warn('[Settlements] failed palace', err); }
      })(),
    ]);

    const place = { city: [], house: [], wall: [], palace: [] };
    const fields = [], labels = [];
    const scaleFor = (key, fp) => { const g = geom[key]; const gg = Array.isArray(g) ? g[0] : g; return (fp * H) / (gg ? gg.userData.footprint : 1); };

    for (const c of COMMANDERIES) {
      const lvl = settlementLevel(c), cfg = LV[lvl];
      const { x, z } = hexToWorld(c.hex.q, c.hex.r), y = gy(x, z);
      const rand = rng(idSeed(c.id));
      const tint = 0.92 + rand() * 0.16;
      let topY = y + H * 1.2; // label height fallback

      const houseRGB = () => { const b = HOUSE_PALETTE[Math.floor(rand() * HOUSE_PALETTE.length)]; const j = 0.9 + rand() * 0.2; return [b[0] * j, b[1] * j, b[2] * j]; };

      if (cfg.kind === 'village') {
        if (lvl === 1) {
          // lowest-tier settlements: houses removed (user request) — fields only.
        } else if (geom.house) {
          // tier 2: tidy grid of varied-colour Chinese courtyard houses
          const hs = scaleFor('house', cfg.houseFP);
          for (const h of gridPlace(x, z, cfg.houses, cfg.spacing * H, rand)) {
            if (!this._tileAt(h.x, h.z)) continue;
            place.house.push({ x: h.x, y: gy(h.x, h.z), z: h.z, scale: hs * (0.92 + rand() * 0.16), yaw: rand() * 6.283, rgb: houseRGB() });
          }
        }
      } else if (cfg.kind === 'town') {
        // major town: a single palace compound only (no houses). yaw/scale/tint
        // varied so the 23 towns don't all look identical.
        if (geom.palace) {
          const v = idSeed(c.id) % geom.palace.length;
          const ps = scaleFor('palace', cfg.palaceFP) * (0.9 + rand() * 0.2);
          place.palace.push({ x, y, z, scale: ps, yaw: Math.floor(rand() * 4) * (Math.PI / 2), tint: 0.95 + rand() * 0.1, variant: v });
          topY = y + geom.palace[v].userData.height * ps;
        }
      } else {
        // capital / imperial: the walled city IS the centre; imperial adds a
        // textured siheyuan estate.
        // No rural-house scatter (it read as dark clutter around the city).
        if (geom.city) { const cs = scaleFor('city', cfg.cityFP); place.city.push({ x, y, z, scale: cs, yaw: Math.floor(rand() * 4) * (Math.PI / 2), tint }); topY = y + geom.city.userData.height * cs; }
      }

      // farmland ring
      const inner = cfg.kind === 'village' ? cfg.spacing * 1.7
        : cfg.kind === 'town' ? cfg.palaceFP * 0.6
        : cfg.cityFP * 0.55;
      for (let i = 0; i < cfg.fields; i++) {
        const a = rand() * 6.283, r = (inner + 0.8 + rand() * cfg.fieldR) * H;
        const fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r;
        if (!this._isFarmable(fx, fz)) continue;
        const k = rand();
        const ft = k < 0.4 ? [0.92, 0.78, 0.34] : (k < 0.85 ? [0.46, 0.74, 0.34] : [0.66, 0.56, 0.40]);
        fields.push({ x: fx, y: gy(fx, fz) + 0.03, z: fz, scale: H * (1.0 + rand() * 0.5), yaw: rand() < 0.5 ? 0 : Math.PI / 2, tint: ft });
      }

      if (cfg.label) labels.push({ x, y: topY, z, text: c.nameHV, size: cfg.label });
      this.audit.byLevel[lvl] += 1; this.audit.settlementCount += 1;
    }

    // border passes — a Great-Wall segment astride the pass
    if (geom.wall) {
      for (const p of PASSES) {
        const { x, z } = hexToWorld(p.hex.q, p.hex.r), y = gy(x, z);
        place.wall.push({ x, y, z, scale: scaleFor('wall', 3.6), yaw: (idSeed(p.id || p.nameVi || 'p') % 2) * (Math.PI / 2), tint: 1 });
        labels.push({ x, y: y + 2.2 * H, z, text: p.nameVi, size: 0.022 });
        this.audit.passCount += 1;
      }
    }

    // Great Wall (Vạn Lý Trường Thành) — repeat the wall segment end-to-end
    // along the northern polyline, far longer than any city wall.
    if (geom.wall && GREAT_WALL && GREAT_WALL.length > 1) {
      const segLen = 5.4 * H;                       // world length per segment
      const sWall = scaleFor('wall', segLen);
      const step = segLen * 0.88;                   // slight overlap → continuous
      const pts = GREAT_WALL.map((g) => { const { x, z } = hexToWorld(g.q, g.r); return { x, z }; });
      let carry = 0, gw = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz) || 1;
        const ux = dx / dist, uz = dz / dist, yaw = Math.atan2(ux, uz);
        let d = carry;
        for (; d <= dist; d += step) {
          const px = a.x + ux * d, pz = a.z + uz * d;
          place.wall.push({ x: px, y: gy(px, pz), z: pz, scale: sWall, yaw, tint: 1 });
          gw++;
        }
        carry = d - dist;
      }
      this.audit.greatWallSegments = gw;
    }

    // ── instanced building meshes (one draw call per colour-only model) ──
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    for (const key of ['city', 'house', 'wall']) { this._instance(geom[key], mat, place[key], key); this.audit.instances[key] = place[key].length; }
    // palace: one InstancedMesh per colour variant
    if (Array.isArray(geom.palace) && place.palace.length) {
      for (let v = 0; v < geom.palace.length; v++) {
        this._instance(geom.palace[v], mat, place.palace.filter((p) => p.variant === v), `palace${v}`);
      }
      this.audit.instances.palace = place.palace.length;
    }

    // farmland layer
    if (fields.length) {
      const fgeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      const fmat = new THREE.MeshStandardMaterial({ map: fieldTexture(), roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const fmesh = new THREE.InstancedMesh(fgeo, fmat, fields.length);
      fmesh.name = 'settle_fields'; fmesh.receiveShadow = true;
      const d = new THREE.Object3D(), col = new THREE.Color();
      fields.forEach((f, i) => { d.position.set(f.x, f.y, f.z); d.rotation.set(0, f.yaw, 0); d.scale.set(f.scale, 1, f.scale); d.updateMatrix(); fmesh.setMatrixAt(i, d.matrix); col.setRGB(...f.tint); fmesh.setColorAt(i, col); });
      fmesh.instanceMatrix.needsUpdate = true; if (fmesh.instanceColor) fmesh.instanceColor.needsUpdate = true;
      this.group.add(fmesh); this.audit.fieldCount = fields.length;
    }

    for (const l of labels) { const spr = this._label(l.text, l.size); spr.position.set(l.x, l.y + H * 0.6, l.z); this.labelGroup.add(spr); }
    this.audit.labelCount = labels.length;
    return this.group;
  }

  getAudit() { return { ...this.audit }; }

  _instance(geometry, material, placements, name) {
    if (!geometry || !placements.length) return;
    const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
    mesh.name = `settle_${name}`;
    mesh.castShadow = false;        // perf: settlements don't cast (shadow map is frozen anyway)
    mesh.receiveShadow = true;
    const d = new THREE.Object3D(), col = new THREE.Color();
    placements.forEach((p, i) => {
      d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.yaw || 0, 0); d.scale.setScalar(p.scale); d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      if (p.rgb) col.setRGB(p.rgb[0], p.rgb[1], p.rgb[2]);
      else col.setScalar(p.tint == null ? 1 : p.tint);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.group.add(mesh);
  }

  _label(text, size) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), font = 64;
    ctx.font = `600 ${font}px ui-sans-serif, system-ui, sans-serif`;
    const w = Math.ceil(ctx.measureText(text).width) + 36, h = font + 28;
    canvas.width = w; canvas.height = h;
    ctx.font = `600 ${font}px ui-sans-serif, system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,28,40,0.72)'; const r = h * 0.32;
    ctx.beginPath(); ctx.moveTo(r, 2); ctx.arcTo(w - 2, 2, w - 2, h - 2, r); ctx.arcTo(w - 2, h - 2, 2, h - 2, r); ctx.arcTo(2, h - 2, 2, 2, r); ctx.arcTo(2, 2, w - 2, 2, r); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ecd8'; ctx.fillText(text, w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas); tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false });
    const spr = new THREE.Sprite(mat); spr.renderOrder = 20; spr.scale.set(size * (w / h), size, 1);
    return spr;
  }
}
