/**
 * Army management, movement, and conflict resolution — Emperors: Land of Chaos
 *
 * Handles: army creation, march pathfinding, conflict detection, battle resolution,
 * siege mechanics, retreat, and supply drain.
 *
 * Source: SIMULATION_SOT.md §5-6, Phase 2 addendum §6, visual_specs/units_actions/armies.md.
 */

import { ArmyStatus, ActionStatus, EventType, EventSeverity, createEvent } from './events.js';
import { getFaction } from './factions.js';

// ─── Army Factory ────────────────────────────────────────────────────────────

let _armySeq = 0;

/**
 * @typedef {Object} ArmyConfig
 * @property {string} factionId
 * @property {string} name
 * @property {number} strength
 * @property {{q: number, r: number}} position
 * @property {number} [morale=80]
 * @property {number} [supply=100]
 */

/**
 * Create a new army instance.
 * @param {ArmyConfig} config
 * @returns {import('./events.js').ArmyState}
 */
export function createArmy(config) {
  return {
    id: `army_${config.factionId}_${(++_armySeq).toString(36)}`,
    factionId: config.factionId,
    name: config.name,
    strength: config.strength,
    morale: config.morale ?? 80,
    supply: config.supply ?? 100,
    position: { ...config.position },
    target: null,
    status: ArmyStatus.IDLE,
    activeActionId: null,
    // Internal movement state
    _path: [],
    _pathIndex: 0,
    _marchSpeed: 1, // hexes per tick
  };
}

// ─── Movement ────────────────────────────────────────────────────────────────

/**
 * Terrain movement costs per biome type.
 * Used for pathfinding and march-time estimation.
 */
export const TERRAIN_COST = {
  grassland: 1.0,
  plains: 1.0,
  forest: 1.5,
  hills: 2.0,
  mountain: Infinity, // impassable
  river_crossing: 1.8,
  road: 0.6,
  desert: 2.0,
  swamp: 2.5,
  coast: 1.2,
};

/**
 * Simple A* pathfinding on hex grid.
 * @param {{q: number, r: number}} start
 * @param {{q: number, r: number}} end
 * @param {Function} getCost - (q, r) => number (movement cost or Infinity for blocked)
 * @param {number} [maxSteps=200]
 * @returns {{q: number, r: number}[]} path including start and end
 */
export function findPath(start, end, getCost, maxSteps = 200) {
  const key = (q, r) => `${q},${r}`;
  const startKey = key(start.q, start.r);
  const endKey = key(end.q, end.r);

  if (startKey === endKey) return [start];

  // Hex neighbors (pointy-top axial)
  const dirs = [
    { q: 1, r: 0 }, { q: -1, r: 0 },
    { q: 0, r: 1 }, { q: 0, r: -1 },
    { q: 1, r: -1 }, { q: -1, r: 1 },
  ];

  const open = new Map(); // key -> {q, r, g, f, parent}
  const closed = new Set();

  const heuristic = (a, b) => {
    // Hex distance
    const dq = b.q - a.q;
    const dr = b.r - a.r;
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
  };

  const startNode = { q: start.q, r: start.r, g: 0, f: heuristic(start, end), parent: null };
  open.set(startKey, startNode);

  let steps = 0;
  while (open.size > 0 && steps < maxSteps) {
    steps++;

    // Find lowest f in open
    let best = null;
    for (const node of open.values()) {
      if (!best || node.f < best.f) best = node;
    }

    const bestKey = key(best.q, best.r);
    if (bestKey === endKey) {
      // Reconstruct path
      const path = [];
      let cur = best;
      while (cur) {
        path.unshift({ q: cur.q, r: cur.r });
        cur = cur.parent;
      }
      return path;
    }

    open.delete(bestKey);
    closed.add(bestKey);

    for (const d of dirs) {
      const nq = best.q + d.q;
      const nr = best.r + d.r;
      const nk = key(nq, nr);

      if (closed.has(nk)) continue;

      const cost = getCost(nq, nr);
      if (cost === Infinity) {
        closed.add(nk);
        continue;
      }

      const g = best.g + cost;
      const existing = open.get(nk);

      if (!existing || g < existing.g) {
        const node = {
          q: nq,
          r: nr,
          g,
          f: g + heuristic({ q: nq, r: nr }, end),
          parent: best,
        };
        open.set(nk, node);
      }
    }
  }

  // No path found — return direct line as fallback
  return [start, end];
}

/**
 * Start marching an army to a target hex.
 * @param {import('./events.js').ArmyState} army
 * @param {{q: number, r: number}} target
 * @param {{q: number, r: number}[]} path - precomputed or will be generated
 */
