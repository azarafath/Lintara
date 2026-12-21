# Lintara — Project Status

- **Working Name**: **Lintara** (`0.1.0-alpha`) — *Find Your Way.*
- **Current Phase**: **Phase 1.5B.1 Complete (Build Verified — Physical Connectivity Test Pending)**
- **Active Branch**: `feature/network-connectivity-probe` (local only)
- **Default Config State**: `DIAG_MODE = 'NONE'` (normal static navigation UI restored)

## Physically Verified Pillars (Watch Fit 4 Pro)
- **Static Map Rendering**: Single Canvas, stroke roads, blue route, white position chevron, left-turn arrow, red north pointer — **PASS**.
- **Offline Storage**: `FILE 32 KB` / `64 KB` chunked, persistence, random access, **`BIN 32 KB` integrity & persistence** — **PASS**.
- **Standalone GPS**: `GPS-A` (connected), **`GPS-B` (disconnected)**, **`GPS-C` (cold launch off)**, **`GPS-D` (screen-off)**, **`GPS-E` (stability)** — **ALL USER CONFIRMED PASS** (note: `ACC: 0 m` anomaly documented).

## Pending Physical Test
- `exports/Lintara_0.1.0_Phase1_5B1_ConnectivityTest.hap` (`NET-A`..`NET-E` on Watch Fit 4 Pro + Samsung Galaxy S25).
- **Stopped after Phase 1.5B.1** (Phase 2 not started).
