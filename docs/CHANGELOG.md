# Lintara — Changelog

## [0.1.0-alpha — Phase 1.5B.1] - 2026-12-21
### Confirmed Physically (Huawei Watch Fit 4 Pro)
- **Static Map Rendering**: Single Canvas, stroke roads, blue route, white chevron, left-turn arrow, north pointer — **PASS**.
- **Storage**: `FILE 32 KB` / `64 KB` chunked, persistence, random access, **`BIN 32 KB` integrity & persistence** — **PASS**.
- **Standalone GPS**: `GPS-A`, `GPS-B` (phone disconnected), `GPS-C` (fresh launch disconnected), `GPS-D` (screen-off continuity), `GPS-E` (stability) — **ALL USER CONFIRMED PASS** (observed: `FIX 13`, `ACC 0 m` anomaly noted, `INTERVAL 1.3 s`, `DISTANCE 22 m`, `SPEED 3.9 km/h`, `ELAPSED 22 s`, `ERROR None`).

### Added
- Created `diagnostics/NetworkProbe.js` (`@system.fetch`, 3 verified public HTTPS endpoints, `15 s` watchdog, single in-flight request, raw error separation).
- Built truly isolated `exports/Lintara_0.1.0_Phase1_5B1_ConnectivityTest.hap` (**`181,382` B**, down from `267,399` B — **`-86 KB`** by excluding storage/binary/GPS/map modules), `BUILD SUCCESSFUL` in `34.6 s`, `0` CSS/JS warnings.
- Restored default `pages/index/` static navigation UI (`DIAG_MODE = 'NONE'`).
- Created `NETWORK_API_AUDIT.md`, `NETWORK_PROBE.md`, `NETWORK_PHYSICAL_TEST.md`, `NETWORK_RESULTS.md`.
- Updated `GPS_PHYSICAL_TEST.md`, `PROJECT_STATUS.md`, `IMPLEMENTATION_PLAN.md` (Phase 2 target: **Gedung Trapesium PLN, Jalan Trunojoyo, Jakarta Selatan**).
