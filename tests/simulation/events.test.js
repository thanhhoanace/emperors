import { describe, it, expect } from 'vitest';
import {
  SimEventBus,
  EventType,
  EventSeverity,
  ActionStatus,
  ArmyStatus,
  createEvent,
  createActionProposal,
} from '../../src/simulation/events.js';

describe('EventType', () => {
  it('should have military event types', () => {
    expect(EventType.ARMY_CREATED).toBe('army_created');
    expect(EventType.BATTLE_STARTED).toBe('battle_started');
    expect(EventType.BATTLE_RESOLVED).toBe('battle_resolved');
  });

  it('should have action lifecycle types', () => {
    expect(EventType.ACTION_PROPOSED).toBe('action_proposed');
    expect(EventType.ACTION_STARTED).toBe('action_started');
    expect(EventType.ACTION_COMPLETED).toBe('action_completed');
  });
});

describe('SimEventBus', () => {
  it('should emit and receive events', () => {
    const bus = new SimEventBus();
    const received = [];
    bus.on(EventType.ARMY_CREATED, (e) => received.push(e));

    const event = createEvent({
      type: EventType.ARMY_CREATED,
      severity: EventSeverity.MEDIUM,
      headline: 'Test army created',
      factionId: 'qin',
      time: 10,
    });
    bus.emit(event);

    expect(received).toHaveLength(1);
    expect(received[0].headline).toBe('Test army created');
  });

  it('should store recent events', () => {
    const bus = new SimEventBus();
    for (let i = 0; i < 25; i++) {
      bus.emit(createEvent({
        type: EventType.SIMULATION_TICK,
        severity: EventSeverity.LOW,
        time: i,
      }));
    }
    const recent = bus.getRecent(20);
    expect(recent.length).toBeLessThanOrEqual(20);
  });

  it('should reset cleanly', () => {
    const bus = new SimEventBus();
    bus.emit(createEvent({ type: EventType.SIMULATION_TICK, severity: EventSeverity.LOW, time: 1 }));
    bus.reset();
    expect(bus.getRecent(10)).toHaveLength(0);
  });
});

describe('ActionStatus', () => {
  it('should have correct lifecycle states', () => {
    expect(ActionStatus.PROPOSED).toBe('proposed');
    expect(ActionStatus.VALIDATED).toBe('validated');
    expect(ActionStatus.ACTIVE).toBe('active');
    expect(ActionStatus.COMPLETED).toBe('completed');
    expect(ActionStatus.FAILED).toBe('failed');
  });
});

describe('ArmyStatus', () => {
  it('should have correct states', () => {
    expect(ArmyStatus.IDLE).toBe('idle');
    expect(ArmyStatus.MARCHING).toBe('marching');
    expect(ArmyStatus.RETREATING).toBe('retreating');
  });
});
