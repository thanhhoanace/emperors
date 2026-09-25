/**
 * Simulation Engine — Emperors: Land of Chaos
 *
 * Orchestrates the event-driven simulation loop:
 * - Manages world state (WorldSnapshot)
 * - Runs agent decision cycles based on personality
 * - Processes action lifecycle (propose → validate → execute → resolve)
 * - Emits events to the bus for HUD/renderer consumption
 *
 * Source: SIMULATION_SOT.md §2-5, Phase 2 addendum §4-6.
 */

import { FACTIONS, getFaction } from './factions.js';
import { COMMANDERIES, TK_MAP } from '../world/threekingdoms_data.js';
import {
  SimEventBus,
  EventType,
  EventSeverity,
  ActionStatus,
  ArmyStatus,
  createEvent,
  createActionProposal,
} from './events.js';
import { STRATEGY_TEMPLATES, shouldTrigger, renderSpeech } from './personality.js';
import {
  createArmy,
  findPath,
  startMarch,
  advanceMarch,
  detectConflicts,
  resolveBattle,
  hexDistance,
} from './armies.js';

// ─── Simulation Engine ───────────────────────────────────────────────────────

export class SimulationEngine {
  /**
   * @param {Object} [options]
   * @param {number} [options.tickIntervalMs=2000] - real-time ms between ticks
   * @param {number} [options.startYear=200]
   * @param {number} [options.daysPerTick=5]
   * @param {Function} [options.getCost] - terrain cost function for pathfinding
   */
  constructor(options = {}) {
    this.tickInterval = options.tickIntervalMs ?? 2000;
    this.daysPerTick = options.daysPerTick ?? 5;
    this.getCost = options.getCost ?? (() => 1);

    this.eventBus = new SimEventBus();
    this._running = false;
    this._speed = 1;
    this._tickTimer = null;
    this._tick = 0;

    // World state
    this._day = 0;
    this._startYear = options.startYear ?? 200;

    /** @type {import('./events.js').FactionState[]} */
    this._factions = [];

    /** @type {import('./events.js').ArmyState[]} */
    this._armies = [];

    /** @type {import('./events.js').ActiveAction[]} */
    this._activeActions = [];

    /** @type {Map<string, string>} hex "q,r" -> factionId */
    this._territoryMap = new Map();

    this._buildCommanderyLookup();
    this._initFactions();
  }

  // ─── Initialization ────────────────────────────────────────────────────

  _initFactions() {
    this._factions = FACTIONS.map(f => ({
      id: f.id,
      stats: { ...f.stats },
      territory: [...f.startingTerritory],
      capital: f.capital,
      allies: [],
      enemies: [],
      alive: true,
    }));

    // Create initial armies for each faction
    for (const f of FACTIONS) {
      const army = createArmy({
        factionId: f.id,
        name: `${f.name} chủ lực`,
        strength: Math.floor(f.stats.binhLuc * 0.6),
        position: this._capitalToHex(f.capital),
        morale: 80,
        supply: 90,
      });
      this._armies.push(army);

      // Secondary army for larger factions
      if (f.stats.binhLuc > 35000) {
        const secondary = createArmy({
          factionId: f.id,
          name: `${f.name} tiên phong`,
          strength: Math.floor(f.stats.binhLuc * 0.3),
          position: this._capitalToHex(f.startingTerritory[1] || f.capital),
          morale: 75,
          supply: 85,
        });
        this._armies.push(secondary);
      }
    }

    // Initialize territory map — assign hex radius around each commandery
    this._initTerritoryMap();
  }

