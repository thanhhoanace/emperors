/**
 * Procedural 3D Unit Renderer — Emperors: Land of Chaos
 *
 * Creates visible army formations on the map using Three.js geometry:
 * - Infantry: rows of soldiers (cylinders + heads) in square formation
 * - Cavalry: wedge-shaped mounted units (cones)
 * - Archers: slim figures with bow arcs
 * - General/Leader: larger figure with tall banner and glow
 *
 * Each unit group has faction-colored banners and formation shape
 * that scales with army strength.
 *
 * Source: DESIGN.md §2 (map-centric), Phase 2 addendum §7.
 */

import * as THREE from 'three';
import { FACTION_COLORS } from '../design-tokens.js';
import { HEX_SIZE } from '../constants.js';

// ─── Shared Geometries (reused across all units for performance) ─────────────

const SOLDIER_BODY = new THREE.CylinderGeometry(0.08, 0.1, 0.5, 6);
const SOLDIER_HEAD = new THREE.SphereGeometry(0.07, 6, 4);
const CAVALRY_BODY = new THREE.ConeGeometry(0.12, 0.6, 6);
const CAVALRY_MOUNT = new THREE.BoxGeometry(0.15, 0.2, 0.35);
const ARCHER_BODY = new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6);
const BOW_CURVE = (() => {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, -0.15, 0),
    new THREE.Vector3(0.1, 0, 0),
    new THREE.Vector3(0, 0.15, 0)
  );
  return new THREE.TubeGeometry(curve, 8, 0.015, 4, false);
})();
const GENERAL_BODY = new THREE.CylinderGeometry(0.12, 0.14, 0.7, 8);
const GENERAL_HEAD = new THREE.SphereGeometry(0.1, 8, 6);
const BANNER_POLE = new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4);
const BANNER_FLAG = new THREE.PlaneGeometry(0.45, 0.3);
const FORMATION_BASE = new THREE.CircleGeometry(0.9, 16);

// ─── Unit Type Constants ─────────────────────────────────────────────────────

export const UnitType = {
  INFANTRY: 'infantry',
  CAVALRY: 'cavalry',
  ARCHER: 'archer',
  MIXED: 'mixed',
};

/**
 * Determine unit composition from army strength and faction personality.
 * @param {Object} army
 * @returns {{ infantry: number, cavalry: number, archers: number, hasGeneral: boolean }}
 */
export function getUnitComposition(army) {
  const total = Math.max(1, Math.min(24, Math.ceil(army.strength / 5000)));
  const factionId = army.factionId;

  // Faction-flavored composition
  let infRatio = 0.5, cavRatio = 0.3, archRatio = 0.2;
  switch (factionId) {
    case 'qin':  infRatio = 0.6; cavRatio = 0.1; archRatio = 0.3; break; // Legalist heavy infantry + crossbow
    case 'tang': infRatio = 0.3; cavRatio = 0.5; archRatio = 0.2; break; // Tang cavalry dominance
    case 'ming': infRatio = 0.4; cavRatio = 0.2; archRatio = 0.4; break; // Guerrilla archers
    case 'han':  infRatio = 0.5; cavRatio = 0.3; archRatio = 0.2; break; // Balanced imperial
    case 'wei':  infRatio = 0.4; cavRatio = 0.4; archRatio = 0.2; break; // Cao Cao cavalry
    case 'shu':  infRatio = 0.5; cavRatio = 0.2; archRatio = 0.3; break; // Guan Yu infantry
    case 'wu':   infRatio = 0.4; cavRatio = 0.1; archRatio = 0.5; break; // Naval/archer focus
  }

  return {
    infantry: Math.max(1, Math.round(total * infRatio)),
    cavalry: Math.max(0, Math.round(total * cavRatio)),
    archers: Math.max(0, Math.round(total * archRatio)),
    hasGeneral: true,
  };
}

// ─── Formation Layout ────────────────────────────────────────────────────────

