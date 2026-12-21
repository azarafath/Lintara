# Lintara — Architecture (`0.1.0-alpha`)

## Phase 1 Active Architecture (Minimal)
Only the modules needed for Phase 1 are currently implemented:

```text
entry/src/main/js/MainAbility/
├── app.js                     # Lifecycle logs (Lintara)
├── core/
│   └── MapRenderer.js         # ES5 batched Canvas 2D static renderer + design tokens
├── data/
│   └── demo_map.js            # Synthetic local street map (26 segments, flat numeric arrays)
├── i18n/
│   └── en-US.json             # app_name: "Lintara"
└── pages/
    └── index/
        ├── index.hml          # Single <canvas> + minimal HML text overlays
        ├── index.css          # AMOLED #000000, zero shadows/blur/gradients/border shorthand
        └── index.js           # Thin ES5 controller with single initial render guard
```

## Phase 1 Data Flow
```text
onInit() -> @system.device.getInfo() -> layoutReady = true ─┐
                                                             ├─► tryInitialRender() -> drawOnce() -> MapRenderer.renderStaticMap()
onReady() -> canvasReady = true ────────────────────────────┘
```
- **Single render guard**: `hasRenderedInitial` prevents duplicate startup renders.
- **Zero background activity**: No GPS, no timers, no sensors, no vibrator, no pan/zoom, no crown events.

## Target Production Architecture (Introduced Incrementally in Phases 2–8)
Additional modules (`LocationAdapter`, `ProjectionEngine`, `TileCache`, `RouteMatcher`, `CueEngine`, `PerformanceMonitor`, `SessionManager`) will **only** be added when their respective phases begin.
