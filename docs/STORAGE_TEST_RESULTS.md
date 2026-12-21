# Lintara — Physical Storage Test Results (`0.1.0-alpha`)

> **Physical Device**: Huawei Watch Fit 4 Pro
> Both HAPs share `bundleName: id.my.azf.jakmaps`, so installing one replaces the other.

## Phase 1.5A — Initial Physical Test Results (Recorded)

| Experiment ID | API | Payload Size | Write Result | Read Result | Data Integrity | Restart Persistence | Error Code | Physical Device Status | Notes |
|---|---|---|---|---|---|---|---|---|---|
| EXP-A1 | `@system.storage` (`KV`) | `23 B` (`lintara_probe`) | OK (prior write) | `OK` | Pending post-restart verify | `RESTART OK` | `-` | **Partial Pass** | Post-restart `Verify` still pending |
| EXP-D0 | `@system.file` (`BIN`) | `12 B` (`6 × Int16`) | `OK` | `OK 12B` | `MATCH` | `SAME RUN` | `-` | **Pass (Same Run)** | Restart persistence still pending |
| EXP-B1 | `@system.file` (`FILE`) | `1 KB` (`1024 B`) | OK (prior write) | `OK 1024B` | `MATCH` | `RESTART OK` | `-` | **Physical Pass** | No error |
| EXP-C5 | `@system.file` (`FILE`) | `32 KB` (`32768 B`) | `OK` | `OK 4096B` (partial) | `MISMATCH` | `SAME RUN` | `-` | **Root Cause Identified** | `readText` omitted `position`/`length` (default 4096 B) |

## Phase 1.5A.1 — Chunked Read & Expanded Binary Tests (Pending Re-Test)

| Experiment ID | API | Target Size | Chunk Size | Actual Size (`file.get`) | Read Result | Chunks | Match | Restart Persistence | Error Code | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| EXP-A1b | `KV` | `23 B` | - | Pending | Pending | - | Pending | Pending | - | Pending Physical Test |
| EXP-B1b | `FILE` | `1 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending Physical Test |
| EXP-C0 | `FILE` | `2 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending Physical Test |
| EXP-C1 | `FILE` | `4 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending Physical Test |
| EXP-C1b | `FILE` | `4097 B` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending (boundary check) |
| EXP-C2 | `FILE` | `8 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending Physical Test |
| EXP-C3 | `FILE` | `16 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending Physical Test |
| EXP-C4 | `FILE` | `32 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending Physical Test |
| EXP-C6 | `FILE` | `64 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Optional after 32 KB PASS |
| EXP-D1..D7 | `BIN` (`Int16`) | `256 B`–`32 KB` | `4 KB` | Pending | Pending | Pending | Pending | Pending | - | Pending Physical Test |
