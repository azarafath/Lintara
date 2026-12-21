# Lintara — Known Limitations (`0.1.0-alpha`)

1. **GPS `accuracy === 0` Anomaly**: Observed `ACC: 0 m` on physical Watch Fit 4 Pro. Zero or missing accuracy must **NOT** be assumed to mean perfect precision — future `LocationAdapter` must treat it conservatively.
2. **`@system.fetch` SDK Ambiguity (Mitigated Physically)**: Installed `@system.fetch.d.ts` lacks `@reserved ["liteWearable"]` and `@permission ohos.permission.INTERNET`, and only declares `text` / `JSON` `responseType` (no binary response). Basic HTTPS `GET` (`TEST 1–3`) is **physically PASS** on Watch Fit 4 Pro + Samsung Galaxy S25; maximum HTTP response size remains unmeasured pending Netlify Drop deployment.
3. **Transfer `BASE_URL` Pending Public Deployment**: `TRANSFER_CONFIG.BASE_URL` is set to `'https://YOUR-NETLIFY-SITE.netlify.app'` until `exports/lintara-transfer-fixtures.zip` is manually deployed.
4. **No `speed` Field in `@system.geolocation.d.ts`**: Derived from delta distance / elapsed time.
5. **Missing Local `docs/PRD.pdf`** and **legacy `id.my.azf.jakmaps` / Monas icon** preserved intentionally.
6. **`codesign` Notice**: `LegacySignLiteBin` prints `WARN - can not sign bin with codesign` before `:entry:default@SignHap` succeeds.
7. **Single JS Page Size Limit (Error 34)**: Huawei documents keeping single Lite Wearable JS pages `<= 48 KB` (`Installation failed: 34. Internal error.`). Unminified webpack bundles approaching `44 KB` (`LiveTransfer.hap`: `44,589 B`) failed installation on Watch Fit 4 Pro. Lintara enforces `<= 28 KiB` preferred / `<= 32 KiB` max via `tools/audit_lite_page_size.py`.
8. **`@system.fetch` Packet / Header Guidance**: Huawei documents potential fetch failures when request headers exceed `2 KB` or a single transport-layer data packet exceeds `7 KB`. Prefer Base64 chunks of `1024`, `2048`, or `4096` ASCII chars (`M`/`L`/`XL`); treat `8192` chars (`XXL`) as optional.
