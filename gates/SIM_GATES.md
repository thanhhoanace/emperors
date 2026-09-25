# gates/SIM_GATES.md — Emperors: Land of Chaos

## Purpose

This file contains simulation gates only.

Use it with:

```text
LOOP_RUNBOOK.md
SIMULATION_SOT.md
DESIGN.md
TECH_DESIGN.md
AGENTS.md
HANDOFF.md
```

Do not load visual or technical gate catalogs for pure simulation work unless the selected sprint explicitly requires them.

Simulation gates must verify that **Emperors: Land of Chaos** is an agent-based, event-driven grand strategy simulation, not a turn-based board game.

---

## SIM-01 — Event-driven core

Source: `SIMULATION_SOT.md`

The simulation must be driven by simulation time, event queue, active actions, and conflict resolution.

PASS when:

* state has `currentTime` or equivalent simulation-time field;
* state has `eventQueue` or equivalent scheduled event list;
* state has `activeActions` or equivalent in-progress action list;
* events include at least:

  * `time`;
  * `type`;
  * `actors`;
  * `location`;
  * `priority`;
* simulation can advance by:

  * `tick`;
  * `next_event`;
  * `next_major_event`;
* action resolution is based on time/event conditions, not fixed faction order.

FAIL when:

* core simulation is driven by `nextTurn()` as the primary loop;
* each faction takes exactly one fixed action per global turn;
* all decisions are collected first, then resolved only at “end turn”;
* state changes happen only after all factions have acted;
* simulation logic assumes fixed order like A → B → C → D.

Evidence required:

* function/file reference for simulation loop;
* sample `/state` response or equivalent state snapshot;
* sample `/simulate` response showing time/event advancement;
* command/API output if available.

Suggested files/functions to inspect:

```text
scripts/simulation.js
scripts/server.js
index.html
```

Regression checks:

* `REG-SIM-01-A`: no core `nextTurn()` loop.
* `REG-SIM-01-B`: no fixed faction-order decision loop.
* `REG-SIM-01-C`: no global “all factions decide then resolve” core model.

---

## SIM-02 — Agent independence

Source: `SIMULATION_SOT.md`

Each agent must have its own decision triggers, plans, and reactions.

PASS when:

* agents can hold independent plans;
* agents can have different strategic review timing;
* actions from multiple agents can overlap in simulation time;
* agents can react to events such as:

  * being attacked;
  * supply disruption;
  * ally betrayal;
  * enemy approaching key city;
  * opportunity to strike weakened opponent;
* simulation does not require a fixed “agent turn order”.

FAIL when:

* agents only decide at one global boundary;
* all agents are forced to take exactly one action per turn;
* agents cannot react to events outside their assigned sequence;
* agent behavior is mostly random action selection without persona/strategic trigger.

Evidence required:

* agent state sample;
* active action sample from multiple agents;
* function/file reference for agent decision trigger;
* example showing at least two concurrent or overlapping actions.

Suggested files/functions to inspect:

```text
scripts/simulation.js
personas/
world_bible.json
```

Regression checks:

* `REG-SIM-02-A`: no fixed faction order.
* `REG-SIM-02-B`: no one-action-per-agent-per-turn constraint.
* `REG-SIM-02-C`: no event-triggered reaction missing from core design.

---

## SIM-03 — Engine is source of truth

Source: `SIMULATION_SOT.md`

The deterministic engine must own state mutation. LLM or persona logic may propose plans, but the engine validates and applies state changes.

PASS when:

* LLM/persona/agent brain only proposes:

  * intent;
  * plan;
  * orders;
  * reasoning summary;
  * dialogue/narrative;
* engine validates orders before applying;
* engine applies state deltas;
* invalid orders are rejected, clamped, converted, or sent back for replan;
* impossible outcomes are blocked by engine rules;
* movement, supply, distance, ownership, and battle preconditions are enforced by code.

FAIL when:

