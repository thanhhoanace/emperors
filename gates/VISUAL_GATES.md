# gates/VISUAL_GATES.md — Emperors: Land of Chaos

## Purpose

This file contains visual gates only.

Use it with:

```text
LOOP_RUNBOOK.md
VISUAL_SOT.md
DESIGN.md
TECH_DESIGN.md
```

Do not load simulation or technical gate catalogs for pure visual work.

For implementation work, also load only the relevant shard(s) from `visual_specs/`:

```text
terrain readability      -> visual_specs/terrain/terrain_base.md
mountains                -> visual_specs/terrain/mountains.md
forests/jungle           -> visual_specs/terrain/forests_jungle.md
rivers/coast/water       -> visual_specs/terrain/rivers.md + visual_specs/terrain/coast_sea_lakes.md
settlements/cities       -> visual_specs/settlements/city_footprint.md
roads/routes             -> visual_specs/settlements/roads_routes.md
armies/actions/events    -> visual_specs/units_actions/*.md
labels/borders/HUD       -> visual_specs/ui/*.md
runtime verification     -> visual_specs/verification/runtime_visual_verification.md
```

---

## Non-Vision Agent Rule

If the active agent cannot inspect images, screenshot evidence alone is not enough for PASS.

For non-vision agents:

* mechanical regression checks must be verified through `window.__visualAudit()` JSON;
* aesthetic gates must be reported as `NEEDS_HUMAN_REVIEW` unless a vision-capable reviewer confirms them.

Examples:

```text
REG-VIS-02-B no pure black mountain material
→ can PASS from audit JSON if mountains.pureBlackMaterialCount === 0

VIS-02 mountains read as natural barriers
→ can be LIKELY_PASS from audit JSON, but final visual approval requires human/vision review
```

---

## VIS-01 — Terrain readability

Source: `VISUAL_SOT.md`

Required shards:

```text
visual_specs/terrain/terrain_base.md
visual_specs/terrain/rivers.md
visual_specs/terrain/coast_sea_lakes.md
```

Terrain must read before labels.

PASS when:

* grass/plains/desert/forest/mountain/water are visually distinct;
* map is not mostly pale beige/gray;
* overview zoom shows macro geography;
* terrain has enough depth, light, and shadow;
* hex/grid/debug overlay does not dominate.

FAIL when:

* map looks like flat parchment;
* biome is only known by text label;
* hex platform look dominates;
* terrain color is washed out.

Evidence required:

* `screenshots/overview.png`;
* function/material reference for terrain renderer.

Regression checks:

* `REG-VIS-01-A`: map not mostly pale beige/gray.
* `REG-VIS-01-B`: grid/platform does not dominate.

## VIS-02 — Mountains as natural barriers

Source: `VISUAL_SOT.md`

Required shards:

```text
visual_specs/terrain/mountains.md
visual_specs/terrain/terrain_base.md
```

Mountains must read as terrain features and strategic barriers.

PASS when:

* mountains form ridges/chains;
* material is gray/rocky, with light/shadow;
* footprint blends into terrain;
* mountains create chokepoints or geographic separation;
* mountain scale fits the terrain.

FAIL when:

* cones/pyramids/blocks stand alone;
* pure black material is used;
* mountain looks like monument/alien object;
* mountain has giant base plate;
* mountain object floats above terrain.

Evidence required:

* `screenshots/overview.png`;
* close/strategy screenshot near mountain if available;
* mountain renderer function name.

Regression checks:

* `REG-VIS-02-A`: no black pyramid/cone mountain.
* `REG-VIS-02-B`: no pure black mountain material.
* `REG-VIS-02-C`: no giant base plate under mountain.

## VIS-03 — Forest/jungle as biome mass

Source: `VISUAL_SOT.md`

Required shards:

```text
visual_specs/terrain/forests_jungle.md
visual_specs/terrain/terrain_base.md
```

Forests and jungles must read as biome masses from overview.

PASS when:

* forest appears as green mass, not dots;
* canopy clusters are visible;
* trees vary scale/rotation/density;
* center is denser than edge;
* forest does not follow perfect grid pattern.

FAIL when:

* trees look like cyan particles;
* one tiny tree per hex;
* forest is invisible at overview;
* trees are evenly spaced.

Evidence required:

* `screenshots/overview.png`;
* forest renderer function name.

Regression checks:

* `REG-VIS-03-A`: no cyan dot forest.
* `REG-VIS-03-B`: no evenly spaced tree grid.

## VIS-04 — Settlement footprint

Source: `VISUAL_SOT.md`

Required shards:

```text
visual_specs/settlements/city_footprint.md
visual_specs/settlements/walls_gates.md
visual_specs/settlements/houses_districts_farms.md
visual_specs/settlements/roads_routes.md
```

Cities must be settlement clusters, not single icons.

PASS when city has:

* core building;
* small houses;
* road/path;
* wall/gate or boundary;
* farm/settlement footprint;
* faction banner;
* label plaque.

FAIL when:

* one giant pagoda represents the city;
* standalone brown monolith appears;
* city marker floats on terrain;
* individual city object is oversized.

Evidence required:

* city screenshot;
* settlement renderer function name.

Regression checks:

* `REG-VIS-04-A`: no standalone brown monolith debug prop.
* `REG-VIS-04-B`: no giant single-object city.

## VIS-05 — Overlay hierarchy

Source: `VISUAL_SOT.md`

Required shards:

```text
visual_specs/ui/labels.md
visual_specs/ui/borders_ownership.md
visual_specs/ui/hud_layout.md
```

Borders, labels, icons, and UI must support the map.

PASS when:

* borders are subtle;
* labels have priority;
* labels have collision handling or strict cap;
* overview shows only major labels;
* grid is faint;
* selected/hover/focus can increase emphasis.

FAIL when:

* polygon debug lines dominate;
* label cloud dominates;
* all labels show at once;
* border covers terrain;
* UI panel hides map.

Evidence required:

* `screenshots/overview.png`;
* label mode/count evidence;
* label/border renderer function name.

Regression checks:

* `REG-VIS-05-A`: overview labels do not dominate.
* `REG-VIS-05-B`: no dense overlapping label cluster.

## VIS-06 — Event/action readability

Source: `VISUAL_SOT.md` + `SIMULATION_SOT.md`

Required shards:

```text
visual_specs/units_actions/armies.md
visual_specs/units_actions/movement_paths.md
visual_specs/units_actions/event_markers.md
visual_specs/ui/labels.md
```

Major simulation events must have visual cues.

PASS when:

* movement has path/arrow/progress;
* battle has marker/pulse;
* siege has ring;
* diplomacy has soft line;
* domestic/intrigue has marker;
* camera can focus major event.

FAIL when:

* major event only appears in text log;
* action does not appear on map;
* user must read log to understand what happened.

Evidence required:

* screenshot of active action;
* event/action renderer function name;
* sample event/action state.

## Default Visual Sprint

Use this unless user specifies otherwise:

```text
Sprint: VIS-01 + VIS-02 + VIS-03
```

Out of scope for default sprint:

* settlement rebuild;
* action/event arrows;
* backend simulation;
* LLM logic;
* new libraries.

## Visual Report Addendum

For visual loops, include this in final report:

```text
Screenshots:
- overview:
- strategy:
- close:

Selected VIS gates:
- VIS-xx: PASS/FAIL/UNKNOWN

Regression checks:
- REG-xx: PASS/FAIL/UNKNOWN

User art approval:
- required: yes/no
- notes:
```
