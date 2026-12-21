# Lintara v0.2.1-alpha — Lite Wearable Routing Findings

## Confirmed SDK Root Cause (`@system.router.d.ts`)
In the installed HarmonyOS SDK (`C:\Program Files\Huawei\DevEco Studio\sdk`), `@system.router` declares:
- `router.push()` → **`@syscap SystemCapability.ArkUI.ArkUI.Full`** (NOT Lite Wearable!)
- `router.back()` → **`@syscap SystemCapability.ArkUI.ArkUI.Full`** (NOT Lite Wearable!)
- `router.replace({ uri })` → **`@syscap SystemCapability.ArkUI.ArkUI.Lite`** (SUPPORTED!)

## Verified Migration (9/9 Edges)
All 9 navigation calls across `index`, `routes`, `sync`, `nav`, and `settings` were migrated from `push()` / `back()` to `try { router.replace({ uri: 'pages/...' }); } catch (e) { ... }`:
- `pages/index/index` → `pages/nav/nav`, `pages/routes/routes`, `pages/sync/sync`, `pages/settings/settings`
- `pages/routes/routes` → `pages/nav/nav`, `pages/index/index`
- `pages/nav/nav` → `pages/index/index`
- `pages/sync/sync` → `pages/index/index`
- `pages/settings/settings` → `pages/index/index`

