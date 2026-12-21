# Lintara — Static Transfer Test Server Guide

- **Directory**: `tools/transfer-test-server/`
- **Netlify Drop ZIP**: `exports/lintara-transfer-fixtures.zip` (`763,010` bytes, gitignored)
- **Local Verification**:
  ```powershell
  cd tools/transfer-test-server
  py scripts/generate_payloads.py
  py scripts/verify_payloads.py
  ```
- **Manual Netlify Deployment**:
  1. Go to Netlify Drop and upload `exports/lintara-transfer-fixtures.zip` (or the `public/` folder).
  2. Copy your HTTPS URL (no trailing slash).
  3. Edit `TRANSFER_CONFIG.BASE_URL` in `entry/src/main/js/MainAbility/core/TransferConfig.js`.
  4. Rebuild `Lintara_0.1.0_Phase1_5B2_TransferTest.hap`.
- **Contents**: `health.txt`, `index.html`, `manifests/*.json` (30), `payloads/*/*.txt` (Base64 chunks), `probes/probe_*.txt` (6), `fixtures/neg/*` (6 negative fixtures).
- Zero database, zero auth, zero personal data.
