# Lintara — Changelog

## [0.1.0-alpha — Phase 1.5B.2 Deployment Integration] - 2026-12-21
### Changed
- Updated `core/TransferConfig.js` `BASE_URL` to live custom domain `https://lintara.azf.my.id` (no trailing slash).
- Hardened `core/TransferEngine.js`: `joinUrl()` path joining, `checkHealth()` (`/health.txt` -> `LINTARA_OK`), per-chunk live progress emit, `PROMOTE_FAIL` status distinction (never overwrites `FINAL_URI` metadata on failed move), and `@system.storage` metadata persistence (`lintara_transfer_meta`) for post-restart offline CRC32 verification.
- Added `tools/transfer-test-server/scripts/verify_remote.py` and `docs/REMOTE_FIXTURE_VALIDATION.md` (after full redeploy: **100% PASS** — `health=PASS`, `probes=6/6`, `manifests=30/30`, `chunks=661/661`, `neg=6/6`).
- Rebuilt isolated `exports/Lintara_0.1.0_Phase1_5B2_LiveTransfer.hap` (`234,631` bytes, `31 s 670 ms`, `0` CSS/JS warnings, compiled bundle verified `live=1 placeholder=0`) and restored default `pages/index/`.
- Updated `TRANSFER_PHYSICAL_TEST.md` (Stages A–H button-by-button), `TRANSFER_TEST_SERVER.md`, `TRANSFER_PROTOCOL.md`, `TRANSFER_BENCHMARK.md`, and `PROJECT_STATUS.md`.

## [0.1.0-alpha — Phase 1.5B.2] - 2026-12-21
### Confirmed Physically (`@system.fetch` on Watch Fit 4 Pro + Samsung Galaxy S25)
- `TEST 1` (`example.com`): `HTTP 200`, `577 B`, `376 ms` — PASS.
- `TEST 2` (`todos/1`): `HTTP 200`, `66 B`, `1166 ms`, JSON id valid — PASS.
- `TEST 3` (`cf/trace`): `HTTP 200`, `310 B`, `976 ms`, text valid — PASS.
- Huawei Health background, BT connected, Wi-Fi & mobile data — PASS.

### Added
- Created `tools/transfer-test-server/` (`generate_payloads.py`, `verify_payloads.py`, `netlify.toml`, `README.md`, 30 payload packages, 6 HTTP probes, 6 negative fixtures) + `exports/lintara-transfer-fixtures.zip` (`763,010` B).
- Added ES5 watch modules: `core/TransferConfig.js`, `core/CRC32.js`, `core/Base64Decoder.js`, `core/BinaryStorage.js`, `core/TransferEngine.js`.
- Host-side Node.js validation: **30/30 packages matched Python `zlib.crc32`, 5/5 negative Base64 caught, `0` failures**.
- Built isolated `exports/Lintara_0.1.0_Phase1_5B2_TransferTest.hap` and restored default `pages/index/` static navigation UI.
- Created `TRANSFER_PROTOCOL.md`, `TRANSFER_BENCHMARK.md`, `TRANSFER_PHYSICAL_TEST.md`, `TRANSFER_TEST_SERVER.md`, `TRANSFER_ERROR_HANDLING.md`, `PHASE_1_5B2_REPORT.md`.
