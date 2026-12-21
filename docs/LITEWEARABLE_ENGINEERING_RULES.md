# Lintara — Lite Wearable Engineering Rules (Permanent Reference)

See root [AGENTS.md](../AGENTS.md) for the authoritative checklist enforced across all future Lintara releases.

## Summary of Physically Verified Rules (Watch Fit 4 Pro)
| Category | Rule | Evidence |
|---|---|---|
| **Routing** | Use `router.replace({ uri })` only; ban `router.push()` / `router.back()` / `router.clear()` | Installed `@system.router.d.ts` (`ArkUI.Lite` vs `ArkUI.Full`) + v0.2.0 physical failure |
| **Root Layout** | Always use `<stack class="root">` (`100% × 100%`) | 5/5 working builds vs bare `<div>` failures |
| **Sizing** | Explicit `width` & `height` on every container, panel, button row, button, and `<text>` | Phase 1.5B.3 TransferLite UI collapse photo |
| **Canvas** | Stroke-based markers (`moveTo`/`lineTo`/`stroke`) | Phase 1.5A.1 physical verification |
| **Storage I/O** | Cooperative `50 ms` `setTimeout` scheduling + `5 s` watchdog | Phase 1.5A.2 7-chunk recursion stall fix |
| **Memory** | Bounded caches, flat numeric arrays, single op in flight | Watch Fit 4 Pro embedded stability |
| **Page Size** | `<= 28 KiB` preferred, `<= 32 KiB` hard max, `48 KB` Huawei guide | Error 34 investigation + `audit_lite_page_size.py` |
| **GPS** | Single subscription, cleanup on destroy/finish, treat `accuracy === 0` as unknown | Phase 1.5B.1 physical GPS snapshot |