/**
 * Generate positions for a rectangular formation.
 * @param {number} count
 * @param {number} spacing
 * @returns {{x: number, z: number}[]}
 */
function rectangleFormation(count, spacing = 0.25) {
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const positions = [];
  const offsetX = (cols - 1) * spacing * 0.5;
  const offsetZ = (rows - 1) * spacing * 0.5;

  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    positions.push({
      x: col * spacing - offsetX,
      z: row * spacing - offsetZ,
    });
  }
  return positions;
}

/**
 * Generate positions for a wedge/V formation (cavalry).
 * @param {number} count
 * @param {number} spacing
 * @returns {{x: number, z: number}[]}
 */
function wedgeFormation(count, spacing = 0.28) {
  const positions = [{ x: 0, z: -spacing }]; // leader at front
  let row = 1;
  let placed = 1;
  while (placed < count) {
    const rowCount = Math.min(row + 1, count - placed);
    for (let i = 0; i < rowCount; i++) {
      const x = (i - (rowCount - 1) / 2) * spacing;
      positions.push({ x, z: row * spacing * 0.8 });
      placed++;
    }
    row++;
  }
  return positions;
}

/**
 * Generate positions for a loose skirmish line (archers).
 * @param {number} count
 * @param {number} spacing
 * @returns {{x: number, z: number}[]}
 */
function skirmishFormation(count, spacing = 0.3) {
  const positions = [];
  const cols = Math.min(count, 6);
  const rows = Math.ceil(count / cols);
  const offsetX = (cols - 1) * spacing * 0.5;

  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    // Stagger every other row
    const stagger = row % 2 === 1 ? spacing * 0.5 : 0;
    positions.push({
      x: col * spacing - offsetX + stagger,
      z: row * spacing * 0.7 + 0.4,
    });
  }
  return positions;
}

// ─── Unit Mesh Creators ──────────────────────────────────────────────────────

/**
 * Create a single infantry soldier mesh.
 * @param {THREE.Color} color
 * @returns {THREE.Group}
 */
function createSoldier(color) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(SOLDIER_BODY, new THREE.MeshLambertMaterial({ color }));
  body.position.y = 0.25;
  group.add(body);

  const head = new THREE.Mesh(SOLDIER_HEAD, new THREE.MeshLambertMaterial({ color: 0xd4a574 }));
  head.position.y = 0.55;
  group.add(head);

  // Spear (thin cylinder)
  const spearGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.8, 3);
  const spear = new THREE.Mesh(spearGeo, new THREE.MeshBasicMaterial({ color: 0x5c4033 }));
  spear.position.set(0.1, 0.5, 0);
  group.add(spear);

  return group;
}

/**
 * Create a cavalry unit mesh.
 * @param {THREE.Color} color
 * @returns {THREE.Group}
 */
function createCavalry(color) {
  const group = new THREE.Group();

  // Horse body
  const horse = new THREE.Mesh(CAVALRY_MOUNT, new THREE.MeshLambertMaterial({ color: 0x4a3728 }));
  horse.position.y = 0.15;
  group.add(horse);

  // Rider
  const rider = new THREE.Mesh(CAVALRY_BODY, new THREE.MeshLambertMaterial({ color }));
  rider.position.y = 0.45;
  rider.rotation.x = Math.PI; // point up
  group.add(rider);

  // Lance
  const lanceGeo = new THREE.CylinderGeometry(0.01, 0.015, 0.9, 3);
  const lance = new THREE.Mesh(lanceGeo, new THREE.MeshBasicMaterial({ color: 0x5c4033 }));
  lance.position.set(0.08, 0.5, -0.1);
  lance.rotation.x = -0.3;
  group.add(lance);

  return group;
}

/**
 * Create an archer unit mesh.
 * @param {THREE.Color} color
 * @returns {THREE.Group}
 */
