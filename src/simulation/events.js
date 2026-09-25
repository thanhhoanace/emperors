/**
 * Event-driven simulation contracts — Emperors: Land of Chaos
 *
 * Defines: ActionProposal lifecycle, EventTypes, WorldSnapshot schema,
 * and the event bus for decoupled communication between simulation and renderer.
 *
 * Source: SIMULATION_SOT.md §2-5, Phase 2 addendum §4.
 */

// ─── Event Types ─────────────────────────────────────────────────────────────

/**
 * All simulation event types. Used for both the event queue and the UI event feed.
 * @enum {string}
 */
export const EventType = {
  // Action lifecycle
  ACTION_PROPOSED: 'action_proposed',
  ACTION_STARTED: 'action_started',
  ACTION_PROGRESS: 'action_progress',
  ACTION_COMPLETED: 'action_completed',
  ACTION_FAILED: 'action_failed',
  ACTION_CANCELLED: 'action_cancelled',

  // Military
  ARMY_CREATED: 'army_created',
  ARMY_MOVED: 'army_moved',
  ARMY_ARRIVED: 'army_arrived',
  ARMY_DESTROYED: 'army_destroyed',
  BATTLE_STARTED: 'battle_started',
  BATTLE_RESOLVED: 'battle_resolved',
  SIEGE_STARTED: 'siege_started',
  SIEGE_RESOLVED: 'siege_resolved',

  // Diplomacy
  ALLIANCE_FORMED: 'alliance_formed',
  ALLIANCE_BROKEN: 'alliance_broken',
  TRIBUTE_OFFERED: 'tribute_offered',
  BETRAYAL: 'betrayal',
  PEACE_TREATY: 'peace_treaty',
  WAR_DECLARED: 'war_declared',

  // Internal
  POLICY_ENACTED: 'policy_enacted',
  REBELLION_STARTED: 'rebellion_started',
  REBELLION_QUELLED: 'rebellion_quelled',
  TERRITORY_GAINED: 'territory_gained',
  TERRITORY_LOST: 'territory_lost',
  CAPITAL_MOVED: 'capital_moved',

  // Economy / Supply
  SUPPLY_CRISIS: 'supply_crisis',
  SUPPLY_RESTORED: 'supply_restored',
  TRADE_ROUTE_OPENED: 'trade_route_opened',

  // Intrigue
  ASSASSINATION_ATTEMPT: 'assassination_attempt',
  SPY_DISPATCHED: 'spy_dispatched',
  INTEL_RECEIVED: 'intel_received',
  DEFECTION: 'defection',

  // World
  SIMULATION_TICK: 'simulation_tick',
  YEAR_CHANGED: 'year_changed',
  MAJOR_EVENT: 'major_event',
};

/**
 * Event severity / priority for UI display and camera focus.
 * @enum {string}
 */
export const EventSeverity = {
  CRITICAL: 'critical',   // camera focus, banner, sound
  HIGH: 'high',           // event feed highlight, map marker
  MEDIUM: 'medium',       // event feed normal
  LOW: 'low',             // event feed subtle, no map marker
};

// ─── Action Proposal ─────────────────────────────────────────────────────────

/**
 * @typedef {Object} ActionProposal
 * @property {string} id - unique action ID (uuid)
 * @property {string} factionId
 * @property {string} agentId - the deciding agent
 * @property {ActionCategory} category - tan_cong | ngoai_giao | noi_chinh | muu_ke | cung_co
 * @property {string} type - specific action subtype (e.g. 'move_army', 'form_alliance')
 * @property {string} intent - one-line human-readable intent
 * @property {string} reasoningSummary - agent's reasoning
 * @property {Object} params - action-specific parameters
 * @property {number} startTime - simulation time (days from epoch)
 * @property {number} estimatedDuration - days
 * @property {number} progress - 0.0 to 1.0
 * @property {ActionStatus} status
 * @property {string|null} targetFactionId - if directed at another faction
 * @property {string|null} targetLocationId - commandery or hex
 * @property {Object|null} result - filled on completion/failure
 */

/**
 * @enum {string}
 */
export const ActionStatus = {
  PROPOSED: 'proposed',     // agent proposed, not yet validated
  VALIDATED: 'validated',   // passed constraint check
  ACTIVE: 'active',         // currently executing
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
};

// ─── World Snapshot ──────────────────────────────────────────────────────────

/**
 * @typedef {Object} WorldSnapshot
 * @property {number} tick - current simulation tick
 * @property {number} day - simulation day (from year 200 epoch)
 * @property {number} year - display year
 * @property {number} month - display month (1-12)
 * @property {boolean} running - is simulation active
 * @property {number} speed - simulation speed multiplier
 * @property {FactionState[]} factions
 * @property {ArmyState[]} armies
 * @property {ActiveAction[]} activeActions
 * @property {SimEvent[]} recentEvents - last N events for feed
 * @property {TerritoryMap} territories - commandery -> faction ownership
 */

/**
 * @typedef {Object} FactionState
 * @property {string} id
 * @property {FactionStats} stats
 * @property {string[]} territory - current commanderies
 * @property {string} capital
 * @property {string[]} allies
 * @property {string[]} enemies
 * @property {boolean} alive
 */

