# LOOP_RUNBOOK.md — Emperors: Land of Chaos

> ⚠️ **Consistency note (2026-06-20):** some references here are stale (`index.html`, `scripts/server.js`, `localhost:3000`, `160×120`, KayKit hex ground, `hexSurface`). Authoritative now: `VISUAL_SOT.md`, `DESIGN.md`, `HANDOFF.md`, `PLAN_TERRAIN_C1C5.md`, `assets/README.md`. Current stack: Vite + Three.js, `terrain.html` → `src/main.js`, `npm run dev`.

## 0. Purpose

This file defines the compact loop protocol for agents working on **Emperors: Land of Chaos**.

Keep this file short.

Domain-specific gates and sprint templates live in:

```text
gates/VISUAL_GATES.md
gates/SIM_GATES.md
gates/TECH_GATES.md
```

Core principle:

```text
Do not derive goals from the latest screenshot.
Derive goals from SOT.
Use screenshots only as evidence.
```

## 1. Loop Type

This project uses a **SOT-derived Evaluator-Optimizer loop**.

```text
Optimizer = patch implementation
Evaluator = verify selected gates with evidence
```

A valid loop requires:

```text
Goal
→ Toolset
→ Memory
→ Act
→ Observe
→ Reason
→ Decide
→ Repeat / Stop
```

If runtime observe or loop memory is missing, the loop is incomplete.

## 2. Required Loop

For every non-trivial task:

