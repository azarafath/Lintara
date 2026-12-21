# Lintara — Permanent Engineering Rules (`AGENTS.md`)

Target: **Huawei Watch Fit 4 Pro** (`408 × 480` portrait AMOLED, `liteWearable`, FA Model, JS + HML + CSS).
Preserve `bundleName: "id.my.azf.jakmaps"`, vendor `azf.my.id`, signing config/credentials (never commit or expose!), SDK versions, and Git history.

## 1. Router Compatibility (`@system.router.d.ts`)
- **REQUIRED**: Use `router.replace({ uri: 'pages/...' })` wrapped in `try/catch` for ALL page transitions (`@syscap SystemCapability.ArkUI.ArkUI.Lite`).
- **PROHIBITED**: `router.push()`, `router.back()`, and `router.clear()` are `ArkUI.Full`-only and MUST NOT be used unless future target SDK evidence confirms Lite Wearable support.
- Always use explicit page URIs registered in `entry/src/main/config.json`.
- **Every secondary page MUST include a working return action** back to `pages/index/index` (or its parent).
- Because `router.replace()` destroys the outgoing page:
  - Persist active route, settings, and any required navigation/transfer state in `@system.storage`.
  - Do NOT rely on in-memory shared state surviving page replacement.
  - Stop GPS subscriptions cleanly in `onDestroy()` / finish; prevent duplicate subscriptions or duplicate initialization on re-entry.
  - Re-initialize `<canvas>` cleanly after page re-entry (`onReady()` / `onShow()`).
  - Never allow navigation session data to be silently discarded during page replacement.

## 2. Physically Verified Lite Wearable UI & Layout Conventions
- **Stack-based root layout**: Always use `<stack class="root">` (`width: 100%; height: 100%`).
- **Explicit container & row dimensions**: Every `<div>`, panel, button row, button, and `<text>` MUST declare explicit `width` and `height` (ACE Lite does **not** auto-size flex children vertically).
- **Avoid unsupported CSS**: No `font-weight`, `line-height`, `border` shorthand, CSS Grid, `calc()`, `vh`/`vw`, shadows, blur, or gradients.
- **Simple HML bindings**: Prefer plain boolean/string reactive properties over complex inline ternary/equality expressions inside `show="{{ ... }}"`.
- **Stroke-based Canvas markers**: Use `beginPath`, `moveTo`, `lineTo`, `stroke()`, and `fillRect()`. Do **not** rely on polygon `fill()` for navigation markers.

## 3. Storage, Networking & Performance Conventions
- **Cooperative filesystem scheduling**: Use `50 ms` `setTimeout` trampolines + per-operation watchdogs (`5000 ms` FS / `15000 ms` Net) — never direct recursive native callback chaining (stalls at ~7 chunks on Watch Fit 4 Pro).
- **Bounded memory & single-in-flight ops**: Never load city-scale maps or unbounded caches; max one network request and one filesystem op in flight.
- **GPS safety**: Treat `accuracy === 0` as **unknown** (never assume perfect precision).
- **`@system.fetch`**: Keep request headers `< 2 KB`; prefer Base64 chunks of `1024`, `2048`, or `4096` ASCII chars (`M`/`L`/`XL`).

## 4. Mandatory Automated Pre-Delivery Checks
Run before delivering any HAP build:
1. `py tools/audit_mvp_interactions.py` (0 missing handlers, 0 unsupported `router.push/back/clear`, every secondary page has return action)
2. `py tools/audit_lite_page_size.py --max-bytes 32768` (preferred `<= 28 KiB`, hard max `<= 32 KiB`, Huawei guide `48 KB`)
3. `py tools/verify_hap_artifact.py <hap-path>` (archive integrity + SHA-256)

## 5. Verification Honesty
- Never claim physical device verification until actual Watch Fit 4 Pro testing is completed.
- Always distinguish **Source verified**, **Build verified**, **Host test verified**, and **Physical verification pending**.
