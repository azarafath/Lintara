# Lintara — Project Status

- **Working Name**: **Lintara** (`0.1.0-alpha`) — *Find Your Way.*
- **Current Phase**: **Phase 1.5B Complete (Build Verified — Physical BinaryTest & GPSTest Pending)**
- **Active Branch**: `feature/platform-gps-transfer` (local only)
- **Default Flag State**: `DIAG_MODE = 'NONE'` (normal static navigation UI)
- **Physically Verified**:
  - Static map + stroke markers (**visible** on Watch Fit 4 Pro).
  - `FILE 32 KB` (`3927–6494 ms`, `RESTART OK`) & `FILE 64 KB` (`7803–10472 ms`, `RESTART OK`) via cooperative `setTimeout` trampoline!
  - `FILE 64 KB` random access offset `28672 +256` (`156 ms`, `RAND PASS`).
- **Pending Physical Tests**: `Lintara_0.1.0_Phase1_5B_BinaryTest.hap` & `Lintara_0.1.0_Phase1_5B_GPSTest.hap`.
- **Stopped after Phase 1.5B** (Phase 2 not started).