function createArcher(color) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(ARCHER_BODY, new THREE.MeshLambertMaterial({ color }));
  body.position.y = 0.28;
  group.add(body);

  const head = new THREE.Mesh(SOLDIER_HEAD, new THREE.MeshLambertMaterial({ color: 0xd4a574 }));
  head.position.y = 0.6;
  group.add(head);

  // Bow
  const bow = new THREE.Mesh(BOW_CURVE, new THREE.MeshBasicMaterial({ color: 0x8b4513 }));
  bow.position.set(0.15, 0.35, 0);
  group.add(bow);

  return group;
}

/**
 * Create a general/leader unit mesh (larger, with tall banner).
 * @param {THREE.Color} factionColor
 * @returns {THREE.Group}
 */
function createGeneral(factionColor) {
  const group = new THREE.Group();

  // Body (larger than regular soldiers)
  const body = new THREE.Mesh(GENERAL_BODY, new THREE.MeshLambertMaterial({ color: factionColor }));
  body.position.y = 0.35;
  group.add(body);

  // Head
  const head = new THREE.Mesh(GENERAL_HEAD, new THREE.MeshLambertMaterial({ color: 0xd4a574 }));
  head.position.y = 0.75;
  group.add(head);

  // Helmet/crown
  const helmetGeo = new THREE.ConeGeometry(0.08, 0.12, 6);
  const helmet = new THREE.Mesh(helmetGeo, new THREE.MeshLambertMaterial({ color: 0xffd700 }));
  helmet.position.y = 0.88;
  group.add(helmet);

  // Tall banner pole
  const pole = new THREE.Mesh(BANNER_POLE, new THREE.MeshBasicMaterial({ color: 0x3d2b1f }));
  pole.position.set(-0.15, 0.7, 0);
  group.add(pole);

  // Banner flag
  const flag = new THREE.Mesh(BANNER_FLAG, new THREE.MeshLambertMaterial({
    color: factionColor,
    side: THREE.DoubleSide,
  }));
  flag.position.set(-0.15, 1.25, 0.15);
  flag.name = 'generalBanner';
  group.add(flag);

  // Glow ring around general
  const glowGeo = new THREE.RingGeometry(0.2, 0.28, 16);
  const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({
    color: factionColor,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
  }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.02;
  glow.name = 'generalGlow';
  group.add(glow);

  return group;
}

// ─── Army Formation Builder ──────────────────────────────────────────────────

/**
 * Create a full army formation group with soldiers, cavalry, archers, and general.
 * @param {Object} army - army state object
 * @returns {THREE.Group}
 */
export function createArmyFormation(army) {
  const group = new THREE.Group();
  const factionColorHex = FACTION_COLORS[army.factionId]?.map || '#ffffff';
  const factionColor = new THREE.Color(factionColorHex);
  const comp = getUnitComposition(army);

  // Formation base (shadow/selection area)
  const baseMat = new THREE.MeshBasicMaterial({
    color: factionColor,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
  });
  const base = new THREE.Mesh(FORMATION_BASE, baseMat);
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.01;
  base.name = 'formationBase';
  group.add(base);

  // Infantry block (center-back)
  const infPositions = rectangleFormation(comp.infantry);
  for (const pos of infPositions) {
    const soldier = createSoldier(factionColor);
    soldier.position.set(pos.x, 0, pos.z + 0.2);
    soldier.scale.setScalar(0.7);
    group.add(soldier);
  }

  // Cavalry wedge (front)
  if (comp.cavalry > 0) {
    const cavPositions = wedgeFormation(comp.cavalry);
    for (const pos of cavPositions) {
      const cav = createCavalry(factionColor);
      cav.position.set(pos.x - 0.6, 0, pos.z - 0.3);
      cav.scale.setScalar(0.7);
      group.add(cav);
    }
  }

  // Archers (back row, skirmish)
  if (comp.archers > 0) {
    const archPositions = skirmishFormation(comp.archers);
    for (const pos of archPositions) {
      const archer = createArcher(factionColor);
      archer.position.set(pos.x + 0.6, 0, pos.z + 0.5);
      archer.scale.setScalar(0.65);
      group.add(archer);
    }
  }

  // General (front-center)
  if (comp.hasGeneral) {
    const general = createGeneral(factionColor);
    general.position.set(0, 0, -0.5);
    general.scale.setScalar(0.8);
    general.name = 'general';
    group.add(general);
  }

  // Scale entire formation based on strength
  const formationScale = Math.max(0.6, Math.min(1.5, army.strength / 30000));
  group.scale.setScalar(formationScale * HEX_SIZE * 0.4);

  return group;
}

// ─── Battle Visual ───────────────────────────────────────────────────────────

/**
 * Create battle effect (clash particles between two armies).
 * @param {THREE.Vector3} position
 * @returns {THREE.Group}
 */
export function createBattleEffect(position) {
  const group = new THREE.Group();
  group.position.copy(position);

  // Impact sparks (small spheres flying outward)
  const sparkCount = 12;
  for (let i = 0; i < sparkCount; i++) {
    const angle = (i / sparkCount) * Math.PI * 2;
    const sparkGeo = new THREE.SphereGeometry(0.05, 4, 3);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(0.08, 1, 0.6), // orange-yellow
      transparent: true,
      opacity: 0.8,
    });
    const spark = new THREE.Mesh(sparkGeo, sparkMat);
    spark.position.set(Math.cos(angle) * 0.3, 0.3, Math.sin(angle) * 0.3);
    spark.userData.velocity = new THREE.Vector3(
      Math.cos(angle) * 0.02,
      0.01 + Math.random() * 0.02,
      Math.sin(angle) * 0.02
    );
    spark.userData.life = 1.0;
    group.add(spark);
  }

  // Clash symbol (crossed swords — two thin boxes)
  const swordGeo = new THREE.BoxGeometry(0.04, 0.6, 0.02);
  const swordMat = new THREE.MeshBasicMaterial({ color: 0xcccccc });
  const sword1 = new THREE.Mesh(swordGeo, swordMat);
  sword1.position.y = 1.0;
  sword1.rotation.z = 0.4;
  group.add(sword1);
  const sword2 = new THREE.Mesh(swordGeo, swordMat.clone());
  sword2.position.y = 1.0;
  sword2.rotation.z = -0.4;
  group.add(sword2);

  group.name = 'battleEffect';
  group.userData.createdAt = Date.now();
  group.userData.duration = 3000; // 3 seconds

  return group;
}

