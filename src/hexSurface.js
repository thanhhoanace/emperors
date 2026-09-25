/**
 * Continuous hex terrain surface — Civ6-style seamless mesh.
 * 
 * A SINGLE PlaneGeometry with per-vertex height + vertex colors,
 * creating a smooth, painterly terrain without visible hex boundaries.
 * 
 * Key features:
 * - Multi-neighbor weighted blending (no sharp biome edges)
 * - Noise-based micro-variation in color (natural look)
 * - Smooth coast → beach → sea transition
 * - Gentle elevation for land, only mountains protrude
 */
import * as THREE from 'three';
import { MAP_COLS, MAP_ROWS, HEX_SIZE, ELEV_SCALE, BIOME_COLORS } from './constants.js';
import { hexToWorld, hexKey, worldToHex, hexNeighbors } from './hex.js';
import { NoiseGenerator } from './noise.js';

export class HexSurface {
  constructor(terrainGen) {
    this.terrainGen = terrainGen;
    this.tiles = terrainGen.tiles;
    this.mesh = null;
    this.geometry = null;
    // Color noise for micro-variation
    this.colorNoise = new NoiseGenerator(777);

    // World bounds — offset rectangular grid
    this.width = (MAP_COLS + 0.5) * Math.sqrt(3) * HEX_SIZE + HEX_SIZE * 4;
    this.depth = (MAP_ROWS * 1.5 + 0.5) * HEX_SIZE + HEX_SIZE * 4;
    this.offsetX = -HEX_SIZE * 2;
    this.offsetZ = -HEX_SIZE * 2;
  }

