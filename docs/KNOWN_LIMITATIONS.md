# Lintara — Known Limitations (`0.1.0-alpha`)

1. **GPS `accuracy === 0` Anomaly**: Observed `ACC: 0 m` on physical Watch Fit 4 Pro. Zero or missing accuracy must **NOT** be assumed to mean perfect precision — future `LocationAdapter` must treat it conservatively.
2. **`@system.fetch` SDK Ambiguity**: Installed `@system.fetch.d.ts` lacks `@reserved ["liteWearable"]` and `@permission ohos.permission.INTERNET`, and only declares `text` / `JSON` `responseType` (no binary response). Physical verification via `ConnectivityTest.hap` is required.
3. **Regional Proxy / Non-Huawei Phone Risk**: `@system.fetch` depends on Huawei Health Bluetooth proxy (Samsung Galaxy S25 global firmware may restrict third-party calls or return error `-6`).
4. **No `speed` Field in `@system.geolocation.d.ts`**: Derived from delta distance / elapsed time.
5. **Missing Local `docs/PRD.pdf`** and **legacy `id.my.azf.jakmaps` / Monas icon** preserved intentionally.
6. **`codesign` Notice**: `LegacySignLiteBin` prints `WARN - can not sign bin with codesign` before `:entry:default@SignHap` succeeds.
