import { describe, it, expect } from 'vitest';
import {
  createArmy,
  findPath,
  startMarch,
  advanceMarch,
  hexDistance,
  TERRAIN_COST,
} from '../../src/simulation/armies.js';
import { ArmyStatus } from '../../src/simulation/events.js';

describe('createArmy', () => {
  it('should create an army with correct defaults', () => {
    const army = createArmy({
      factionId: 'qin',
      name: 'Tần chủ lực',
      strength: 30000,
      position: { q: 50, r: 40 },
    });

    expect(army.id).toMatch(/^army_qin_/);
    expect(army.factionId).toBe('qin');
    expect(army.name).toBe('Tần chủ lực');
    expect(army.strength).toBe(30000);
    expect(army.morale).toBe(80);
    expect(army.supply).toBe(100);
    expect(army.position).toEqual({ q: 50, r: 40 });
    expect(army.status).toBe(ArmyStatus.IDLE);
  });

  it('should accept custom morale and supply', () => {
    const army = createArmy({
      factionId: 'tang',
      name: 'Test',
      strength: 10000,
      position: { q: 0, r: 0 },
      morale: 60,
      supply: 50,
    });
    expect(army.morale).toBe(60);
    expect(army.supply).toBe(50);
  });
});

describe('hexDistance', () => {
  it('should return 0 for same position', () => {
    expect(hexDistance({ q: 5, r: 5 }, { q: 5, r: 5 })).toBe(0);
  });

  it('should compute correct hex distance', () => {
    // Adjacent hex
    expect(hexDistance({ q: 0, r: 0 }, { q: 1, r: 0 })).toBe(1);
    // Diagonal
    expect(hexDistance({ q: 0, r: 0 }, { q: 1, r: -1 })).toBe(1);
  });
});

describe('findPath', () => {
  it('should find a path on open terrain', () => {
    const getCost = () => 1.0;
    const path = findPath({ q: 0, r: 0 }, { q: 3, r: 0 }, getCost);
    expect(path.length).toBeGreaterThan(1);
    expect(path[0]).toEqual({ q: 0, r: 0 });
    expect(path[path.length - 1]).toEqual({ q: 3, r: 0 });
  });

  it('should return start only when start equals end', () => {
    const getCost = () => 1.0;
    const path = findPath({ q: 5, r: 5 }, { q: 5, r: 5 }, getCost);
    expect(path).toEqual([{ q: 5, r: 5 }]);
  });

  it('should avoid blocked tiles', () => {
    const getCost = (q, r) => (q === 1 && r === 0) ? Infinity : 1.0;
    const path = findPath({ q: 0, r: 0 }, { q: 2, r: 0 }, getCost);
    // Should route around the blocked tile
    expect(path.length).toBeGreaterThan(2);
    const blocked = path.find(p => p.q === 1 && p.r === 0);
    expect(blocked).toBeUndefined();
  });
});

describe('startMarch', () => {
  it('should set army to marching status', () => {
    const army = createArmy({
      factionId: 'wei',
      name: 'Test',
      strength: 5000,
      position: { q: 10, r: 10 },
    });
    const path = [{ q: 10, r: 10 }, { q: 11, r: 10 }, { q: 12, r: 10 }];
    startMarch(army, { q: 12, r: 10 }, path);
    expect(army.status).toBe(ArmyStatus.MARCHING);
    expect(army.target).toEqual({ q: 12, r: 10 });
  });
});

describe('TERRAIN_COST', () => {
  it('should have mountain as impassable', () => {
    expect(TERRAIN_COST.mountain).toBe(Infinity);
  });

  it('should have road as cheapest', () => {
    expect(TERRAIN_COST.road).toBeLessThan(TERRAIN_COST.grassland);
  });
});
