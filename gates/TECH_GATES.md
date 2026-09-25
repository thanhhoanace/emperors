# gates/TECH_GATES.md — Emperors: Land of Chaos

## Purpose

This file contains technical gates only.

Use it with:

```text
LOOP_RUNBOOK.md
TECH_DESIGN.md
AGENTS.md
HANDOFF.md
```

Do not load visual/simulation gate catalogs for pure technical work.

---

## TECH-03 — Runtime verification

Source: `TECH_DESIGN.md`

The app must remain runnable and verifiable after every non-trivial change.

PASS when:

* server code passes syntax check;
* simulation code passes syntax check;
* extracted frontend JS passes syntax check if extractor exists;
* local app opens at `http://localhost:3000/`;
* browser console has no fatal runtime errors;
* API smoke test passes when simulation/API was touched.

Required commands:

```bash
node --check scripts/server.js
node --check scripts/simulation.js
```

If available:

```bash
node tools/extract-index-js.js > /tmp/index.extracted.js
node --check /tmp/index.extracted.js
```

When API/simulation is touched:

```bash
curl http://localhost:3000/state

curl -X POST http://localhost:3000/simulate \
  -H "Content-Type: application/json" \
  -d '{"mode":"next_event","speed":1}'
```

FAIL when:

* syntax error exists;
* server cannot start;
* browser console has fatal errors;
* asset 404 affects runtime map rendering;
* GLTF parse error occurs;
* API JSON parse error occurs;
* unhandled promise rejection occurs.

Evidence required:

* command output;
* browser/capture console summary;
* failing command output if failed.

---

## TECH-05 — Runtime observation tooling

Source: `TECH_DESIGN.md` + `LOOP_RUNBOOK.md`

Visual loop must have automated runtime screenshot capture.

This is a prerequisite for visual gates.

PASS when:

* `tools/capture.js` exists;
* it supports `--view overview`;
* it supports `--view strategy`;
* it supports `--view close`;
* it supports `--out <path>`;
* it connects to `http://localhost:3000/` by default;
* it waits for the Three.js scene to be ready;
* it can switch camera/view before screenshot;
* it saves a screenshot file;
* it exits non-zero on failure;
* it reports console/page errors;
* `window.__visualAudit()` exists and returns valid JSON;
* audit JSON is printed to stdout and saved as `.audit.json` next to screenshot;
* capture exits non-zero if `window.__visualAudit` is missing.

Required CLI:

```bash
node tools/capture.js --view overview --out screenshots/overview.png
node tools/capture.js --view strategy --out screenshots/strategy.png
node tools/capture.js --view close --out screenshots/close.png
```

### Required app hooks

Because the map is WebGL/Three.js and loads asynchronously, normal page load is not enough.

The app must expose these hooks on `window`:

```js
window.__SCENE_READY = false;
window.__setView = async function setView(name) {
  // name: overview | strategy | close
};
window.__visualAudit = function visualAudit() {
  // returns structured JSON with scene metrics for non-vision agent verification
};
```

`window.__SCENE_READY` must become `true` only after:

* Three.js scene exists;
* camera exists;
* renderer has rendered at least one frame;
* critical terrain/map assets or fallbacks are ready;
* default map is visible.

`window.__setView(name)` must:

* accept `overview`, `strategy`, `close`;
* set camera position/zoom/target for that view;
* update controls if needed;
* return a Promise or complete synchronously;
* set `window.__CURRENT_VIEW = name`.

Recommended optional hook:

```js
window.__CAPTURE_READY = true;
```

If present, capture tooling may wait for it after view change.

### Screenshot evidence rule

A visual gate cannot be marked PASS without screenshot evidence.

If `tools/capture.js` is missing:

* selected visual gates must be `UNKNOWN`;
* run a TECH-05 sprint first;
* do not claim visual work is done.

### Playwright dependency rule

If Playwright is already installed, use it.

If Playwright is not installed:

* do not silently add dependency if project policy forbids stack/dependency changes;
* ask user or report that TECH-05 is blocked by missing Playwright;
* recommended install command only after approval:

```bash
npm i -D playwright
npx playwright install chromium
```

### Mechanical evaluator direction

For now, screenshot is evidence and agent/human evaluates it.

Future hardening may add mechanical checks:

* image file exists and non-zero;
* black pixel ratio threshold for mountain regions;
* label count exported from app;
* visible canvas size check;
* average terrain saturation check.

These checks are optional until implemented, but preferred over subjective-only evaluation.

FAIL when:

* screenshot captures blank canvas;
* screenshot is taken before scene is ready;
* view cannot be changed reliably;
* screenshot path is not created;
* fatal console/page errors occur;
* capture script only waits for page load but not `__SCENE_READY`.

Evidence required:

* screenshot path;
* command output;
* console/page error summary;
* current view name;
* confirmation that `__SCENE_READY === true`;
* audit JSON output (printed or file path);
* confirmation that `__visualAudit()` returned without `missing: true`.

---

## Default Technical Sprint

Use when runtime observation tooling is missing:

```text
Sprint: TECH-05 + TECH-03
```

Goal:

```text
Create runtime screenshot capture tooling so visual loops can close feedback with screenshot evidence.
```

Out of scope:

* visual redesign;
* simulation logic;
* LLM logic;
* asset replacement;
* new map features.

Required output:

```text
tools/capture.js
app hooks: window.__SCENE_READY and window.__setView(name)
verification commands
sample screenshots
```

---

## Technical Report Addendum

For technical loops, include this in the final report:

```text
TECH gates:
- TECH-03 Runtime verification: PASS/FAIL/UNKNOWN
- TECH-05 Runtime observation tooling: PASS/FAIL/UNKNOWN

Commands:
- node --check scripts/server.js:
- node --check scripts/simulation.js:
- capture overview:
- capture strategy:
- capture close:

Runtime hooks:
- window.__SCENE_READY: present/missing
- window.__setView: present/missing
- window.__CURRENT_VIEW after capture:

Blocking issues:
- ...
```