* LLM or persona output mutates state directly;
* LLM can add troops/food/territory without validation;
* movement distance is ignored;
* supply constraints are ignored;
* battle result is pure random or pure narrative;
* state changes are applied from unvalidated free text.

Evidence required:

* validator function/file reference;
* state delta application function/file reference;
* sample accepted order;
* sample rejected/clamped/replanned order if available.

Suggested files/functions to inspect:

```text
scripts/simulation.js
scripts/server.js
personas/
```

Regression checks:

* `REG-SIM-03-A`: LLM/persona cannot mutate state directly.
* `REG-SIM-03-B`: impossible movement is rejected or clamped.
* `REG-SIM-03-C`: battle cannot be resolved by unconstrained random only.

---

## SIM-04 — Action lifecycle

Source: `SIMULATION_SOT.md`

Actions must have lifecycle state, duration, and visible consequences.

PASS when actions include:

* `actionId`;
* `type`;
* `actorFactionId` or `agentId`;
* `startTime`;
* `endTime` or `duration`;
* `status`;
* `location`;
* `target` if applicable;
* `dependencies` or cancel conditions if applicable.

Valid action statuses should include at least:

```text
planned
in_progress
blocked
cancelled
completed
failed
converted_to_conflict
```

PASS when simulation updates actions over time:

* planned actions can start;
* in-progress actions can advance;
* completed actions can emit events;
* blocked/cancelled/failed actions are preserved in history or event feed;
* action completion can create state deltas.

FAIL when:

* actions are instant-only with no duration;
* action status is not tracked;
* movement/siege/diplomacy cannot remain in progress;
* no action can be cancelled or converted into conflict;
* UI cannot know what action is currently happening.

Evidence required:

* action schema/sample;
* function/file reference for action update lifecycle;
* example action transitioning from `planned` or `in_progress` to another status.

Suggested files/functions to inspect:

```text
scripts/simulation.js
index.html
```

Regression checks:

* `REG-SIM-04-A`: no instant-only action model for all actions.
* `REG-SIM-04-B`: no missing `activeActions`.
* `REG-SIM-04-C`: no action without status.

---

## SIM-05 — Conflict detection and resolution

Source: `SIMULATION_SOT.md`

Conflict must emerge when actions collide in time, space, or intent.

PASS when engine can detect conflicts such as:

* two armies meeting on route;
* city attacked while reinforcements are arriving;
* supply route cut during campaign;
* diplomatic agreement colliding with ongoing military order;
* intrigue detected before completion;
* domestic policy causing unrest during war.

PASS when conflict resolution considers relevant factors:

* troop count;
* troop quality;
* morale;
* commander/agent skill;
* terrain;
* supply;
* fatigue;
* intelligence;
* preparation/ambush;
* random within reasonable bounds.

FAIL when:

* conflict is resolved only by random;
* conflict is resolved by faction order;
* terrain/supply/morale never matter;
* 100 troops can defeat 10,000 in open field without strong reason;
* action collisions are ignored.

Evidence required:

* conflict detection function/file reference;
* conflict resolution function/file reference;
* sample conflict object;
* sample resolved conflict event/state delta.

Suggested files/functions to inspect:

```text
scripts/simulation.js
world_bible.json
```

Regression checks:

* `REG-SIM-05-A`: conflict not resolved by fixed faction order.
* `REG-SIM-05-B`: conflict not resolved by random alone.
* `REG-SIM-05-C`: impossible victory blocked or justified by strong conditions.

---

## SIM-06 — Event model and event feed

Source: `SIMULATION_SOT.md`

Events must be structured enough for UI, replay, camera focus, and agent reactions.

PASS when event schema includes:

* `eventId`;
* `time`;
* `type`;
* `priority`;
* `actors`;
* `location`;
* `summary`;
* `visibleOnMap`;
* `stateDeltas` if applicable;
* `followUpTriggers` if applicable;
* `cameraFocus` for major/critical events if applicable.

PASS when event priority supports at least:

