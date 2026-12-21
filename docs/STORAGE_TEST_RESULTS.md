# Lintara — Physical Storage Test Results (`0.1.0-alpha`)

> **Physical Device**: Huawei Watch Fit 4 Pro
> Both HAPs share `bundleName: id.my.azf.jakmaps` (installing one replaces the other).

## Phase 1.5A.1 — Confirmed Physical Stall Pattern (4/4 Stopped at 7!)

| Test | Operation | Target | Chunk Size | Last Displayed Progress | Duration | Error | Notes |
|---|---|---|---|---|---|---|---|
| TEST 1 | `FILE WRITE` | `32 KB` | `4096 B` | **`7/8`** | `> 60 s` | None | 0-indexed counter emitted before call: 7 writes (`0..6`) succeeded, stalled on 8th |
| TEST 2 | `FILE READ` | `32 KB` | `4096 B` | **`7/8`** | Stalled | None | 1-indexed counter emitted before call: `file.get` + 6 reads (`0..5`) succeeded, stalled on 7th read |
| TEST 3 | `FILE READ` | `32 KB` | `2048 B` | **`7/16`** | Stalled | None | Same stall at displayed `7` despite smaller chunk size |
| TEST 4 | `FILE READ` | `32 KB` | `1024 B` | **`7/32`** | Stalled | None | Same stall at displayed `7` despite `1024 B` chunk size |

**Key Evidence**: All four experiments stop at displayed chunk `7`, regardless of chunk size (`4096 / 2048 / 1024 B`) or byte count (`28 KB / 14 KB / 7 KB`). This rules out a byte-count limit and strongly points to a **native callback recursion / async invocation depth / callback lifecycle issue** inside `@system.file`.

## Phase 1.5A.2 — A/B/C/D/E Diagnostic Matrix (Pending Physical Test on `StorageDebug.hap`)

| Experiment | Mode | Description | `S` / `OK` / `F` / `C` / `V` | Result | Notes |
|---|---|---|---|---|---|
| A | `A-DIR` | Direct callback chaining (no `setTimeout`) | Pending | Pending | Control reproducing Phase 1.5A.1 |
| B | `B-50` | Cooperative `setTimeout(..., 50)` | Pending | Pending | Tests breaking recursion stack |
| C | `C-200` | Cooperative `setTimeout(..., 200)` | Pending | Pending | Tests slower pacing |
| D | `D-MAN` | Manual single-step (`Step` button, 1 chunk/tap) | Pending | Pending | Tests eliminating async chaining entirely |
| E | `E-QUIET` | `setTimeout(..., 50)`, **no UI updates until end/timeout** | Pending | Pending | Tests reactive UI update interference |
| RAND | `RAND` | Read-only offsets `0, 4096, 8192, 16384, 24576, 28672` | Pending | Pending | Uses existing file without overwriting |
