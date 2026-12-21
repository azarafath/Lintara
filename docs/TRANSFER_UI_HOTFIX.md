# Lintara — TransferLite UI Collapse Hotfix (Phase 1.5B.3)

## Confirmed Root Cause
In HarmonyOS Lite Wearable (**ACE Lite**), flex containers (`<div>`) and `<text>` nodes **do not auto-size vertically to wrap children**. Comparing the collapsed `TransferLite` CSS against the proven working `ConnectivityTest` / `StorageDebug` CSS (`69631cd`):

- **Collapsed `TransferLite`**: Bare `<div>` root, **no `height`** on `.m` (info panel), **no `height`** on `.br` (button rows), **no `height`** or `width` on `.l` (text rows), **no `height`** on `.t`/`.s` → ACE Lite collapsed the panel and both button rows to thin horizontal stripes.
- **Fixed `TransferLite_UIFix`**: Reuses the exact proven `<stack class="root">` + `<div class="diag-root">` layout shell with explicit `width` and `height` on **every** element:
  - `.root` / `.diag-root`: `width: 100%; height: 100%; background-color: #000000;`
  - `.diag-title`: `330 × 32 px` (`22 px` white)
  - `.diag-status`: `330 × 30 px` (`20 px` dynamic color)
  - `.diag-panel`: `330 × 192 px` (`#19243A`, `border-radius: 16 px`)
  - 8× `.diag-row`: `304 × 22 px` (`16 px`) — `SIZE`, `PROFILE`, `CHUNK`, `RECEIVED`, `STORED`, `CRC`, `TIME`, `ERR`
  - 2× `.diag-btn-row`: `330 × 54 px` (`flex-direction: row; justify-content: space-between;`)
  - 6× buttons: `104 × 46 px` (`border-radius: 23 px`, `16 px` text) — `SZ: 1K`, `PF: M`, `START` (`#00BFFF`), `OFFLINE` (`#203A6B`), `CANCEL` (`#8E2430`), `EXIT` (`#31569A`).

## Compiled Output Verification
Verified directly inside `loader_out_lite/default/js/MainAbility/pages/index/index.js` (`mod 603`):
- All explicit numeric dimensions (`"height":192`, `"height":54`, `"height":46`, `"height":22`, `"height":32`, `"height":30`, `"width":330`) confirmed present.
- `tools/audit_diagnostic_layout.py --variant transfer-lite`: **PASS**.
- `tools/audit_lite_page_size.py --max-bytes 32768`: **PASS (`20,730 B` / `20.24 KiB`)**.
- Reproducible source permanently tracked at `tools/diag-variants/transfer-lite/`.
