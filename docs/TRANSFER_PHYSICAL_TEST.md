# Lintara — Transfer Physical Test Checklist (Phase 1.5B.2)

## Prerequisite
1. Deploy `exports/lintara-transfer-fixtures.zip` (or `tools/transfer-test-server/public/`) to Netlify Drop (manual — do not auto-publish).
2. Set `TRANSFER_CONFIG.BASE_URL` in `entry/src/main/js/MainAbility/core/TransferConfig.js` to the real HTTPS URL (e.g., `https://your-site.netlify.app`).
3. Rebuild `Lintara_0.1.0_Phase1_5B2_TransferTest.hap` and install on Watch Fit 4 Pro.

## Test Sequence
1. **HTTP Size Probes** (`PROBE` button): test `256 B` → `512 B` → `1024 B` → `2048 B` → `4096 B` → `8192 B`. Stop if a size fails.
2. **Small Transfer First**: set `SIZE: 1 KB`, `PROF: S`, tap `START`. Confirm `COMPLETE`, `VERIFY: PASS`.
3. **Scale Up**: test `4 KB`, `8 KB`, `16 KB`, `32 KB`, `64 KB` with best passing profile (`M`, `L`, `XL`; `XXL` optional).
4. **Offline Persistence**: close and reopen app, tap **`VERIFY`** without downloading again → confirm `OFFLINE PASS` and matching CRC32.
5. **Detail Screen**: tap `DETAIL` and photograph HTTP, CRC, `NET/DEC/FS/VER`, `RATE`, and `RETRY`.
