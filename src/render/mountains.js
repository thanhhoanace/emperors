/**
 * MountainRenderer — Quaternius strategy-kit glTF ridges instanced along
 * historical mountain spines.
 *
 * The source glTF files are small, embedded-buffer assets. We load each once,
 * normalize its mesh geometry, then draw ridge placements through InstancedMesh.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HEX_SIZE } from '../constants.js';
import { hexToWorld, hexDistance } from '../hex.js';
import { COMMANDERIES, MOUNTAINS, PASSES } from '../world/threekingdoms_data.js';

const ASSET_BASE = '/assets/models/props/drive-strategy-kit/glTF/';
const ASSETS = {
  group1: `${ASSET_BASE}Mountain_Group_1.gltf`,
  group2: `${ASSET_BASE}Mountain_Group_2.gltf`,
  single: `${ASSET_BASE}Mountain_Single.gltf`,
  large: `${ASSET_BASE}MountainLarge_Single.gltf`,
  lowpoly: '/assets/models/props/mountains/low_poly_mountain.glb', // B1: silhouette variety
};

// B2: signature snow peaks (danh sơn) — large stylized landmark summits.
const SIGNATURE_RANGES = ['qinling', 'taihang', 'yi_ring'];

const RANGE_CONFIG = {
  qinling: { scale: HEX_SIZE * 5.7, yScale: 1.16, spacing: HEX_SIZE * 1.6 },
  taihang: { scale: HEX_SIZE * 5.4, yScale: 1.15, spacing: HEX_SIZE * 1.6 },
  west_liang: { scale: HEX_SIZE * 5.2, yScale: 1.12, spacing: HEX_SIZE * 1.7 },
  yi_ring: { scale: HEX_SIZE * 5.0, yScale: 1.12, spacing: HEX_SIZE * 1.65 },
  gorges: { scale: HEX_SIZE * 4.2, yScale: 1.10, spacing: HEX_SIZE * 1.55 },
  nanling: { scale: HEX_SIZE * 3.7, yScale: 1.08, spacing: HEX_SIZE * 1.7 },
  southeast: { scale: HEX_SIZE * 3.6, yScale: 1.08, spacing: HEX_SIZE * 1.75 },
  yunnan: { scale: HEX_SIZE * 4.8, yScale: 1.11, spacing: HEX_SIZE * 1.65 },
  default: { scale: HEX_SIZE * 4.3, yScale: 1.1, spacing: HEX_SIZE * 1.7 },
};

const PASS_GAP_HEX_RADIUS = 4.5;
const SNOW_RELIEF_THRESHOLD = HEX_SIZE * 5;

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function mountainMaterial() {
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
    transparent: false,
    depthWrite: true,
    emissive: new THREE.Color(0x2a3545),
    emissiveIntensity: 0.15,
  });
}

function materialIsPureBlack(material) {
  const mats = Array.isArray(material) ? material : [material];
  return mats.some((m) => {
    if (!m?.color) return false;
    return m.color.r < 0.02 && m.color.g < 0.02 && m.color.b < 0.02;
  });
}

function sourceMaterial(material, materialIndex) {
  if (Array.isArray(material)) return material[materialIndex] || material[0] || null;
  return material || null;
}

function isBaseMaterial(material) {
  return /dirt|base|plate|ground|hex/i.test(material?.name || '');
}

// Civ6-style height gradient: warm rock at the foot -> cool grey stone ->
// bright snow on the upper third. Tuned against images/image copy 3.png.
// Albedo is intentionally dark: scene lighting (~2.3x) brightens these a lot,
// so a mid-grey albedo blows out to white. These land at Civ6 grey-brown lit.
const MTN_BASE = [0.20, 0.17, 0.14];   // dark warm earthy foot
const MTN_STONE = [0.31, 0.29, 0.26];  // warm grey-brown body
const MTN_SNOW = [0.74, 0.76, 0.80];   // snow cap (tip only)
function _lerp3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function sourceColor(material, y, minY, maxY) {
  const name = material?.name || '';
  const h = maxY > minY ? (y - minY) / (maxY - minY) : 0;
  if (/snow/i.test(name)) return MTN_SNOW;
  if (h > 0.72) {
    // Smooth snow gradient — blend zone ±15% around the old 0.86 threshold
    // so the rock→snow transition is gradual (painted-rock look), not a hard line.
    const snowT = Math.min(1, Math.max(0, (h - 0.72) / 0.28));
    // Ease-in curve for more natural accumulation near the peak
    const eased = snowT * snowT * (3 - 2 * snowT);
    return _lerp3(MTN_STONE, MTN_SNOW, eased);
  }
  // foot -> body (most of the peak is warm grey stone)
  return _lerp3(MTN_BASE, MTN_STONE, Math.min(1, h / 0.55));
}

function bakedMountainGeometry(geometry, material) {
  geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const srcIndex = geometry.index ? geometry.index.array : null;
  const groups = geometry.groups.length > 0
    ? geometry.groups
    : [{ start: 0, count: srcIndex ? srcIndex.length : position.count, materialIndex: 0 }];
  geometry.computeBoundingBox();
  const minY = geometry.boundingBox.min.y;
  const maxY = geometry.boundingBox.max.y;

  const positions = [];
  const normals = [];
  const colors = [];
  let strippedBaseTriangles = 0;

  for (const group of groups) {
    const mat = sourceMaterial(material, group.materialIndex);
    if (isBaseMaterial(mat)) {
      strippedBaseTriangles += Math.floor(group.count / 3);
      continue;
    }

    for (let i = group.start; i < group.start + group.count; i += 1) {
      const vi = srcIndex ? srcIndex[i] : i;
      const x = position.getX(vi);
      const y = position.getY(vi);
      const z = position.getZ(vi);
      const color = sourceColor(mat, y, minY, maxY);
      positions.push(x, y, z);
      normals.push(normal.getX(vi), normal.getY(vi), normal.getZ(vi));
      colors.push(color[0], color[1], color[2]);
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  out.userData.strippedBaseTriangles = strippedBaseTriangles;
  return out;
}

function extractTemplates(root) {
  root.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const footprint = Math.max(size.x, size.z, 0.001);
  const normalize = new THREE.Matrix4()
    .makeScale(1 / footprint, 1 / footprint, 1 / footprint)
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));

  const templates = [];
  root.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    let geometry = child.geometry.clone();
    geometry.applyMatrix4(child.matrixWorld);
    geometry.applyMatrix4(normalize);
    geometry = bakedMountainGeometry(geometry, child.material);
    if (geometry.attributes.position.count === 0) return;
    templates.push({
      geometry,
      material: mountainMaterial(),
      sourceName: child.name || root.name || 'mountain-asset',
      strippedBaseTriangles: geometry.userData.strippedBaseTriangles || 0,
    });
  });
  return templates;
}

function loadGltf(url) {
  return new Promise((resolve, reject) => {
    new GLTFLoader().load(url, resolve, undefined, reject);
  });
}

export class MountainRenderer {
  constructor(tileField) {
    this.tileField = tileField;
    this.group = new THREE.Group();
    this.group.name = 'mountainGroup';
    this.audit = {
      assetPaths: Object.values(ASSETS),
      assetLoaded: false,
      ridgeCount: 0,
      ridgeBodyCount: 0,
      foothillBaseCount: 0,
      accentPeakCount: 0,
      standalonePeakCount: 0,
      passGapCount: 0,
      floatingPeakCount: 0,
      maxRelief: 0,
      avgPeakHeight: 0,
      minSettlementClearance: 999,
      coneLikeCount: 0,
      pureBlackMaterialCount: 0,
      giantBasePlateCount: 0,
      brokenShardLikeCount: 0,
      maxReliefHex: 0,
      snowCapCount: 0,
      flatMatteMeshCount: 0,
      strippedBaseTemplateCount: 0,
      heroAssetLoaded: false,
    };
  }

  async create() {
    const ridgeSamples = this._gatherRidgeSamples();
    const placements = [
      ...this._gatherPlacements(ridgeSamples),
      ...this._signaturePlacements(), // B2: danh sơn landmark peaks
    ];
    if (ridgeSamples.length === 0 && placements.length === 0) return this.group;

    try {
      const [group1, group2, single, large, lowpoly] = await Promise.all([
        loadGltf(ASSETS.group1),
        loadGltf(ASSETS.group2),
        loadGltf(ASSETS.single),
        loadGltf(ASSETS.large),
        loadGltf(ASSETS.lowpoly),
      ]);
      this.audit.assetLoaded = true;
      const templateSets = [
        ['group1', extractTemplates(group1.scene)],
        ['group2', extractTemplates(group2.scene)],
        ['single', extractTemplates(single.scene)],
        ['large', extractTemplates(large.scene)],
        ['lowpoly', extractTemplates(lowpoly.scene)],
      ];
      this.audit.strippedBaseTemplateCount = templateSets.reduce((sum, [, templates]) => (
        sum + templates.reduce((inner, template) => inner + (template.strippedBaseTriangles > 0 ? 1 : 0), 0)
      ), 0);
      this.audit.giantBasePlateCount = 0;
      for (const [variant, templates] of templateSets) {
        this._addInstancedAsset(variant, templates, placements);
      }
      // Hero photoscan disabled: rough_mountaintop = flat brown square clash,
      // mountain_road scales awkwardly. Heavy realistic assets don't read as
      // stylized peaks. Re-enable + rework only if a vertical stylized hero exists.
      // await this._addHero();
    } catch (error) {
      console.warn('[MountainRenderer] glTF load failed, using procedural fallback', error);
      this._addFallbackPeaks(placements);
    }

    this.audit.ridgeCount = this.group.children.length;
    this.audit.ridgeBodyCount = 0;
    this.audit.accentPeakCount = placements.length;
    this.audit.foothillBaseCount = 0;
    this.audit.flatMatteMeshCount = this.group.children.filter((child) => (
      /ridge_body|foothill|matte|base/i.test(child.name || '')
    )).length;
    this.audit.passGapCount = this._countPassGaps(placements);
    this.audit.minSettlementClearance = +this._minSettlementClearance(placements).toFixed(2);
    this.audit.avgPeakHeight = placements.length
      ? +(placements.reduce((sum, p) => sum + p.relief, 0) / placements.length).toFixed(2)
      : 0;
    this.audit.maxRelief = placements.length
      ? +Math.max(...placements.map((p) => p.relief)).toFixed(2)
      : 0;
    this.audit.maxReliefHex = +(this.audit.maxRelief / HEX_SIZE).toFixed(2);
    this.audit.snowCapCount = placements.filter((p) => p.relief >= SNOW_RELIEF_THRESHOLD).length;
    return this.group;
  }

  getAudit() {
    return { ...this.audit };
  }

  _gatherRidgeSamples() {
    const out = [];

    for (const range of MOUNTAINS) {
      const cfg = RANGE_CONFIG[range.id] || RANGE_CONFIG.default;
      for (let i = 0; i < range.spine.length - 1; i++) {
        const a = range.spine[i];
        const b = range.spine[i + 1];
        const dq = b.q - a.q;
        const dr = b.r - a.r;
        const len = Math.sqrt(dq * dq + dr * dr);
        const steps = Math.max(2, Math.ceil(len / 1.6));

        for (let step = 0; step <= steps; step++) {
          if (i > 0 && step === 0) continue;
          const t = step / steps;
          const q = a.q + dq * t;
          const r = a.r + dr * t;
          const rounded = { q: Math.round(q), r: Math.round(r) };
          const { x, z } = hexToWorld(rounded.q, rounded.r);
          const dir = hexToWorld(Math.round(b.q), Math.round(b.r));
          const from = hexToWorld(Math.round(a.q), Math.round(a.r));
          const yaw = Math.atan2(dir.z - from.z, dir.x - from.x);

          out.push({
            rangeId: range.id,
            segment: i,
            q: rounded.q,
            r: rounded.r,
            x,
            z,
            y: this.tileField.getHeightAt(x, z) + HEX_SIZE * 0.015,
            yaw,
            gap: this._nearPass(rounded),
            cfg,
          });
        }
      }
    }
    return out;
  }

  _gatherPlacements(samples) {
    const out = [];
    const rand = rng(82731);
    const rangeIndex = new Map();

    for (const s of samples) {
      if (s.gap) continue;
      // Per-range running index → break the spine into massif CLUMPS with gaps,
      // so a range reads like Total War's scattered massifs, not one long wall.
      const ri = rangeIndex.get(s.rangeId) || 0;
      rangeIndex.set(s.rangeId, ri + 1);
      const cyc = ri % 8;            // clump of 5, gap of 3
      const inClump = cyc < 5;
      if (!inClump && rand() < 0.82) continue; // mostly empty in the gap, a few stragglers
      const clumpId = Math.floor(ri / 8);
      const clumpScale = 0.82 + (((clumpId * 1731) % 100) / 100) * 0.4; // 0.82..1.22 per clump

      const n = cyc;
      const jitter = (rand() - 0.5) * HEX_SIZE * 0.5;
      const side = s.yaw + Math.PI / 2;
      const along = (rand() - 0.5) * HEX_SIZE * 0.5;
      const accent = n === 0 || n === 4;        // smaller peaks at clump ends
      const summit = inClump && n === 2 && (clumpId % 3 === 0); // occasional tall summit
      let bodyVariant;
      const roll = rand();
      if (roll < 0.40) bodyVariant = 'group1';
      else if (roll < 0.74) bodyVariant = 'group2';
      else bodyVariant = 'lowpoly'; // B1: mix in single low-poly peaks for variety
      const variant = summit ? 'large' : (accent ? (rand() < 0.5 ? 'single' : 'lowpoly') : bodyVariant);
      const sizeJitter = 0.85 + rand() * 0.3;
      const isAccent = variant === 'single' || variant === 'large';
      const scale = s.cfg.scale * sizeJitter * clumpScale * (variant === 'large' ? 1.15 : (isAccent ? 0.7 : 1.0));

      out.push({
        q: s.q,
        r: s.r,
        x: s.x + Math.cos(side) * jitter + Math.cos(s.yaw) * along,
        z: s.z + Math.sin(side) * jitter + Math.sin(s.yaw) * along,
        y: this.tileField.getHeightAt(s.x, s.z) + HEX_SIZE * 0.02,
        yaw: s.yaw + (rand() - 0.5) * 0.5,
        variant,
        scale,
        yScale: s.cfg.yScale,
        relief: scale * s.cfg.yScale,
      });
    }
    return out;
  }

  // B2: one large stylized landmark summit per named danh sơn range.
  _signaturePlacements() {
    const out = [];
    const rand = rng(13577);
    for (const id of SIGNATURE_RANGES) {
      const range = MOUNTAINS.find((m) => m.id === id);
      if (!range || range.spine.length === 0) continue;
      const mid = range.spine[Math.floor(range.spine.length / 2)];
      const { x, z } = hexToWorld(mid.q, mid.r);
      const scale = HEX_SIZE * (7.0 + rand() * 1.2);
      const yScale = 1.08; // grand but not an obelisk spike
      out.push({
        q: mid.q,
        r: mid.r,
        x,
        z,
        y: this.tileField.getHeightAt(x, z) + HEX_SIZE * 0.02,
        yaw: rand() * Math.PI * 2,
        variant: 'large',
        scale,
        yScale,
        relief: scale * yScale,
        signature: true,
      });
    }
    return out;
  }

  _addInstancedAsset(variant, templates, placements) {
    const selected = placements.filter((p) => p.variant === variant);
    if (selected.length === 0) return;

    const dummy = new THREE.Object3D();
    for (const template of templates) {
      const mesh = new THREE.InstancedMesh(template.geometry, template.material, selected.length);
      mesh.name = `mtn_${variant}_${template.sourceName}`;
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      if (materialIsPureBlack(template.material)) this.audit.pureBlackMaterialCount += 1;

      selected.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.yaw, 0);
        dummy.scale.set(p.scale, p.scale * p.yScale, p.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }
  }

  _addFallbackPeaks(placements) {
    const geo = new THREE.DodecahedronGeometry(0.5, 0);
    geo.scale(1, 1.25, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xb5aa9d,
      roughness: 0.9,
      metalness: 0,
      flatShading: true,
      emissive: 0x4b463f,
      emissiveIntensity: 0.18,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, placements.length);
    mesh.name = 'mtn_fallback_faceted_peaks';
    mesh.castShadow = true;

    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      dummy.position.set(p.x, p.y + HEX_SIZE * 0.35, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(p.scale * 0.45, p.scale * 0.55, p.scale * 0.45);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  // ONE realistic photoscan massif as a cinematic focal point (VISUAL_SOT §3.3).
  // Heavy (~51MB/648k tris) so we place exactly one, at the Qinling spine.
  async _addHero() {
    const HERO_URL = '/assets/models/props/mountains/mountain_road.glb';
    const range = MOUNTAINS.find((m) => m.id === 'qinling') || MOUNTAINS[0];
    if (!range) return;
    const mid = range.spine[Math.floor(range.spine.length / 2)];
    const { x, z } = hexToWorld(mid.q, mid.r);

    let gltf;
    try {
      gltf = await loadGltf(HERO_URL);
    } catch (err) {
      console.warn('[MountainRenderer] hero asset failed to load', err);
      return;
    }

    const root = gltf.scene;
    root.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const footprint = Math.max(size.x, size.z, 0.001);
    const targetFootprint = HEX_SIZE * 13;
    const s = targetFootprint / footprint;

    // Center on XZ, sit base at y=0 (in local units), then scale + place.
    root.position.set(-center.x, -box.min.y, -center.z);
    root.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; }
    });

    const pivot = new THREE.Group();
    pivot.name = 'mtn_hero_rough_mountaintop';
    pivot.add(root);
    pivot.scale.setScalar(s); // uniform — mountain_road is already vertical
    pivot.position.set(x, this.tileField.getHeightAt(x, z) - HEX_SIZE * 0.1, z);
    this.group.add(pivot);
    this.audit.heroAssetLoaded = true;
  }

  _nearPass(point) {
    return PASSES.some((pass) => hexDistance(point, pass.hex) <= PASS_GAP_HEX_RADIUS);
  }

  _countPassGaps(placements) {
    let gaps = 0;
    for (const pass of PASSES) {
      const blocked = placements.some((p) => hexDistance({ q: p.q, r: p.r }, pass.hex) <= PASS_GAP_HEX_RADIUS);
      if (!blocked) gaps += 1;
    }
    return gaps;
  }

  _minSettlementClearance(placements) {
    let min = Infinity;
    for (const p of placements) {
      for (const city of COMMANDERIES) {
        min = Math.min(min, hexDistance({ q: p.q, r: p.r }, city.hex));
      }
    }
    return min === Infinity ? 999 : min;
  }
}
