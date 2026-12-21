# Lintara — Physical Storage Test Results (`0.1.0-alpha`)

> **Physical Device**: Huawei Watch Fit 4 Pro

## Confirmed Physical Results (Phase 1.5A.2 Cooperative State Machine)

| Target / Chunk | Mode | Duration | Actual Size | Chunks | Counters | Result | Status |
|---|---|---|---|---|---|---|---|
| `FILE 32 KB / 4 KB` | `B-50` | `4990 ms` | `32768 B` | `8/8` | `S9 OK9 F0 C9 V8` | `RESTART OK` | **Physical Pass** |
| `FILE 32 KB / 4 KB` | `C-200` | `6494 ms` | `32768 B` | `8/8` | `S9 OK9 F0 C9 V8` | `RESTART OK` | **Physical Pass** |
| `FILE 32 KB / 4 KB` | `E-QUIET` | `3927 ms` | `32768 B` | `8/8` | `S9 OK9 F0 C9 V8` | `RESTART OK` | **Physical Pass** |
| `FILE 64 KB / 4 KB` | `E-QUIET` | `7803 ms` | `65536 B` | `16/16` | `S17 OK17 F0 C17 V16` | `PASS` | **Physical Pass** |
| `FILE 64 KB / 4 KB` | `B-50` | `10472 ms` | `65536 B` | `16/16` | `S17 OK17 F0 C17 V16` | `RESTART OK` | **Physical Pass** |
| `FILE 64 KB` RAND `28672 +256` | `RAND` | `156 ms` | `65536 B` | `1/1` | — | `RAND PASS` | **Physical Pass** |
| `BIN 32 KB / 4 KB` (old) | `E-QUIET` | `1771 ms` | `32768 B` | `8/8` | `S9 OK1 F0 C1 V0` | `PASS` | **Counters Bug Fixed in 1.5B.1** |
| `BIN 32 KB / 4 KB` (old) | `B-50` | `2359 ms` | `32768 B` | `8/8` | `S9 OK1 F0 C1 V0` | `RESTART OK` | **Counters Bug Fixed in 1.5B.1** |

## Phase 1.5B.1 — Corrected Binary & Negative Tests (Pending Physical Test)
| Test | File | Offset / Len | Expected | Physical Status |
|---|---|---|---|---|
| `BIN-WR 32K` | `lintara_bin_test.bin` | `0..32768` | `META S1 OK1 F0 C1`, `DATA S8 OK8 F0 C8`, `VER 8/8 (32768B)` | Pending |
| `BIN-RD 32K` | `lintara_bin_test.bin` | `0..32768` | `PASS` / `RESTART OK` with `DATA S8 OK8 F0 C8`, `VER 8/8` | Pending |
| `BIN-RAND` | `lintara_bin_test.bin` | `[0,256,257,4096,8192,12288,16384,24576,28672,32512]` × `[256..4096]` | `RAND PASS` (incl. unaligned `257`) | Pending |
| `NEG` (5 cases) | `lintara_bin_neg.bin` | `CORRUPT_BYTE`, `TRUNCATED`, `WRONG_EXP`, `WRONG_OFF`, `REP_CHUNK` | All 5 report `CAUGHT OK` | Pending |
