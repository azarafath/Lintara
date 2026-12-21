# Lintara — Transfer Benchmark Matrix (Phase 1.5B.2)

> **All physical HTTP payload & transfer benchmark values on Watch Fit 4 Pro are PENDING physical execution using `Lintara_0.1.0_Phase1_5B2_LiveTransfer.hap` against `https://lintara.azf.my.id`.**

## Confirmed Host-Side Validation
- `generate_payloads.py`: **30 package manifests** (`1K/4K/8K/16K/32K/64K` × `S/M/L/XL/XXL`), **6 HTTP probes** (`256 B`–`8192 B`), **6 negative fixtures**.
- `verify_payloads.py`: **30/30 packages & 6/6 probes verified, `0` errors**.
- Node.js ES5 module validation (`CRC32.js` + `Base64Decoder.js`): **30/30 packages matched Python `zlib.crc32` bit-for-bit, 5/5 negative Base64 cases caught, `0` failures**.

## Physical HTTP Size Probe Table (Pending)
| Probe Size | HTTP | Recv Bytes | Match | Duration (ms) | Error |
|---|---|---|---|---|---|
| `256 B` | Pending | - | - | - | - |
| `512 B` | Pending | - | - | - | - |
| `1024 B` | Pending | - | - | - | - |
| `2048 B` | Pending | - | - | - | - |
| `4096 B` | Pending | - | - | - | - |
| `8192 B` | Pending | - | - | - | - |

## Physical Transfer Benchmark Table (Pending)
| Package | Profile | Chunks | Total Time | Net / Dec / FS / Ver | Throughput (B/s) | Retries | Verify |
|---|---|---|---|---|---|---|---|
| `1 KB` | `S`–`XL` | Pending | - | - | - | - | - |
| `4 KB` | `S`–`XL` | Pending | - | - | - | - | - |
| `8 KB` | `S`–`XL` | Pending | - | - | - | - | - |
| `16 KB` | `S`–`XL` | Pending | - | - | - | - | - |
| `32 KB` | `S`–`XL` | Pending | - | - | - | - | - |
| `64 KB` | `S`–`XL` | Pending | - | - | - | - | - |

