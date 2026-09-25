/**
 * Simulation module barrel export — Emperors: Land of Chaos
 */

export { FACTIONS, getFaction, getAllFactionIds, getEmperors, getNativeWarlords } from './factions.js';
export {
  SimEventBus,
  EventType,
  EventSeverity,
  ActionStatus,
  ArmyStatus,
  createEvent,
  createActionProposal,
} from './events.js';
export { STRATEGY_TEMPLATES, SPEECH_TEMPLATES, renderSpeech, getStrategy, shouldTrigger } from './personality.js';
export {
  createArmy,
  findPath,
  startMarch,
  advanceMarch,
  detectConflicts,
  resolveBattle,
  advanceSiege,
  calculateRetreat,
  hexDistance,
  TERRAIN_COST,
} from './armies.js';
export {
  createOverlayGroups,
  renderBorders,
  renderArmies,
  renderMovementPaths,
  renderEventMarkers,
  updateOverlayAnimations,
  getVisualAudit,
} from './mapOverlays.js';
export { HUDManager } from './hud.js';
export { SimulationEngine } from './engine.js';
export {
  createArmyFormation,
  createBattleEffect,
  animateBattleEffect,
  animateMarch,
  getUnitComposition,
  UnitType,
} from './unitRenderer.js';
