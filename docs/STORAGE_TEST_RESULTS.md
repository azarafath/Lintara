# Lintara — Phase 1.5A Physical Storage Test Results

> **No physical device tests have been executed yet.** Do NOT populate with simulated or fabricated values.
> Both HAPs share `bundleName: id.my.azf.jakmaps`, so installing one replaces the other on the watch.

## Build Deliverables
| Artifact | Flag | Size (bytes) | Build Result | Warnings |
|---|---|---|---|---|
| `exports/Lintara_0.1.0_Phase1_Baseline.hap` | `ENABLE_STORAGE_DIAGNOSTICS = false` | `222,342` | `BUILD SUCCESSFUL` (`33.3 s`) | `0` CSS/JS |
| `exports/Lintara_0.1.0_Phase1_5A_StorageTest.hap` | `ENABLE_STORAGE_DIAGNOSTICS = true` | `222,343` | `BUILD SUCCESSFUL` (`28.6 s`) | `0` CSS/JS |

> Note: Normal baseline config (`ENABLE_STORAGE_DIAGNOSTICS = false`) was restored immediately after generating `StorageTest.hap`.

## Physical Device Test Table (To Be Filled on Watch Fit 4 Pro)

| Experiment ID | API | Payload Size | Write Result | Read Result | Data Integrity | Restart Persistence | Error Code | Physical Device Status | Notes |
|---|---|---|---|---|---|---|---|---|---|
| EXP-A1 | `@system.storage` | `23 B` (`lintara_probe`) | Pending | Pending | Pending | Pending | - | Pending Physical Test | Write, Read, Verify, Restart, Read again, Delete |
| EXP-B1 | `@system.file` (`writeText`/`readText`) | `1 KB` | Pending | Pending | Pending | Pending | - | Pending Physical Test | `internal://app/lintara_probe.txt` |
| EXP-C1 | `@system.file` (text) | `2 KB` | Pending | Pending | Pending | Pending | - | Pending Physical Test | Stop if previous size failed |
| EXP-C2 | `@system.file` (text) | `4 KB` | Pending | Pending | Pending | Pending | - | Pending Physical Test | Stop if previous size failed |
| EXP-C3 | `@system.file` (text) | `8 KB` | Pending | Pending | Pending | Pending | - | Pending Physical Test | Stop if previous size failed |
| EXP-C4 | `@system.file` (text) | `16 KB` | Pending | Pending | Pending | Pending | - | Pending Physical Test | Stop if previous size failed |
| EXP-C5 | `@system.file` (text) | `32 KB` | Pending | Pending | Pending | Pending | - | Pending Physical Test | Do NOT claim max RAM from this |
| EXP-D1 | `@system.file` (`writeArrayBuffer`/`readArrayBuffer`) | `12 B` (`6 × Int16`) | Pending | Pending | Pending | Pending | - | Pending Physical Test | `internal://app/lintara_probe.bin` |