  /**
   * Build commandery coordinate lookup eagerly at init.
   * Includes fallback coords for commanderies in factions but not yet in COMMANDERIES data.
   */
  _buildCommanderyLookup() {
    this._commanderyLookup = new Map();
    for (const c of COMMANDERIES) {
      if (c.hex) this._commanderyLookup.set(c.id, c.hex);
    }
    // Fallback coords for commanderies referenced by factions but missing from data.
    // These are manually estimated from nearby known commanderies.
    const fallbacks = {
      jingzhaoyin: { q: 53, r: 41 },  // near Chang'an
      hongnong:    { q: 61, r: 38 },  // between Chang'an and Luoyang
      longxi:      { q: 32, r: 37 },  // west Liang
      jiujiang:    { q: 93, r: 62 },  // south Yangzhou
      danyang:     { q: 102, r: 60 }, // east Yangzhou (near Jianye)
      henan:       { q: 80, r: 40 },  // central plains
      puyang:      { q: 92, r: 32 },  // east Yanzhou
      jiyin:       { q: 88, r: 35 },  // Yanzhou
      shanyang:    { q: 95, r: 38 },  // east Yanzhou
      dongping:    { q: 92, r: 28 },  // north Yanzhou
      taishan:     { q: 100, r: 30 }, // Qingzhou border
      langya:      { q: 108, r: 38 }, // Xuzhou
      xinye:       { q: 70, r: 58 },  // north Jingzhou
      huiji:       { q: 120, r: 72 }, // south of Kuaiji
    };
    for (const [id, hex] of Object.entries(fallbacks)) {
      if (!this._commanderyLookup.has(id)) {
        this._commanderyLookup.set(id, hex);
      }
    }
  }

  /**
   * Convert commandery name to a hex position using real TW:3K coordinates.
   * Emits console.warn for unknown commanderies (data mismatch).
   */
  _capitalToHex(commanderyId) {
    const hex = this._commanderyLookup.get(commanderyId);
    if (!hex) {
      console.warn(`[SimEngine] Unknown commandery "${commanderyId}" — using map center fallback`);
      return { q: 70, r: 70 };
    }
    return hex;
  }

  /**
   * Initialize territory map by painting hex cells around each faction's commanderies.
   * Each commandery gets a radius of influence based on tier/importance.
   */
  /**
   * Territory radius per commandery (hex cells).
   * Coverage: ~43 hexes per commandery × 42 commanderies ÷ 21,000 grid = ~8.6% claimed.
   * Tunable for balance; documented in VISUAL_SOT.md territory section.
   */
  static TERRITORY_RADIUS = 4;

  _initTerritoryMap() {
    const RADIUS = SimulationEngine.TERRITORY_RADIUS;
    for (const fState of this._factions) {
      for (const cmdId of fState.territory) {
        const center = this._capitalToHex(cmdId);
        // Paint hexes in radius around commandery center
        for (let dq = -RADIUS; dq <= RADIUS; dq++) {
          for (let dr = -RADIUS; dr <= RADIUS; dr++) {
            if (Math.abs(dq + dr) > RADIUS) continue;
            const q = center.q + dq;
            const r = center.r + dr;
            if (q < 0 || r < 0 || q >= TK_MAP.COLS || r >= TK_MAP.ROWS) continue;
            const key = `${q},${r}`;
            // Don't overwrite existing territory (first-claim wins)
            if (!this._territoryMap.has(key)) {
              this._territoryMap.set(key, fState.id);
            }
          }
        }
      }
    }
  }

  // ─── Control ───────────────────────────────────────────────────────────

  start() {
    if (this._running) return;
    this._running = true;
    this._scheduleNextTick();

    this.eventBus.emit(createEvent({
      type: EventType.SIMULATION_TICK,
      severity: EventSeverity.LOW,
      headline: 'Mô phỏng bắt đầu',
      time: this._day,
    }));
  }

  pause() {
    this._running = false;
    if (this._tickTimer) {
      clearTimeout(this._tickTimer);
      this._tickTimer = null;
    }
  }

  togglePause() {
    if (this._running) this.pause();
    else this.start();
  }

  setSpeed(multiplier) {
    this._speed = Math.max(0.5, Math.min(8, multiplier));
    if (this._running) {
      clearTimeout(this._tickTimer);
      this._scheduleNextTick();
    }
  }

  get running() { return this._running; }
  get speed() { return this._speed; }

  _scheduleNextTick() {
    const interval = this.tickInterval / this._speed;
    this._tickTimer = setTimeout(() => {
      this._processTick();
      if (this._running) this._scheduleNextTick();
    }, interval);
  }

  // ─── Tick Processing ───────────────────────────────────────────────────

