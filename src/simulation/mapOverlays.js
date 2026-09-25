/**
 * Strategic map visual overlays — Emperors: Land of Chaos
 *
 * Renders: faction borders, army markers, movement paths, event markers
 * on top of the existing terrain mesh. All visuals parent into named scene groups
 * per visual_specs/README.md.
 *
 * Source: visual_specs/units_actions/*, VISUAL_SOT.md, Phase 2 addendum §7.
 */

import * as THREE from 'three';
import { FACTION_COLORS } from '../design-tokens.js';
import { ArmyStatus, EventSeverity } from './events.js';
import { HEX_SIZE } from '../constants.js';
import { createArmyFormation, createBattleEffect, animateBattleEffect, animateMarch } from './unitRenderer.js';

// ─── Scene Groups ────────────────────────────────────────────────────────────

/**
 * Create and return the overlay groups to be added to the scene.
 * @returns {Object} named groups
 */
export function createOverlayGroups() {
  const groups = {
    borderGroup: new THREE.Group(),
    unitGroup: new THREE.Group(),
    actionGroup: new THREE.Group(),
    eventMarkerGroup: new THREE.Group(),
    labelGroup: new THREE.Group(),
  };

  groups.borderGroup.name = 'borderGroup';
  groups.unitGroup.name = 'unitGroup';
  groups.actionGroup.name = 'actionGroup';
  groups.eventMarkerGroup.name = 'eventMarkerGroup';
  groups.labelGroup.name = 'labelGroup';

  // Render order ensures proper layering
  groups.borderGroup.renderOrder = 2;
  groups.unitGroup.renderOrder = 5;
  groups.actionGroup.renderOrder = 6;
  groups.eventMarkerGroup.renderOrder = 7;
  groups.labelGroup.renderOrder = 8;

  return groups;
}

// ─── Faction Borders ─────────────────────────────────────────────────────────

/**
 * Render faction territory borders as colored line strips on the map.
 * @param {THREE.Group} borderGroup
 * @param {Map<string, string>} territoryMap - hex key "q,r" -> factionId
 * @param {Function} hexToWorld - (q, r) => {x, y, z}
 */
export function renderBorders(borderGroup, territoryMap, hexToWorld) {
  // Clear previous borders
  while (borderGroup.children.length) {
    const child = borderGroup.children[0];
    child.geometry?.dispose();
    child.material?.dispose();
    borderGroup.remove(child);
  }

  // Hex neighbor directions (pointy-top axial)
  const dirs = [
    { q: 1, r: 0 }, { q: -1, r: 0 },
    { q: 0, r: 1 }, { q: 0, r: -1 },
    { q: 1, r: -1 }, { q: -1, r: 1 },
  ];

  // Collect border edges per faction
  const factionEdges = new Map(); // factionId -> [{start, end}]

  for (const [key, factionId] of territoryMap) {
    const [q, r] = key.split(',').map(Number);

    for (const d of dirs) {
      const nq = q + d.q;
      const nr = r + d.r;
      const nKey = `${nq},${nr}`;
      const neighborFaction = territoryMap.get(nKey);

      // Border edge: neighbor is different faction or unowned
      if (neighborFaction !== factionId) {
        if (!factionEdges.has(factionId)) factionEdges.set(factionId, []);

        const center = hexToWorld(q, r);
        const neighborCenter = hexToWorld(nq, nr);
        const midpoint = {
          x: (center.x + neighborCenter.x) / 2,
          y: Math.max(center.y, neighborCenter.y) + 0.15,
          z: (center.z + neighborCenter.z) / 2,
        };

        factionEdges.get(factionId).push(midpoint);
      }
    }
  }

  // Create border lines for each faction
  for (const [factionId, edges] of factionEdges) {
    if (edges.length < 2) continue;

    const color = FACTION_COLORS[factionId]?.mapBorder || '#ffffff';
    const points = edges.map(e => new THREE.Vector3(e.x, e.y, e.z));

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.PointsMaterial({
      color: new THREE.Color(color),
      size: 0.4,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });

    const borderPoints = new THREE.Points(geometry, material);
    borderPoints.name = `border_${factionId}`;
    borderGroup.add(borderPoints);
  }
}

// ─── Army Markers ────────────────────────────────────────────────────────────

const _armyMeshCache = new Map();

/**
 * Create or update army markers on the map.
 * @param {THREE.Group} unitGroup
 * @param {import('./events.js').ArmyState[]} armies
 * @param {Function} hexToWorld - (q, r) => {x, y, z}
 */
