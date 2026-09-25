# visual_specs README

> ⚠️ **Consistency note (2026-06-20):** these shards predate the current build and may reference removed pieces or old grid/asset choices. `VISUAL_SOT.md` is authoritative; if a shard disagrees, the shard is wrong. See also `PLAN_TERRAIN_C1C5.md` for the active task list.

## Purpose

This directory contains task-scoped visual specs for agents. Each file is intentionally small and implementation-oriented.

Agents should not preload every file. Pick only the shards matching the current task, then keep changes inside that scope.

## Agent Workflow

1. Read `VISUAL_SOT.md`.
2. Pick relevant shard(s) from the routing table.
3. Read `gates/VISUAL_GATES.md` and select max 3 gates.
4. Inspect current implementation files/functions.
5. Write a root-cause diagnosis in terms of files/functions/data.
6. Patch only the selected visual domain.
7. Verify with screenshots and `window.__visualAudit()` if renderer changed.
8. Update `HANDOFF.md` LOOP_MEMORY.

## Shard Format

Each shard uses this structure:

```text
Use When
Read With
Target Read
Three.js Implementation Notes
Data Inputs
Anti-patterns
Audit Fields
Required Evidence
```

## Cross-Cutting Rules

* Map is the product surface. Do not solve visual tasks by adding panels.
* Terrain must read before labels.
* Actions must appear on the map, not only in event feed text.
* Unknown/fog-of-war areas may be subdued, but not unreadable.
* All repeated nature/building props should be batched, merged, or instanced when counts are high.
* Every visual layer must have an audit path, even if the audit is approximate.

## Common Three.js Layer Names

Recommended scene graph groups:

```text
terrainGroup
waterGroup
mountainGroup
forestGroup
settlementGroup
roadGroup
borderGroup
unitGroup
actionGroup
labelGroup
uiOverlay
```

Keep names stable so `window.__visualAudit()` can count and validate them.
