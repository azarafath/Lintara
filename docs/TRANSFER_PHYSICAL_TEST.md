# Lintara — Physical Transfer Testing Plan (`LiveTransfer.hap`)

- **HAP**: `exports/Lintara_0.1.0_Phase1_5B2_LiveTransfer.hap` (`234,631` bytes, `0` CSS/JS warnings)
- **Live Server**: `https://lintara.azf.my.id`
- **Target Device**: Huawei Watch Fit 4 Pro + Samsung Galaxy S25 (Huawei Health background, Bluetooth connected)
- **UI Buttons**:
  - Row 1: `HEALTH` | `P:<bytes>` (cycles `256, 512, 1024, 2048, 4096, 8192`) | `PROBE`
  - Row 2: `SZ:<size>` (cycles `1 KB, 4 KB, 8 KB, 16 KB, 32 KB, 64 KB`) | `PF:<profile>` (cycles `S, M, L, XL, XXL`) | `START`
  - Row 3: `OFFLINE` | `CANCEL` | `EXIT`

## Stage-by-Stage Instructions

1. **STAGE A — HEALTH**
   - Tap `HEALTH`.
   - Expect: `HEALTH OK`, `HTTP: 200`, `RECV: ~10 B`, `VER: MATCH`, `ERR: -`.
2. **STAGE B — HTTP RESPONSE SIZE**
   - Tap `P:256` -> `PROBE`. Confirm `PROBE PASS`, `HTTP: 200`, `RECV: 256 B`.
   - Repeat incrementally for `512`, `1024`, `2048`, `4096`, `8192` (tap `P:...` to cycle, then `PROBE`).
   - Record the largest passing size before moving to Stage F.
3. **STAGE C — SMALL TRANSFER**
   - Set `SZ:1 KB`, `PF:M`, tap `START`.
   - Expect: `COMPLETE`, `VER: PASS`, matching `CRC`, `ERR: -`.
4. **STAGE D — MEDIUM TRANSFER**
   - Run `SZ:4 KB` / `PF:L` -> `START`.
   - Run `SZ:8 KB` / `PF:L` -> `START`.
   - Run `SZ:16 KB` / `PF:XL` -> `START`.
5. **STAGE E — LARGE TRANSFER**
   - Run `SZ:32 KB` / `PF:XL` -> `START`.
   - Run `SZ:64 KB` / `PF:XL` -> `START`.
6. **STAGE F — OPTIONAL OPTIMIZATION (XXL)**
   - **Only** if Stage B `8192 B` probe passed: test `PF:XXL` (`32 KB` or `64 KB`).
7. **STAGE G — OFFLINE VERIFICATION**
   - After a `COMPLETE` transfer, disconnect Bluetooth on the phone.
   - Force-close / exit the app (`EXIT`), relaunch Lintara Transfer.
   - Tap `OFFLINE`.
   - Expect: `OFFLINE PASS`, `VER: PASS`, matching `CRC` (loaded from persisted `@system.storage` metadata `lintara_transfer_meta`), `ERR: -`.
8. **STAGE H — ERROR RECOVERY**
   - Start a `64 KB` / `S` transfer (`START`) and tap `CANCEL` mid-flight. Expect `CANCELLED`, no hang.
   - Start a transfer with Bluetooth off. Expect `FAILED` / `TIMEOUT` with bounded retries (`TRY: 0..2`), and tapping `OFFLINE` afterward still passes against the previous valid package.
