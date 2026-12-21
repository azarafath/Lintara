# Lintara — Changelog

## [0.1.0-alpha — Phase 0.5 & Phase 1] - 2026-12-21
### Added
- Created `entry/src/main/js/MainAbility/data/demo_map.js`: synthetic local street map (`18` minor + `8` major = `26` segments, flat `[x1,y1,x2,y2]` arrays, completed & active route following road geometry).
- Created `entry/src/main/js/MainAbility/core/MapRenderer.js`: ES5-compatible batched Canvas 2D renderer using only `beginPath`, `moveTo`, `lineTo`, `stroke`, `fill`, `closePath`, `fillRect`.
- Created `docs/BRANDING.md`, `docs/BUNDLE_ID_MIGRATION.md`, and `docs/PHASE_1_REVIEW.md`.
- Created safe source-only baseline backup at `HUAWEII_LITE_BACKUP_JAKMAPS_BASELINE` (credentials, `.p12`, `.cer`, `.p7b`, and `build-profile.json5` excluded).

### Changed
- Rebranded active UI labels & strings from `JakMaps` / `Lintasan` → **Lintara** (`string.json`, `en-US.json`, `app.js`, `oh-package.json5`, active docs). Preserved `bundleName: id.my.azf.jakmaps`, vendor, version metadata, SDK versions, and signing config.
- Replaced `pages/index/{index.hml,index.css,index.js}` with static AMOLED `#000000` navigation screen: vector left-turn arrow + `220 m`, synthetic street map, blue active route (`#2196FF`), muted completed route (`#164A78`), upward white position triangle, red `N` pointer, and `Sisa 1,1 km`.
- Added strict single-render initialization guard (`hasRenderedInitial`, `canvasReady`, `layoutReady`) and removed all startup timers, GPS auto-start, sensors, vibrator, crown, pan/zoom, and transit UI from active path.

### Isolated / Removed from Active Build
- Removed `jakarta_lite.js` and `transit_lite.js` from active `entry/src/main/js/MainAbility/data/` (preserved in external baseline backup). Confirmed absent from compiled `loader_out_lite` bundle.

### Build Verification
- `hvigorw.bat clean assembleHap --no-daemon`: `BUILD SUCCESSFUL in 31 s 246 ms`, `0` CSS/JS warnings, `entry-default-signed.hap` reduced from `365,703` → `177,287` bytes (`-51.5%`). Physical Watch Fit 4 Pro verification pending.

## [Phase 0 Audit] - 2026-12-21
- Initial SDK, codebase, and PRD v1.0 audit; created documentation suite and baseline build (`365,703` bytes).
