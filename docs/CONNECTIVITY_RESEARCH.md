# Lintara — Connectivity & Route Transfer Research (Phase 1.5B.3)

> Target environment: **Huawei Watch Fit 4 Pro** (`liteWearable`, FA Mode JS/HML/CSS) + **Samsung Galaxy S25** (Android, non-Huawei) with Huawei Health.

## Option A — Web Only / Cloud Sync (`@system.fetch`)
- **SDK**: `C:\Program Files\Huawei\DevEco Studio\sdk\default\openharmony\js\api\@system.fetch.d.ts` exists (`static fetch({ url, ... })`).
- **How it works**: Lite Wearables have no independent Wi-Fi/cellular internet stack; HTTP/HTTPS requests are proxied over Bluetooth through Huawei Health.
- **Evidence & Risks**: Developer reports document inconsistent behavior and socket error `-6` on global/non-Huawei Android phones due to regional proxy restrictions and aggressive phone battery optimization.
- **Status**: **`SUPPORTED_IN_SDK` / `REQUIRES_PHYSICAL_TEST`**.
- **Refs**: Huawei HarmonyOS `@system.fetch` docs & developer forum threads on Lite Wearable Bluetooth proxy.

## Option B — Android Companion via Huawei Wear Engine
- **How it works**: Small Android companion app on Samsung Galaxy S25 using **Huawei Wear Engine SDK** sends P2P messages or chunked binary files over Bluetooth via Huawei Health to the Watch Fit 4 Pro Lite Wearable JS app (`wearengine.js` receiver), landing in private storage (`internal://app/...`).
- **Requirements**:
  - Companion Android app (Java/Kotlin) with Wear Engine SDK + HMS Core / Huawei Health running.
  - Matching phone package name + SHA-256 certificate fingerprint declared in watch `config.json`.
  - Huawei Developer account approval for Wear Engine permissions.
- **Watch-side compatibility**: Officially documented for HUAWEI WATCH FIT / GT Lite Wearable JS series.
- **Status**: **`CONFIRMED_SUPPORTED` (architecture) / `REQUIRES_PARTNER_ACCESS` (permission approval) / `REQUIRES_PHYSICAL_TEST`**.

## Option C — Huawei Health Route Import (Health Service Kit)
- **How it works**: `PUT https://health-api.cloud.huawei.com/healthkit/v2/routeInfos?format=GPX` (scope `https://www.huawei.com/healthkit/location.write`) + deep link pushes GPX routes into **Huawei's built-in Workout route navigation**.
- **Limitation for Lintara**: Does **NOT** expose imported GPX files to a third-party Lite Wearable JS app (private Huawei app data).
- **Status**: **`UNSUPPORTED_WITH_EVIDENCE` (for reading routes inside Lintara)**; supported only for handing routes off to Huawei's built-in Workout app.

## Option D — Development Fallback (Local Python Compiler + Bundled Route)
- Desktop Python script converts GPX + OSM corridor into compact binary/ES5 route package bundled inside the HAP.
- **Status**: **`CONFIRMED_SUPPORTED`** (zero external dependencies; keeps Phase 2–7 navigation engine development completely unblocked).

