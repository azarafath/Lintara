# Lintara — Storage Feasibility Analysis (Phase 1.5A)

> **Important**: SDK declaration availability does **NOT** guarantee physical Huawei Watch Fit 4 Pro runtime support. All experiments below require physical watch verification.

## 1. Installed SDK Declarations (`6.1.1.125`, API `24`, `@reserved ["liteWearable"]`)

### `@system.storage` (Experiment A — Key-Value)
- Methods: `get`, `set`, `delete`, `clear` (diagnostic **NEVER** calls `clear()`).
- Constraints from `.d.ts`:
  - `key`: max **32 characters**, no special chars (`\/"*+,:;<=>?[]|\x7F`).
  - `value`: `string`.
  - `fail`: `(data: string, code: number) => void`.
- Test record: `key = "lintara_probe"`, `value = "LINTARA_STORAGE_TEST_V1"` (`23 B`).

### `@system.file` (Experiments B & C — Private File System)
- Methods: `writeText`, `readText`, `writeArrayBuffer`, `readArrayBuffer`, `access`, `get`, `delete`, `list`, `mkdir`, `rmdir`, `move`, `copy`.
- Private URI scheme: `internal://app/lintara_probe.txt` (text) and `internal://app/lintara_probe.bin` (binary).
- Metadata note: `lastModifiedTime` is fixed to `0` on `liteWearable`.
- Incremental ASCII payload sizes (manual stepping only): `1 KB`, `2 KB`, `4 KB`, `8 KB`, `16 KB`, `32 KB`.
- Remember: JS string length, UTF-8 encoded byte size, and JS runtime heap usage are distinct — ASCII payloads keep string length == byte size for baseline testing.

### Binary Route Data Support (Experiment D)
- `file.writeArrayBuffer` and `file.readArrayBuffer` are typed with `buffer: Uint8Array`.
- Runtime availability of `ArrayBuffer`, `Uint8Array`, `Int16Array`, and `DataView` on Watch Fit 4 Pro JerryScript must be verified on device (`getBinaryCapabilities()` checks all 6 at runtime without throwing).
- Round-trip sample encodes `[0, 0, 0, 80, -60, 80]` (6 × `Int16` = `12 B`) and checks exact decoded equality.
- **Fallback if binary unsupported**: compact flat ASCII/JS chunk format (already proven in Phase 1 `demo_map.js`).

## 2. Diagnostic Isolation Design
- Controlled by `entry/src/main/js/MainAbility/diagnostics/DiagnosticConfig.js`:
  - `ENABLE_STORAGE_DIAGNOSTICS = false` (default for baseline & production)
  - `ENABLE_STORAGE_DIAGNOSTICS = true` (temporary flag only to build `Lintara_0.1.0_Phase1_5A_StorageTest.hap`)
- **Zero** GPS, sensors, network, or recurring timers inside diagnostics.
- `busy` lock prevents overlapping operations; `destroyed` flag ignores callbacks after `onDestroy`.

## 3. Alignment with GPX Import Vision
Future GPX flow (Strava / Komoot / Web Lintara → GPX → desktop/phone converter → OSM corridor + simplify → transfer → offline storage on watch → phone-free run) depends directly on:
1. Reliable local persistence (**Phase 1.5A** — this phase).
2. Reliable transfer channel without Wi-Fi (future **Phase 1.5B / Phase 8**).
3. Standalone GPS with Bluetooth disconnected (future **Phase 1.5B / Phase 5**).
