# Lintara — Binary Integrity Audit (Phase 1.5B.1)

## 1. Root Cause of `S9 OK1 F0 C1 V0` Anomaly
In Phase 1.5A.2 `StorageProbe.js`, the `BIN 32 KB` read reported:
- `S9 OK1 F0 C1 V0` despite `8/8 chunks completed`, `32768 bytes read`, and `PASS / RESTART OK`.

**Inspection finding**:
- `state.cntSub += 1` ran **before** `if (mode === 'FILE')` → incremented for `file.get` (1) + all 8 `readArrayBuffer` calls (8) = **`S9`**.
- `state.cntOk`, `state.cntFail`, `state.cntComp`, and `state.cntVer` were added inside the `FILE` branch and `queryFileSize` (`file.get`), **but omitted inside the `BIN` `readArrayBuffer` branch** → only `file.get` incremented `OK1 C1`, and `V` stayed **`0`**!
- Content verification **was** actually running (`Int16Array` loop checked every word and returned on mismatch), so the data mismatch guard functioned — **only the diagnostic counters were wrong**.

## 2. Corrective Fix (`diagnostics/BinaryProbe.js`)
- Separate counter families:
  - **Metadata (`file.get`)**: `META S.. OK.. F.. C..`
  - **Data (`writeArrayBuffer`/`readArrayBuffer`)**: `DATA S.. OK.. F.. C..`
  - **Logical verified**: `VER <chunks>/<total> (<bytes>B)`
- `PASS` / `RESTART OK` is emitted **only** when:
  - `verBytes === 32768`
  - `verChunks === 8`
  - `dataOk === 8`
  - `dataFail === 0`
  - `actualLen === 32768`
- Added **5 negative tests** using separate temp file `internal://app/lintara_bin_neg.bin`:
  `CORRUPT_BYTE`, `TRUNCATED`, `WRONG_EXP`, `WRONG_OFF`, `REP_CHUNK`. Every negative test **must** report `CAUGHT OK` (verification failure detected).

