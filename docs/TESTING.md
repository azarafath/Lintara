# Lintara — Testing & Verification Matrix (`0.1.0-alpha`)

| Feature / Check | Status | Notes |
|---|---|---|
| Stroke-based markers (chevron, turn arrowhead, red north pointer) | **Physical Device Verified** | Watch Fit 4 Pro (`MapFix.hap`) |
| `FILE WRITE/READ` direct recursion (`7/8`, `7/16`, `7/32`) | **Physical Issue Reproduced (4/4)** | Always stopped at displayed chunk `7` |
| Phase 1.5A.2 `StorageDebug.hap` (A/B/C/D/E + watchdog + `Step` + `Rand`) | **Build Verified — Pending Physical Test** | `267,397` B, `0` CSS/JS warnings |
| Standalone GPS / Phase 1.5B | **Not Started** | Waiting for Phase 1.5A.2 results |
