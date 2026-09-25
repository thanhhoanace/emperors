/**
 * Camera controller — locked to steep top-down angle (50-60° from ground).
 * NEVER shows horizon or sky. Map fills entire viewport.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAMERA } from './constants.js';

export class CameraController {
  constructor(renderer, mapCenter) {
    this.camera = new THREE.PerspectiveCamera(
      CAMERA.FOV,
      window.innerWidth / window.innerHeight,
      CAMERA.NEAR,
      CAMERA.FAR
    );

    // Start looking steeply down at map center
    this.camera.position.set(mapCenter.x, CAMERA.INITIAL_HEIGHT, mapCenter.z + 35);

    this.controls = new OrbitControls(this.camera, renderer.domElement);
    this.controls.target.set(mapCenter.x, 0, mapCenter.z);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    // LOCK polar angle: 50-60° from ground = looking steeply down
    // OrbitControls polar angle: 0 = top-down, PI/2 = horizontal
    // We want between ~0.52 rad (30° from top) and ~0.70 rad (40° from top)
    this.controls.minPolarAngle = CAMERA.MIN_POLAR;
    this.controls.maxPolarAngle = CAMERA.MAX_POLAR;

    // Zoom limits — never zoom out enough to see edges
    this.controls.minDistance = CAMERA.MIN_ZOOM;
    this.controls.maxDistance = CAMERA.MAX_ZOOM;

    // Pan settings
    this.controls.panSpeed = 1.2;
    this.controls.zoomSpeed = 0.8;
    this.controls.rotateSpeed = 0.3;
    this.controls.screenSpacePanning = false; // pan in XZ plane

    // WASD keyboard pan
    this._keys = {};
    window.addEventListener('keydown', (e) => { this._keys[e.key.toLowerCase()] = true; });
    window.addEventListener('keyup', (e) => { this._keys[e.key.toLowerCase()] = false; });
    window.addEventListener('resize', () => this._onResize());
  }

  update() {
    // WASD panning in world XZ
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));

    const speed = CAMERA.PAN_SPEED;
    if (this._keys['w']) this.controls.target.add(forward.clone().multiplyScalar(speed));
    if (this._keys['s']) this.controls.target.add(forward.clone().multiplyScalar(-speed));
    if (this._keys['a']) this.controls.target.add(right.clone().multiplyScalar(-speed));
    if (this._keys['d']) this.controls.target.add(right.clone().multiplyScalar(speed));

    this.controls.update();
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  getCamera() { return this.camera; }

  /**
   * Snap to a named view: distance + polar angle around the current target.
   * Used by window.__setView for verification presets.
   */
  applyView(center, distance, polar) {
    this.controls.target.set(center.x, 0, center.z);
    const p = THREE.MathUtils.clamp(polar, CAMERA.MIN_POLAR, CAMERA.MAX_POLAR);
    const d = THREE.MathUtils.clamp(distance, CAMERA.MIN_ZOOM, CAMERA.MAX_ZOOM);
    // Spherical → cartesian (azimuth fixed, camera south of target looking down).
    const y = d * Math.cos(p);
    const horiz = d * Math.sin(p);
    this.camera.position.set(center.x, y, center.z + horiz);
    this.camera.lookAt(center.x, 0, center.z);
    this.controls.update();
  }
}