export function renderArmies(unitGroup, armies, hexToWorld, elapsedTime = 0) {
  const existingIds = new Set();

  for (const army of armies) {
    if (army.strength <= 0) continue;
    existingIds.add(army.id);

    const worldPos = hexToWorld(army.position.q, army.position.r);
    let marker = unitGroup.getObjectByName(army.id);

    if (!marker) {
      marker = createArmyFormation(army);
      marker.name = army.id;
      unitGroup.add(marker);
    }

    // Smooth position update
    const targetY = worldPos.y + 0.5;
    marker.position.lerp(new THREE.Vector3(worldPos.x, targetY, worldPos.z), 0.1);

    // Animate march if moving
    if (army.status === ArmyStatus.MARCHING && army.target) {
      const targetWorldPos = hexToWorld(army.target.q, army.target.r);
      animateMarch(marker, new THREE.Vector3(targetWorldPos.x, targetY, targetWorldPos.z), elapsedTime);
    }

    // Update formation base color for status
    const formationBase = marker.getObjectByName('formationBase');
    if (formationBase) {
      switch (army.status) {
        case ArmyStatus.FIGHTING:
          formationBase.material.color.set(0xff3333);
          formationBase.material.opacity = 0.4;
          break;
        case ArmyStatus.RETREATING:
          formationBase.material.color.set(0xffaa00);
          formationBase.material.opacity = 0.3;
          break;
        default:
          break;
      }
    }
  }

  // Remove destroyed armies
  const toRemove = [];
  for (const child of unitGroup.children) {
    if (!existingIds.has(child.name)) {
      toRemove.push(child);
    }
  }
  for (const obj of toRemove) {
    disposeObject(obj);
    unitGroup.remove(obj);
  }
}

// ─── Movement Paths ──────────────────────────────────────────────────────────

/**
 * Render active movement paths as dashed lines with arrow direction.
 * @param {THREE.Group} actionGroup
 * @param {import('./events.js').ActiveAction[]} actions - only movement actions
 * @param {Function} hexToWorld
 */
export function renderMovementPaths(actionGroup, actions, hexToWorld) {
  // Clear previous paths
  const toRemove = [];
  for (const child of actionGroup.children) {
    if (child.name.startsWith('path_')) toRemove.push(child);
  }
  for (const obj of toRemove) {
    disposeObject(obj);
    actionGroup.remove(obj);
  }

  for (const action of actions) {
    if (!action.path || action.path.length < 2) continue;

    const factionColor = FACTION_COLORS[action.factionId]?.map || '#ffffff';
    const points = action.path.map(p => {
      const wp = hexToWorld(p.q, p.r);
      return new THREE.Vector3(wp.x, wp.y + 0.5, wp.z);
    });

    // Main path line (dashed)
    const curve = new THREE.CatmullRomCurve3(points);
    const linePoints = curve.getPoints(points.length * 4);
    const geometry = new THREE.BufferGeometry().setFromPoints(linePoints);

    const material = new THREE.LineDashedMaterial({
      color: new THREE.Color(factionColor),
      dashSize: 0.5,
      gapSize: 0.25,
      transparent: true,
      opacity: 0.8,
      linewidth: 2,
    });

    const line = new THREE.Line(geometry, material);
    line.computeLineDistances();
    line.name = `path_${action.id}`;
    actionGroup.add(line);

    // Arrow head at target
    const lastPoint = points[points.length - 1];
    const prevPoint = points[points.length - 2];
    const dir = new THREE.Vector3().subVectors(lastPoint, prevPoint).normalize();

    const arrowGeo = new THREE.ConeGeometry(0.2, 0.5, 6);
    const arrowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(factionColor) });
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    arrow.position.copy(lastPoint);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    arrow.name = `path_arrow_${action.id}`;
    actionGroup.add(arrow);

    // Progress marker (sphere at current position along path)
    const progressT = action.progress || 0;
    const progressPoint = curve.getPoint(progressT);
    const progressGeo = new THREE.SphereGeometry(0.2, 8, 6);
    const progressMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(factionColor),
      transparent: true,
      opacity: 0.9,
    });
    const progressMarker = new THREE.Mesh(progressGeo, progressMat);
    progressMarker.position.copy(progressPoint);
    progressMarker.name = `path_progress_${action.id}`;
    actionGroup.add(progressMarker);
  }
}

// ─── Event Markers ───────────────────────────────────────────────────────────

/**
 * Render event markers (battles, sieges, diplomacy, etc.) on the map.
 * @param {THREE.Group} eventMarkerGroup
 * @param {import('./events.js').SimEvent[]} events - visible/active events
 * @param {Function} hexToWorld
 * @param {number} currentTime - simulation time for expiry check
 */
export function renderEventMarkers(eventMarkerGroup, events, hexToWorld, currentTime) {
  const activeIds = new Set();

  for (const event of events) {
    if (!event.location) continue;
    if (event.expiresAt && event.expiresAt < currentTime) continue;

    activeIds.add(event.id);
    let marker = eventMarkerGroup.getObjectByName(event.id);

    if (!marker) {
      marker = createEventMarker(event);
      marker.name = event.id;
      eventMarkerGroup.add(marker);
    }

    const wp = hexToWorld(event.location.q, event.location.r);
    marker.position.set(wp.x, wp.y + 2.0, wp.z);

    // Pulse animation via scale (will be driven by animation loop)
    marker.userData.eventType = event.type;
    marker.userData.severity = event.severity;
  }

  // Remove expired markers
  const toRemove = [];
  for (const child of eventMarkerGroup.children) {
    if (!activeIds.has(child.name)) toRemove.push(child);
  }
  for (const obj of toRemove) {
    disposeObject(obj);
    eventMarkerGroup.remove(obj);
  }
}

