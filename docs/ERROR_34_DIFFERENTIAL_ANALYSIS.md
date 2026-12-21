# Lintara — Error 34 Differential Analysis (Phase 1.5B.3)

## Physical Installation Matrix
| Artifact | Total HAP | Compiled `index.js` | Root Tag | Explicit Heights | Physical Install | UI Status |
|---|---|---|---|---|---|---|
| Static Map (Phase 1) | `177,287` B | `15,282` B | `<stack>` | Yes | **PASS** | Verified |
| ConnectivityTest (1.5B.1) | `181,382` B | `20,031` B | `<stack>` | Yes | **PASS** | Verified |
| StorageDebug (1.5A.2) | `267,397` B | — | `<stack>` | Yes | **PASS** | Verified |
| BinaryTest (1.5B) | `267,398` B | — | `<stack>` | Yes | **PASS** | Verified |
| GPSTest (1.5B) | `267,399` B | — | `<stack>` | Yes | **PASS** | Verified |
| LiveTransfer (1.5B.2) | `234,631` B | `44,589` B | `<div>` | No | **FAIL (Error 34)** | N/A |
| HTTPProbe (1.5B.2) | `160,902` B | `8,847` B | `<div>` | No | **FAIL (Error 34)** | N/A |
| TransferLite (1.5B.2) | `189,574` B | `19,719` B | `<div>` | No | **PASS** | **COLLAPSED** |
| **TransferLite_UIFix (1.5B.3)** | **`189,574` B** | **`20,730` B** | **`<stack>`** | **Yes** | Pending | Pending |
| **HTTPProbe_Fix (1.5B.3)** | **`164,999` B** | **`9,858` B** | **`<stack>`** | **Yes** | Pending | Pending |

## Key Findings
1. **JS page size alone does NOT explain Error 34**: `HTTPProbe` (`8,847` B, `160,902` B HAP) failed with Error 34 while `GPSTest` (`267,399` B HAP) and `TransferLite` (`189,574` B HAP) installed cleanly.
2. **Consistent structural difference across all 5 working builds**: Every single working physical build (`Static Map`, `ConnectivityTest`, `StorageDebug`, `BinaryTest`, `GPSTest`) used `<stack class="root">` with explicit `height` on every container/row/button. Both Error 34 failures (`LiveTransfer`, `HTTPProbe`) used a bare `<div>` root with omitted container/row heights.
3. **Note on `codesign` warning**: `WARN - can not sign bin with codesign` appears identically on every build (both passing and failing), so it does **not** explain the differential failure.
4. **Unresolved hypothesis**: Intermittent Watch Fit 4 Pro installer error 34 cannot be fully ruled out without physical re-test of `HTTPProbe_Fix.hap`.
