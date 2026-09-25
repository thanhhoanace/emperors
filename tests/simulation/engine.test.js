import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SimulationEngine } from '../../src/simulation/engine.js';

describe('SimulationEngine', () => {
  let engine;

  beforeEach(() => {
    engine = new SimulationEngine({
      tickIntervalMs: 100,
      daysPerTick: 5,
      startYear: 200,
      getCost: (q, r) => {
        if (q < 0 || r < 0 || q >= 140 || r >= 150) return Infinity;
        return 1.0;
      },
    });
  });

  afterEach(() => {
    engine.dispose();
  });

  it('should initialize with 7 factions', () => {
    expect(engine.factions).toHaveLength(7);
  });

  it('should create initial armies for all factions', () => {
    expect(engine.armies.length).toBeGreaterThanOrEqual(7);
  });

  it('should initialize territory map with entries', () => {
    expect(engine.territoryMap.size).toBeGreaterThan(0);
  });

  it('should assign territory to all 7 factions', () => {
    const factionIds = new Set(engine.territoryMap.values());
    expect(factionIds.size).toBe(7);
  });

  it('should start at year 200', () => {
    expect(engine.getSnapshot().year).toBe(200);
  });

  it('should start paused by default (not running until start())', () => {
    const fresh = new SimulationEngine({ tickIntervalMs: 1000, daysPerTick: 5, startYear: 200, getCost: () => 1 });
    expect(fresh.running).toBe(false);
    fresh.dispose();
  });

  it('should start and pause', () => {
    engine.start();
    expect(engine.running).toBe(true);
    engine.pause();
    expect(engine.running).toBe(false);
  });

  it('getSnapshot should return valid structure', () => {
    const snap = engine.getSnapshot();
    expect(snap).toHaveProperty('tick');
    expect(snap).toHaveProperty('day');
    expect(snap).toHaveProperty('year');
    expect(snap).toHaveProperty('month');
    expect(snap).toHaveProperty('factions');
    expect(snap).toHaveProperty('armies');
    expect(snap).toHaveProperty('territories');
    expect(snap.factions).toHaveLength(7);
  });

  it('should place armies at real commandery positions', () => {
    for (const army of engine.armies) {
      // All positions should be within map bounds
      expect(army.position.q).toBeGreaterThanOrEqual(0);
      expect(army.position.q).toBeLessThan(140);
      expect(army.position.r).toBeGreaterThanOrEqual(0);
      expect(army.position.r).toBeLessThan(150);
    }
  });
});
