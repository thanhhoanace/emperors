# AGENTS.md — Emperors: Land of Chaos

> ⚠️ **Consistency note (2026-06-20):** some references here are stale (`index.html`, `scripts/server.js`, `localhost:3000`, `160×120`, KayKit hex ground, `hexSurface`). Authoritative now: `VISUAL_SOT.md`, `DESIGN.md`, `HANDOFF.md`, `PLAN_TERRAIN_C1C5.md`, `assets/README.md`. Current stack: Vite + Three.js, `terrain.html` → `src/main.js`, `npm run dev`, grid pointy-top 140×150.

## Project

Official name: **Emperors: Land of Chaos**
Subtitle: **Mô phỏng quân chủ xuyên không thời Tam Quốc**

## Dev Server

**Active:** `npm run dev` → Vite trên port 5173, entry point `terrain.html`

Bản Express cũ (port 3000) đã chuyển vào `_backup/`. Không sử dụng, không import từ `_backup/`.

```text
_backup/
├── index.html        # Frontend cũ (Express)
└── scripts/
    ├── server.js     # Express server cũ
    └── simulation.js # Simulation engine cũ
```

## Source of Truth

| Topic                  | Source               |
| ---------------------- | -------------------- |
| Product/game direction | `DESIGN.md` |
| Simulation rules       | `SIMULATION_SOT.md`  |
| Visual/map/UI rules    | `VISUAL_SOT.md` + `visual_specs/**` |
| Technical architecture | `TECH_DESIGN.md`     |
| Agent workflow         | `LOOP_RUNBOOK.md`    |
| Progress/handoff       | `HANDOFF.md`         |
| Task order             | `PLAN.md`            |

## Required Rule

For non-trivial visual, simulation, or technical work, read `LOOP_RUNBOOK.md` first.

Do not one-shot patch and claim done.

Use this loop:

```text
Read SOT
→ Load relevant gates
→ Read LOOP_MEMORY
→ Observe implementation/runtime
→ Diagnose root cause
→ Patch
→ Verify
→ Update LOOP_MEMORY
→ Decide
```

Max loops per task: **3**.

## Gate Files

Load only the relevant gate file:

```text
Visual work      → gates/VISUAL_GATES.md
Simulation work  → gates/SIM_GATES.md
Technical work   → gates/TECH_GATES.md
```

Do not preload every gate file for every task.

## Critical Rules

* Derive goals from SOT, not from the latest screenshot.
* Screenshots are evidence only.
* Regression checks are symptoms, not the north star.
* Visual tasks require screenshot evidence.
* For visual work, screenshot capture is mandatory.
* If `tools/capture.js`, `window.__SCENE_READY`, or `window.__setView(name)` is missing, run the TECH-05 sprint from `gates/TECH_GATES.md` before any visual sprint.
* Do not mark visual gates PASS without runtime screenshot evidence.
* Do not repeat a failed approach recorded in `HANDOFF.md`.
* Do not only tune parameters for structural tasks.
* Stop early if stuck.
* Do not change stack or add dependencies without approval.
* Do not add assets without source/license.
* Do not use Civilization VI assets.
* Do not reintroduce turn-based language.
* Do not say “done” unless selected gates pass with evidence.

## Required Final Report

Use the report format from `LOOP_RUNBOOK.md`.

If verification was not run, say so.
If gates fail, say FAIL.
If visual quality is subjective, request user art approval.
