# Lintara — Changelog

## [0.1.0-alpha — Phase 1.5B] - 2026-12-21
### Confirmed Physically (Phase 1.5A.2 on Watch Fit 4 Pro)
- `FILE 32 KB / 4 KB` (`B-50`, `C-200`, `E-QUIET`): **8/8 `S9 OK9 F0 C9 V8`, `RESTART OK`**.
- `FILE 64 KB / 4 KB` (`E-QUIET` `7803 ms` `PASS`, `B-50` `10472 ms` `RESTART OK`): **16/16 `S17 OK17 F0 C17 V16`**.
- Random access `FILE 64 KB` offset `28672`, len `256`: `156 ms`, `RAND PASS`.
- Stroke-based map & markers confirmed visible.

### Added
- Created `diagnostics/BinaryProbe.js` fixing `S9 OK1 F0 C1 V0` counter omission, separating `META` vs `DATA` vs `VER`, adding explicit LE `Int16` + unaligned offset `257` byte-level verification, random access matrix, and 5 negative corruption tests.
- Created `diagnostics/GpsProbe.js` (single active subscription, strict validation, no undeclared `data.speed`, 1 Hz UI throttle, hidden coords on main view + `DETAIL` screen).
- Switched `DiagnosticConfig.js` to `DIAG_MODE = 'NONE' | 'BINARY' | 'GPS'`.
- Created `BINARY_INTEGRITY_AUDIT.md`, `BINARY_RANDOM_ACCESS.md`, `GPS_COMPATIBILITY.md`, `GPS_PHYSICAL_TEST.md`, `CONNECTIVITY_RESEARCH.md`, `TRANSFER_DECISION_MATRIX.md`, `PHASE_1_5B_REPORT.md`.
- Built `Lintara_0.1.0_Phase1_5B_BinaryTest.hap` and `Lintara_0.1.0_Phase1_5B_GPSTest.hap`, then restored `DIAG_MODE = 'NONE'`.
