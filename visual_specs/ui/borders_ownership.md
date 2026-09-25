# Borders and Ownership

## Use When

Use for territory borders, owner colors, selected faction glow, contested borders, unknown/neutral boundaries, and border/terrain hierarchy.

## Read With

* `VISUAL_SOT.md`
* `gates/VISUAL_GATES.md` VIS-05
* `visual_specs/ui/labels.md`

## Target Read

Borders must communicate ownership in 3 seconds without turning the map into a technical polygon overlay.

## Faction Color Families

| Faction | Primary | Secondary | Border/glow |
|---|---|---|---|
| Li Shimin | imperial blue | pale cyan/steel | blue-cyan |
| Qin Shi Huang | black | gold | gold with dark plaque |
| Zhu Yuanzhang | dark crimson | muted gold | crimson |
| Liu Che | royal purple | silver | violet |
| Cao Cao | moss/olive green | iron gray | olive |
| Liu Bei | bright green | warm ivory | green |
| Sun Quan | orange | deep teal | orange |

## Implementation Notes

* Use ground-following line/ribbon geometry with small Y offset.
* Default border is thin and subtle.
* Selected/focused faction can increase opacity/glow.
* Contested/disputed border can be dashed or pulsed.
* Unknown/neutral boundaries use desaturated gray/white.
* Ensure border render order does not hide roads, rivers, city footprints, or units.

## Data Inputs

* territory polygon/hex ownership;
* selected/focused faction;
* contested state;
* unknown/known state;
* camera zoom/view.

## Anti-patterns

* thick neon border hiding terrain;
* debug polygon outlines everywhere;
* border z-fighting with terrain;
* border color inconsistent with faction identity;
* border dominating city/army/action cues.

## Audit Fields

```json
{
  "borders": {
    "visibleBorderCount": 0,
    "dominantBorderCount": 0,
    "selectedBorderCount": 0,
    "contestedBorderCount": 0,
    "zFightingBorderCount": 0
  }
}
```

## Required Evidence

* `screenshots/overview.png`
* `screenshots/strategy.png`
* border renderer function/group name
* `window.__visualAudit().borders`