```text
minor
normal
major
critical
```

PASS when events can:

* update state;
* trigger agent reactions;
* show in event feed;
* show visual cue on map;
* support replay/focus for major events.

FAIL when:

* events are plain strings only;
* events have no time/location;
* major events cannot be mapped to UI;
* event feed is equivalent to “turn log” only;
* agents cannot react to events.

Evidence required:

* sample event object;
* event emitter/queue function reference;
* `/simulate` response with `newEvents` if available.

Suggested files/functions to inspect:

```text
scripts/simulation.js
scripts/server.js
index.html
```

Regression checks:

* `REG-SIM-06-A`: no plain-string-only event model.
* `REG-SIM-06-B`: no event without time/location for map-relevant event.
* `REG-SIM-06-C`: no major event without visual/camera metadata if applicable.

---

## SIM-07 — MOCK mode preserves simulation model

Source: `SIMULATION_SOT.md` + `TECH_DESIGN.md`

MOCK mode must demonstrate the same event-driven architecture without requiring API keys.

PASS when MOCK mode can produce:

* simulation time advancement;
* active actions;
* event queue;
* army movement;
* at least one conflict or battle event;
* faction stat changes;
* major/critical event priority;
* possible winner/end condition;
* data suitable for map visual cues.

FAIL when:

* MOCK mode is just random text;
* MOCK mode only simulates turn-based decisions;
* MOCK mode cannot advance without LLM;
* MOCK mode returns data that UI cannot visualize;
* MOCK mode bypasses engine validation.

Evidence required:

* MOCK mode configuration;
* sample `/state`;
* sample `/simulate`;
* function/file reference for MOCK event/action generation.

Suggested files/functions to inspect:

```text
scripts/simulation.js
scripts/server.js
package.json
```

Regression checks:

* `REG-SIM-07-A`: MOCK mode does not require API key.
* `REG-SIM-07-B`: MOCK mode is not turn-based.
* `REG-SIM-07-C`: MOCK mode returns structured events/actions.

---

## Default Simulation Sprint

Use this unless user specifies otherwise:

```text
Sprint: SIM-01 + SIM-02 + SIM-03
```

Goal:

```text
Ensure the simulation core is event-driven, agents are independent, and the engine remains the source of truth.
```

Out of scope:

* visual redesign;
* terrain/map rendering;
* asset replacement;
* UI panel styling;
* new LLM provider;
* database/auth/multiplayer;
* package/dependency changes unless required by TECH gates.

Required evidence:

```text
/state response or equivalent state snapshot
/simulate response or equivalent simulation step
function/file references
verification command output
```

---

## Event/Action Sprint

Use when the user asks to make simulation visible on the map or prepare for action visualization.

```text
Sprint: SIM-04 + SIM-05 + SIM-06
```

Goal:

```text
Ensure actions have lifecycle, conflicts emerge from collisions, and events are structured for UI/camera/replay.
```

Out of scope:

* visual polish;
* terrain rebuild;
* asset pipeline changes;
* LLM provider changes.

---

## MOCK Sprint

Use when the user asks to test/demo without API key.

```text
Sprint: SIM-07 + SIM-01 + SIM-06
```

Goal:

```text
Ensure MOCK mode demonstrates the real event-driven model with structured events/actions.
```

Out of scope:

* real LLM integration;
* visual redesign;
* asset replacement.

---

## Simulation Report Addendum

For simulation loops, include this in the final report from `LOOP_RUNBOOK.md`:

```text
Simulation evidence:
- /state output:
- /simulate output:
- activeActions sample:
- eventQueue sample:
- newEvents sample:
- conflict sample:

Selected SIM gates:
- SIM-xx: PASS/FAIL/UNKNOWN

Regression checks:
- REG-SIM-xx: PASS/FAIL/UNKNOWN

Engine boundary:
- LLM/persona mutates state directly: yes/no/unknown
- engine validation function:
- state delta application function:
```
