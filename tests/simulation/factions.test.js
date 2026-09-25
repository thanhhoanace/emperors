import { describe, it, expect } from 'vitest';
import {
  FACTIONS,
  getFaction,
  getAllFactionIds,
  getEmperors,
  getNativeWarlords,
  validateAffinities,
} from '../../src/simulation/factions.js';

describe('Factions', () => {
  it('should have exactly 7 factions', () => {
    expect(FACTIONS).toHaveLength(7);
  });

  it('should have 4 time-traveling emperors', () => {
    expect(getEmperors()).toHaveLength(4);
  });

  it('should have 3 native warlords', () => {
    expect(getNativeWarlords()).toHaveLength(3);
  });

  it('should retrieve faction by id', () => {
    const qin = getFaction('qin');
    expect(qin).toBeDefined();
    expect(qin.name).toBe('Tần');
    expect(qin.leader).toContain('Tần Thủy Hoàng');
  });

  it('should return undefined for unknown faction', () => {
    expect(getFaction('unknown')).toBeUndefined();
  });

  it('should return all faction IDs', () => {
    const ids = getAllFactionIds();
    expect(ids).toHaveLength(7);
    expect(ids).toContain('qin');
    expect(ids).toContain('tang');
    expect(ids).toContain('ming');
    expect(ids).toContain('han');
    expect(ids).toContain('wei');
    expect(ids).toContain('shu');
    expect(ids).toContain('wu');
  });

  it('each faction should have valid stats', () => {
    for (const f of FACTIONS) {
      expect(f.stats.binhLuc).toBeGreaterThan(0);
      expect(f.stats.luongThao).toBeGreaterThan(0);
      expect(f.stats.lanhTho).toBeGreaterThan(0);
      expect(f.stats.danTam).toBeGreaterThan(0);
      expect(f.stats.uyTin).toBeGreaterThan(0);
    }
  });

  it('each faction should have startingTerritory and capital', () => {
    for (const f of FACTIONS) {
      expect(f.startingTerritory.length).toBeGreaterThan(0);
      expect(f.capital).toBeTruthy();
      expect(f.startingTerritory).toContain(f.capital);
    }
  });

  it('each faction action affinities should sum to ~1.0', () => {
    for (const f of FACTIONS) {
      expect(validateAffinities(f)).toBe(true);
    }
  });
});
