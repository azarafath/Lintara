# Lintara — Canvas 2D Compatibility Notes (`0.1.0-alpha`, Phase 1.5A.1)

## 1. Physical Observations on Huawei Watch Fit 4 Pro (Phase 1 Baseline)

| Visual Element | Phase 1 Primitive Used | Physical Result |
|---|---|---|
| Black AMOLED background | `fillRect` (`#000000`) | **Visible** |
| Minor & major street network | `beginPath` + `moveTo` + `lineTo` + `stroke` | **Visible** |
| Blue active & muted completed route | `beginPath` + `moveTo` + `lineTo` + `stroke` | **Visible** |
| Left-turn arrow shaft | `beginPath` + `moveTo` + `lineTo` + `stroke` | **Visible** |
| Left-turn arrowhead | `beginPath` + `moveTo` + `lineTo` + `closePath` + `fill` | **Missing** |
| White triangular position marker | `beginPath` + `moveTo` + `lineTo` + `closePath` + `fill` | **Missing** |
| Red north pointer | `beginPath` + `moveTo` + `lineTo` + `closePath` + `fill` | **Missing / unclear** |
| HML text overlays (`220 m`, `N`, `Sisa 1,1 km`) | HML `<text>` | **Visible** |

## 2. Analysis (Hypothesis — Not Yet Definitively Proven)
Every missing shape used **`closePath()` + `fill()`**, while every visible shape used **`stroke()`** (`moveTo`/`lineTo`) or `fillRect`. We do **NOT** claim `fill()` is universally unsupported without an isolated test (it could be path-winding, `closePath()`, or `fill()` implementation quirk on Watch Fit 4 Pro firmware).

## 3. Corrective Stroke-Based Implementation (Phase 1.5A.1)
All three markers in `entry/src/main/js/MainAbility/core/MapRenderer.js` now use **pure `beginPath` + `moveTo` + `lineTo` + `stroke()`** (zero `fill()` or `closePath()` dependency):
- **Current-position chevron**: ~30–34 px wide × ~36–40 px tall white upward chevron (`lineWidth: 5`) over a contrasting black outline stroke (`lineWidth: 10`).
- **Left-turn arrow**: white shaft (`lineWidth: 7`) + explicit diagonal stroke arrowhead (`lineWidth: 7`).
- **North pointer**: crisp red (`#FF5252`) upward chevron strokes (`lineWidth: 3`) paired with HML `N` label.
- **Physical verification status**: Pending re-test using `exports/Lintara_0.1.0_Phase1_5A1_MapFix.hap`.
