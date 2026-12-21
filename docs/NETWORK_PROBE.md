# Lintara — Network Probe Implementation (Phase 1.5B.1)

## 1. Isolated Build Design
- Probe module: `entry/src/main/js/MainAbility/diagnostics/NetworkProbe.js` (strict ES5).
- Built as a **standalone isolated HAP** (`Lintara_0.1.0_Phase1_5B1_ConnectivityTest.hap`) importing **ONLY `NetworkProbe.js`** and `@system.app` (zero `StorageProbe`, `BinaryProbe`, `GpsProbe`, `MapRenderer`, `demo_map`, or legacy Jakarta datasets!).
- After export, `pages/index/{index.hml,index.css,index.js}` are immediately restored to the clean default `DIAG_MODE = 'NONE'` static navigation UI.

## 2. Three Verified Public HTTPS Test Endpoints
Verified live on **2026-12-21** prior to building:
1. **`TEST 1` (`HTTPS GET`, `text`)**: `https://example.com/` (`HTTP 200`, `577 B`, `text/html; charset=utf-8`)
2. **`TEST 2` (`JSON GET`, `json`)**: `https://jsonplaceholder.typicode.com/todos/1` (`HTTP 200`, `83 B`, `application/json; charset=utf-8`, checks `id === 1`)
3. **`TEST 3` (`TEXT GET`, `text`)**: `https://www.cloudflare.com/cdn-cgi/trace` (`HTTP 200`, `290 B`, `text/plain`, checks `fl=` / `ts=`)

No authentication, no personal data, no GPS coordinates, no device identifiers, no automatic retries, no recurring timers.

## 3. Guards & Watchdog
- Single request in flight (`busy` lock).
- **`15,000 ms` watchdog timer** with clean timer clearing on settle/destroy.
- `opId` rejects stale callbacks.
- Displays **raw error code & message** separately from human-readable note.

