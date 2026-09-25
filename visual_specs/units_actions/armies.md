# Armies

## Use When

Use for army markers, miniatures, banners, facing, status icons, scale, selection rings, and unit readability.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-06
* `visual_specs/units_actions/movement_paths.md`
* `visual_specs/ui/borders_ownership.md`

## Target Read

An army must be readable on any terrain at strategy zoom:

* faction identity;
* facing/direction;
* state: idle, marching, fighting, retreating, sieging, supply issue;
* selected/focused emphasis when relevant.

## Three.js Implementation Notes

* Use grouped miniatures plus banner, or a compact banner/token if performance requires.
* Parent army visuals under `unitGroup`.
* Keep army marker above terrain and below UI/labels.
* Use faction color on base/banner; do not recolor the whole terrain around it.
* Use billboarding only for 2D labels/icons, not for all 3D unit forms.
* Selection should use a clear ring or base highlight.
* Use instancing for repeated soldier/horse miniatures.

## Data Inputs

* army position;
* faction owner;
* current action/status;
* target position;
* selected/focused event state;
* strength/supply if represented visually.

## Anti-patterns

* unit smaller than tree noise;
* no facing/direction;
* faction only visible in side panel;
* giant marker hiding city/river;
* status only present in event log.

## Audit Fields

```json
{
  "armies": {
    "armyCount": 0,
    "visibleArmyCount": 0,
    "armyWithBannerCount": 0,
    "armyWithFacingCount": 0,
    "oversizedArmyCount": 0,
    "undersizedArmyCount": 0
  }
}
```

## Required Evidence

* `screenshots/strategy.png` with at least one army
* `screenshots/close.png` if army detail changed
* army renderer function/group name
* `window.__visualAudit().armies`
