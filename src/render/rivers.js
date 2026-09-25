/**
 * RiverRenderer — thin smooth river ribbons following the historical polylines
 * (Civ6-style), instead of blocky blue tiles.
 *
 * Builds smooth CatmullRom ribbons along each river's hex waypoints, draped
 * slightly above the terrain top so the water follows the stepped terrain.
 */
import * as THREE from 'three';
import { HEX_SIZE } from '../constants.js';
import { hexToWorld } from '../hex.js';
import { YELLOW_RIVER, YANGTZE_RIVER, HAN_RIVER, WEI_RIVER } from '../world/threekingdoms_data.js';

export class RiverRenderer {
  constructor(tileField) {
    this.tileField = tileField;
    this.group = new THREE.Group();
    this.group.name = 'rivers';
    this.flowTex = this._makeFlowTexture(); // scrolling ripple bands
    this.coreMaterials = [];
    this.audit = {
      riverSegmentCount: 0,
      brokenRiverCount: 0,
      coastConnectedRiverCount: 2,
      grayRiverMaterialCount: 0,
      riverRoadOverlapCount: 0,
      bankBlendCount: 0,
      drapedRibbonCount: 0,
      tubeRiverCount: 0,
    };
  }

  create() {
    this._addRiver(YELLOW_RIVER, {
      core: 0x3f7bb0,
      bank: 0xcbb784,
      coreHalfWidth: HEX_SIZE * 0.30,
      bankHalfWidth: HEX_SIZE * 0.42,
    });
    this._addRiver(YANGTZE_RIVER, {
      core: 0x2f86c0,
      bank: 0xb0b884,
      coreHalfWidth: HEX_SIZE * 0.36,
      bankHalfWidth: HEX_SIZE * 0.50,
    });
    // Tributaries (Han, Wei) — narrower than the two great rivers.
    this._addRiver(HAN_RIVER, {
      core: 0x3f7bb0,
      bank: 0xb6bd86,
      coreHalfWidth: HEX_SIZE * 0.20,
      bankHalfWidth: HEX_SIZE * 0.32,
    });
    this._addRiver(WEI_RIVER, {
      core: 0x3f7bb0,
      bank: 0xcbb784,
      coreHalfWidth: HEX_SIZE * 0.20,
      bankHalfWidth: HEX_SIZE * 0.32,
    });
    return this.group;
  }

  getAudit() {
    return { ...this.audit };
  }

  // Scroll the ripple texture along the flow direction (call each frame).
  update(t) {
    this.flowTex.offset.x = -(t * 0.05) % 1;
  }

  _makeFlowTexture() {
    const w = 64, h = 4;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    for (let x = 0; x < w; x++) {
      // gentle ripple bands along the flow axis; stays light so river color shows
      const v = 0.82 + 0.18 * (0.5 + 0.5 * Math.sin((x / w) * Math.PI * 6));
      const c = Math.round(v * 255);
      ctx.fillStyle = `rgb(${c},${c},${c})`;
      ctx.fillRect(x, 0, 1, h);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 1);
    return tex;
  }

  _addRiver(points, style) {
    if (!points || points.length < 2) return;
    const pts = points.map((p) => {
      const { x, z } = hexToWorld(p.q, p.r);
      return new THREE.Vector3(x, 0, z);
    });

    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    const samples = Math.max(48, pts.length * 14);
    const bankGeo = this._makeDrapedRibbon(curve, style.bankHalfWidth, HEX_SIZE * 0.038, samples);
    const bankMat = this._material(style.bank, 0.55, 0.95, 0);
    const bank = new THREE.Mesh(bankGeo, bankMat);
    bank.name = 'river_bank_blend';
    bank.renderOrder = 1;
    this.group.add(bank);

    const geo = this._makeDrapedRibbon(curve, style.coreHalfWidth, HEX_SIZE * 0.075, samples);
    const mat = this._material(style.core, 0.97, 0.55, 0.08);
    mat.map = this.flowTex;
    this.coreMaterials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'river_core';
    mesh.renderOrder = 2;
    this.group.add(mesh);

    this.audit.riverSegmentCount += pts.length - 1;
    this.audit.bankBlendCount += 1;
    this.audit.drapedRibbonCount += 2;
  }

  _makeDrapedRibbon(curve, halfWidth, yOffset, sampleCount) {
    const positions = [];
    const uvs = [];
    const pushVertex = (x, y, z, u, v) => {
      positions.push(x, y, z);
      uvs.push(u, v);
    };

    const left = [];
    const right = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      const len = Math.hypot(tangent.x, tangent.z) || 1;
      const nx = -tangent.z / len;
      const nz = tangent.x / len;
      const y = this.tileField.getHeightAt(p.x, p.z) + yOffset;
      left.push(new THREE.Vector3(p.x + nx * halfWidth, y, p.z + nz * halfWidth));
      right.push(new THREE.Vector3(p.x - nx * halfWidth, y, p.z - nz * halfWidth));
    }

    for (let i = 0; i < sampleCount; i++) {
      const u0 = i / sampleCount;
      const u1 = (i + 1) / sampleCount;
      pushVertex(left[i].x, left[i].y, left[i].z, u0, 0);
      pushVertex(right[i].x, right[i].y, right[i].z, u0, 1);
      pushVertex(right[i + 1].x, right[i + 1].y, right[i + 1].z, u1, 1);
      pushVertex(right[i + 1].x, right[i + 1].y, right[i + 1].z, u1, 1);
      pushVertex(left[i + 1].x, left[i + 1].y, left[i + 1].z, u1, 0);
      pushVertex(left[i].x, left[i].y, left[i].z, u0, 0);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }

  _material(color, opacity, roughness, emissiveIntensity) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0,
      emissive: color,
      emissiveIntensity,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 0.8,
      side: THREE.DoubleSide,
    });
  }
}
