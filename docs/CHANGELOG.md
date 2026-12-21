# Lintara — Changelog

## [0.1.0-alpha — Phase 1.1 & Phase 1.5A] - 2026-12-21
### Added
- Initialized local Git repository (no remote) with comprehensive `.gitignore`, sanitized `build-profile.example.json5`, baseline commit `8cce5ac`, tag `v0.1.0-alpha`, and branches `main`, `develop`, `feature/platform-storage-test`.
- Exported 3 standalone desktop visual approximation PNGs under `docs/previews/` (`408×480`, `1224×1440`, watch mockup).
- Created isolated Phase 1.5A storage feasibility modules:
  - `entry/src/main/js/MainAbility/diagnostics/DiagnosticConfig.js` (`ENABLE_STORAGE_DIAGNOSTICS = false` default)
  - `entry/src/main/js/MainAbility/diagnostics/StorageProbe.js` (KV, File 1–32 KB incremental, Binary `Int16Array`/`Uint8Array` round-trip)
- Created `docs/BRANDING_AUDIT.md`, `docs/GIT_WORKFLOW.md`, `docs/PHASE_1_1_REVIEW.md`, `docs/STORAGE_FEASIBILITY.md`, `docs/STORAGE_TEST_RESULTS.md`.
- Built two exported HAPs under `exports/`: `Lintara_0.1.0_Phase1_Baseline.hap` (`222,342` B) and `Lintara_0.1.0_Phase1_5A_StorageTest.hap` (`222,343` B), then restored `ENABLE_STORAGE_DIAGNOSTICS = false`.

### Audited
- Verified initial render guard in `index.js` was correctly implemented (`if (this.hasRenderedInitial || !this.canvasReady || !this.layoutReady) return;`); prior report contained a documentation typo.
- Audited `icon.png` / `icon_small.png` (`104×104` RGBA PNG, legacy Monas/Jakarta imagery retained temporarily pending replacement asset).

## [0.1.0-alpha — Phase 0.5 & Phase 1] - 2026-12-21
- Rebranded active UI to **Lintara**, backed up JakMaps source externally, isolated legacy datasets, and built static 26-segment synthetic street map (`177,287` bytes).
