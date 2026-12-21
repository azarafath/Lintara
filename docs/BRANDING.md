# Lintara — Branding Decision & Name Mapping

## Product Identity
| Attribute | Value |
|---|---|
| Application name | **Lintara** |
| Launcher display name | **Lintara** |
| Tagline | *Find Your Way.* |
| Developer | Ahmad Zakaria Fathoni |
| Vendor | `azf.my.id` |
| Internal milestone | `0.1.0-alpha` |
| Product positioning | Lightweight offline navigation for runners, hikers, walkers, and outdoor enthusiasts on Huawei Lite Wearable devices |
| Geographic scope | Geographically neutral (not restricted to Jakarta or public transit) |

## Name Evolution / Mapping
| Previous Name | Role | Status |
|---|---|---|
| **JakWatch 3D** | Earliest ArkTS concept | Historical only |
| **JakMaps** | Previous transit navigator baseline (`HUAWEII_LITE`) | Replaced in user-facing UI; `bundleName: id.my.azf.jakmaps` preserved temporarily until migration |
| **Lintasan** | Provisional PRD v1.0 working name (20 Desember 2026) | Replaced in active docs/UI; original PRD PDF is NOT modified |
| **Lintara** | Current working product name | Active across UI labels, strings, and docs |

## What Was Changed in Phase 0.5
- `entry/src/main/resources/base/element/string.json`: `MainAbility_label` → `"Lintara"`, `MainAbility_desc` → `"Lintara offline navigation"`.
- `entry/src/main/js/MainAbility/i18n/en-US.json`: `app_name` → `"Lintara"`.
- `entry/src/main/js/MainAbility/app.js`: lifecycle log prefix updated to `Lintara`.
- `oh-package.json5`: description updated to reference Lintara (`0.1.0-alpha`).
- Active docs updated from `JakMaps` / `Lintasan` → `Lintara` while keeping historical references intact.

## What Was Intentionally NOT Changed
- `bundleName` (`id.my.azf.jakmaps`)
- `vendor` (`azf.my.id`)
- `version.code` (`1000000`) and `version.name` (`1.0.0`)
- Signing certificates, `.p12`, `.cer`, `.p7b`, passwords, and key aliases
- `targetSdkVersion` (`6.1.1(24)`) and `compatibleSdkVersion` (`4.0.0(10)`)
- Root project folder name (`HUAWEII_LITE`)
- Original PRD PDF (not modified)

