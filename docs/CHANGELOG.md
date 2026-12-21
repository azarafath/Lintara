# Lintara — Changelog

## [0.1.0-alpha — Phase 1.5A.1] - 2026-12-21
### Fixed
- Replaced `fill()`/`closePath()` markers in `MapRenderer.js` (`drawPositionMarker`, `drawLeftTurnArrow`, `drawNorthPointer`) with pure stroke-based geometry after physical Watch Fit 4 Pro testing showed filled polygons missing while strokes rendered.

### Added
- Sequential chunked file reader/writer in `StorageProbe.js` using `file.get` + explicit `position`/`length` (`4096/2048/1024 B` configurable fallback), fixing the omitted-`length` 4096 B default read root cause.
- Position-specific deterministic ASCII payload (`XXXXXX:YYYYYYYY\n`) verified one chunk at a time without allocating the full file string in RAM.
- Expanded text sizes (`1 KB`, `2 KB`, `4 KB`, `4097 B`, `8 KB`, `16 KB`, `32 KB`, optional `64 KB`) and binary `Int16Array` sizes (`256 B`, `1 KB`, `2 KB`, `4 KB`, `8 KB`, `16 KB`, `32 KB`).
- Updated diagnostic UI to display `API`, `CHK`, `TGT`, `ACT`, `WRITE`, `READ`, `CHUNK`, `MATCH`, `PERSIST`, and `ERR`.
- Created `docs/CHUNKED_STORAGE.md` and `docs/CANVAS_COMPATIBILITY.md`.
- Exported `Lintara_0.1.0_Phase1_5A1_MapFix.hap` (`246,919` B) and `Lintara_0.1.0_Phase1_5A1_StorageTest.hap` (`246,918` B), then restored `ENABLE_STORAGE_DIAGNOSTICS = false`.

## [0.1.0-alpha — Phase 1.1 & Phase 1.5A] - 2026-12-21
- Initialized local Git repo (`v0.1.0-alpha`), exported standalone preview PNGs, audited render guard, and implemented initial storage probe.
