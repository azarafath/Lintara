# Lintara — GPS SDK & Compatibility Audit (Phase 1.5B.2)

## 1. Installed SDK Declarations (`@system.geolocation.d.ts`, API `24`, `@reserved ["liteWearable"]`)
- Methods: `getLocation`, `getLocationType`, `subscribe`, `unsubscribe`, `getSupportedCoordTypes`.
- `GeolocationResponse`: `longitude`, `latitude`, `altitude`, `accuracy`, `time`.
  - **`speed` is NOT declared** — `GpsProbe.js` derives estimated speed from validated delta distance / elapsed time only.
- Permission documented in `.d.ts`: `@permission ohos.permission.LOCATION`.
  - **Audit note**: Current `entry/src/main/config.json` has **no `reqPermissions`**. Prior JakMaps Lite builds reportedly obtained GPS fixes physically without it. Do NOT modify `config.json` blindly; test `GPS-A` first, and only add `module.reqPermissions` if `PERMISSION DENIED` occurs.
- **Standalone GNSS caveat**: Receiving callbacks while paired to a phone does **NOT** prove the watch used its internal GNSS receiver independently. Tests `GPS-B` and `GPS-C` explicitly disconnect the phone.
- **Screen-off behavior**: Undocumented for third-party `liteWearable` JS apps — must be verified by `GPS-D` without enabling `keepScreenOn`.