export function startMarch(army, target, path) {
  army.target = { ...target };
  army.status = ArmyStatus.MARCHING;
  army._path = path || [army.position, target];
  army._pathIndex = 0;
}

/**
 * Advance army along its path by one tick.
 * @param {import('./events.js').ArmyState} army
 * @param {number} supplyDrainPerTick - supply lost per movement tick
 * @returns {{arrived: boolean, newPosition: {q: number, r: number}}}
 */
export function advanceMarch(army, supplyDrainPerTick = 2) {
  if (army.status !== ArmyStatus.MARCHING || !army._path.length) {
    return { arrived: true, newPosition: army.position };
  }

  army._pathIndex = Math.min(army._pathIndex + army._marchSpeed, army._path.length - 1);
  army.position = { ...army._path[army._pathIndex] };
  army.supply = Math.max(0, army.supply - supplyDrainPerTick);

  // Morale drops when supply is critical
  if (army.supply < 20) {
    army.morale = Math.max(0, army.morale - 3);
    army.status = ArmyStatus.SUPPLY_ISSUE;
  }

  const arrived = army._pathIndex >= army._path.length - 1;
  if (arrived) {
    army.status = ArmyStatus.IDLE;
    army.target = null;
    army._path = [];
    army._pathIndex = 0;
  }

  return { arrived, newPosition: army.position };
}

// ─── Conflict Detection ──────────────────────────────────────────────────────

/**
 * Detect conflicts: armies from different factions on the same hex.
 * @param {import('./events.js').ArmyState[]} armies
 * @returns {Array<{attacker: ArmyState, defender: ArmyState, location: {q: number, r: number}}>}
 */
export function detectConflicts(armies) {
  const byPosition = new Map();

  for (const army of armies) {
    if (!army.strength || army.status === ArmyStatus.RETREATING) continue;
    const key = `${army.position.q},${army.position.r}`;
    if (!byPosition.has(key)) byPosition.set(key, []);
    byPosition.get(key).push(army);
  }

  const conflicts = [];
  for (const [, group] of byPosition) {
    if (group.length < 2) continue;

    // Group by faction
    const factions = new Map();
    for (const army of group) {
      if (!factions.has(army.factionId)) factions.set(army.factionId, []);
      factions.get(army.factionId).push(army);
    }

    if (factions.size < 2) continue;

    // Create pairwise conflicts (strongest of each faction)
    const factionArmies = [...factions.values()].map(arr =>
      arr.reduce((a, b) => a.strength > b.strength ? a : b)
    );

    for (let i = 0; i < factionArmies.length - 1; i++) {
      for (let j = i + 1; j < factionArmies.length; j++) {
        conflicts.push({
          attacker: factionArmies[i],
          defender: factionArmies[j],
          location: { ...factionArmies[i].position },
        });
      }
    }
  }

  return conflicts;
}

// ─── Battle Resolution ───────────────────────────────────────────────────────

/**
 * @typedef {Object} BattleResult
 * @property {string} winnerId - army ID of winner
 * @property {string} loserId - army ID of loser
 * @property {number} winnerLosses
 * @property {number} loserLosses
 * @property {boolean} loserRouted - did loser flee
 * @property {string} narrative - brief text for event feed
 */

/**
 * Resolve a battle between two armies.
 * Uses strength, morale, supply, terrain, and personality modifiers.
 *
 * @param {import('./events.js').ArmyState} attacker
 * @param {import('./events.js').ArmyState} defender
 * @param {Object} [options]
 * @param {number} [options.terrainBonus=0] - defender terrain advantage (0-0.3)
 * @param {number} [options.randomSeed] - for deterministic replay
 * @returns {BattleResult}
 */