  /**
   * Build the continuous terrain mesh.
   * @returns {THREE.Mesh}
   */
  create() {
    // ~3 vertices per hex — good balance between smooth mountains and performance
    const segX = Math.ceil(MAP_COLS * 3);
    const segZ = Math.ceil(MAP_ROWS * 3);

    this.geometry = new THREE.PlaneGeometry(this.width, this.depth, segX, segZ);
    this.geometry.rotateX(-Math.PI / 2);

    const positions = this.geometry.attributes.position;
    const count = positions.count;
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      let x = positions.getX(i) + this.width / 2 + this.offsetX;
      let z = positions.getZ(i) + this.depth / 2 + this.offsetZ;

      // Sample hex tile at this position
      const hex = worldToHex(x, z);
      const key = hexKey(hex.q, hex.r);
      const tile = this.tiles.get(key);

      let elevation = -0.5;
      let color = [...BIOME_COLORS.DEEP_OCEAN];

      if (tile) {
        elevation = tile.elevation;
        color = [...tile.color];

        const { x: hx, z: hz } = hexToWorld(tile.q, tile.r);
        const distToCenter = Math.sqrt((x - hx) ** 2 + (z - hz) ** 2);

        // ─── Coast sand ring ───────────────────────────────
        if (tile.isCoast) {
          const coastT = Math.min(Math.max(
            (distToCenter - HEX_SIZE * 0.4) / (HEX_SIZE * 0.5), 0), 1);
          if (coastT > 0) {
            const sand = BIOME_COLORS.BEACH;
            const blend = coastT * 0.7;
            color[0] = color[0] * (1 - blend) + sand[0] * blend;
            color[1] = color[1] * (1 - blend) + sand[1] * blend;
            color[2] = color[2] * (1 - blend) + sand[2] * blend;
          }
          elevation = elevation * (1 - coastT * 0.6);
        }

        // ─── River channel (carved into terrain) ─────────────
        if (tile.hasRiver) {
          const riverWidth = HEX_SIZE * 1.6;
          const riverBlend = 1.0 - Math.min(distToCenter / riverWidth, 1.0);
          if (riverBlend > 0) {
            const smooth = riverBlend * riverBlend;
            elevation -= smooth * 0.12;
          }
        }

        // ─── Smooth neighbor blending ──────────────────────
        // Blend with all 6 neighbors weighted by inverse distance
        const blendStart = HEX_SIZE * 0.45; // start blending earlier for smoother look
        if (distToCenter > blendStart) {
          const blendResult = this._blendWithNeighbors(tile, x, z);
          const t = Math.min((distToCenter - blendStart) / (HEX_SIZE * 0.55), 1.0) * 0.5;
          color[0] = color[0] * (1 - t) + blendResult[0] * t;
          color[1] = color[1] * (1 - t) + blendResult[1] * t;
          color[2] = color[2] * (1 - t) + blendResult[2] * t;
          elevation = elevation * (1 - t * 0.4) + blendResult[3] * (t * 0.4);
        }

        // ─── Micro noise color variation ───────────────────
        // Adds natural "painterly" feel, breaks up flat biome patches
        const noiseVal = this.colorNoise.fbm(x * 3, z * 3, {
          octaves: 3, persistence: 0.5, lacunarity: 2.0, scale: 0.12,
        });
        const variation = 0.88 + noiseVal * 0.24;
        color[0] = Math.max(0, Math.min(1, color[0] * variation));
        color[1] = Math.max(0, Math.min(1, color[1] * variation));
        color[2] = Math.max(0, Math.min(1, color[2] * variation));

        // ─── River color (applied LAST so it's not overwritten) ────
        if (tile.hasRiver) {
          const riverWidth = HEX_SIZE * 1.6;
          const riverBlend = 1.0 - Math.min(distToCenter / riverWidth, 1.0);
          if (riverBlend > 0) {
            const smooth = riverBlend * riverBlend * (3 - 2 * riverBlend);
            let rc, gc, bc;
            if (tile.riverType === 'yellow') {
              rc = 0.72; gc = 0.60; bc = 0.31;
            } else {
              rc = 0.17; gc = 0.43; bc = 0.55;
            }
            color[0] = color[0] * (1 - smooth) + rc * smooth;
            color[1] = color[1] * (1 - smooth) + gc * smooth;
            color[2] = color[2] * (1 - smooth) + bc * smooth;
          }
        }
      }

      // ─── Elevation → Y ────────────────────────────────────
      let y;
      if (elevation < -0.08) {
        y = Math.min(elevation * 0.2, -0.03);
      } else if (elevation < 0.03) {
        y = elevation * 0.3;
      } else if (elevation < 0.70) {
        y = elevation * ELEV_SCALE.LAND;
      } else {
        // Mountains: terrain IS the mountain — steep rise + displacement for faceted rock
        const mountainFactor = (elevation - 0.70) / 0.30;
        const baseY = 0.5 * ELEV_SCALE.LAND;
        const mtnNoise = this.colorNoise.fbm(x * 5, z * 5, {
          octaves: 4, persistence: 0.5, lacunarity: 2.0, scale: 0.12,
        });
        y = baseY + mountainFactor * ELEV_SCALE.MOUNTAIN + mtnNoise * HEX_SIZE * 0.5 * mountainFactor;

        // Color by mountainFactor (0=base, 1=peak): rock gradient + snow at top
        if (mountainFactor > 0.6) {
          // Snow — top 40% of mountain elevation, smoothstep blend
          const snowT = (mountainFactor - 0.6) / 0.4;
          const smooth = snowT * snowT * (3 - 2 * snowT);
          color[0] = color[0] * (1 - smooth) + 0.95 * smooth;
          color[1] = color[1] * (1 - smooth) + 0.96 * smooth;
          color[2] = color[2] * (1 - smooth) + 0.97 * smooth;
        } else if (mountainFactor > 0.3) {
          // Upper rock — xám-be sáng
          const t = (mountainFactor - 0.3) / 0.3;
          color[0] = 0.55 + t * 0.08;
          color[1] = 0.50 + t * 0.08;
          color[2] = 0.44 + t * 0.06;
        } else {
          // Lower rock — xám-nâu trung
          color[0] = 0.48 + mountainFactor * 0.22;
          color[1] = 0.44 + mountainFactor * 0.20;
          color[2] = 0.38 + mountainFactor * 0.20;
        }
      }

      positions.setY(i, y);
      colors[i * 3] = color[0];
      colors[i * 3 + 1] = color[1];
      colors[i * 3 + 2] = color[2];
    }

    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    positions.needsUpdate = true;
    this.geometry.computeVertexNormals();

