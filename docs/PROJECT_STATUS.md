# Lintara — Project Status

- **Working Name**: **Lintara** (`0.3.0-alpha` Major Product & Navigation Overhaul) — *Find Your Way.*
- **Current Phase**: **v0.3.0-alpha Built & Audited (Awaiting Physical Watch Test)**
- **Active Branch**: `feature/lintara-v0.3-navigation-overhaul` (local only)
- **Exported Integrated HAP**: `exports/Lintara_0.3.0_alpha_MVP.hap` (`349,318` B, `0` CSS/JS warnings, SHA-256 `9ceee200...`)

## Independent Multi-Page Bundle Audit (`tools/audit_lite_page_size.py` — **PASS**)
- `index/index.js` (Home): `10,607` B (`10.36 KiB`) — OK
- `menu/menu.js` (Menu): `4,924` B (`4.81 KiB`) — OK
- `routes/routes.js` (My Routes + Real-Street Preview + Delete): `24,358` B (`23.79 KiB`) — OK
- `sync/sync.js` (Clean Catalog Sync): `18,685` B (`18.25 KiB`) — OK
- `nav/nav.js` (GPS Waiting + Geometric Arrows + Sim `1x/3x/5x/10x` + Zoom/Recenter + Summary): `32,691` B (`31.92 KiB`) — PASS (`<= 32 KiB`)
- `settings/settings.js` (Settings + `About v0.3.0-alpha`): `10,625` B (`10.38 KiB`) — OK

## v0.3.0-alpha Key Deliverables
- Real OSM `.ltra` v1 catalog (`trunojoyo-short` `1,241 m` / `4` turns / `3,332 B`; `trunojoyo-loop` `1,978 m` / `5` turns / `3,684 B`) + `exports/lintara-v0.3-catalog.zip` (`6,744 B`).
- Watch `.ltra` v1 decoder (`core/LtraDecoder.js`) verified in Node.js against both binaries + `3/3` negative corruption tests.
- `tools/audit_mvp_interactions.py`: **PASS** (`44/44` handlers, `0` unsupported `push`/`back`/`clear`, `0` missing returns, `15/15` edges).
- Desktop Design Review Board: `docs/previews/lintara_v0.3_design_board.png` (`408×480` approximations).

## Assets, Map Compiler & Web Importer
- **3×3 Logo Exploration Board**: `docs/branding/lintara_logo_board_3x3.jpg` (Concept 04 cropped to `icon.png` & `icon_small.png`, `104×104 px`).
- **Real OSM Dataset**: Jalan Trunojoyo / PLN Pusat (`-6.23988, 106.80057`, `1,158` ways cached in `tools/map-compiler/cache/trunojoyo_osm_1000m.json`).
- **Compiled `.ltra` v1**: `tools/map-compiler/out/trunojoyo-demo.ltra` (`5,354` B, `1,250 m`, `11` turns, `28` tiles `250×250 m`, `390` segments, payload CRC32 `7c8ec6f0` **MATCH**).
- **Web GPX Importer**: `tools/web-importer/index.html` (standalone drag-and-drop GPX → `.ltra` v1 exporter).
- **Compiler Unit Tests**: `tools/map-compiler/test_compiler.py` — **ALL PASS**.
