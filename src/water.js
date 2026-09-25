/**
 * Water layer — ambient sea extension only toward the east/south campaign
 * coast. In-map water cells are part of TileField's continuous surface.
 *
 * Enhanced: animated multi-wave vertex displacement, depth-based color
 * gradient (coast → shallow → deep), procedural coastal foam.
 */
import * as THREE from 'three';
import { BIOME_COLORS, HEX_SIZE } from './constants.js';

/* ---------- vertex shader ---------- */
const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uAmplitude;

  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;

    vec3 pos = position;

    // 3 overlapping sine waves at different frequencies & directions
    float w1 = sin(pos.x * 0.45 + uTime * 0.9) * 0.40;
    float w2 = sin(pos.z * 0.55 + uTime * 0.7) * 0.35;
    float w3 = sin((pos.x * 0.7 - pos.z * 0.5) * 0.35 + uTime * 1.1) * 0.25;
    float w = (w1 + w2 + w3) * uAmplitude;

    pos.y += w;
    vWave = w;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

/* ---------- fragment shader ---------- */
const FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorCoast;
  uniform vec3 uColorShallow;
  uniform vec3 uColorDeep;
  uniform vec2 uBoundsMin;   // world XZ of map edge (coast line)
  uniform vec2 uBoundsMax;

  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorldPos;

  // Simple 2D hash for procedural noise (foam)
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  // Value noise
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f); // smoothstep
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // --- Depth factor: distance from nearest map edge (coast) ---
    // Positive = further from coast = deeper
    float distEast = vWorldPos.x - uBoundsMax.x;
    float distSouth = vWorldPos.z - uBoundsMax.y;
    float coastDist = max(min(distEast, distSouth), 0.0);
    // Also consider proximity to boundsMin (west/north edges if water exists)
    float distWest = uBoundsMin.x - vWorldPos.x;
    float distNorth = uBoundsMin.y - vWorldPos.z;
    float altCoast = max(min(distWest, distNorth), 0.0);
    coastDist = max(coastDist, altCoast);

    // Normalize depth: 0 = coast, 1 = deep
    float maxDepthDist = 120.0; // world units to full deep color
    float depth = clamp(coastDist / maxDepthDist, 0.0, 1.0);

    // --- 3-stop color gradient ---
    vec3 col;
    if (depth < 0.35) {
      col = mix(uColorCoast, uColorShallow, depth / 0.35);
    } else {
      col = mix(uColorShallow, uColorDeep, (depth - 0.35) / 0.65);
    }

    // --- Specular highlight from wave peaks ---
    float spec = pow(max(0.0, vWave * 28.0), 4.0) * 0.07;
    col += vec3(spec);

    // --- Coastal foam ---
    float foamZone = 1.0 - smoothstep(0.0, 25.0, coastDist);
    if (foamZone > 0.0) {
      // Scrolling noise pattern for animated foam
      vec2 foamUV = vWorldPos.xz * 0.12;
      float n1 = noise(foamUV + vec2(uTime * 0.15, uTime * 0.08));
      float n2 = noise(foamUV * 1.7 - vec2(uTime * 0.1, uTime * 0.12));
      float foam = smoothstep(0.48, 0.72, n1 * 0.6 + n2 * 0.4);
      foam *= foamZone;
      col = mix(col, vec3(0.92, 0.96, 1.0), foam * 0.6);
    }

    // --- Subtle darkening at wave troughs ---
    col *= 1.0 + vWave * 3.0;

    gl_FragColor = vec4(col, 0.82);
  }
`;

export class WaterRenderer {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'water';
    this.material = null;
    this._bounds = null;
    this.audit = {
      seaMeshCount: 0,
      lakeMeshCount: 0,
      coastTransitionCount: 0,
      waterTileSeamCount: 0,
      overbrightWaterRatio: 0,
      eastSouthSeaOnly: true,
      frontierMatteCount: 0,
      fullGridWaterPlane: false,
    };
  }

  /**
   * Create only out-of-map east/south water extensions.
   * @param {{ width: number, depth: number, offsetX: number, offsetZ: number }} bounds
   */
  create(bounds) {
    this._bounds = bounds;

    const amplitude = HEX_SIZE * 0.03; // subtle wave height

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: amplitude },
        uColorCoast: { value: new THREE.Color(...BIOME_COLORS.COAST) },
        uColorShallow: { value: new THREE.Color(...BIOME_COLORS.SHALLOW_OCEAN) },
        uColorDeep: { value: new THREE.Color(...BIOME_COLORS.DEEP_OCEAN) },
        uBoundsMin: { value: new THREE.Vector2(bounds.offsetX, bounds.offsetZ) },
        uBoundsMax: { value: new THREE.Vector2(
          bounds.offsetX + bounds.width,
          bounds.offsetZ + bounds.depth,
        ) },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const cx = bounds.width / 2 + bounds.offsetX;
    const cz = bounds.depth / 2 + bounds.offsetZ;
    const seaPad = Math.min(Math.max(bounds.width, bounds.depth) * 0.14, HEX_SIZE * 34);
    this._addWaterPlane(seaPad, bounds.depth + seaPad, bounds.offsetX + bounds.width + seaPad / 2, cz + seaPad / 2, 32, 64, 'sea_east');
    this._addWaterPlane(bounds.width + seaPad, seaPad, cx + seaPad / 2, bounds.offsetZ + bounds.depth + seaPad / 2, 64, 32, 'sea_south');

    return this.group;
  }

  update(time) {
    if (this.material) {
      this.material.uniforms.uTime.value = time;
    }
  }

  getAudit() {
    return { ...this.audit };
  }

  _addWaterPlane(width, depth, x, z, segW, segD, name) {
    const geo = new THREE.PlaneGeometry(width, depth, segW, segD);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.material);
    mesh.name = name;
    mesh.position.set(x, -0.01, z);
    mesh.renderOrder = -1;
    this.group.add(mesh);
    this.audit.seaMeshCount += 1;
  }
}
