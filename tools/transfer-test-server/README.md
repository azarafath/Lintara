# Lintara Static Transfer Test Server (Phase 1.5B.2)

Synthetic deterministic payloads for testing Cloud-to-Watch Base64 HTTPS download on **Huawei Watch Fit 4 Pro**. No database, no authentication, no Node.js runtime required.

## Generate & Verify Locally
```powershell
py scripts/generate_payloads.py
py scripts/verify_payloads.py
```

## Serve Locally (Host Check Only)
```powershell
py -m http.server 8080 --directory public
```

## Manual Netlify Deployment (Do NOT Auto-Publish)
1. Upload `exports/lintara-transfer-fixtures.zip` (or drag-and-drop `tools/transfer-test-server/public/`) to Netlify Drop.
2. Copy the assigned HTTPS URL (e.g., `https://your-site.netlify.app`).
3. Update `TRANSFER_CONFIG.BASE_URL` in `entry/src/main/js/MainAbility/core/TransferConfig.js`.
4. Rebuild `Lintara_0.1.0_Phase1_5B2_TransferTest.hap`.
