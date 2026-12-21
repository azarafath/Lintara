# Lintara — Implementation Plan (`0.1.0-alpha`)

> **Product**: **Lintara** (*Find Your Way.*) — previously working-named **Lintasan** (PRD v1.0 draft) and built on the **JakMaps** baseline.
> **Target Device**: Huawei Watch Fit 4 Pro (`408 × 480 px`, portrait AMOLED, `liteWearable`, FA Mode JS/HML/CSS)
> **PRD Source Note**: `Lintasan PRD v1.0` (11 pages, 20 Desember 2026) was provided by the user during Phase 0 review. `docs/PRD.pdf` is **not** stored on disk inside this project folder. Original PRD PDF is unmodified.

## Updated Development Roadmap

| Phase | Scope | Status |
|---|---|---|
| Phase 0 | Existing project & SDK audit, baseline build, documentation | **Completed** |
| Phase 0.5 | Product rebranding to **Lintara**, baseline preservation, legacy isolation | **Completed (Build Verified)** |
| Phase 1 | Static navigation UI with synthetic street map (`demo_map.js` + `MapRenderer.js`) | **Completed (Build Verified — Physical Pending)** |
| Phase 1.5 | Early platform feasibility experiments (file/storage persistence, route transfer, standalone GPS, screen-off GPS, `ohos.permission.LOCATION`) | Not Started |
| Phase 2 | Lightweight vector rendering engine (projection, clipping, flat integer arrays, LOD) | Not Started |
| Phase 3 | Rendering performance benchmarks (PRD Experiments A–E) | Not Started |
| Phase 4 | Simulated navigation movement (deterministic test route + 5 km loop) | Not Started |
| Phase 5 | Live GPS integration (`LocationAdapter`, 1 Hz gate, recovery) | Not Started |
| Phase 6 | External Python OSM & GPX preprocessing pipeline (CRC32 manifest, 250 m tiles) | Not Started |
| Phase 7 | Turn-by-turn navigation (`RouteMatcher`, `CueEngine`, off-route) | Not Started |
| Phase 8 | Production offline storage & route transfer | Not Started |
| Phase 9 | Battery & stability optimization (T01, T04, T05) | Not Started |
| Phase 10 | Production release preparation (T06, bundle ID migration, OSM attribution) | Not Started |

See [PHASE_1_REVIEW.md](./PHASE_1_REVIEW.md) for the Phase 1 build verification and proposed Phase 1.5 experiment plan.