  _processTick() {
    this._tick++;
    this._day += this.daysPerTick;

    // 1. Agent decisions (simplified — each faction proposes actions)
    this._processAgentDecisions();

    // 2. Advance active actions
    this._advanceActions();

    // 3. Move armies
    this._advanceArmies();

    // 4. Detect & resolve conflicts
    this._resolveConflicts();

    // 5. Supply & morale drain
    this._processSupply();

    // 6. Year change event
    const year = this.currentYear;
    const prevYear = Math.floor((this._day - this.daysPerTick) / 360) + this._startYear;
    if (year !== prevYear) {
      this.eventBus.emit(createEvent({
        type: EventType.YEAR_CHANGED,
        severity: EventSeverity.MEDIUM,
        headline: `Năm ${year}`,
        time: this._day,
      }));
    }

    // 7. Emit tick for HUD update
    this.eventBus.emit(createEvent({
      type: EventType.SIMULATION_TICK,
      severity: EventSeverity.LOW,
      time: this._day,
    }));
  }

  // ─── Agent Decisions ───────────────────────────────────────────────────

  _processAgentDecisions() {
    // Each faction makes a decision every ~3 ticks (staggered)
    for (const fState of this._factions) {
      if (!fState.alive) continue;
      if ((this._tick + fState.id.charCodeAt(0)) % 3 !== 0) continue;

      const faction = getFaction(fState.id);
      if (!faction) continue;

      const context = this._buildDecisionContext(fState);
      const strategy = STRATEGY_TEMPLATES[fState.id];
      if (!strategy) continue;

      // Weighted random action selection based on affinity + triggers
      const action = this._selectAction(faction, context, strategy);
      if (action) {
        this._activeActions.push(action);
        this.eventBus.emit(createEvent({
          type: EventType.ACTION_STARTED,
          severity: EventSeverity.MEDIUM,
          factionId: fState.id,
          headline: action.intent,
          time: this._day,
          location: action.path?.[0] || null,
        }));
      }
    }
  }

  _buildDecisionContext(fState) {
    const enemyArmies = this._armies.filter(a =>
      a.factionId !== fState.id && a.strength > 0 &&
      hexDistance(a.position, this._capitalToHex(fState.capital)) < 20
    );

    const weakNeighbors = this._factions.filter(f =>
      f.id !== fState.id && f.alive && f.stats.binhLuc < fState.stats.binhLuc * 0.6
    );

    return {
      factionId: fState.id,
      world: this.getSnapshot(),
      availableActions: ['tan_cong', 'ngoai_giao', 'noi_chinh', 'muu_ke', 'cung_co'],
      threats: { hostileArmies: enemyArmies },
      opportunities: { weakNeighbors },
    };
  }

  _selectAction(faction, context, strategy) {
    // Pick category based on affinity weights + randomness
    const roll = Math.random();
    let cumulative = 0;
    let selectedCategory = 'noi_chinh';

    for (const aff of faction.actionAffinities) {
      cumulative += aff.weight;
      if (roll <= cumulative) {
        selectedCategory = aff.category;
        break;
      }
    }

    // Generate specific action based on category
    switch (selectedCategory) {
      case 'tan_cong':
        return this._proposeAttack(faction, context);
      case 'ngoai_giao':
        return this._proposeDiplomacy(faction, context);
      case 'noi_chinh':
        return this._proposePolicy(faction, context);
      case 'muu_ke':
        return this._proposeIntrigue(faction, context);
      case 'cung_co':
        return this._proposeFortify(faction, context);
      default:
        return null;
    }
  }

  _proposeAttack(faction, context) {
    const target = context.opportunities.weakNeighbors?.[0];
    if (!target) return null;

    const army = this._armies.find(a =>
      a.factionId === faction.id && a.status === ArmyStatus.IDLE && a.strength > 5000
    );
    if (!army) return null;

    const targetHex = this._capitalToHex(target.capital);
    const path = findPath(army.position, targetHex, this.getCost, 100);

    startMarch(army, targetHex, path);

    return {
      id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      factionId: faction.id,
      category: 'tan_cong',
      type: 'attack_territory',
      intent: renderSpeech(faction.id, 'war_declared', { target: target.id }),
      progress: 0,
      status: ActionStatus.ACTIVE,
      path: path,
      targetLocationId: target.capital,
      targetFactionId: target.id,
    };
  }

  _proposeDiplomacy(faction, context) {
    const potential = this._factions.find(f =>
      f.id !== faction.id && f.alive &&
      !faction.colors?.enemies?.includes(f.id)
    );
    if (!potential) return null;

    return {
      id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      factionId: faction.id,
      category: 'ngoai_giao',
      type: 'propose_alliance',
      intent: `${faction.name} đề xuất liên minh với ${potential.id}`,
      progress: 0,
      status: ActionStatus.ACTIVE,
      path: [],
      targetLocationId: null,
      targetFactionId: potential.id,
    };
  }

