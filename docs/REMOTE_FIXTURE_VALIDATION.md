# Lintara — Remote Fixture Validation Report

- **Base URL**: `https://lintara.azf.my.id`
- **Overall Result**: **PASS**
- **Elapsed**: `77.4 s`
- **Health Check (`/health.txt`)**: **PASS** (HTTP `200`, `10` B, body `LINTARA_OK`, `577` ms)
- **HTTP Probes Verified**: `6/6`
- **Manifests Verified (full chunk reconstruction + CRC32)**: `30/30`
- **Payload Chunks Verified**: `661/661`
- **Negative Fixtures Verified**: `6/6`

## HTTP Size Probes

| Size (B) | HTTP | Content-Type | Actual (B) | CRC32 | Latency (ms) | Result |
|---|---|---|---|---|---|---|
| 256 | 200 | `text/plain; charset=UTF-8` | 256 | `a0612f75` | 608 | **PASS** |
| 512 | 200 | `text/plain; charset=UTF-8` | 512 | `b709ddf4` | 547 | **PASS** |
| 1024 | 200 | `text/plain; charset=UTF-8` | 1024 | `969aa8d4` | 577 | **PASS** |
| 2048 | 200 | `text/plain; charset=UTF-8` | 2048 | `50d7a07e` | 563 | **PASS** |
| 4096 | 200 | `text/plain; charset=UTF-8` | 4096 | `a23b66df` | 561 | **PASS** |
| 8192 | 200 | `text/plain; charset=UTF-8` | 8192 | `b282f5ab` | 359 | **PASS** |

## Package Manifests & Chunk Reconstruction

| Package ID | HTTP | Chunks OK | Expected (B) | Reconstructed (B) | Expected CRC32 | Actual CRC32 | Result | Note |
|---|---|---|---|---|---|---|---|---|
| `test-16k-l` | 200 | 11/11 | 16384 | 16384 | `a4bb9e29` | `a4bb9e29` | **PASS** |  |
| `test-16k-m` | 200 | 22/22 | 16384 | 16384 | `a4bb9e29` | `a4bb9e29` | **PASS** |  |
| `test-16k-s` | 200 | 43/43 | 16384 | 16384 | `a4bb9e29` | `a4bb9e29` | **PASS** |  |
| `test-16k-xl` | 200 | 6/6 | 16384 | 16384 | `a4bb9e29` | `a4bb9e29` | **PASS** |  |
| `test-16k-xxl` | 200 | 3/3 | 16384 | 16384 | `a4bb9e29` | `a4bb9e29` | **PASS** |  |
| `test-1k-l` | 200 | 1/1 | 1024 | 1024 | `d6aad030` | `d6aad030` | **PASS** |  |
| `test-1k-m` | 200 | 2/2 | 1024 | 1024 | `d6aad030` | `d6aad030` | **PASS** |  |
| `test-1k-s` | 200 | 3/3 | 1024 | 1024 | `d6aad030` | `d6aad030` | **PASS** |  |
| `test-1k-xl` | 200 | 1/1 | 1024 | 1024 | `d6aad030` | `d6aad030` | **PASS** |  |
| `test-1k-xxl` | 200 | 1/1 | 1024 | 1024 | `d6aad030` | `d6aad030` | **PASS** |  |
| `test-32k-l` | 200 | 22/22 | 32768 | 32768 | `93f59e25` | `93f59e25` | **PASS** |  |
| `test-32k-m` | 200 | 43/43 | 32768 | 32768 | `93f59e25` | `93f59e25` | **PASS** |  |
| `test-32k-s` | 200 | 86/86 | 32768 | 32768 | `93f59e25` | `93f59e25` | **PASS** |  |
| `test-32k-xl` | 200 | 11/11 | 32768 | 32768 | `93f59e25` | `93f59e25` | **PASS** |  |
| `test-32k-xxl` | 200 | 6/6 | 32768 | 32768 | `93f59e25` | `93f59e25` | **PASS** |  |
| `test-4k-l` | 200 | 3/3 | 4096 | 4096 | `8820f50b` | `8820f50b` | **PASS** |  |
| `test-4k-m` | 200 | 6/6 | 4096 | 4096 | `8820f50b` | `8820f50b` | **PASS** |  |
| `test-4k-s` | 200 | 11/11 | 4096 | 4096 | `8820f50b` | `8820f50b` | **PASS** |  |
| `test-4k-xl` | 200 | 2/2 | 4096 | 4096 | `8820f50b` | `8820f50b` | **PASS** |  |
| `test-4k-xxl` | 200 | 1/1 | 4096 | 4096 | `8820f50b` | `8820f50b` | **PASS** |  |
| `test-64k-l` | 200 | 43/43 | 65536 | 65536 | `d031aa66` | `d031aa66` | **PASS** |  |
| `test-64k-m` | 200 | 86/86 | 65536 | 65536 | `d031aa66` | `d031aa66` | **PASS** |  |
| `test-64k-s` | 200 | 171/171 | 65536 | 65536 | `d031aa66` | `d031aa66` | **PASS** |  |
| `test-64k-xl` | 200 | 22/22 | 65536 | 65536 | `d031aa66` | `d031aa66` | **PASS** |  |
| `test-64k-xxl` | 200 | 11/11 | 65536 | 65536 | `d031aa66` | `d031aa66` | **PASS** |  |
| `test-8k-l` | 200 | 6/6 | 8192 | 8192 | `ebda4f25` | `ebda4f25` | **PASS** |  |
| `test-8k-m` | 200 | 11/11 | 8192 | 8192 | `ebda4f25` | `ebda4f25` | **PASS** |  |
| `test-8k-s` | 200 | 22/22 | 8192 | 8192 | `ebda4f25` | `ebda4f25` | **PASS** |  |
| `test-8k-xl` | 200 | 3/3 | 8192 | 8192 | `ebda4f25` | `ebda4f25` | **PASS** |  |
| `test-8k-xxl` | 200 | 2/2 | 8192 | 8192 | `ebda4f25` | `ebda4f25` | **PASS** |  |

## Negative Fixtures

| Fixture | HTTP | Bytes | Expected Failure Behavior | Result |
|---|---|---|---|---|
| `bad_crc.json` | 200 | 141 | EXPECTED_REJECT (crc=deadbeef) | **PASS** |
| `bad_version.json` | 200 | 142 | EXPECTED_REJECT (v=99) | **PASS** |
| `invalid_b64.txt` | 200 | 16 | EXPECTED_REJECT (invalid base64) | **PASS** |
| `missing_chunk.json` | 200 | 148 | EXPECTED_404 (chunk status=404) | **PASS** |
| `truncated.txt` | 200 | 100 | EXPECTED_REJECT (truncated 100 chars) | **PASS** |
| `wrong_order.json` | 200 | 154 | EXPECTED_REJECT (swapped chunkCrc) | **PASS** |
