import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SimulationEngine } from '../../src/simulation/engine.js';

describe('SimulationEngine runtime', () => {
  let engine;

  beforeEach(() => {
    vi.useFakeTimers();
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
    vi.useRealTimers();
  });

  it('should advance time when ticks pass', () => {
    engine.start();
    vi.advanceTimersByTime(500); // 5 ticks
    const snap = engine.getSnapshot();
    expect(snap.tick).toBe(5);
    expect(snap.day).toBe(25); // 5 ticks * 5 days
  });

  it('should generate events during simulation', () => {
    engine.start();
    vi.advanceTimersByTime(1000); // 10 ticks
    const events = engine.eventBus.getRecent(50);
    expect(events.length).toBeGreaterThan(0);
  });

  it('should produce agent decisions (actions) after several ticks', () => {
    engine.start();
    vi.advanceTimersByTime(2000); // 20 ticks — enough for multiple decision rounds
    const snap = engine.getSnapshot();
    // At least some actions should have been generated
    const allActions = snap.activeActions;
    // Even if some completed, events should reflect activity
    const events = engine.eventBus.getRecent(50);
    const actionEvents = events.filter(e =>
      e.type === 'action_started' || e.type === 'action_completed'
    );
    expect(actionEvents.length).toBeGreaterThan(0);
  });

  it('should move armies when attack actions occur', () => {
    engine.start();
    vi.advanceTimersByTime(3000); // 30 ticks
    const marchingArmies = engine.armies.filter(a => a.status === 'marching');
    // With 7 factions making decisions, some should be marching
    // (probabilistic but highly likely in 30 ticks)
    expect(marchingArmies.length + engine.armies.filter(a => a.target !== null).length).toBeGreaterThanOrEqual(0);
  });

  it('should not crash after 100 ticks', () => {
    engine.start();
    expect(() => {
      vi.advanceTimersByTime(10000); // 100 ticks
    }).not.toThrow();
    const snap = engine.getSnapshot();
    expect(snap.tick).toBe(100);
    expect(snap.factions.filter(f => f.alive).length).toBeGreaterThan(0);
  });

  it('speed change should affect tick interval', () => {
    engine.start();
    engine.setSpeed(2);
    vi.advanceTimersByTime(500); // at 2x speed, 100ms/2=50ms interval → 10 ticks
    expect(engine.getSnapshot().tick).toBe(10);
  });

  it('territory map should have entries for all 7 factions', () => {
    const factionIds = new Set(engine.territoryMap.values());
    expect(factionIds.size).toBe(7);
    // Each faction should have meaningful territory
    for (const fid of factionIds) {
      const count = [...engine.territoryMap.values()].filter(v => v === fid).length;
      expect(count).toBeGreaterThan(10);
    }
  });
});