  _proposePolicy(faction, context) {
    return {
      id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      factionId: faction.id,
      category: 'noi_chinh',
      type: 'develop_territory',
      intent: renderSpeech(faction.id, 'policy', {}),
      progress: 0,
      status: ActionStatus.ACTIVE,
      path: [],
      targetLocationId: null,
      targetFactionId: null,
    };
  }

  _proposeIntrigue(faction, context) {
    const strongest = this._factions
      .filter(f => f.id !== faction.id && f.alive)
      .sort((a, b) => b.stats.binhLuc - a.stats.binhLuc)[0];
    if (!strongest) return null;

    return {
      id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      factionId: faction.id,
      category: 'muu_ke',
      type: 'spy_mission',
      intent: `${faction.name} phái gián điệp tới ${strongest.id}`,
      progress: 0,
      status: ActionStatus.ACTIVE,
      path: [],
      targetLocationId: null,
      targetFactionId: strongest.id,
    };
  }

  _proposeFortify(faction, context) {
    return {
      id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      factionId: faction.id,
      category: 'cung_co',
      type: 'fortify_capital',
      intent: `${faction.name} gia cố phòng tuyến`,
      progress: 0,
      status: ActionStatus.ACTIVE,
      path: [],
      targetLocationId: null,
      targetFactionId: null,
    };
  }

  // ─── Action Advancement ────────────────────────────────────────────────

  _advanceActions() {
    for (const action of this._activeActions) {
      if (action.status !== ActionStatus.ACTIVE) continue;

      // Progress non-movement actions
      if (action.category !== 'tan_cong' || action.type !== 'attack_territory') {
        action.progress = Math.min(1, action.progress + 0.15 + Math.random() * 0.1);
      }

      if (action.progress >= 1) {
        action.status = ActionStatus.COMPLETED;
        this._resolveCompletedAction(action);
      }
    }

    // Clean completed/failed actions older than 5 ticks
    this._activeActions = this._activeActions.filter(a =>
      a.status === ActionStatus.ACTIVE || a.progress < 1
    );
  }

  _resolveCompletedAction(action) {
    const fState = this._factions.find(f => f.id === action.factionId);
    if (!fState) return;

    switch (action.category) {
      case 'noi_chinh':
        fState.stats.danTam = Math.min(100, fState.stats.danTam + 3);
        fState.stats.luongThao += 2000;
        break;
      case 'cung_co':
        fState.stats.binhLuc += 1500;
        break;
      case 'ngoai_giao':
        if (action.targetFactionId) {
          const target = this._factions.find(f => f.id === action.targetFactionId);
          if (target && Math.random() > 0.4) {
            fState.allies.push(action.targetFactionId);
            target.allies.push(action.factionId);
            this.eventBus.emit(createEvent({
              type: EventType.ALLIANCE_FORMED,
              severity: EventSeverity.HIGH,
              factionId: action.factionId,
              targetFactionId: action.targetFactionId,
              headline: `${fState.id} và ${action.targetFactionId} liên minh`,
              time: this._day,
            }));
          }
        }
        break;
      case 'muu_ke':
        if (action.targetFactionId) {
          const target = this._factions.find(f => f.id === action.targetFactionId);
          if (target && Math.random() > 0.5) {
            target.stats.danTam = Math.max(0, target.stats.danTam - 5);
            this.eventBus.emit(createEvent({
              type: EventType.INTEL_RECEIVED,
              severity: EventSeverity.MEDIUM,
              factionId: action.factionId,
              targetFactionId: action.targetFactionId,
              headline: `Gián điệp ${fState.id} gây rối ${action.targetFactionId}`,
              time: this._day,
            }));
          }
        }
        break;
    }

    this.eventBus.emit(createEvent({
      type: EventType.ACTION_COMPLETED,
      severity: EventSeverity.LOW,
      factionId: action.factionId,
      headline: `Hoàn thành: ${action.type}`,
      time: this._day,
    }));
  }

  // ─── Army Movement ─────────────────────────────────────────────────────

