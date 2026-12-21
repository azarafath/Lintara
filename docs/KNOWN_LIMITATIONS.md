# Lintara — Known Limitations (`0.1.0-alpha`)

1. **Missing Local `docs/PRD.pdf`**: Provided in chat; no PDF copy stored inside `HUAWEII_LITE/docs/`.
2. **Legacy Jakarta Launcher Icon & Bundle ID**: `icon.png`/`icon_small.png` (`104×104` Monas) and `id.my.azf.jakmaps` intentionally preserved for signing continuity.
3. **Standalone GPS & Screen-Off Continuity Unverified**: Requires physical execution of `GPS-B`, `GPS-C`, and `GPS-D` via `Lintara_0.1.0_Phase1_5B_GPSTest.hap`.
4. **No `speed` Field in `@system.geolocation.d.ts`**: `GpsProbe.js` derives estimated speed from delta distance / elapsed time only.
5. **External Route Transfer Unverified on Hardware**: `@system.fetch` has Bluetooth proxy / regional error `-6` risk on non-Huawei Android phones; Wear Engine requires a thin Android companion + Huawei developer approval; Huawei Health GPX import is private to Huawei's built-in Workout app.
6. **Diagnostic Build Overhead**: On dev branch `feature/platform-gps-transfer`, importing both `BinaryProbe.js` and `GpsProbe.js` increases `.hap` size over the clean `main` baseline (`177,287` B). Production builds should stay on `main` without diagnostic imports.
7. **`codesign` Warning**: `LegacySignLiteBin` logs `WARN - can not sign bin with codesign` before `:entry:default@SignHap` succeeds.
