# Lintara — Physical Network Test Protocol (Phase 1.5B.1)

> Install `exports/Lintara_0.1.0_Phase1_5B1_ConnectivityTest.hap` on **Huawei Watch Fit 4 Pro** paired with **Samsung Galaxy S25** + **Huawei Health**.

## Scenarios
- **`NET-A`**: Bluetooth connected, Huawei Health open in **foreground**, Samsung on **Wi-Fi**. Run `TEST 1`, `TEST 2`, `TEST 3`.
- **`NET-B`**: Bluetooth connected, Huawei Health in **background**, Samsung on **Wi-Fi**. Run `TEST 1`, `TEST 2`, `TEST 3`.
- **`NET-C`**: Bluetooth connected, Samsung on **mobile data** (Wi-Fi off). Run `TEST 1`, `TEST 2`, `TEST 3`.
- **`NET-D`**: Bluetooth **disconnected**. Run `TEST 1` and observe exact error code/message.
- **`NET-E`**: Repeat any passing test **3× manually** to check consistency and latency.

## How to Distinguish Failure Causes
| Symptom | Likely Layer |
|---|---|
| `API UNAVAIL` / `NO_API` | Watch JS runtime lacks `@system.fetch` |
| `FAIL` with error code `-6` | Huawei Health Bluetooth proxy unavailable / restricted |
| `TIMEOUT` (15 s) | Dropped proxy packet or phone battery kill |
| `HTTP 4xx/5xx` | Remote endpoint responded (proxy works!) |
| `EXC` | JS runtime exception (tap `DETAIL` for raw message) |