  _advanceArmies() {
    for (const army of this._armies) {
      if (army.status === ArmyStatus.MARCHING) {
        const result = advanceMarch(army, 2);

        // Update corresponding action progress
        const action = this._activeActions.find(a =>
          a.factionId === army.factionId && a.type === 'attack_territory' && a.status === ActionStatus.ACTIVE
        );
        if (action && action.path.length > 1) {
          action.progress = army._pathIndex / (army._path.length - 1);
        }

        if (result.arrived) {
          this.eventBus.emit(createEvent({
            type: EventType.ARMY_ARRIVED,
            severity: EventSeverity.MEDIUM,
            factionId: army.factionId,
            headline: `${army.name} đã tới đích`,
            time: this._day,
            location: army.position,
          }));
        }
      }
    }
  }

  // ─── Conflict Resolution ───────────────────────────────────────────────

  _resolveConflicts() {
    const conflicts = detectConflicts(this._armies);

    for (const conflict of conflicts) {
      // Skip if already fighting
      if (conflict.attacker.status === ArmyStatus.FIGHTING) continue;

      conflict.attacker.status = ArmyStatus.FIGHTING;
      conflict.defender.status = ArmyStatus.FIGHTING;

      this.eventBus.emit(createEvent({
        type: EventType.BATTLE_STARTED,
        severity: EventSeverity.CRITICAL,
        factionId: conflict.attacker.factionId,
        targetFactionId: conflict.defender.factionId,
        headline: `Trận chiến! ${conflict.attacker.name} vs ${conflict.defender.name}`,
        time: this._day,
        location: conflict.location,
        cameraFocus: true,
      }));

      // Resolve after 1 tick delay (for visual)
      setTimeout(() => {
        const result = resolveBattle(conflict.attacker, conflict.defender, {
          terrainBonus: 0.1,
        });

        this.eventBus.emit(createEvent({
          type: EventType.BATTLE_RESOLVED,
          severity: EventSeverity.HIGH,
          factionId: result.winnerId.includes(conflict.attacker.factionId)
            ? conflict.attacker.factionId
            : conflict.defender.factionId,
          headline: result.narrative,
          time: this._day,
          location: conflict.location,
        }));
      }, 500);
    }
  }

  // ─── Supply Processing ─────────────────────────────────────────────────

  _processSupply() {
    for (const army of this._armies) {
      if (army.strength <= 0) continue;

      // Idle armies slowly recover supply near friendly territory
      if (army.status === ArmyStatus.IDLE) {
        army.supply = Math.min(100, army.supply + 3);
        army.morale = Math.min(100, army.morale + 1);
      }

      // Very low supply destroys troops
      if (army.supply <= 0) {
        army.strength = Math.max(0, army.strength - 500);
        army.morale = Math.max(0, army.morale - 10);

        if (army.strength <= 0) {
          this.eventBus.emit(createEvent({
            type: EventType.ARMY_DESTROYED,
            severity: EventSeverity.HIGH,
            factionId: army.factionId,
            headline: `${army.name} tan rã vì hết lương!`,
            time: this._day,
            location: army.position,
          }));
        }
      }
    }
  }

  // ─── Getters ───────────────────────────────────────────────────────────

  get currentYear() {
    return Math.floor(this._day / 360) + this._startYear;
  }

  get currentMonth() {
    return Math.floor((this._day % 360) / 30) + 1;
  }

  /**
   * Get the full world snapshot for renderer/HUD consumption.
   * @returns {import('./events.js').WorldSnapshot}
   */
  getSnapshot() {
    return {
      tick: this._tick,
      day: this._day,
      year: this.currentYear,
      month: this.currentMonth,
      running: this._running,
      speed: this._speed,
      factions: this._factions,
      armies: this._armies.filter(a => a.strength > 0),
      activeActions: this._activeActions.filter(a => a.status === ActionStatus.ACTIVE),
      recentEvents: this.eventBus.getRecent(20),
      territories: this._territoryMap,
    };
  }

  /** Get all armies (including destroyed, for history). */
  get armies() { return this._armies; }

  /** Get faction states. */
  get factions() { return this._factions; }

  /** Get territory map. */
  get territoryMap() { return this._territoryMap; }

  // ─── Cleanup ───────────────────────────────────────────────────────────

  dispose() {
    this.pause();
    this.eventBus.reset();
    this._armies = [];
    this._activeActions = [];
    this._factions = [];
  }
}
