# Lintara v0.2.1-alpha — Hotfix Summary

- **Branch**: `fix/mvp-interactions-v0.2.1` (local only, branched from `a4cb4b8`)
- **Primary Fix**: Replaced all 9 `ArkUI.Full`-only `router.push()` / `router.back()` calls with `ArkUI.Lite`-supported `router.replace({ uri })` wrapped in `try/catch`.
- **Secondary Fixes**:
  - Immediate visible tap feedback line (`tapHint`) on Home screen buttons.
  - Simplified all `show="{{ ... }}"` and ternary HML bindings to plain boolean/string reactive properties in `routes` and `nav`.
  - Enlarged Concept 04 launcher icon (`icon.png` / `icon_small.png`, `104×104 px`, visible symbol bbox `86×94 px`, +~22% optical size on pure `#000000`).
- **Map Data Reality Check**:
  - `nav.js` and `routes.js` currently render the real OpenStreetMap Trunojoyo dataset (`trunojoyo_data.js`, `90` streets, `1,250 m`, `11` turns).
  - `sync.js` downloads & CRC32-verifies `.bin` packages (`test-1k-m`, `test-16k-xl`, `test-64k-xl`) from `https://lintara.azf.my.id` into `internal://app/lintara_transfer_test.bin`; runtime `.ltra` binary decoding on watch is tracked for the next release.

