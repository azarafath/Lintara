# Lintara — Changelog

## [0.1.0-alpha — Phase 1.5A.2] - 2026-12-21
### Added
- Rewrote `StorageProbe.js` as a cooperative async state machine with `opId` stale-callback rejection, `5000 ms` per-operation watchdog, `complete` callbacks, and no overlapping timers.
- Added A/B/C/D/E experiment selector (`A-DIR`, `B-50`, `C-200`, `D-MAN`, `E-QUIET`).
- Added independent counters (`S` submitted, `OK` success, `F` fail, `C` complete, `V` verified).
- Added manual single-step mode (`Step` button — 1 chunk per tap) and read-only random-access offset test (`Rand` button — `[0, 4096, 8192, 16384, 24576, 28672]`).
- Built `exports/Lintara_0.1.0_Phase1_5A2_StorageDebug.hap` (`267,397` B, `BUILD SUCCESSFUL` in `44.1 s`, `0` CSS/JS warnings) and restored `ENABLE_STORAGE_DIAGNOSTICS = false`.

### Confirmed Physically (Watch Fit 4 Pro)
- Stroke-based canvas markers (`MapFix.hap`) confirmed **visible**: white position chevron, turn arrowhead, red north pointer, street map, route.
- Repeatable stall at displayed chunk `7` across `FILE WRITE 32KB/4KB (7/8)`, `FILE READ 32KB/4KB (7/8)`, `FILE READ 32KB/2KB (7/16)`, and `FILE READ 32KB/1KB (7/32)`.
