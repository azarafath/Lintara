# Lintara — Performance Tracking (`0.1.0-alpha`)

> All budgets are **experimental engineering targets**, NOT official Huawei Watch Fit 4 Pro hardware limits.
> **No physical device benchmark values exist yet.**

## Package Size History
| Milestone | `entry-default-signed.hap` | Notes |
|---|---|---|
| JakMaps Baseline (Phase 0) | `365,703` bytes | `400` roads, `55` transit stations |
| Lintara Phase 1 (`v0.1.0-alpha`) | `177,287` bytes | Static UI + `26` synthetic segments, no diagnostics |
| Lintara Phase 1.5A Baseline (`ENABLE_STORAGE_DIAGNOSTICS = false`) | `222,342` bytes | Includes compiled `StorageProbe` (inactive at runtime) |
| Lintara Phase 1.5A StorageTest (`ENABLE_STORAGE_DIAGNOSTICS = true`) | `222,343` bytes | Diagnostic UI enabled at launch |

> Note: Because `index.js` imports `StorageProbe.js` statically on branch `feature/platform-storage-test`, the diagnostic module adds ~45 KB to the `.hap` even when `ENABLE_STORAGE_DIAGNOSTICS = false`. It executes **zero** storage calls when `false`. Remove or keep diagnostics strictly on dev branches before production releases.
