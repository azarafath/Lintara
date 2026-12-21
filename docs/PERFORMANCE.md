# Lintara — Performance & HAP Size Audit (`0.1.0-alpha`)

> All runtime budgets remain **experimental**. No physical render-time benchmark exists yet.

## HAP Size History & 1-Byte Difference Root Cause
| Artifact | Size (bytes) | Difference | Notes |
|---|---|---|---|
| JakMaps Baseline (Phase 0) | `365,703` | — | 400 roads, 55 transit stations |
| Lintara Phase 1 (`v0.1.0-alpha`) | `177,287` | `-188,416` | Pure static map, **no** `StorageProbe` import |
| Phase 1.5A Baseline (`flag = false`) | `222,342` | `+45,055` | Statically imported `StorageProbe` + `.diag-*` HML/CSS |
| Phase 1.5A StorageTest (`flag = true`) | `222,341` | `-1` | Same compiled bundle; only 1 boolean literal changed |
| **Phase 1.5A.1 MapFix (`flag = false`)** | **`246,919`** | `+24,577` | Expanded chunked `StorageProbe` + stroke markers |
| **Phase 1.5A.1 StorageTest (`flag = true`)** | **`246,918`** | `-1` | Same compiled bundle; only 1 boolean literal changed |
| Phase 1.5B.1 ConnectivityTest (isolated) | `181,382` | `-65,536` | Standalone `@system.fetch` probe only |
| **Phase 1.5B.2 TransferTest (isolated)** | **`230,534`** | `+49,152` | Standalone `TransferEngine` + `CRC32` + `Base64Decoder` + `BinaryStorage` (`index.js` = `42,928 B`) |

### Why Baseline & StorageTest Differ by Only 1 Byte
`pages/index/index.js` statically imports `DiagnosticConfig.js` and `StorageProbe.js`, and `index.hml` / `index.css` contain the diagnostic markup/styles unconditionally. Toggling `ENABLE_STORAGE_DIAGNOSTICS` changes only a single boolean literal inside the packaged JS, which produces a 1-byte difference after compilation/compression.

### Practical Exclusion Strategy for Production Builds
- Keep `StorageProbe.js` / diagnostic UI **only** on dev branches (`feature/storage-chunk-reader`), OR exclude the diagnostic import from `main` / release builds (`~177 KB` clean footprint vs `~247 KB` with diagnostics).
