# Lintara — Project Status

- **Working Name**: **Lintara** (`0.1.0-alpha`) — *Find Your Way.*
- **Current Phase**: **Phase 1.5B.3 UI Rendering & Installation Hotfix Complete (Awaiting Physical Test)**
- **Active Branch**: `fix/transfer-ui-installation` (local only)
- **Default Config State**: `DIAG_MODE = 'NONE'` (default static navigation UI restored)

## Physically Verified Pillars (Watch Fit 4 Pro + Samsung Galaxy S25)
- **Static Canvas Rendering**: PASS
- **Storage**: `FILE 32/64 KB` chunked, persistence, random access, `BIN 32 KB` integrity & persistence — PASS
- **Standalone GPS**: `GPS-A`..`GPS-E` — ALL PASS (`ACC: 0 m` anomaly noted)
- **HTTPS Networking (`@system.fetch`)**: `TEST 1` (`200`, `577 B`, `376 ms`), `TEST 2` (`200`, `66 B`, `1166 ms`), `TEST 3` (`200`, `310 B`, `976 ms`), Wi-Fi & mobile data, Huawei Health background — **ALL PASS**

## Phase 1.5B.3 Hotfix Artifacts (Reproducible under `tools/diag-variants/`)
- **Live Server**: `https://lintara.azf.my.id` (`docs/REMOTE_FIXTURE_VALIDATION.md`: **100% PASS** — `health=PASS`, `probes=6/6`, `manifests=30/30`, `chunks=661/661`, `neg=6/6`)
- **P0 — `exports/Lintara_0.1.0_Phase1_5B3_TransferLite_UIFix.hap`**: `189,574` B | `index.js`: `20,730` B (`20.24 KiB`) | **All audits PASS** (`0` warnings) | Physical test pending
- **P1 — `exports/Lintara_0.1.0_Phase1_5B3_HTTPProbe_Fix.hap`**: `164,999` B | `index.js`: `9,858` B (`9.63 KiB`) | **All audits PASS** (`0` warnings) | Physical test pending
- **Next Step**: Install `TransferLite_UIFix.hap` first, confirm all 6 buttons & 8 info rows render visibly, run `1 KB / M` → `64 KB / XL` + `OFFLINE`, then test `HTTPProbe_Fix.hap`.
