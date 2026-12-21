# Lintasan — SDK & Platform Compatibility Matrix

> Verified on **2026-12-21** against installed DevEco Studio SDK at `C:\Program Files\Huawei\DevEco Studio\sdk\default\sdk-pkg.json`.

## 1. Installed Toolchain & Project Config

| Item | Observed Value | Source |
|---|---|---|
| Installed SDK | HarmonyOS `6.1.1` (`6.1.1.125`), API Version `24` (`Release`) | `sdk/default/sdk-pkg.json` |
| Project `modelVersion` | `6.1.1` | `hvigor/hvigor-config.json5`, `oh-package.json5` |
| `apiType` | `faMode` | `entry/build-profile.json5` |
| `runtimeOS` | `HarmonyOS` | `build-profile.json5`, `entry/build-profile.json5` |
| `deviceType` | `["liteWearable"]` | `entry/src/main/config.json` |
| `targetSdkVersion` | `6.1.1(24)` | `build-profile.json5` |
| `compatibleSdkVersion` | `4.0.0(10)` | `build-profile.json5` |
| `bundleName` | `id.my.azf.jakmaps` | `entry/src/main/config.json` |
| `vendor` | `azf.my.id` | `entry/src/main/config.json` |
| `version` | `1.0.0` (`code: 1000000`) | `entry/src/main/config.json` |
| Signing | `SHA256withECDSA` debug cert/profile (credentials redacted) | `build-profile.json5` |

## 2. `@system.*` API Matrix (`@reserved ["liteWearable"]` in Installed SDK)

| Module | Available Methods Verified in `.d.ts` | Status in Lintasan | Notes / Caveats |
|---|---|---|---|
| `@system.geolocation` | `getLocation`, `subscribe`, `unsubscribe`, `getSupportedCoordTypes` | **Build Verified & Reported Working on Watch** | `GeolocationResponse` declares `longitude`, `latitude`, `altitude`, `accuracy`, `time` — **`speed` is NOT in the SDK `.d.ts`**. Requires `@permission ohos.permission.LOCATION` (currently missing from `config.json` `reqPermissions`). Standalone GPS without phone still requires physical verification. |
| `@system.device` | `getInfo` | **Build Verified** | Used for `windowWidth`, `windowHeight`, `screenShape`. |
| `@system.vibrator` | `vibrate` | **Build Verified** | Optional turn/arrival haptic alert; physical verification needed. |
| `@system.file` | `move`, `copy`, `list`, `get`, `delete`, `writeText`, `readText`, `writeArrayBuffer`, `readArrayBuffer`, `access`, `mkdir`, `rmdir` | **SDK Verified (Not Yet Used)** | `lastModifiedTime` is fixed to `0` on `liteWearable`. Feasibility for persistent GPX/route files on Watch Fit 4 Pro requires Phase 8 device test (especially phone-free transfer path). |
| `@system.storage` | `get`, `set`, `clear`, `delete` | **SDK Verified (Not Yet Used)** | Key max 32 chars. Lightweight key-value storage suitable for settings, active route ID, or last known state. |
| `@system.brightness` | `getValue`, `setValue`, `getMode`, `setMode`, `setKeepScreenOn` | **SDK Verified (Not Yet Used)** | Useful for Phase 9 keep-screen-on / battery management during active running sessions. |
| `@system.sensor` | `subscribeCompass`, `subscribeStepCounter`, `subscribeBarometer`, `subscribeHeartRate`, `subscribeAccelerometer`, etc. | **SDK Verified (Not Yet Used)** | Not needed for North-up Phase 1–7 navigation; optional future enhancement. |
| `@system.bluetooth` | Present in `js/api/` | **Unverified on Physical Watch** | Potential phone-companion transfer mechanism — do not assume BLE file transfer API works until tested. |
| `@ohos.geoLocationManager` / `@ohos.file.fs` / ArkUI | Present in SDK for full HarmonyOS | **NOT Compatible with `liteWearable` FA JS** | Do not use. |

## 3. UI & `<canvas>` 2D Capabilities

| Feature | Status | Notes |
|---|---|---|
| `<stack>`, `<div>`, `<text>`, `<list>`, `<list-item>`, `<canvas>`, `<slider>` | **Build Verified** | Used in existing `index.hml`. Avoid complex expressions inside `show="{{ ... }}"` (use simple booleans only). |
| `canvas.getContext('2d')` | **Build Verified & Seen on Watch** | Single canvas only; **do not assume multiple canvases or offscreen canvas**. |
| `fillStyle`, `fillRect`, `strokeStyle`, `lineWidth`, `beginPath`, `moveTo`, `lineTo`, `closePath`, `stroke`, `fill`, `arc`, `fillText`, `font` | **Build Verified** | Currently used in `index.js`. |
| `lineCap`, `lineJoin` | **Experimental / Unverified** | Currently set to `'round'` in `index.js`; confirm visual support and CPU cost on Watch Fit 4 Pro. |
| `clearRect` | **To Verify** | Prefer testing `fillRect('#000000')` vs `clearRect` in Phase 3 benchmark. |
| `border` CSS shorthand | **Unsupported** | Compiler warns; use `border-width` + `border-color` separately. |
| CSS shadows / blur / gradients | **Forbidden in Lintasan** | Expensive or unsupported on Lite Wearable MCU renderer. |
| `<slider>` / `<list>` `rotation({ focus })` | **Build Verified (Physical Test Needed)** | Workaround for Watch Fit 4 Pro Rotating Crown; no global `onDigitalCrown` in Lite Wearable JS. |
| Unicode emojis (`🔍`, `◎`, `↱`, `↰`, `↺`) | **Risky / Unverified** | Replace with ASCII or vector `<canvas>` drawings in Phase 1–2. |

## 4. Permission Gap Found in Audit
- `entry/src/main/config.json` currently has **no `reqPermissions` array**.
- `@system.geolocation.d.ts` explicitly documents `@permission ohos.permission.LOCATION`.
- Verify in Phase 5 whether adding `reqPermissions` is accepted by `LegacyPreBuild` and Watch Fit 4 Pro installer (remember earlier installer error 46 was on `module.abilities.permissions`, not `module.reqPermissions`).

