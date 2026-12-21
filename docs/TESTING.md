# Lintara — Testing & Verification Matrix (`0.1.0-alpha`)

| Feature / Check | Status | Notes |
|---|---|---|
| Phase 1 static UI background, roads, route, text | **Physical Device Verified** | Watch Fit 4 Pro |
| Phase 1 filled polygon markers (`fill`/`closePath`) | **Physical Issue Observed** | Replaced by stroke-based geometry in Phase 1.5A.1 |
| Phase 1.5A.1 stroke-based markers (`MapFix.hap`) | **Build Verified — Pending Re-Test** | `246,919` B, `0` CSS/JS warnings |
| KV `23 B` persistence | **Physical Partial Pass** | `RESTART OK`; post-restart `MATCH` verify pending |
| BIN `12 B` (`Int16`) same-run round-trip | **Physical Pass (Same Run)** | Restart persistence pending |
| FILE `1 KB` persistence & match | **Physical Pass** | `OK 1024B`, `MATCH`, `RESTART OK` |
| FILE `32 KB` old unchunked read | **Root Cause Identified** | Default `4096 B` read cap when `length` omitted |
| Chunked FILE (`1 KB–64 KB`) & BIN (`256 B–32 KB`) | **Build Verified — Pending Physical Test** | `StorageTest.hap` (`246,918` B) |
