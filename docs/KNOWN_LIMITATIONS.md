# Lintara — Known Limitations (`0.1.0-alpha`)

1. **Missing Local `docs/PRD.pdf`**: Provided in chat; no PDF copy stored inside `HUAWEII_LITE/docs/`.
2. **Legacy Jakarta Launcher Icon**: `icon.png` / `icon_small.png` (`104×104` RGBA PNG) still depict Monas/Jakarta; retained temporarily pending replacement asset approval (see [BRANDING_AUDIT.md](./BRANDING_AUDIT.md)).
3. **Bundle ID Still Legacy**: `id.my.azf.jakmaps` preserved to keep signing working; both exported HAPs share this ID and **replace each other** on install.
4. **Static Diagnostic Module Overhead on Dev Branch**: On `feature/platform-storage-test`, importing `StorageProbe.js` increases `.hap` size from `177,287` B to `222,342` B even when `ENABLE_STORAGE_DIAGNOSTICS = false` (though zero storage code runs). Keep production builds on `main` or remove diagnostic import before release.
5. **No Physical Device Results Yet**: Neither Phase 1 visual alignment nor Phase 1.5A storage persistence has been verified on the physical Watch Fit 4 Pro.
6. **Unknown Runtime Memory Limit**: All budgets are experimental until measured on physical hardware.
7. **`codesign` Warning**: `LegacySignLiteBin` logs `WARN - can not sign bin with codesign` before `:entry:default@SignHap` succeeds. Installability must be confirmed physically.
8. **Transfer Path Without Wi-Fi Unverified**: GPX/route transfer from phone/PC to Watch Fit 4 Pro will be investigated in Phase 1.5B / Phase 8.
