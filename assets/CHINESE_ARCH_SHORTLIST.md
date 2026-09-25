# Chinese Architecture Asset Shortlist (verified)

Goal: authentic ancient-Chinese **walled city** assets for the Civ6-stylized / TWTK-accurate
Three.js map. **Critical priority:** enclosing city wall (城墙) + curved-roof gate tower (城楼).
Source: automated multi-source hunt + per-listing verification (65 raw → 40 unique → 27 verified).
License is RECORDED for the human to approve; nothing here is committed as a runtime asset yet.

> Hard truth: **no single free + stylized-low-poly + Han-era + three.js-ready walled-city kit exists.**
> Every option trades off one of: cost, license (NoAI), style (realistic vs low-poly), format
> (Unity-only), or completeness (no enclosing wall / no curved-roof gate tower). Almost all
> read as later-imperial (Ming/Qing/Pingyao), not strictly Han ~200 AD — acceptable as a visual
> proxy (TWTK itself uses later-Chinese styling) but worth noting.

## Tier A — cohesive walled-city KITS (best for the wall+gate priority)

| Asset | Source | License | Format | Covers wall+gate? | Style | Notes |
|---|---|---|---|---|---|---|
| **Chinese Building Pack** (mattwells3d) | [Sketchfab](https://sketchfab.com/3d-models/chinese-building-pack-b9649f9d3159405984405f649c8c11be) | **Paid** + **NoAI** | glb/gltf + PBR | ✅ wall + 4 gate-wall + gate + gatehouse 城楼 + corner turret + pagodas + hall + bridge | realistic, ~1.2M tris | Most complete single kit. Pingyao-style, genuinely Han. Needs heavy decimate/retexture for Civ6 look. |
| **Chinese Temple Gatehouse Set** (mattwells3d) | [Sketchfab](https://sketchfab.com/3d-models/chinese-temple-gatehouse-set-2ba05d09edff4e6b95f6e732814dba16) | **Paid** + **NoAI** | glb/gltf + PBR | ✅ tileable perimeter wall + Pingyao corner tower + gatehouse 城楼 | realistic, ~131k tris | Surgical hit on the #1 gap; cheaper-scoped than full pack; same style as the pack above. |
| **Low Poly Ancient Chinese Style Building Pack** (CS Studio) | [itch.io](https://cs-studio.itch.io/low-poly-ancient-chinese-style-building) | $89.99, custom EULA (free+commercial, no resell) | **Unity .unitypackage** (convert→glb) | ⚠️ 39 wall pieces + 30 doors → buildable 城墙; gate-TOWER unconfirmed | **low-poly (best Civ6 fit)** | Unity-only → must extract+export glb. Free style sample: cs-studio.itch.io/cs-building-set1 |

## Tier B — FREE + CC, stylized (zero cost, zero license risk — grab & inspect first)

| Asset | Source | License | Format | Covers | Notes |
|---|---|---|---|---|---|
| **Low poly Chinese city** (smooth998) | [Sketchfab](https://sketchfab.com/3d-models/low-poly-chinese-city-faf480ecd57d4c8e9a2836f5c02c4d00) | CC-BY 4.0 | glb (needs free SF account) | whole-city set: houses, palace, tower | Best free stylized Chinese set. ~354k tris, WIP. Wall/gate + Han authenticity NOT confirmed → open in Blender. |
| **Design - Great wall low poly** (Naffis Tang) | [Sketchfab](https://sketchfab.com/3d-models/design-great-wall-low-poly-6d3cc525469d4a268b847c9bdf71c7b5) | CC-BY 4.0 | glb | crenellated wall + watchtower | ~41k tris. Best FREE wall stand-in (kit-bash into perimeter). Tower is flat-roof beacon, NOT curved gatehouse. |
| **Siheyuan** (kenjin) | [Sketchfab](https://sketchfab.com/3d-models/siheyuan-7c87603f97ed44a794e030db9055d8bd) | CC-BY 4.0 | glb | civilian house 民居 + courtyard | ~5.6k tris, genuinely low-poly Han vernacular. Excellent houses asset. |
| **Chinese pagoda Low Poly** (Niko313) | [Sketchfab](https://sketchfab.com/3d-models/chinese-pagoda-low-poly-db941b806e4b4c8995e729fe0d4d28c4) | CC-BY 4.0 | glb | pagoda 塔 | ~27k tris low-poly, good fit. Standalone. |
| **Chinese Palace** (Lol-pop) | [Sketchfab](https://sketchfab.com/3d-models/chinese-palace-04c66c0a2c764b2fafc5a77b201741b1) | CC-BY | glb | palace / main hall 宫殿 | ~44k tris modular kit. Period (Han vs Ming) unverified. |
| **Chinese Gufeng Modular Kit** | [Sketchfab](https://sketchfab.com/3d-models/chinese-gufeng-style-modular-kit-66efff5389af461dbb2b4b1b4b349717) | CC BY-SA 4.0 | glb | temple/palace interior pieces | ~293k tris, leans xianxia/fantasy interiors. Share-alike clause. |

## Tier C — best AESTHETIC match (Civ6 look) but limited

| Asset | Source | License | Notes |
|---|---|---|---|
| **Great Wall of China LowPoly** (Shin Xiba 3D) | [Sketchfab](https://sketchfab.com/3d-models/great-wall-of-china-lowpoly-3d-60e38c4a02de445eb93d6806176b0ca1) | Paid + NoAI | **BEST Civ6 aesthetic**: hand-painted, red curved-roof gate pavilions 城楼. But single section (not tileable/enclosing), Ming era, ~14k tris. |
| **Cartoon Ancient Chinese Gate** (Philip Storm) | [Sketchfab](https://sketchfab.com/3d-models/cartoon-ancient-chinese-gate-a207e05513f54309a659807fa15b7f8b) | Paid ~$8 | Stylized low-poly gate tower 城楼 only (no wall). Ming/Qing styling. ~32k tris. |

## Reference only (NOT usable as runtime assets)

- **China Three Kingdoms Luoyang city** (MuhaoSang) — [Sketchfab](https://sketchfab.com/3d-models/china-three-kingdoms-luoyang-city-4179e8c6d31b4f41b9f765a2f1f4ed5b) — **PERFECT theme** (Han Luoyang: full enclosing wall + gate-tower pavilions + pagoda + palace + 民居) but **not downloadable, no license**. Best silhouette/layout reference.
- DroneScan "Lost city gate" (Tang) & "Great Wall survey" (Ming) — CC-BY photogrammetry, 1.7M–9.7M tris, realistic. Authenticity reference only, far too heavy.

## Gaps still open

1. **Enclosing 城墙 + curved-roof gate tower 城楼** as a cohesive **stylized free** kit — does not exist. Paid (mattwells3d) is realistic; free (Naffis Tang) lacks the curved gatehouse; stylized (CS Studio) is Unity-only + paid + gate-tower unconfirmed.
2. **Han ~200 AD accuracy** — virtually everything is later-imperial. Han silhouette exists only as the non-downloadable Luoyang reference.

## Recommended acquisition order

1. **FREE pass (do first, zero risk):** download smooth998 *Low poly Chinese city* + Naffis Tang *Great wall* + kenjin *Siheyuan* + Niko313 *Pagoda* + Lol-pop *Palace* (all CC-BY, glb, free Sketchfab account). Pull CS Studio free *Building Set 1* to test the Unity→glb workflow. Open the Luoyang model as on-screen reference. → Inspect in Blender: confirm Han look + whether usable wall/gate pieces exist.
2. **If free pass lacks the enclosing wall + curved gate tower (likely):** buy mattwells3d **Chinese Temple Gatehouse Set** (surgical) or the full **Chinese Building Pack** (cohesive) — accept Paid + NoAI + retopo effort.
3. **Or** if you prefer one stylized Civ6-fit kit: CS Studio **Ancient Chinese Style Building Pack** ($89.99, Unity→glb), after confirming its gate tower from screenshots.

> Acquisition blocker: Sketchfab/itch downloads require the user's own logged-in account (and
> purchases for paid items). Claude cannot download these directly — the human must fetch the
> files, then point Claude at them for integration.
