# Lintara — Canvas 2D Compatibility Notes (`0.1.0-alpha`)

## Physical Verification Status — Huawei Watch Fit 4 Pro

| Visual Element | Phase 1 (`fill`/`closePath`) | Phase 1.5A.1 (Pure `stroke()`) |
|---|---|---|
| Black AMOLED background (`fillRect`) | **Visible** | **Visible** |
| Minor & major street network (`stroke`) | **Visible** | **Visible** |
| Blue active & muted completed route (`stroke`) | **Visible** | **Visible** |
| White upward position chevron | Missing | **PHYSICALLY CONFIRMED VISIBLE** |
| Left-turn arrowhead | Missing (shaft only) | **PHYSICALLY CONFIRMED VISIBLE** |
| Red north pointer | Missing / unclear | **PHYSICALLY CONFIRMED VISIBLE** |
| HML text overlays (`220 m`, `N`, `Sisa 1,1 km`) | **Visible** | **Visible** |

## Confirmed Takeaway
Pure `beginPath` + `moveTo` + `lineTo` + `stroke()` (without `closePath()` + `fill()`) renders reliably across all tested geometry on Huawei Watch Fit 4 Pro. **Do not revert markers back to `fill()`** unless an isolated `fill()` test proves the exact root cause.