    // Store elevation per vertex for shader mountain detection
    const elevations = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      let x = positions.getX(i) + this.width / 2 + this.offsetX;
      let z = positions.getZ(i) + this.depth / 2 + this.offsetZ;
      const hex = worldToHex(x, z);
      const tile = this.tiles.get(hexKey(hex.q, hex.r));
      elevations[i] = tile ? tile.elevation : -1;
    }
    this.geometry.setAttribute('aElevation', new THREE.BufferAttribute(elevations, 1));

    const texLoader = new THREE.TextureLoader();
    const rockTex = texLoader.load('assets/textures/terrain/rock.svg');
    rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping;
    rockTex.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uRockTex: { value: rockTex },
        uTexScale: { value: 3.5 },
        uMtnThreshold: { value: 0.70 },
        uSnowThreshold: { value: 0.85 },
      },
      vertexShader: `
        attribute float aElevation;
        varying vec3 vColor;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vElevation;
        void main() {
          vColor = color;
          vElevation = aElevation;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uRockTex;
        uniform float uTexScale;
        uniform float uMtnThreshold;
        uniform float uSnowThreshold;
        varying vec3 vColor;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vElevation;

        vec3 triplanar(sampler2D tex, vec3 pos, vec3 norm, float scale) {
          vec3 blending = abs(norm);
          blending = normalize(max(blending, 0.00001));
          float b = blending.x + blending.y + blending.z;
          blending /= b;
          vec3 xaxis = texture2D(tex, pos.yz * scale).rgb;
          vec3 yaxis = texture2D(tex, pos.xz * scale).rgb;
          vec3 zaxis = texture2D(tex, pos.xy * scale).rgb;
          return xaxis * blending.x + yaxis * blending.y + zaxis * blending.z;
        }

        void main() {
          vec3 col = vColor;

          if (vElevation > uMtnThreshold) {
            float mtnFactor = (vElevation - uMtnThreshold) / (1.0 - uMtnThreshold);

            if (mtnFactor < 0.65) {
              // Rock zone: overlay blend (keeps brightness, adds detail)
              vec3 rockTex = triplanar(uRockTex, vWorldPos, vNormal, uTexScale);
              float texBlend = smoothstep(0.0, 0.25, mtnFactor) * 0.55;
              vec3 blended = col + (rockTex - 0.5) * texBlend;
              col = blended;
            }
          }

          // Lighting: higher ambient to keep mountains bright
          float ndl = max(dot(vNormal, normalize(vec3(-0.5, 0.8, -0.4))), 0.0);
          vec3 lit = col * (0.72 + 0.32 * ndl);

          gl_FragColor = vec4(lit, 1.0);
        }
      `,
      vertexColors: true,
      side: THREE.FrontSide,
      lights: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.name = 'terrain-surface';

    // Position mesh so vertex world coords align with hex world coords
    this.mesh.position.set(
      this.width / 2 + this.offsetX,
      0,
      this.depth / 2 + this.offsetZ
    );

    return this.mesh;
  }

  /**
   * Weighted blend with all 6 neighbors — produces smooth transitions.
   * Returns [r, g, b, elevation]
   */
  _blendWithNeighbors(tile, wx, wz) {
    const neighbors = hexNeighbors(tile.q, tile.r);
    let totalWeight = 0;
    let blendR = 0, blendG = 0, blendB = 0, blendE = 0;

    for (const { q, r } of neighbors) {
      const neighbor = this.tiles.get(hexKey(q, r));
      if (!neighbor) continue;

      const { x: nx, z: nz } = hexToWorld(q, r);
      const d = Math.sqrt((wx - nx) ** 2 + (wz - nz) ** 2);
      const w = 1.0 / (d * d + 0.01);
      totalWeight += w;
      blendR += neighbor.color[0] * w;
      blendG += neighbor.color[1] * w;
      blendB += neighbor.color[2] * w;
      blendE += neighbor.elevation * w;
    }

    if (totalWeight > 0) {
      return [blendR / totalWeight, blendG / totalWeight, blendB / totalWeight, blendE / totalWeight];
    }
    return [...tile.color, tile.elevation];
  }

  /**
   * Get the mesh Y height at a world XZ position (for placing objects on surface).
   */
  getHeightAt(wx, wz) {
    const hex = worldToHex(wx, wz);
    const tile = this.tiles.get(hexKey(hex.q, hex.r));
    if (!tile || tile.isWater) return 0;

    if (tile.elevation < 0.03) return tile.elevation * 0.3;
    if (tile.elevation < 0.70) return tile.elevation * ELEV_SCALE.LAND;
    const mf = (tile.elevation - 0.70) / 0.30;
    const baseY = 0.5 * ELEV_SCALE.LAND;
    const mtnNoise = this.colorNoise.fbm(wx * 5, wz * 5, {
      octaves: 4, persistence: 0.5, lacunarity: 2.0, scale: 0.12,
    });
    return baseY + mf * ELEV_SCALE.MOUNTAIN + mtnNoise * HEX_SIZE * 0.5 * mf;
  }

  /** Get world bounds for water/camera setup. */
  getBounds() {
    return { width: this.width, depth: this.depth, offsetX: this.offsetX, offsetZ: this.offsetZ };
  }
}
