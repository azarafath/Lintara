# Lintara — Static Transfer Test Server Guide

- **Live Deployed Base URL**: `https://lintara.azf.my.id` (no trailing slash)
- **Live Health Endpoint**: `https://lintara.azf.my.id/health.txt` (expects `LINTARA_OK`)
- **Directory**: `tools/transfer-test-server/`
- **Netlify Drop ZIP**: `exports/lintara-transfer-fixtures.zip` (`763,010` bytes, gitignored)
- **Local & Remote Verification**:
  ```powershell
  cd tools/transfer-test-server
  py scripts/generate_payloads.py
  py scripts/verify_payloads.py
  py scripts/verify_remote.py
  ```
- **Watch Configuration**: `TRANSFER_CONFIG.BASE_URL = 'https://lintara.azf.my.id'` in `entry/src/main/js/MainAbility/core/TransferConfig.js`.
- **Diagnostic HAP**: `exports/Lintara_0.1.0_Phase1_5B2_LiveTransfer.hap` (`234,631` bytes, `0` CSS/JS warnings).
- **Contents**: `health.txt`, `index.html`, `manifests/*.json` (30), `payloads/*/*.txt` (Base64 chunks), `probes/probe_*.txt` (6), `fixtures/neg/*` (6 negative fixtures).
- Zero database, zero auth, zero personal data.

