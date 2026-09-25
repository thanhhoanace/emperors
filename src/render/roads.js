/**
 * RoadRenderer — thin earthen road ribbons between capitals, draped on terrain.
 * Reuses the river ribbon approach (no hex-road tiles). See ROADS in
 * threekingdoms_data.js (6 strategic routes via passes).
 */
import * as THREE from 'three';
import { HEX_SIZE } from '../constants.js';
import { hexToWorld } from '../hex.js';
import { getRoads } from '../world/threekingdoms_data.js';

export class RoadRenderer {
  constructor(tileField) {
    this.tileField = tileField;
    this.group = new THREE.Group();
    this.group.name = 'roads';
    this.audit = { roadCount: 0, roadSegmentCount: 0 };
    this._ray = new THREE.Raycaster();
    this._down = new THREE.Vector3(0, -1, 0);
  }

  // Ground height at (x,z). Uses the O(1) per-hex height lookup (NOT a mesh
  // raycast): the road network is now an MST of ~72 routes, and raycasting a
  // 21k-tri terrain mesh per ribbon vertex × that many roads blocked the main
  // thread for >60s at load. getHeightAt also returns the flattened settlement
  // pad heights, so roads meet towns at the right level.
  _groundY(x, z) {
    return this.tileField.getHeightAt(x, z);
  }

  create() {
    for (const road of getRoads()) {
      this._addRoad(road.waypoints);
    }
    return this.group;
  }

  getAudit() { return { ...this.audit }; }

  _addRoad(points) {
    if (!points || points.length < 2) return;
    const pts = points.map((p) => {
      const { x, z } = hexToWorld(p.q, p.r);
      return new THREE.Vector3(x, 0, z);
    });
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    const samples = Math.max(80, pts.length * 28); // dense so it follows undulation

    // Soft lighter shoulder under the road, then the road surface on top.
    const bankGeo = this._makeDrapedRibbon(curve, HEX_SIZE * 0.46, HEX_SIZE * 0.05, samples);
    const bank = new THREE.Mesh(bankGeo, this._material(0x8a7a58, 0.6));
    bank.name = 'road_bank';
    bank.renderOrder = 1;
    this.group.add(bank);

    const coreGeo = this._makeDrapedRibbon(curve, HEX_SIZE * 0.32, HEX_SIZE * 0.07, samples);
    const core = new THREE.Mesh(coreGeo, this._material(0xc8b48a, 1));
    core.name = 'road_core';
    core.renderOrder = 2;
    this.group.add(core);

    this.audit.roadCount += 1;
    this.audit.roadSegmentCount += pts.length - 1;
  }

  _material(color, opacity) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.95,
      metalness: 0,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 1,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
    });
  }

  // Identical ribbon builder to rivers.js: a flat strip draped over the terrain.
  _makeDrapedRibbon(curve, halfWidth, yOffset, sampleCount) {
    const positions = [];
    const uvs = [];
    const left = [];
    const right = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      const len = Math.hypot(tangent.x, tangent.z) || 1;
      const nx = -tangent.z / len;
      const nz = tangent.x / len;
      // Raycast each edge so the ribbon hugs (and gently banks with) the surface.
      const lx = p.x + nx * halfWidth, lz = p.z + nz * halfWidth;
      const rx = p.x - nx * halfWidth, rz = p.z - nz * halfWidth;
      left.push(new THREE.Vector3(lx, this._groundY(lx, lz) + yOffset, lz));
      right.push(new THREE.Vector3(rx, this._groundY(rx, rz) + yOffset, rz));
    }
    const push = (v, u, w) => { positions.push(v.x, v.y, v.z); uvs.push(u, w); };
    for (let i = 0; i < sampleCount; i++) {
      const u0 = i / sampleCount;
      const u1 = (i + 1) / sampleCount;
      push(left[i], u0, 0); push(right[i], u0, 1); push(right[i + 1], u1, 1);
      push(right[i + 1], u1, 1); push(left[i + 1], u1, 0); push(left[i], u0, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }
}
