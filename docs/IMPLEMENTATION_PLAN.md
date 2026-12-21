# Lintara — Implementation Plan (Updated Phase 1.5B.1)

> **Physically Verified**: Static stroke rendering, chunked 64 KB file & 32 KB binary storage, **AND** standalone/screen-off GPS (`GPS-A`..`GPS-E`) on **Huawei Watch Fit 4 Pro**!

## Proposed Phase 2 Plan (NOT STARTED)
**First real-world map test location**: Public road network surrounding **Gedung Trapesium PLN, Jalan Trunojoyo, Jakarta Selatan, Indonesia**.

Planned deliverables for Phase 2:
1. External Python preprocessing script: OpenStreetMap extract around Jalan Trunojoyo → simplify geometry → convert to local integer meters → quantized binary/compact tile package.
2. `ProjectionEngine.js`: integer local meters ↔ screen px, north-up orientation, `15 m` recenter threshold.
3. `TileCache.js`: `250 m` grid bounded tile cache with `50 ms` cooperative loading (using physically verified chunked `file.readArrayBuffer`).
4. `MapRenderer.js`: dynamic viewport culling, `<= 60` visible street segments initially, pure stroke-based rendering, adaptive LOD degradation Levels 0–3.
5. `LocationAdapter.js`: integrate working standalone `@system.geolocation` (treating `accuracy === 0` conservatively!).
6. 100% offline operation.
