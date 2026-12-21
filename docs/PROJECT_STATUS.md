# Lintara — Project Status

- **Working Name**: **Lintara** (`0.2.1-alpha` Interaction Hotfix) — *Find Your Way.*
- **Current Phase**: **v0.2.1-alpha Built & Audited (Awaiting Single-Session Physical Test)**
- **Active Branch**: `fix/mvp-interactions-v0.2.1` (local only)
- **Exported Integrated HAP**: `exports/Lintara_0.2.1_alpha_MVP.hap` (`275,591` B, `0` CSS/JS warnings, SHA-256 `a16361c2...`)

## Independent Multi-Page Bundle Audit (`tools/audit_lite_page_size.py` — ALL OK)
- `index/index.js` (Home): `10,432` B (`10.19 KiB`)
- `routes/routes.js` (My Routes / Detail / Delete): `15,604` B (`15.24 KiB`)
- `sync/sync.js` (Sync Route): `13,667` B (`13.35 KiB`)
- `nav/nav.js` (OSM Vector Nav + GPS + Controls + Summary): `22,468` B (`21.94 KiB`)
- `settings/settings.js` (Settings + About/OSM): `6,888` B (`6.73 KiB`)

## v0.2.1-alpha Root Cause Fix
- Migrated all 9 `ArkUI.Full`-only `router.push()` / `router.back()` calls to `ArkUI.Lite`-supported `router.replace({ uri })` (`tools/audit_mvp_interactions.py`: `26/26` handlers, `0` unsupported calls, `9/9` valid edges — **PASS**).
- Enlarged Concept 04 launcher icon (`icon.png` / `icon_small.png`, `104×104 px`, symbol bbox `86×94 px`).

## Assets, Map Compiler & Web Importer
- **3×3 Logo Exploration Board**: `docs/branding/lintara_logo_board_3x3.jpg` (Concept 04 cropped to `icon.png` & `icon_small.png`, `104×104 px`).
- **Real OSM Dataset**: Jalan Trunojoyo / PLN Pusat (`-6.23988, 106.80057`, `1,158` ways cached in `tools/map-compiler/cache/trunojoyo_osm_1000m.json`).
- **Compiled `.ltra` v1**: `tools/map-compiler/out/trunojoyo-demo.ltra` (`5,354` B, `1,250 m`, `11` turns, `28` tiles `250×250 m`, `390` segments, payload CRC32 `7c8ec6f0` **MATCH**).
- **Web GPX Importer**: `tools/web-importer/index.html` (standalone drag-and-drop GPX → `.ltra` v1 exporter).
- **Compiler Unit Tests**: `tools/map-compiler/test_compiler.py` — **ALL PASS**.