export function resolveBattle(attacker, defender, options = {}) {
  const terrainBonus = options.terrainBonus ?? 0;

  // Combat power = strength * morale_factor * supply_factor
  const power = (army) => {
    const moraleFactor = 0.5 + (army.morale / 200); // 0.5 to 1.0
    const supplyFactor = 0.6 + (army.supply / 250); // 0.6 to 1.0
    return army.strength * moraleFactor * supplyFactor;
  };

  const atkPower = power(attacker);
  const defPower = power(defender) * (1 + terrainBonus);

  // Add controlled randomness (±15%)
  const rand = options.randomSeed !== undefined
    ? seededRandom(options.randomSeed)
    : Math.random;
  const atkRoll = atkPower * (0.85 + rand() * 0.30);
  const defRoll = defPower * (0.85 + rand() * 0.30);

  const attackerWins = atkRoll > defRoll;
  const ratio = attackerWins ? defRoll / atkRoll : atkRoll / defRoll;

  // Losses proportional to power ratio
  const winnerLossRate = 0.05 + ratio * 0.15; // 5-20% of winner's troops
  const loserLossRate = 0.20 + (1 - ratio) * 0.30; // 20-50% of loser's troops

  const winner = attackerWins ? attacker : defender;
  const loser = attackerWins ? defender : attacker;

  const winnerLosses = Math.floor(winner.strength * winnerLossRate);
  const loserLosses = Math.floor(loser.strength * loserLossRate);

  // Apply losses
  winner.strength = Math.max(100, winner.strength - winnerLosses);
  loser.strength = Math.max(0, loser.strength - loserLosses);
  winner.morale = Math.max(0, winner.morale - 5);
  loser.morale = Math.max(0, loser.morale - 20);

  // Rout check: loser flees if morale < 20 or strength < 500
  const loserRouted = loser.morale < 20 || loser.strength < 500;

  if (loserRouted) {
    loser.status = ArmyStatus.RETREATING;
  }

  winner.status = ArmyStatus.IDLE;

  const winFaction = getFaction(winner.factionId);
  const loseFaction = getFaction(loser.factionId);

  return {
    winnerId: winner.id,
    loserId: loser.id,
    winnerLosses,
    loserLosses,
    loserRouted,
    narrative: `${winFaction?.name || winner.factionId} thắng ${loseFaction?.name || loser.factionId} tại trận (${winnerLosses} vs ${loserLosses} thương vong)`,
  };
}

// ─── Siege Mechanics ─────────────────────────────────────────────────────────

/**
 * @typedef {Object} SiegeState
 * @property {string} armyId - besieging army
 * @property {string} targetCity - commandery ID
 * @property {string} defenderFactionId
 * @property {number} startDay
 * @property {number} progress - 0-100
 * @property {number} defenderMorale - city garrison morale
 */

/**
 * Advance a siege by one tick.
 * Siege progress depends on army strength vs city fortification.
 * @param {SiegeState} siege
 * @param {import('./events.js').ArmyState} army
 * @param {number} [fortification=50] - city defense strength
 * @returns {{resolved: boolean, captured: boolean}}
 */
export function advanceSiege(siege, army, fortification = 50) {
  const siegePower = army.strength / 1000;
  const defenseResist = fortification / 100;

  const progressGain = Math.max(1, siegePower * (1 - defenseResist) * 2);
  siege.progress = Math.min(100, siege.progress + progressGain);
  siege.defenderMorale = Math.max(0, siege.defenderMorale - 1.5);

  // Army supply drain during siege
  army.supply = Math.max(0, army.supply - 3);
  if (army.supply < 10) {
    army.morale = Math.max(0, army.morale - 5);
  }

  // Resolution conditions
  const captured = siege.progress >= 100 || siege.defenderMorale <= 0;
  const siegeFailed = army.strength < 500 || army.morale < 10;

  return {
    resolved: captured || siegeFailed,
    captured: captured && !siegeFailed,
  };
}

// ─── Retreat Logic ───────────────────────────────────────────────────────────

/**
 * Calculate retreat destination for a routed army.
 * Retreats toward nearest friendly territory.
 * @param {import('./events.js').ArmyState} army
 * @param {string[]} friendlyHexKeys - "q,r" strings of friendly territory
 * @returns {{q: number, r: number}} retreat target
 */
export function calculateRetreat(army, friendlyHexKeys) {
  if (!friendlyHexKeys.length) {
    // No friendly territory — retreat 3 hexes away from current position
    return { q: army.position.q - 3, r: army.position.r };
  }

  // Find closest friendly hex
  let closest = null;
  let minDist = Infinity;

  for (const key of friendlyHexKeys) {
    const [q, r] = key.split(',').map(Number);
    const dist = hexDistance(army.position, { q, r });
    if (dist > 0 && dist < minDist) {
      minDist = dist;
      closest = { q, r };
    }
  }

  return closest || { q: army.position.q - 2, r: army.position.r - 1 };
}

// ─── Utility ─────────────────────────────────────────────────────────────────

/**
 * Hex distance between two axial coordinates.
 */
export function hexDistance(a, b) {
  const dq = b.q - a.q;
  const dr = b.r - a.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/**
 * Simple seeded random (mulberry32).
 * @param {number} seed
 * @returns {Function} () => number [0, 1)
 */
function seededRandom(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
