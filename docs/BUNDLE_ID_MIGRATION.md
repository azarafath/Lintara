# Lintara — Bundle ID Migration Plan (NOT EXECUTED)

> **Status**: Documented only — **no migration has been performed.**

## Current vs Intended Identity
| Field | Current (Active) | Future Intended |
|---|---|---|
| `bundleName` | `id.my.azf.jakmaps` | `id.my.azf.lintara` |
| `vendor` | `azf.my.id` | `azf.my.id` (unchanged) |
| Root directory | `HUAWEII_LITE` | Keep until build paths & IDE refs audited |
| Signing profile | `JakMapsDebugDebug.p7b` (local) | New AppGallery Connect profile bound to `id.my.azf.lintara` |

## Why Deferred
Changing `bundleName` immediately breaks signature verification against the existing AppGallery Connect provisioning profile (`JakMapsDebugDebug.p7b`), which is explicitly bound to `id.my.azf.jakmaps` and the Watch Fit 4 Pro UDID.

## Prerequisites Before Migrating
1. Create a new App ID in **AppGallery Connect** with package name `id.my.azf.lintara` (display name: **Lintara**).
2. Generate or attach a valid Debug (and later Release) certificate matching the developer keystore.
3. Generate and download a new Debug provisioning profile (`.p7b`) for `id.my.azf.lintara` containing the physical Watch Fit 4 Pro UDID.
4. Confirm whether the old `id.my.azf.jakmaps` app should be uninstalled from the watch before installing `id.my.azf.lintara` (different bundle IDs install as separate apps).
5. Audit any absolute paths in `build-profile.json5`, DevEco Studio `.idea/`, and `.hvigor/` before optionally renaming `HUAWEII_LITE/`.

## Migration Steps (Future Phase 10 / Pre-Beta)
1. Back up the working project & signing config safely outside Git.
2. Update `entry/src/main/config.json` → `"bundleName": "id.my.azf.lintara"`.
3. Update `build-profile.json5` → point `profile` to the new `.p7b` for `id.my.azf.lintara`.
4. Run `hvigorw.bat clean assembleHap --no-daemon`.
5. Install and smoke-test on physical Huawei Watch Fit 4 Pro.
6. Never commit `.p12`, `.cer`, `.p7b`, or passwords to version control.

