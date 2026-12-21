# Lintara — Project Status

- **Working Name**: **Lintara** (`0.1.0-alpha`) — *Find Your Way.*
- **Current Phase**: **Phase 1.5B.2 Deployment Integration Complete (Live Endpoint Configured & `LiveTransfer.hap` Exported — Ready for Physical Watch Test)**
- **Active Branch**: `feature/cloud-transfer-engine` (local only)
- **Default Config State**: `DIAG_MODE = 'NONE'` (default static navigation UI restored)

## Physically Verified Pillars (Watch Fit 4 Pro + Samsung Galaxy S25)
- **Static Canvas Rendering**: PASS
- **Storage**: `FILE 32/64 KB` chunked, persistence, random access, `BIN 32 KB` integrity & persistence — PASS
- **Standalone GPS**: `GPS-A`..`GPS-E` — ALL PASS (`ACC: 0 m` anomaly noted)
- **HTTPS Networking (`@system.fetch`)**: `TEST 1` (`200`, `577 B`, `376 ms`), `TEST 2` (`200`, `66 B`, `1166 ms`), `TEST 3` (`200`, `310 B`, `976 ms`), Wi-Fi & mobile data, Huawei Health background — **ALL PASS**

## Live Transfer Test Server Integrated
- **Base URL**: `https://lintara.azf.my.id` (health: `/health.txt` -> `LINTARA_OK`, **PASS**)
- **Exported HAP**: `exports/Lintara_0.1.0_Phase1_5B2_LiveTransfer.hap` (`234,631` bytes, `0` CSS/JS warnings, `live=1 placeholder=0`)
- **Remote Fixture Audit (`docs/REMOTE_FIXTURE_VALIDATION.md`)**: **PARTIAL / FAIL** — `health=PASS`, `probes=0/6`, `manifests=12/30` (all 30 manifest JSONs returned `200`), `chunks=215/661`, `neg=6/6`. Live server stopped alphabetically at `payloads/test-32k-s/0056.txt`; re-upload the full `exports/lintara-transfer-fixtures.zip` before running Stages B/D/E/F on watch.
- **Next Step**: Re-deploy full ZIP on `https://lintara.azf.my.id`, re-run `py scripts/verify_remote.py`, then install `LiveTransfer.hap` on Watch Fit 4 Pro and execute Stages A–H in `docs/TRANSFER_PHYSICAL_TEST.md`.
