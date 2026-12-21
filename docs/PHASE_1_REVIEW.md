# Lintara — Phase 1 Review & Delivery Summary

- **Product**: **Lintara** (`0.1.0-alpha`) — *Find Your Way.*
- **Previous Working Names**: JakMaps (baseline), Lintasan (PRD v1.0 draft)
- **Developer / Vendor**: Ahmad Zakaria Fathoni (`azf.my.id`)
- **Bundle ID (unchanged)**: `id.my.azf.jakmaps`
- **Target Device**: Huawei Watch Fit 4 Pro (`408 × 480 px` portrait AMOLED, `liteWearable`, FA Mode JS/HML/CSS)
- **Status**: **Build Verified — Physical Device Acceptance Pending**

## Build & Package Verification
| Metric | Baseline (JakMaps) | Lintara Phase 1 | Delta |
|---|---|---|---|
| Build Command | `hvigorw.bat clean assembleHap --no-daemon` | `hvigorw.bat clean assembleHap --no-daemon` | — |
| Build Result | `BUILD SUCCESSFUL` | `BUILD SUCCESSFUL` | — |
| Build Duration | `1 min 11 s 216 ms` | `31 s 246 ms` | `-39.97 s` |
| CSS Warnings | `0` | `0` | `0` |
| JS Warnings | `0` | `0` | `0` |
| `entry-default-signed.hap` | `365,703` bytes | `177,287` bytes | **`-188,416` bytes (`-51.5%`)** |
| `entry-default-signed.bin` inside HAP | — | `159,501` bytes | — |
| Compiled `pages/index/index.js` | — | `15,282` bytes | — |

### Existing `codesign` Notice Investigation
During `LegacySignLiteBin`, Hvigor logs:
```text
WARN - can not sign bin with codesign
```
The HAP itself is still signed by `:entry:default@SignHap` using the configured `SHA256withECDSA` profile (`JakMapsDebugDebug.p7b`). However, **a filename containing `signed` does not guarantee installability** — actual installation must be verified on the physical Huawei Watch Fit 4 Pro (e.g., via DevEco Assistant / HDC).

## Active Runtime Footprint (Phase 1)
- **Imported datasets**: `data/demo_map.js` only (`18` minor + `8` major = `26` synthetic street segments, `2` completed + `3` active route points).
- **Legacy datasets**: `jakarta_lite.js` and `transit_lite.js` removed from active project (safely backed up externally in `HUAWEII_LITE_BACKUP_JAKMAPS_BASELINE`). Confirmed absent from `loader_out_lite` compiled bundle.
- **Active timers**: `0` (no `setTimeout`, no `setInterval`).
- **Active GPS subscriptions**: `0` (`@system.geolocation` not imported or started).
- **Active sensors / vibrator / crown**: `0`.
- **Render count on startup**: Guarded to execute **exactly once** (`hasRenderedInitial`, `canvasReady`, `layoutReady`).
- **Canvas primitives used**: `beginPath`, `moveTo`, `lineTo`, `stroke`, `fill`, `closePath`, `fillRect` only (no `lineCap`, `lineJoin`, `Path2D`, `OffscreenCanvas`, `requestAnimationFrame`, `WebGL`, or transforms).

## Visual Approximation Note
A desktop-generated design approximation (`408 × 480`) was rendered using the exact same `demo_map.js` coordinates and design tokens (`lintara_phase1_preview.png`). **It is NOT a real Huawei Watch Fit 4 Pro screenshot.**

## Physical Device Testing Checklist (PENDING)
- [ ] Install `entry-default-signed.hap` on Watch Fit 4 Pro.
- [ ] Launch **Lintara** — confirm launcher display name reads `Lintara`.
- [ ] Verify no black screen and no unexpected termination.
- [ ] Inspect left-turn vector arrow + `220 m`, synthetic street map, blue active route, muted completed route, white upward triangle, red `N` pointer, and `Sisa 1,1 km`.
- [ ] Check rounded-corner clipping at top-left, top-right, bottom-left, bottom-right.
- [ ] Check outdoor AMOLED readability.
- [ ] Leave open statically for **>= 10 minutes** without freeze or force close.
- [ ] Relaunch **5 consecutive times** cleanly.
- [ ] Capture actual physical watch photo/screenshot to replace design approximation.

## Proposed Phase 1.5 Experiment Plan (NOT EXECUTED)
1. **Local file persistence**: Write/read a small test file via `@system.file`.
2. **Storage persistence**: Save/read a test key via `@system.storage`, restart app, confirm persistence.
3. **Small route package transfer**: Test viable phone/PC → Watch Fit 4 Pro transfer mechanism (no Wi-Fi on watch).
4. **Standalone GPS**: Test `@system.geolocation` with phone Bluetooth **disconnected**.
5. **Screen-off GPS behavior**: Observe callback timestamps across a 5-minute screen-off interval.
6. **Permission verification**: Test adding `reqPermissions` (`ohos.permission.LOCATION`) to `config.json` and confirm installer accepts it.

