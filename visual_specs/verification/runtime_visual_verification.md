# Runtime Visual Verification

## Use When

Use for any visual implementation sprint, screenshot capture, visual audit, view presets, and final visual reports.

## Read With

* `LOOP_RUNBOOK.md`
* `gates/VISUAL_GATES.md`
* `TECH_DESIGN.md` Visual Audit Contract

## Required Runtime Hooks

The app must expose:

```js
window.__SCENE_READY
window.__setView(name)
window.__visualAudit()
```

`window.__SCENE_READY` must become `true` only after the Three.js scene has rendered at least one visible frame with required assets or legal fallbacks.

`window.__setView(name)` must support:

```text
overview
strategy
close
```

`window.__visualAudit()` must return JSON and must not throw.

## Required Screenshots

```bash
node tools/capture.js --view overview --out screenshots/overview.png
node tools/capture.js --view strategy --out screenshots/strategy.png
node tools/capture.js --view close --out screenshots/close.png
```

Each capture should also produce an audit JSON file.

## Audit Contract

The audit should include only fields that the current implementation can compute honestly. Missing fields must be documented rather than faked.

Recommended top-level keys:

```text
sceneReady
view
terrain
mountains
forests
water
roads
settlements
armies
actions
events
borders
labels
ui
assets
```

## PASS Rules

Mechanical PASS can come from command output and audit JSON.

Aesthetic PASS requires vision-capable review or user approval. If not available, report:

```text
NEEDS_HUMAN_REVIEW
```

## Anti-patterns

* claiming visual PASS without screenshot evidence;
* using screenshots as goal instead of SOT evidence;
* adding audit fields with hardcoded passing values;
* marking subjective quality PASS without human/vision review;
* ignoring browser console errors.

## Required Final Evidence

* screenshot paths;
* audit JSON paths;
* selected gates and shards;
* renderer functions/groups changed;
* command verification output;
* known subjective items needing art approval.
