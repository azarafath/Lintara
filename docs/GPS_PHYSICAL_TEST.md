# Lintara — Physical GPS Test Results (Phase 1.5B.2 — CONFIRMED)

> **Physical Device**: Huawei Watch Fit 4 Pro

## Confirmed Results
| Test ID | Scenario | Physical Status | Notes |
|---|---|---|---|
| `GPS-A` | Phone connected | **USER CONFIRMED PASS** | |
| `GPS-B` | Phone disconnected | **USER CONFIRMED PASS** | Standalone GNSS confirmed |
| `GPS-C` | Fresh launch disconnected | **USER CONFIRMED PASS** | |
| `GPS-D` | Screen-off continuity | **USER CONFIRMED PASS** | |
| `GPS-E` | Stability | **USER CONFIRMED PASS** | |

## Observed Sample Diagnostic Snapshot
- `FIX`: `13`
- `ACC`: `0 m` (**IMPORTANT ANOMALY**: must NOT be treated as perfect accuracy! Future `LocationAdapter` must treat `0` or missing accuracy conservatively.)
- `LAST FIX`: `0 s`
- `INTERVAL`: `1.3 s`
- `DISTANCE`: `22 m`
- `SPEED`: `3.9 km/h` (derived from delta distance / elapsed time — not `data.speed`)
- `ELAPSED`: `22 s`
- `ERROR`: None
