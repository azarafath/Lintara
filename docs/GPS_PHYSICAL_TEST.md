# Lintara — Physical GPS Test Protocol (Phase 1.5B.2)

> Install `exports/Lintara_0.1.0_Phase1_5B_GPSTest.hap` on Huawei Watch Fit 4 Pro.
> Default screen hides exact coordinates; tap **DETAIL** to inspect lat/lon and raw timestamps.

## Test Scenarios (All Pending Physical Execution)

| ID | Scenario | Steps | Record |
|---|---|---|---|
| `GPS-A` | Phone connected | Watch paired with Samsung Galaxy S25 + Huawei Health. Outdoors, tap `START`, walk `100–200 m`. | TTFF, accuracy, interval, distance, error |
| `GPS-B` | Phone disconnected | Turn off phone Bluetooth, verify disconnected, start fresh `START` outdoors, walk `100–200 m`. Confirm **fresh** timestamps & moving coords. | TTFF, valid fixes, distance, error |
| `GPS-C` | Cold app launch (phone off) | Disconnect phone **before** opening Lintara. Launch app, tap `START`. (Not a true GNSS cold start unless ephemeris state is known.) | TTFF, first fix age, status |
| `GPS-D` | Screen-off continuity | Start valid session outdoors, let screen turn off naturally for **5 min**, reopen app, tap `DETAIL`. | `GAP MAX`, `RAW TS`, `OK/BAD`, classify: real-time / batched / suspended / lost / killed |
| `GPS-E` | 15-min stability | Keep session running `15 min` outdoors. Check for force close, duplicate callbacks, or UI freeze. | Elapsed, fixes, max gap, errors |

## Results Table (Do NOT Fabricate)
| Test ID | TTFF | Fixes (OK/BAD) | Accuracy (min–max) | Avg Interval / Max Gap | Distance | Status / Notes |
|---|---|---|---|---|---|---|
| `GPS-A` | Pending | Pending | Pending | Pending | Pending | Pending Physical Test |
| `GPS-B` | Pending | Pending | Pending | Pending | Pending | Pending Physical Test |
| `GPS-C` | Pending | Pending | Pending | Pending | Pending | Pending Physical Test |
| `GPS-D` | Pending | Pending | Pending | Pending | Pending | Pending Physical Test |
| `GPS-E` | Pending | Pending | Pending | Pending | Pending | Pending Physical Test |
