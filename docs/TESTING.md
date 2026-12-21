# Lintara — Testing & Verification Matrix (`0.1.0-alpha`)

| Feature / Check | Status | Notes |
|---|---|---|
| Render guard audit (`!hasRenderedInitial && canvasReady && layoutReady`) | **Source Verified** | Prior report typo corrected in `PHASE_1_1_REVIEW.md` |
| Local Git baseline (`v0.1.0-alpha`, zero secrets staged) | **Verified** | `main`, `develop`, `feature/platform-storage-test` |
| Standalone visual previews (`docs/previews/*.png`) | **Exported (Desktop Approximation)** | NOT real Watch Fit 4 Pro screenshots |
| `Lintara_0.1.0_Phase1_Baseline.hap` | **Build Verified** | `222,342` B, `33.3 s`, `0` CSS/JS warnings |
| `Lintara_0.1.0_Phase1_5A_StorageTest.hap` | **Build Verified** | `222,343` B, `28.6 s`, `0` CSS/JS warnings |
| Phase 1 static UI physical test (install, launch, 10-min, 5× relaunch) | **Pending Physical Test** | Watch Fit 4 Pro |
| Phase 1.5A EXP-A1 (`@system.storage` KV) | **Pending Physical Test** | See `STORAGE_TEST_RESULTS.md` |
| Phase 1.5A EXP-B1 / C1–C5 (`@system.file` 1–32 KB) | **Pending Physical Test** | See `STORAGE_TEST_RESULTS.md` |
| Phase 1.5A EXP-D1 (`writeArrayBuffer`/`readArrayBuffer` `Int16`) | **Pending Physical Test** | See `STORAGE_TEST_RESULTS.md` |