/**
 * Animate battle effects (sparks, fading).
 * @param {THREE.Group} battleGroup
 * @param {number} deltaTime - seconds
 * @returns {boolean} true if still alive
 */
export function animateBattleEffect(battleGroup, deltaTime) {
  const age = Date.now() - battleGroup.userData.createdAt;
  if (age > battleGroup.userData.duration) return false;

  const progress = age / battleGroup.userData.duration;

  for (const child of battleGroup.children) {
    if (child.userData.velocity) {
      child.position.add(child.userData.velocity);
      child.userData.life -= deltaTime * 0.5;
      child.material.opacity = Math.max(0, child.userData.life * (1 - progress));
      child.scale.setScalar(1 - progress * 0.5);
    }
  }

  // Swords pulse
  const pulse = 1 + Math.sin(age * 0.01) * 0.2;
  battleGroup.scale.setScalar(pulse * (1 - progress * 0.3));

  return true;
}

// ─── March Animation Helper ─────────────────────────────────────────────────

/**
 * Animate army formation during march (slight bobbing + facing direction).
 * @param {THREE.Group} formationGroup
 * @param {THREE.Vector3} targetPos
 * @param {number} time - elapsed time
 */
export function animateMarch(formationGroup, targetPos, time) {
  // Face towards target
  if (targetPos) {
    const dir = new THREE.Vector3().subVectors(targetPos, formationGroup.position);
    if (dir.lengthSq() > 0.01) {
      const angle = Math.atan2(dir.x, dir.z);
      formationGroup.rotation.y = angle;
    }
  }

  // Bobbing animation for marching
  const bob = Math.sin(time * 4) * 0.03;
  formationGroup.position.y += bob;
}
