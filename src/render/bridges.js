/**
 * BridgeRenderer — procedural stylized STONE bridges at road/river crossings.
 *
 * No GLB (the Kenney City Kit bridge read as a modern road bridge — wrong era).
 * Instead we build a small stone-arch bridge from primitives: a slightly raised
 * deck, two stone piers down into the water, and low parapets. Era-appropriate
 * for Three Kingdoms and fully controllable.
 *
 * Crossings are found by world-space segment intersection of ROAD vs river
 * polylines; the bridge yaws to the road tangent and sits at bank level.
 */
import * as THREE from 'three';
import { HEX_SIZE } from '../constants.js';
import { hexToWorld } from '../hex.js';
import { getRoads, YELLOW_RIVER, YANGTZE_RIVER } from '../world/threekingdoms_data.js';

const MERGE_DIST = HEX_SIZE * 1.2; // dedupe nearby crossings
const WATER_DROP = HEX_SIZE * 0.06; // sink the arch base just under the water

function toWorld(poly) {
  return poly.map((p) => {
    const { x, z } = hexToWorld(p.q, p.r);
    return { x, z };
  });
}

function segIntersect(a, b, c, d) {
  const r1x = b.x - a.x, r1z = b.z - a.z;
  const r2x = d.x - c.x, r2z = d.z - c.z;
  const denom = r1x * r2z - r1z * r2x;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((c.x - a.x) * r2z - (c.z - a.z) * r2x) / denom;
  const u = ((c.x - a.x) * r1z - (c.z - a.z) * r1x) / denom;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  // riverAngle = direction the water flows here; the bridge spans across it.
  return {
    x: a.x + t * r1x,
    z: a.z + t * r1z,
    riverAngle: Math.atan2(r2z, r2x),
  };
}

export class BridgeRenderer {
  constructor(tileField) {
    this.tileField = tileField;
    this.group = new THREE.Group();
    this.group.name = 'bridges';
    this.audit = { bridgeCount: 0, assetLoaded: true, procedural: true };
  }

  // Single-arch stone bridge. Span (bank to bank) runs along local X; the river
  // flows through the arch along local Z. The arch profile is a wall with a
  // semicircular opening, extruded along the flow so water passes underneath.
  _buildTemplate() {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x8f8470, roughness: 0.95, metalness: 0, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x756c5c, roughness: 0.95, metalness: 0, flatShading: true });

    const L = HEX_SIZE * 1.9;     // span across the valley (bank to bank)
    const D = HEX_SIZE * 0.78;    // deck width = road width (along the flow)
    const rArch = HEX_SIZE * 0.40; // arch opening radius (clears the river core)
    const deckTop = rArch + HEX_SIZE * 0.14; // low stone roadway above water

    // Arch profile in the X(span)/Y(up) plane, opening centered at the base.
    const shape = new THREE.Shape();
    shape.moveTo(-L / 2, 0);
    shape.lineTo(-L / 2, deckTop);
    // gentle camber across the deck
    shape.quadraticCurveTo(0, deckTop + HEX_SIZE * 0.08, L / 2, deckTop);
    shape.lineTo(L / 2, 0);
    shape.lineTo(rArch, 0);
    shape.absarc(0, 0, rArch, 0, Math.PI, false); // semicircular opening
    shape.lineTo(-L / 2, 0);

    const archGeo = new THREE.ExtrudeGeometry(shape, {
      depth: D,
      bevelEnabled: false,
      curveSegments: 18,
    });
    archGeo.translate(0, 0, -D / 2); // center the deck width on the crossing
    const arch = new THREE.Mesh(archGeo, stone);
    arch.castShadow = true; arch.receiveShadow = false;
    g.add(arch);

    // Stone abutments anchoring each end into the banks.
    for (const px of [-L * 0.5, L * 0.5]) {
      const ab = new THREE.Mesh(
        new THREE.BoxGeometry(HEX_SIZE * 0.20, deckTop, D * 1.06),
        dark,
      );
      ab.position.set(px, deckTop * 0.5, 0);
      ab.castShadow = true;
      g.add(ab);
    }

    // Low parapets along both road edges.
    const railY = deckTop + HEX_SIZE * 0.05;
    for (const pz of [-D * 0.5 + HEX_SIZE * 0.05, D * 0.5 - HEX_SIZE * 0.05]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(L * 0.92, HEX_SIZE * 0.10, HEX_SIZE * 0.06),
        stone,
      );
      rail.position.set(0, railY, pz);
      rail.castShadow = true;
      g.add(rail);
    }
    return g;
  }

  async create() {
    const crossings = this._findCrossings();
    if (crossings.length === 0) return this.group;
    const template = this._buildTemplate();

    for (const c of crossings) {
      const bridge = template.clone(true);
      // Arch springs from just below the water surface; deck rises above.
      bridge.position.set(c.x, this.tileField.getHeightAt(c.x, c.z) - WATER_DROP, c.z);
      bridge.rotation.y = -(c.riverAngle + Math.PI / 2); // span crosses the flow
      this.group.add(bridge);
    }
    this.audit.bridgeCount = crossings.length;
    return this.group;
  }

  getAudit() { return { ...this.audit }; }

  _findCrossings() {
    const rivers = [toWorld(YELLOW_RIVER), toWorld(YANGTZE_RIVER)];
    const found = [];
    for (const road of getRoads()) {
      const rd = toWorld(road.waypoints);
      for (let i = 0; i < rd.length - 1; i++) {
        for (const river of rivers) {
          for (let j = 0; j < river.length - 1; j++) {
            const hit = segIntersect(rd[i], rd[i + 1], river[j], river[j + 1]);
            if (hit && !found.some((f) => Math.hypot(f.x - hit.x, f.z - hit.z) < MERGE_DIST)) {
              found.push(hit);
            }
          }
        }
      }
    }
    return found;
  }
}
