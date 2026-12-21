# Lintara — Testing & Verification Matrix (`0.1.0-alpha`)

| Feature / Check | Status | Notes |
|---|---|---|
| Lintara branding (`string.json`, `en-US.json`, `app.js`) | **Build Verified** | Physical launcher display name check pending |
| Legacy JakMaps backup preserved outside project | **Verified** | `HUAWEII_LITE_BACKUP_JAKMAPS_BASELINE` (credentials excluded) |
| Legacy datasets excluded from compiled bundle | **Build Verified** | Verified via `loader_out_lite` listing |
| Phase 1 static UI + synthetic street map (`26` segments) | **Build Verified** | `31.2 s`, `0` CSS/JS warnings, `177,287` bytes |
| Desktop visual approximation preview | **Previewed** | `lintara_phase1_preview.png` (NOT a real device screenshot) |
| Physical install & launch on Watch Fit 4 Pro | **Pending** | Must verify `codesign` notice does not block install |
| Physical visual alignment & rounded-corner check | **Pending** | Inspect top turn, `N` pointer, bottom `Sisa 1,1 km` |
| 10-minute static display stability | **Pending** | Zero freeze / zero unexpected termination |
| 5 consecutive app relaunches | **Pending** | Confirm clean startup each time |
| Phase 1.5 feasibility (file, storage, transfer, standalone GPS, screen-off GPS, permissions) | **Not Started** | Awaiting approval |
