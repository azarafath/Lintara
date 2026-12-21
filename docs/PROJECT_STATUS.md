# Lintara — Project Status

- **Working Name**: **Lintara** (`0.2.0-alpha` Functional MVP) — *Find Your Way.*
- **Current Phase**: **v0.2.0-alpha Functional MVP Built & Audited (Awaiting Physical Watch Test)**
- **Active Branch**: `feature/lintara-functional-mvp` (local only)
- **Exported Integrated HAP**: `exports/Lintara_0.2.0_alpha_MVP.hap` (`259,207` B, `0` CSS/JS warnings, SHA-256 `1558e407...`)

## Independent Multi-Page Bundle Audit (`tools/audit_lite_page_size.py` — ALL OK)
- `index/index.js` (Home): `9,768` B (`9.54 KiB`)
- `routes/routes.js` (My Routes / Detail / Delete): `15,113` B (`14.76 KiB`)
- `sync/sync.js` (Sync Route): `13,591` B (`13.27 KiB`)
- `nav/nav.js` (OSM Vector Nav + GPS + Controls + Summary): `21,897` B (`21.38 KiB`)
- `settings/settings.js` (Settings + About/OSM): `6,812` B (`6.65 KiB`)

## Assets, Map Compiler & Web Importer
- **3×3 Logo Exploration Board**: `docs/branding/lintara_logo_board_3x3.jpg` (Concept 04 cropped to `icon.png` & `icon_small.png`, `104×104 px`).
- **Real OSM Dataset**: Jalan Trunojoyo / PLN Pusat (`-6.23988, 106.80057`, `1,158` ways cached in `tools/map-compiler/cache/trunojoyo_osm_1000m.json`).
- **Compiled `.ltra` v1**: `tools/map-compiler/out/trunojoyo-demo.ltra` (`5,354` B, `1,250 m`, `11` turns, `28` tiles `250×250 m`, `390` segments, payload CRC32 `7c8ec6f0` **MATCH**).
- **Web GPX Importer**: `tools/web-importer/index.html` (standalone drag-and-drop GPX → `.ltra` v1 exporter).
- **Compiler Unit Tests**: `tools/map-compiler/test_compiler.py` — **ALL PASS**.
