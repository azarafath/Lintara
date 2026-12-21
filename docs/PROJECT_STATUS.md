# Lintara — Project Status

- **Working Name**: **Lintara** (`0.1.0-alpha`) — *Find Your Way.*
- **Current Phase**: **Phase 1.5B.2 Error 34 Hotfix Complete (Split Minimal HAPs Built & Audited — Ready for Physical Install)**
- **Active Branch**: `fix/error34-page-size` (local only)
- **Default Config State**: `DIAG_MODE = 'NONE'` (default static navigation UI restored)

## Physically Verified Pillars (Watch Fit 4 Pro + Samsung Galaxy S25)
- **Static Canvas Rendering**: PASS
- **Storage**: `FILE 32/64 KB` chunked, persistence, random access, `BIN 32 KB` integrity & persistence — PASS
- **Standalone GPS**: `GPS-A`..`GPS-E` — ALL PASS (`ACC: 0 m` anomaly noted)
- **HTTPS Networking (`@system.fetch`)**: `TEST 1` (`200`, `577 B`, `376 ms`), `TEST 2` (`200`, `66 B`, `1166 ms`), `TEST 3` (`200`, `310 B`, `976 ms`), Wi-Fi & mobile data, Huawei Health background — **ALL PASS**

## Live Transfer Test Server & Error 34 Fix
- **Base URL**: `https://lintara.azf.my.id` (`docs/REMOTE_FIXTURE_VALIDATION.md`: **100% PASS** — `health=PASS`, `probes=6/6`, `manifests=30/30`, `chunks=661/661`, `neg=6/6`)
- **Failed Prior Build**: `LiveTransfer.hap` (`234,631` B, `index.js` = `44,589` B) → `Installation failed: 34. Internal error.`
- **New Minimal Builds (`0` CSS/JS warnings, audited via `tools/audit_lite_page_size.py`)**:
  - `exports/Lintara_0.1.0_Phase1_5B2_HTTPProbe.hap` (`160,902` B, `index.js` = **`8,847` B / `8.64 KiB`**) — PASS
  - `exports/Lintara_0.1.0_Phase1_5B2_TransferLite.hap` (`189,574` B, `index.js` = **`19,719` B / `19.26 KiB`**, `live=1 placeholder=0`) — PASS
- **Next Step**: Install `HTTPProbe.hap` first, then `TransferLite.hap` on Watch Fit 4 Pro and report results.
