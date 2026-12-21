# Lintara — Changelog

## [0.3.0-alpha — Major Product & Navigation Overhaul] - 2026-12-21
### Added & Improved
- **Touch-first UI redesign** (`64–76 px` fingertip-friendly targets, pure `#000000` AMOLED, muted `#303740`/`#505C69` roads, `#159DFF`/`#164A78` routes, single-source `core/AppVersion.js` showing `v0.3.0-alpha`).
- **Dedicated Menu page** (`pages/menu/menu`) and simplified Home (`Lintara`, tappable route card, `Start navigation`, `My routes`, `Menu`).
- **Real OSM `.ltra` v1 multi-route catalog** (`tools/map-compiler/build_v03_catalog.py`): `trunojoyo-short` (`1,241 m`, `4` refined turns, `3,332 B`) & `trunojoyo-loop` (`1,978 m`, `5` refined turns, `3,684 B`) + `exports/lintara-v0.3-catalog.zip` (`6,744 B`).
- **Watch `.ltra` v1 integration**: `core/LtraDecoder.js` (Node-tested against real binaries + 3 negative tests) + fast reader inside `nav/nav.js` and `routes/routes.js`.
- **Truthful GPS Waiting UX**: Route overview + `Looking for GPS` + `Simulate`/`Cancel` — zero fake turn arrow or chevron before a valid fresh fix.
- **Geometric stroke-based turn arrows** (`drawArrow`), **Zoom/Recenter controls**, **Route Simulation (`1x/3x/5x/10x`)**, continuity-aware matching, adaptive render quality downgrade, and clean `Sync` UX (zero CRC/byte jargon).
- **Desktop Design Review Board**: `docs/previews/lintara_v0.3_design_board.png`.
- Exported `exports/Lintara_0.3.0_alpha_MVP.hap` (`349,318` B, largest page `31.92 KiB`, `0` CSS/JS warnings, SHA-256 `9ceee200...`).

## [0.2.1-alpha — Critical Interaction & Routing Hotfix] - 2026-12-21
### Fixed
- Root-caused non-responsive MVP buttons via installed `@system.router.d.ts`: `router.push()` and `router.back()` are `ArkUI.Full`-only (not `ArkUI.Lite`). Replaced all 9 calls across all 5 pages with `try { router.replace({ uri }); } catch (e) {}`.
- Added immediate tap feedback (`tapHint`) on Home screen buttons.
- Simplified inline `show="{{ ... }}"` / ternary expressions in `routes` and `nav` to plain boolean/string reactive properties.
- Enlarged Concept 04 launcher icon optical size (`86×94 px` visible symbol inside `104×104 px` AMOLED black canvas).
- Added `tools/audit_mvp_interactions.py` (`26/26` handlers, `0` unsupported router calls, `9/9` valid edges — **PASS**).
- Exported `exports/Lintara_0.2.1_alpha_MVP.hap` (`275,591` B, largest page `21.94 KiB`, `0` CSS/JS warnings, SHA-256 `a16361c2...`).

## [0.2.0-alpha — Functional MVP] - 2026-12-21
### Added
- **Multi-page integrated Watch App** (`config.json` 5 independent FA Model pages, `<stack class="root">` + explicit heights, `0` CSS/JS warnings):
  - `pages/index` (Home), `pages/routes` (My Routes / Route Detail preview / Delete Confirm), `pages/sync` (Cloud Sync via `https://lintara.azf.my.id`), `pages/nav` (Live OSM Vector Navigation, GPS tracking, turn cues, off-route alert, Pause/Resume/Finish/Summary, optional vibration), `pages/settings` (Map Detail Low/Standard, Vibration On/Off, Metric, About & OSM Attribution).
- **Branding**: 3×3 Lintara Logo Exploration Board (`docs/branding/lintara_logo_board_3x3.jpg`); Concept 04 applied to `icon.png` / `icon_small.png` (`104×104 px`).
- **Real OSM Dataset & `.ltra` v1 Compiler**: `tools/map-compiler/` (`fetch_osm.py`, `ltra_compiler.py`, `inspect_ltra.py`, `test_compiler.py`), `docs/LTRA_FORMAT.md`, real Trunojoyo PLN dataset (`trunojoyo-demo.ltra` = `5,354` B, `1,250 m`, `11` turns, `28` tiles, `390` segments, `trunojoyo_data.js` = `2,105` B).
- **Web GPX Importer**: `tools/web-importer/index.html` (drag-and-drop GPX → `.ltra` v1 & simplified GPX).
- Exported `exports/Lintara_0.2.0_alpha_MVP.hap` (`259,207` B, largest page `21.38 KiB`, SHA-256 `1558e407...`).

## [0.1.0-alpha — Phase 1.5B.3 UI Rendering & Installation Hotfix] - 2026-12-21
### Fixed
- Root-caused `TransferLite` UI collapse on Watch Fit 4 Pro: missing explicit `height` on `.m` info panel, `.br` button rows, `.l` text rows, `.t`/`.s`, and bare `<div>` root (ACE Lite does not auto-size containers vertically).
- Rebuilt both diagnostic variants on the proven `<stack class="root">` + `<div class="diag-root">` layout shell with explicit `width` and `height` on every element; saved reproducibly in `tools/diag-variants/`:
  - `exports/Lintara_0.1.0_Phase1_5B3_TransferLite_UIFix.hap` (`189,574` B, `index.js` = `20,730` B / `20.24 KiB`, `0` warnings, SHA-256 `a0a179c7...`).
  - `exports/Lintara_0.1.0_Phase1_5B3_HTTPProbe_Fix.hap` (`164,999` B, `index.js` = `9,858` B / `9.63 KiB`, `0` warnings, SHA-256 `a3cbca39...`).
- Added `tools/audit_diagnostic_layout.py` and `tools/verify_hap_artifact.py`; created `docs/ERROR_34_DIFFERENTIAL_ANALYSIS.md`, `docs/TRANSFER_UI_HOTFIX.md`, `docs/PHASE_1_5B3_REPORT.md`.
- Updated `KNOWN_LIMITATIONS.md` (ACE Lite explicit-height rule & updated Error 34 note that JS page size alone is insufficient) and restored default `pages/index/`.

## [0.1.0-alpha — Error 34 Page Size Hotfix] - 2026-12-21
### Fixed
- Investigated `Installation failed: 34. Internal error.` on `LiveTransfer.hap` (`index.js` = `44,589` B unminified across 11 webpack modules, near Huawei's documented `48 KB` single JS page limit).
- Added `tools/audit_lite_page_size.py` enforcing `<= 28 KiB` preferred / `<= 32 KiB` max internal target / `> 36 KiB` warn.
- Split diagnostic builds into two minimal single-file ES5 HAPs (`0` CSS/JS warnings):
  - `exports/Lintara_0.1.0_Phase1_5B2_HTTPProbe.hap` (`160,902` B, `index.js` = `8,847` B / `8.64 KiB`).
  - `exports/Lintara_0.1.0_Phase1_5B2_TransferLite.hap` (`189,574` B, `index.js` = `19,719` B / `19.26 KiB`, `M`/`L`/`XL` profiles, `1K/4K/16K/32K/64K` sizes, full CRC32 + Base64 + offline metadata verification).
- Created `docs/ERROR_34_INVESTIGATION.md` and `docs/LITEWEARABLE_SIZE_BUDGET.md`; updated `KNOWN_LIMITATIONS.md`, `ARCHITECTURE.md`, `PROJECT_STATUS.md`.
- Restored default static navigation UI (`pages/index/`) after exports.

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