/**
 * @typedef {Object} ArmyState
 * @property {string} id
 * @property {string} factionId
 * @property {string} name
 * @property {number} strength - troop count
 * @property {number} morale - 0-100
 * @property {number} supply - 0-100
 * @property {{q: number, r: number}} position - hex coordinates
 * @property {{q: number, r: number}|null} target - movement target
 * @property {ArmyStatus} status
 * @property {string|null} activeActionId
 */

/**
 * @enum {string}
 */
export const ArmyStatus = {
  IDLE: 'idle',
  MARCHING: 'marching',
  FIGHTING: 'fighting',
  RETREATING: 'retreating',
  SIEGING: 'sieging',
  DEFENDING: 'defending',
  SUPPLY_ISSUE: 'supply_issue',
};

/**
 * @typedef {Object} ActiveAction
 * @property {string} id
 * @property {string} factionId
 * @property {ActionCategory} category
 * @property {string} type
 * @property {string} intent
 * @property {number} progress - 0.0 to 1.0
 * @property {ActionStatus} status
 * @property {{q: number, r: number}[]} path - for map visualization
 * @property {string|null} targetLocationId
 * @property {string|null} targetFactionId
 */

/**
 * @typedef {Object} SimEvent
 * @property {string} id
 * @property {EventType} type
 * @property {EventSeverity} severity
 * @property {number} time - simulation day
 * @property {string} factionId
 * @property {string|null} targetFactionId
 * @property {string} headline - short UI text
 * @property {string} description - longer description
 * @property {{q: number, r: number}|null} location - map position
 * @property {boolean} cameraFocus - should camera animate to location
 * @property {number} expiresAt - time when marker should fade
 */

// ─── Event Bus ───────────────────────────────────────────────────────────────

/**
 * Lightweight pub/sub event bus for decoupled simulation → renderer communication.
 * Renderer subscribes to event types; simulation engine publishes.
 */
export class SimEventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this._listeners = new Map();
    /** @type {SimEvent[]} */
    this._history = [];
    this._historyLimit = 200;
  }

  /**
   * Subscribe to an event type.
   * @param {string} eventType - from EventType enum or '*' for all
   * @param {Function} handler - (event: SimEvent) => void
   * @returns {Function} unsubscribe function
   */
  on(eventType, handler) {
    if (!this._listeners.has(eventType)) {
      this._listeners.set(eventType, new Set());
    }
    this._listeners.get(eventType).add(handler);
    return () => this._listeners.get(eventType)?.delete(handler);
  }

  /**
   * Publish a simulation event.
   * @param {SimEvent} event
   */
  emit(event) {
    this._history.push(event);
    if (this._history.length > this._historyLimit) {
      this._history.shift();
    }

    // Notify specific listeners
    const specific = this._listeners.get(event.type);
    if (specific) {
      for (const handler of specific) {
        try { handler(event); } catch (e) { console.error('[SimEventBus]', e); }
      }
    }

    // Notify wildcard listeners
    const wildcard = this._listeners.get('*');
    if (wildcard) {
      for (const handler of wildcard) {
        try { handler(event); } catch (e) { console.error('[SimEventBus]', e); }
      }
    }
  }

  /**
   * Get recent events (for UI feed initialization).
   * @param {number} count
   * @returns {SimEvent[]}
   */
  getRecent(count = 20) {
    return this._history.slice(-count);
  }

  /**
   * Get events by severity (for HUD priority filtering).
   * @param {EventSeverity} severity
   * @param {number} count
   * @returns {SimEvent[]}
   */
  getBySeverity(severity, count = 10) {
    return this._history
      .filter(e => e.severity === severity)
      .slice(-count);
  }

  /** Clear all listeners and history. */
  reset() {
    this._listeners.clear();
    this._history = [];
  }
}

// ─── Factory Helpers ─────────────────────────────────────────────────────────

let _nextId = 0;
function genId(prefix = 'evt') {
  return `${prefix}_${Date.now().toString(36)}_${(++_nextId).toString(36)}`;
}

/**
 * Create a SimEvent with defaults.
 * @param {Partial<SimEvent>} overrides
 * @returns {SimEvent}
 */
export function createEvent(overrides) {
  return {
    id: genId('evt'),
    type: EventType.SIMULATION_TICK,
    severity: EventSeverity.LOW,
    time: 0,
    factionId: '',
    targetFactionId: null,
    headline: '',
    description: '',
    location: null,
    cameraFocus: false,
    expiresAt: 0,
    ...overrides,
  };
}

/**
 * Create an ActionProposal with defaults.
 * @param {Partial<ActionProposal>} overrides
 * @returns {ActionProposal}
 */
export function createActionProposal(overrides) {
  return {
    id: genId('act'),
    factionId: '',
    agentId: '',
    category: 'noi_chinh',
    type: '',
    intent: '',
    reasoningSummary: '',
    params: {},
    startTime: 0,
    estimatedDuration: 1,
    progress: 0,
    status: ActionStatus.PROPOSED,
    targetFactionId: null,
    targetLocationId: null,
    result: null,
    ...overrides,
  };
}