```text
1. Read SOT
2. Load relevant gate file
3. For visual work, load only the relevant `visual_specs/**` shard(s)
4. Select max 3 SOT gates
5. Read LOOP_MEMORY from HANDOFF.md
6. Observe implementation and runtime
7. Diagnose root cause
8. Patch in scope
9. Verify with commands and runtime evidence
10. Update LOOP_MEMORY
11. Decide: stop / repeat / stuck
```

Max loops per task: **3**.

Do not do:

```text
read prompt → edit code → claim done
```

## 3. Source of Truth

| Topic                  | Source               |
| ---------------------- | -------------------- |
| Product direction      | `DESIGN.md` |
| Simulation rules       | `SIMULATION_SOT.md`  |
| Visual rules           | `VISUAL_SOT.md`      |
| Technical architecture | `TECH_DESIGN.md`     |
| Agent coordination     | `AGENTS.md`          |
| Loop protocol          | `LOOP_RUNBOOK.md`    |
| Progress/memory        | `HANDOFF.md`         |
| Task order             | `PLAN.md`            |

If conflict remains after checking SOT, do not guess. Update `HANDOFF.md` and ask user.

## 4. Domain Gate Files

Do not duplicate domain sprint templates in this runbook.

Load the relevant gate file just-in-time:

```text
Visual work      → gates/VISUAL_GATES.md
Simulation work  → gates/SIM_GATES.md
Technical work   → gates/TECH_GATES.md
```

Examples:

* Default visual sprint lives in `gates/VISUAL_GATES.md`.
* Runtime observation/capture sprint lives in `gates/TECH_GATES.md`.
* Simulation event-loop sprint lives in `gates/SIM_GATES.md`.

`LOOP_RUNBOOK.md` only defines the loop protocol.

## 5. Loop Modes

### Visual Loop

Read:

```text
DESIGN.md
VISUAL_SOT.md
TECH_DESIGN.md
gates/VISUAL_GATES.md
HANDOFF.md
LOOP_RUNBOOK.md
```

Visual Loop requires screenshot evidence.

Visual Loop also requires task-scoped specs:

1. Read `VISUAL_SOT.md` as router.
2. Read `visual_specs/README.md`.
3. Read only the shard(s) matching the touched domain.
4. Do not preload every visual shard.

Before marking any visual gate PASS:

1. Confirm `tools/capture.js` exists.
2. Confirm the app exposes:

   * `window.__SCENE_READY`
   * `window.__setView(name)`
3. Capture at least:

   * `screenshots/overview.png`

If any of the above is missing, do not continue the visual sprint.

Switch to the TECH sprint defined in `gates/TECH_GATES.md`:

```text
Sprint: TECH-05 + TECH-03
```

### Simulation Loop

Read:

```text
DESIGN.md
SIMULATION_SOT.md
TECH_DESIGN.md
gates/SIM_GATES.md
HANDOFF.md
LOOP_RUNBOOK.md
```

Requires API/runtime evidence.

### Technical Loop

Read:

```text
TECH_DESIGN.md
gates/TECH_GATES.md
HANDOFF.md
LOOP_RUNBOOK.md
```

Requires command output.

## 6. Requirement IDs

Use prefixes:

```text
DES   = DESIGN.md
SIM   = SIMULATION_SOT.md
VIS   = VISUAL_SOT.md
TECH  = TECH_DESIGN.md
REG   = regression check
```

Primary gates are:

```text
DES / SIM / VIS / TECH
```

Regression checks are symptoms only.

Example:

```text
VIS-02 = Mountains as natural barriers
REG-VIS-02-A = no black pyramid/cone mountain
```

Do not turn regression checks into the main goal.

## 7. Traceability Matrix

Before patching, create a short matrix only for selected gates:

```text
Requirement ID | Source | Current implementation | Pass/Fail/Unknown | Evidence | Files/functions
```

Example:

```text
VIS-02 | VISUAL_SOT.md | mountains use black cone primitives | FAIL | overview screenshot | createMountainRidgeGroup()
```

## 8. Loop Memory

Use `HANDOFF.md`.

If missing, add:

```md
## LOOP_MEMORY

### Attempts

| Time | Loop | Gate | Approach | Result | Reason | Files/functions |
|---|---:|---|---|---|---|---|

### Failed Approaches

| Gate | Approach | Why it failed | Do not repeat |
|---|---|---|---|

### Current Hypotheses

| Gate | Root cause hypothesis | Confidence | Evidence |
|---|---|---:|---|
```

Rules:

* Read `LOOP_MEMORY` before patching.
* Update it after every loop.
* Do not repeat an approach already marked failed.
* If the same gate fails twice for the same reason, trigger Stuck Detection.

## 9. Stuck Detection

Stop early if any condition is true:

* Same gate fails with same reason 2 loops in a row.
* New patch is only parameter tuning of a failed patch.
* Verification fails to run 2 times.
* Fixing one selected gate breaks another selected gate.
* Responsible function/file cannot be found after 2 inspections.
* Visual screenshot capture cannot run after 2 tries.
* Patch needs out-of-scope stack/asset change.

When stuck, stop and report:

```text
Stuck detected:
- gate:
- repeated failure:
- attempted approaches:
- why exhausted:

Option A:
- approach:
- risk:

Option B:
- approach:
- risk:

User decision needed:
- ...
```

## 10. Diagnose Requirement

Before patching, write root cause.

Bad:

```text
mountain bị đen
```

Good:

```text
VIS-02 fails because createMountainRidgeGroup() uses ConeGeometry + pure black material, creating monument-like pyramids instead of rocky terrain ridges. Patch target: replace geometry/material and add footprint blending.
```

Rules:

* Root cause must point to file/function when possible.
* Patch must target root cause, not symptom.
* If root cause is unknown, mark gate UNKNOWN and inspect more.

## 11. Runtime Observation

Syntax check is necessary but not enough.

Visual tasks require screenshot evidence + structured runtime audit JSON.

For non-vision agents, screenshot is an artifact, not the evaluator.
The evaluator must use:

* command output;
* browser console summary;
* `window.__visualAudit()` JSON;
* human art approval for subjective visual quality.

```bash
node tools/capture.js --view overview --out screenshots/overview.png
```

Recommended:

```bash
node tools/capture.js --view strategy --out screenshots/strategy.png
node tools/capture.js --view close --out screenshots/close.png
```

Capture will also produce:

```text
screenshots/overview.audit.json
screenshots/strategy.audit.json
screenshots/close.audit.json
```

If `tools/capture.js` does not exist:

* visual gates are UNKNOWN, not PASS;
* run the TECH-05 sprint from `gates/TECH_GATES.md`.

If `window.__visualAudit` is missing, capture will fail (exit 4) for visual sprint.

The app must expose:

```js
window.__SCENE_READY
window.__setView(name)
```

`window.__SCENE_READY` must become `true` only after the Three.js scene has rendered at least one visible frame.

`window.__setView(name)` must support:

```text
overview
strategy
close
```

## 12. Verification

Always run relevant checks.

Technical/simulation:

```bash
node --check scripts/server.js
node --check scripts/simulation.js
```

If available:

```bash
node tools/extract-index-js.js > /tmp/index.extracted.js
node --check /tmp/index.extracted.js
```

Simulation smoke test when relevant:

```bash
curl http://localhost:3000/state

curl -X POST http://localhost:3000/simulate \
  -H "Content-Type: application/json" \
  -d '{"mode":"next_event","speed":1}'
```

Visual runtime:

```bash
node tools/capture.js --view overview --out screenshots/overview.png
```

Browser console must have no fatal:

```text
syntax error
asset 404
GLTF parse error
unhandled promise rejection
API JSON parse error
```

## 13. Patch Rules

Stay inside selected gates.

Do not:

* fix unrelated layers;
* change stack without approval;
* add assets without source/license;
* break MOCK mode;
* bring back turn-based language.

Parameter tuning is allowed only after structural fix.

Fail example:

```text
changed height multiplier, fog, saturation, density
```

Pass example:

```text
implemented forest mass renderer + tuned density
```

## 14. Success Termination

DONE is valid only when:

1. All selected SOT gates PASS.
2. All selected regression checks PASS.
3. PASS has evidence:

   * command output for tech/simulation;
   * screenshot path for visual;
   * file/function evidence for implementation.
4. No obvious regression outside scope.
5. `HANDOFF.md` LOOP_MEMORY updated.
6. Final report completed.
7. Visual subjective quality is marked as requiring user art approval.

If any item is missing, do not say done.

## 15. Failure Termination

Stop and report failure when:

* max 3 loops reached;
* Stuck Detection triggers;
* verification cannot run;
* screenshot capture cannot run for visual gates;
* required dependency/asset/stack change needs approval;
* root cause remains unknown after 2 inspections.

## 16. Required Final Report Format

Every loop task must end with this format:

```text
Loop summary:
- mode:
- loops run:
- files changed:

SOT gates selected:
- ...

Traceability:
- Requirement ID | Source | Current implementation | Pass/Fail/Unknown | Evidence | Files/functions

Loop memory:
- previous failed approaches considered:
- new attempt recorded in HANDOFF.md: yes/no

Root cause diagnosis:
- Gate:
  Symptom:
  Root cause:
  Patch target:

Implemented:
- ...

Runtime observation:
- screenshot overview:
- screenshot strategy:
- screenshot close:
- API/runtime evidence:

Visual audit JSON:
- overview audit:
- strategy audit:
- close audit:

Vision capability:
- agent can inspect images: yes/no

Human art approval:
- required: yes/no
- reason:

Regression checks:
- ...

Verification:
- node --check scripts/server.js:
- node --check scripts/simulation.js:
- extracted index JS check:
- API/browser check:
- browser console:

Gate results:
- ...

Stuck detection:
- triggered: yes/no
- reason if yes:

Remaining failures:
- ...

Decision:
- stop because gates passed / continue loop / stopped after max loops / stuck and needs user decision

Next recommended sprint:
- ...
```

Do not write “all done” unless every selected gate passes with evidence.

## 17. Forbidden

Agent must not:

* derive goal only from latest screenshot;
* use regression gate as north star;
* do one-shot patch and claim done;
* only tune parameters for structural visual tasks;
* repeat a failed approach recorded in `LOOP_MEMORY`;
* ignore stuck detection;
* mark visual gate PASS without screenshot evidence;
* change stack without approval;
* add asset without license/source;
* break MOCK mode;
* bring back turn-based language;
* hide failed verification.

## 18. Final Principle

Correct direction:

```text
SOT → Gates → Runtime Observe → Root Cause → Patch → Verification → Memory → Decision
```

Wrong direction:

```text
Screenshot defect → Random fix → Claim done
```

The user remains final art director and product owner.

Agent is responsible for:

* traceability;
* root-cause discipline;
* implementation;
* runtime observation;
* loop memory;
* stuck detection;
* honest verification.
