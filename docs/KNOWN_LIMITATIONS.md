# Lintara — Known Limitations (`0.1.0-alpha`)

1. **Missing Local `docs/PRD.pdf`**: The user uploaded `Lintasan PRD v1.0` (11 pages, 20 Desember 2026) in chat during Phase 0; no PDF copy is stored inside `HUAWEII_LITE/docs/`. Original PRD PDF is unmodified.
2. **Not a Git Repository**: `HUAWEII_LITE` has no `.git/` directory, so baseline preservation uses a source-only external folder backup (`HUAWEII_LITE_BACKUP_JAKMAPS_BASELINE`) excluding credentials and build outputs.
3. **Bundle ID Still Legacy**: `bundleName` remains `id.my.azf.jakmaps` to preserve existing signing compatibility (see [BUNDLE_ID_MIGRATION.md](./BUNDLE_ID_MIGRATION.md)).
4. **`codesign` Warning on `LegacySignLiteBin`**: Build prints `WARN - can not sign bin with codesign` before `:entry:default@SignHap` succeeds. Installability must be confirmed on the physical Watch Fit 4 Pro.
5. **No Physical Device Verification Yet for Phase 1**: Build success and desktop preview approximation do NOT confirm runtime behavior, rendering alignment, or font scaling on the physical Watch Fit 4 Pro.
6. **Unknown Runtime Memory Limits**: Actual Watch Fit 4 Pro JS heap / RAM limits remain unmeasured and undocumented.
7. **Crash Causes Remain Hypotheses**: All Phase 0 crash findings require Phase 1.5 / Phase 3 physical device testing to confirm or refute.
8. **Standalone GPS & Transfer Unverified**: Phone-disconnected GPS (`@system.geolocation`), screen-off GPS continuity, `@system.file` persistence, and route transfer without Wi-Fi will be tested in Phase 1.5.
9. **Static Demo Only in Phase 1**: No live GPS, navigation logic, timers, pan/zoom, or crown controls execute in `0.1.0-alpha`.
