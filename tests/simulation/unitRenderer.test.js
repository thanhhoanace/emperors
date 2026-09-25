import { describe, it, expect } from 'vitest';
import {
  getUnitComposition,
  UnitType,
  createArmyFormation,
  createBattleEffect,
} from '../../src/simulation/unitRenderer.js';

describe('getUnitComposition', () => {
  it('should return infantry, cavalry, archers, and general for each faction', () => {
    const army = { factionId: 'qin', strength: 30000 };
    const comp = getUnitComposition(army);
    expect(comp.infantry).toBeGreaterThan(0);
    expect(comp.cavalry).toBeGreaterThanOrEqual(0);
    expect(comp.archers).toBeGreaterThanOrEqual(0);
    expect(comp.hasGeneral).toBe(true);
  });

  it('should scale total units with army strength', () => {
    const weak = getUnitComposition({ factionId: 'wei', strength: 5000 });
    const strong = getUnitComposition({ factionId: 'wei', strength: 50000 });
    const weakTotal = weak.infantry + weak.cavalry + weak.archers;
    const strongTotal = strong.infantry + strong.cavalry + strong.archers;
    expect(strongTotal).toBeGreaterThan(weakTotal);
  });

  it('should give tang more cavalry', () => {
    const tang = getUnitComposition({ factionId: 'tang', strength: 30000 });
    const qin = getUnitComposition({ factionId: 'qin', strength: 30000 });
    expect(tang.cavalry).toBeGreaterThan(qin.cavalry);
  });

  it('should give wu more archers', () => {
    const wu = getUnitComposition({ factionId: 'wu', strength: 30000 });
    const han = getUnitComposition({ factionId: 'han', strength: 30000 });
    expect(wu.archers).toBeGreaterThan(han.archers);
  });
});

describe('UnitType', () => {
  it('should have expected unit types', () => {
    expect(UnitType.INFANTRY).toBe('infantry');
    expect(UnitType.CAVALRY).toBe('cavalry');
    expect(UnitType.ARCHER).toBe('archer');
    expect(UnitType.MIXED).toBe('mixed');
  });
});