/**
 * Create a visual marker for a simulation event.
 */
function createEventMarker(event) {
  const group = new THREE.Group();

  let color, size;
  switch (event.severity) {
    case EventSeverity.CRITICAL:
      color = 0xff2222;
      size = 0.5;
      break;
    case EventSeverity.HIGH:
      color = 0xff8800;
      size = 0.4;
      break;
    case EventSeverity.MEDIUM:
      color = 0xffcc00;
      size = 0.3;
      break;
    default:
      color = 0xaaaaaa;
      size = 0.25;
  }

  // Main marker (diamond/octahedron shape)
  const geo = new THREE.OctahedronGeometry(size, 0);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.85,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'markerShape';
  group.add(mesh);

  // Pulse ring for high+ severity
  if (event.severity === EventSeverity.CRITICAL || event.severity === EventSeverity.HIGH) {
    const ringGeo = new THREE.RingGeometry(size * 1.2, size * 1.6, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.5;
    ring.name = 'pulseRing';
    group.add(ring);
  }

  return group;
}

// ─── Animation Update (call per frame) ───────────────────────────────────────

/**
 * Animate overlay elements (pulsing markers, marching chevrons).
 * Call this in the render loop.
 * @param {Object} groups - overlay groups from createOverlayGroups()
 * @param {number} time - elapsed time in seconds
 */
export function updateOverlayAnimations(groups, time) {
  // Pulse event markers
  if (groups.eventMarkerGroup) {
    for (const marker of groups.eventMarkerGroup.children) {
      const ring = marker.getObjectByName?.('pulseRing');
      if (ring) {
        const pulse = 0.8 + Math.sin(time * 3) * 0.2;
        ring.scale.set(pulse, pulse, 1);
        ring.material.opacity = 0.2 + Math.sin(time * 2) * 0.2;
      }

      const shape = marker.getObjectByName?.('markerShape');
      if (shape) {
        shape.rotation.y = time * 1.5;
      }
    }
  }

  // Bob army banners slightly
  if (groups.unitGroup) {
    for (const army of groups.unitGroup.children) {
      const banner = army.getObjectByName?.('generalBanner');
      if (banner) {
        banner.rotation.z = Math.sin(time * 2 + army.id) * 0.05;
      }
      // Pulse general glow
      const glow = army.getObjectByName?.('generalGlow');
      if (glow) {
        glow.material.opacity = 0.3 + Math.sin(time * 3) * 0.2;
      }
    }
  }

  // Animate battle effects
  if (groups.eventMarkerGroup) {
    const toRemove = [];
    for (const child of groups.eventMarkerGroup.children) {
      if (child.name === 'battleEffect') {
        const alive = animateBattleEffect(child, 0.016);
        if (!alive) toRemove.push(child);
      }
    }
    for (const obj of toRemove) {
      disposeObject(obj);
      groups.eventMarkerGroup.remove(obj);
    }
  }
}

// ─── Visual Audit ────────────────────────────────────────────────────────────

/**
 * Return audit data for visual verification.
 * Attach to window.__visualAudit for gate validation.
 * @param {Object} groups
 * @returns {Object}
 */
export function getVisualAudit(groups) {
  return {
    borders: {
      factionBorderCount: groups.borderGroup?.children.length || 0,
    },
    armies: {
      armyCount: groups.unitGroup?.children.length || 0,
      visibleArmyCount: groups.unitGroup?.children.filter(c => c.visible).length || 0,
      armyWithBannerCount: groups.unitGroup?.children.filter(c => c.getObjectByName('banner')).length || 0,
    },
    actions: {
      activeMovementCount: groups.actionGroup?.children.filter(c => c.name.startsWith('path_') && !c.name.includes('arrow') && !c.name.includes('progress')).length || 0,
      pathWithArrowHeadCount: groups.actionGroup?.children.filter(c => c.name.includes('arrow')).length || 0,
      pathWithProgressCount: groups.actionGroup?.children.filter(c => c.name.includes('progress')).length || 0,
    },
    events: {
      visibleMarkerCount: groups.eventMarkerGroup?.children.length || 0,
    },
  };
}

// ─── Disposal Utility ────────────────────────────────────────────────────────

function disposeObject(obj) {
  if (obj.geometry) obj.geometry.dispose();
  if (obj.material) {
    if (Array.isArray(obj.material)) {
      obj.material.forEach(m => m.dispose());
    } else {
      obj.material.dispose();
    }
  }
  if (obj.children) {
    for (const child of [...obj.children]) {
      disposeObject(child);
    }
  }
}
