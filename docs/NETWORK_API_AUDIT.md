# Lintara — Network API Compatibility Audit (Phase 1.5B.1)

## 1. Installed SDK Inspection (`@system.fetch.d.ts`, API `24`)
Path: `C:\Program Files\Huawei\DevEco Studio\sdk\default\openharmony\js\api\@system.fetch.d.ts`

- **Signature**: `Fetch.fetch({ url, data?, header?, method?, responseType?, success?, fail?, complete? })`
- **Response (`FetchResponse`)**: `{ code: number, data: string | object, headers: Object }`
- **Supported Methods**: `OPTIONS`, `GET`, `HEAD`, `POST`, `PUT`, `DELETE`, `TRACE` (default `GET`).
- **`responseType`**: **`text` or `JSON` only** — **NO binary (`ArrayBuffer` / `Uint8Array`) response type is declared.**
- **`@syscap`**: `SystemCapability.Communication.NetStack`.
- **Important Audit Observation**: Unlike `@system.geolocation`, `@system.file`, and `@system.storage`, `@system.fetch.d.ts` does **NOT** carry `@reserved ["liteWearable"]` and does **NOT** declare `@permission ohos.permission.INTERNET` in the installed SDK definition.
- **`config.json`**: Kept **untouched** (no blind `ohos.permission.INTERNET` addition). Must be tested physically first to determine whether runtime throws permission error or proxy error.

## 2. Other Constraints & Implications
- **Binary transfer via `@system.fetch`**: Since `responseType` only supports `text` or `JSON`, future route packages downloaded via HTTPS would need **chunked Base64 text** (~33% encoding overhead + JS decode cost) OR a separate Wear Engine file transfer channel.
- **No Wi-Fi/cellular on Watch Fit 4 Pro**: All internet traffic depends on Huawei Health Bluetooth network proxy on the paired Samsung Galaxy S25.
- **Regional / proxy risk**: Community developer reports document inconsistent third-party proxy support and socket error `-6` outside mainland China on non-Huawei Android phones.
- **Official references**:
  - Huawei `@system.fetch` reference: `https://developer.huawei.com/consumer/en/doc/harmonyos-references/js-apis-system-fetch/`
  - Huawei Wear Engine guide: `https://developer.huawei.com/consumer/en/doc/connectivity-Guides/introduction-0000001050763951`

