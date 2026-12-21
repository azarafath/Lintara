# Lintara — Transfer Architecture Decision Matrix (Phase 1.5B.3)

| Criterion | Option A: Web Only (`@system.fetch`) | Option B: Android Companion (Wear Engine) | Option C: Huawei Health Route Import | Option D: Bundled Python Package |
|---|---|---|---|---|
| **Status** | `SUPPORTED_IN_SDK` / `REQUIRES_PHYSICAL_TEST` | `CONFIRMED_SUPPORTED` / `REQUIRES_PARTNER_ACCESS` | `UNSUPPORTED_WITH_EVIDENCE` (no 3P watch read) | `CONFIRMED_SUPPORTED` |
| **Feasibility on Watch Fit 4 Pro + S25** | Uncertain (proxy / error `-6` risk) | High (official P2P file/msg path) | N/A (hands off to built-in Workout only) | High (immediate dev fallback) |
| **Android Companion Required?** | **No** (simplest UX!) | **Yes** (thin companion app) | No (uses Huawei Health) | No (PC build step) |
| **Huawei Approval Required?** | Unclear (proxy policies) | **Yes** (Wear Engine scope) | Yes (`location.write` Health Kit) | No |
| **Offline After Sync?** | Yes (`internal://app/` + verified 64 KB) | Yes (`internal://app/` + verified 64 KB) | Built-in app only | Yes |
| **Infrastructure** | Static web + pairing code endpoint | Thin Android app (local GPX) | Cloud OAuth + Health Kit server | Local Python CLI |
| **Complexity** | Low–Medium | Medium–High | Medium (wrong target) | Low |
| **Region Limitations** | Possible outside mainland China | Low (global via Huawei Health) | Regional Health Kit rollout | None |

## Recommended Priority Strategy
1. **Use Option D now** during Phases 2–7 so the navigation engine is never blocked.
2. **Probe Option A (`@system.fetch`) first** in a minimal isolated test on your Watch Fit 4 Pro + Samsung S25 — if global Bluetooth proxy works reliably, Web-only pairing code sync gives the best UX with zero Android app.
3. **Adopt Option B (Wear Engine companion)** as the primary production GPX transfer path if Option A is blocked or unreliable on your S25 global firmware.
4. **Keep Option C** only as an optional "Export to Huawei Workout" bonus feature.

