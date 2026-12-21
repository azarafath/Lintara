# Lintara — Phase 1.5B Report

- **Branch**: `feature/platform-gps-transfer` (branched from `3e73fe9`)
- **Status**: **Build Verified — Physical Device Testing Pending for BinaryTest & GPSTest**
- **Confirmed Physical Milestones from Phase 1.5A.2**:
  - Static UI + stroke-based markers: **All visible** (streets, route, white chevron, left-turn arrowhead, red north pointer, remaining distance).
  - `FILE 32 KB / 4 KB`: `B-50` (`4990 ms`, `RESTART OK`), `C-200` (`6494 ms`, `RESTART OK`), `E-QUIET` (`3927 ms`, `RESTART OK`) — all **`S9 OK9 F0 C9 V8`**.
  - `FILE 64 KB / 4 KB`: `E-QUIET` (`7803 ms`, `PASS`), `B-50` (`10472 ms`, `RESTART OK`) — all **`S17 OK17 F0 C17 V16`**.
  - Random access `FILE 64 KB` offset `28672`, len `256`: **`156 ms`, `RAND PASS`**.
- **Phase 1.5B.1**: Fixed `BIN` counter bug (`S9 OK1 F0 C1 V0`) inside isolated `BinaryProbe.js`, separated `META` vs `DATA` vs `VER` counters, added explicit little-endian `Int16` + unaligned offset `257` byte-level verification, and added 5 negative corruption tests on a separate temp file.
- **Phase 1.5B.2**: Built isolated `GpsProbe.js` (single active subscription, no undeclared `data.speed`, strict lat/lon/timestamp validation, 1 Hz UI throttle, `DETAIL` view hiding full coords by default, zero coordinate persistence/logging).
- **Phase 1.5B.3**: Evidence-backed research completed across `@system.fetch` (Option A), Wear Engine (Option B), Huawei Health Route Import (Option C), and Bundled Python Package (Option D).
- **No ConnectivityTest HAP produced** in this step — recommended testing `@system.fetch` in a dedicated tiny probe after `BinaryTest` and `GPSTest` physical runs complete.

