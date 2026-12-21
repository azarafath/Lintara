# Lintara — Performance Tracking (`0.1.0-alpha`)

> All budgets are **experimental engineering targets**, NOT official Huawei Watch Fit 4 Pro hardware limits.
> **No physical device benchmark values exist yet.**

## Phase 1 Static Snapshot (Build Verified)
| Metric | Experimental Budget | Phase 1 Actual | Status |
|---|---|---|---|
| Visible street segments | `<= 60` | `26` (`18` minor + `8` major) | Within budget |
| Active + completed route points | `<= 150` | `5` (`2` completed + `3` active) | Within budget |
| Initial render count | `1` | `1` (guarded by `hasRenderedInitial`) | Build Verified (Physical Pending) |
| Active timers | `0` (Phase 1) | `0` | Verified in code |
| Active GPS subscriptions | `0` (Phase 1) | `0` | Verified in code |
| `entry-default-signed.hap` size | Minimal | `177,287` bytes (`-51.5%` vs `365,703` baseline) | Build Verified |
| Compiled `pages/index/index.js` | Minimal | `15,282` bytes | Build Verified |
| Physical `renderMs` | `< 250 ms` | *TBD on Watch Fit 4 Pro* | Pending Phase 1/3 test |

## Optimization Notes Applied in Phase 1
- Single-stroke batched paths (`1` stroke for minor roads, `1` stroke for major roads; zero road casing).
- Zero per-render closures or dynamic object allocations in hot paths.
- Flat numeric arrays `[x1, y1, x2, y2]` and `[x, y]`.
- Strictly ES5-compatible JS.
- Only verified basic Canvas 2D primitives (`beginPath`, `moveTo`, `lineTo`, `stroke`, `fill`, `closePath`, `fillRect`).
- Legacy datasets (`jakarta_lite.js`, `transit_lite.js`) excluded from active build.
