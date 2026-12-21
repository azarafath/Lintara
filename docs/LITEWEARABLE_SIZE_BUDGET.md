# Lintara — Lite Wearable JS Page Size Budget

> Internal safety margins enforced via `py tools/audit_lite_page_size.py`.

| Level | Compiled JS Page Size | Action |
|---|---|---|
| **Preferred** | `<= 28 KiB` (`28,672` B) | Ideal safe zone (well below observed working `ConnectivityTest` + headroom) |
| **Max Internal Target** | `<= 32 KiB` (`32,768` B) | Hard CI/build check failure for `TransferLite` and diagnostic builds |
| **Warning** | `> 36 KiB` (`36,864` B) | Immediate risk of Error 34 during watch installation |
| **Huawei Documented Guidance** | `48 KB` | Official limit from Lite Wearable troubleshooting guide |

## Engineering Rules for Future Phases
1. **Always measure compiled `loader_out_lite/default/js/MainAbility/pages/*/*.js`**, never raw source sizes.
2. Remember: DevEco Studio's Lite Wearable bundler emits **unminified webpack bundles**. Splitting source into many small ES modules adds webpack wrapper overhead per module.
3. For combined production apps (Map + GPS + Navigation + Sync), split functionality across **independent pages** or strip diagnostic/sync code from the active navigation page — verify independence in `loader_out_lite/` output.
4. Keep HTTP request headers minimal (`< 2 KB`) and prefer Base64 transport chunks of `1024`, `2048`, or `4096` ASCII chars (avoiding `> 7 KB` single-packet risk).
