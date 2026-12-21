# Lintara — Branding Completeness Audit (`0.1.0-alpha`)

> Audited on **2026-12-21** against active `HUAWEII_LITE` project files.

## 1. Resource & Asset Inspection

| Asset / Field | Current Path | Current Value / Specs | Status |
|---|---|---|---|
| Launcher display label | `entry/src/main/resources/base/element/string.json` | `MainAbility_label = "Lintara"` | Clean |
| App description | `entry/src/main/resources/base/element/string.json` | `MainAbility_desc = "Lintara offline navigation"` | Clean |
| English i18n name | `entry/src/main/js/MainAbility/i18n/en-US.json` | `app_name = "Lintara"` | Clean |
| Indonesian i18n strings | Not present (`i18n/id-ID.json` absent) | Uses hardcoded `Sisa 1,1 km` in HML | Low priority — localize later |
| Lifecycle log prefix | `entry/src/main/js/MainAbility/app.js` | `Lintara onCreate` / `Lintara onDestroy` | Clean |
| Package description | `oh-package.json5` | `Lintara offline navigation for Huawei Lite Wearable devices (0.1.0-alpha)` | Clean |
| Primary launcher icon | `entry/src/main/resources/base/media/icon.png` | **PNG, RGBA, `104 × 104 px`, `14,352` bytes** (circular transparent crop, Monas + Jakarta skyline + coral pin) | **Legacy Jakarta imagery** — retained temporarily until replacement asset approved |
| Small launcher icon | `entry/src/main/resources/base/media/icon_small.png` | **PNG, RGBA, `104 × 104 px`, `14,352` bytes** (identical copy of `icon.png`) | **Legacy Jakarta imagery** — retained temporarily until replacement asset approved |
| Splash resources | None configured | No splash animation or splash PNG | Clean |
| `bundleName` | `entry/src/main/config.json` | `id.my.azf.jakmaps` | **Intentionally preserved** (see [BUNDLE_ID_MIGRATION.md](./BUNDLE_ID_MIGRATION.md)) |
| `vendor` | `entry/src/main/config.json` | `azf.my.id` | Preserved |
| Provisioning profile | Local `build-profile.json5` | `JakMapsDebugDebug.p7b` (local path, credentials redacted) | **Intentionally preserved** |
| Root folder name | Workspace root | `HUAWEII_LITE` | **Intentionally preserved** |

## 2. Legacy Branding Findings
1. **Jakarta-specific launcher icon**: Both `icon.png` and `icon_small.png` still depict the **Monas / Jakarta skyline** from the earlier JakMaps branding. Because no replacement asset has been approved yet, they are **kept temporarily**.
2. **Legacy bundle ID & profile filename**: `id.my.azf.jakmaps` and `JakMapsDebugDebug.p7b` remain intentionally untouched until formal AppGallery Connect migration.
3. **Zero active Jakarta/transit strings in UI**: `index.hml`, `index.css`, `index.js`, `demo_map.js`, and `MapRenderer.js` contain **zero** references to `JakMaps`, `Jakarta`, `Monas`, `Bundaran HI`, `MRT`, `KRL`, `LRT`, or `TJ`.
4. **Indonesian UI text**: `Sisa 1,1 km` is intentionally hardcoded for Phase 1 matching the PRD spec; future localization can add `i18n/id-ID.json` alongside `en-US.json`.
5. **Icon Format Requirements (Lite Wearable)**: `104 × 104 px` PNG (RGBA with circular transparent mask) is the confirmed working format packaged by `LegacyCompileResource` with 0 warnings.

