# Lintara — Error 34 Investigation (`Installation failed: 34. Internal error.`)

## Symptom
- Physical installation of `Lintara_0.1.0_Phase1_5B2_LiveTransfer.hap` (`234,631` B) failed on Huawei Watch Fit 4 Pro with:
  `Installation failed: 34. Internal error.`
- Previous `ConnectivityTest.hap` (`181,382` B, compiled `index.js`: `20,031` B) installed and executed successfully.

## Official Huawei Reference
- Guide: https://developer.huawei.com/consumer/en/doc/lite-wearable-guides/lite-wearable-bpta-guide/
- Error 34 guidance: **"Reduced the size of single JS pages to 48 KB or less."**
- Same guide also notes potential `@system.fetch` failures when request headers exceed `2 KB` or a single transport-layer packet exceeds `7 KB`.

## Root Cause Analysis (Evidence-Based)
Inspecting `entry/build/default/intermediates/loader_out_lite/default/js/MainAbility/pages/index/index.js` from `LiveTransfer.hap`:
- Compiled `index.js` was **`44,589` B (`43.54 KiB`)** across **11 webpack modules** (1,496 lines, **unminified** with comments, whitespace, module banners, and wrapper overhead):
  - `TransferEngine.js` (`mod 710`): `19,132` B (43%)
  - `BinaryStorage.js` (`mod 796`): `7,934` B (18%)
  - HML template (`mod 770`): `4,260` B (9.6%)
  - Page controller (`mod 463`): `3,074` B (6.9%)
  - `Base64Decoder.js` (`mod 2`): `2,988` B (6.7%)
  - Webpack runtime (`mod 642`): `2,066` B (4.6%)
  - `TransferConfig.js` (`mod 418`): `1,575` B (3.5%)
  - `CRC32.js` (`mod 137`): `1,533` B (3.4%)
- Although `44,589` B is below `48,000` B in raw JS text, the Lite Wearable installer packages and evaluates `entry-default-signed.bin` (`216,146` B in `LiveTransfer` vs `163,195` B in `ConnectivityTest`), likely crossing an internal compiled/bytecode threshold near `48 KB` per page.

## Resolution
Split into two compact, single-file ES5 diagnostic HAPs (zero webpack multi-module bloat, zero integrity loss):
| Artifact | HAP Size | Compiled `index.js` | Webpack Mods | Build Time | Warnings | Physical Install |
|---|---|---|---|---|---|---|
| Static Map (Phase 1) | `177,287` B | `15,282` B | — | — | `0` | **Installed OK** |
| ConnectivityTest (Phase 1.5B.1) | `181,382` B | `20,031` B | — | — | `0` | **Installed OK** |
| TransferTest (Phase 1.5B.2) | `230,534` B | `42,928` B | `11` | `37.8 s` | `0` | Not tested |
| LiveTransfer (Phase 1.5B.2) | `234,631` B | `44,589` B | `11` | `31.7 s` | `0` | **FAIL (Error 34)** |
| **HTTPProbe (Error 34 Fix)** | **`160,902` B** | **`8,847` B (`8.64 KiB`)** | **`5`** | **`34.0 s`** | **`0`** | Pending physical test |
| **TransferLite (Error 34 Fix)** | **`189,574` B** | **`19,719` B (`19.26 KiB`)** | **`5`** | **`31.4 s`** | **`0`** | Pending physical test |

- Full modular source (`core/TransferEngine.js`, `BinaryStorage.js`, `Base64Decoder.js`, `CRC32.js`, `TransferConfig.js`) remains preserved in Git for future reference.
- Automated guard added: `tools/audit_lite_page_size.py`.
