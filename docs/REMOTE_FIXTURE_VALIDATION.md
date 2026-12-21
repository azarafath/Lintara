# Lintara — Remote Fixture Validation Report

- **Base URL**: `https://lintara.azf.my.id`
- **Overall Result**: **PARTIAL / FAIL**
- **Elapsed**: `63.2 s`
- **Health Check (`/health.txt`)**: **PASS** (HTTP `200`, `10` B, body `LINTARA_OK`, `343` ms)
- **HTTP Probes Verified**: `0/6`
- **Manifests Verified (full chunk reconstruction + CRC32)**: `12/30`
- **Payload Chunks Verified**: `215/661`
- **Negative Fixtures Verified**: `6/6`

> [!WARNING]
> **Partial deployment detected on the live server.** Missing files return HTTP `404` (`text/html`).
> Re-deploying the complete `exports/lintara-transfer-fixtures.zip` (`763,010` B) will resolve all missing probes/chunks.

## HTTP Size Probes

| Size (B) | HTTP | Content-Type | Actual (B) | CRC32 | Latency (ms) | Result |
|---|---|---|---|---|---|---|
| 256 | 404 | `text/html; charset=utf-8` | 3449 | `-` | 266 | **FAIL** |
| 512 | 404 | `text/html; charset=utf-8` | 3449 | `-` | 281 | **FAIL** |
| 1024 | 404 | `text/html; charset=utf-8` | 3449 | `-` | 264 | **FAIL** |
| 2048 | 404 | `text/html; charset=utf-8` | 3449 | `-` | 266 | **FAIL** |
| 4096 | 404 | `text/html; charset=utf-8` | 3449 | `-` | 266 | **FAIL** |
| 8192 | 404 | `text/html; charset=utf-8` | 3449 | `-` | 281 | **FAIL** |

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
| `test-32k-s` | 200 | 57/86 | 32768 | 21888 | `93f59e25` | `206781ec` | **FAIL** | 29 chunk(s) 404/HTML |
| `test-32k-xl` | 200 | 0/11 | 32768 | 0 | `93f59e25` | `-` | **FAIL** | 11 chunk(s) 404/HTML |
| `test-32k-xxl` | 200 | 0/6 | 32768 | 0 | `93f59e25` | `-` | **FAIL** | 6 chunk(s) 404/HTML |
| `test-4k-l` | 200 | 0/3 | 4096 | 0 | `8820f50b` | `-` | **FAIL** | 3 chunk(s) 404/HTML |
| `test-4k-m` | 200 | 0/6 | 4096 | 0 | `8820f50b` | `-` | **FAIL** | 6 chunk(s) 404/HTML |
| `test-4k-s` | 200 | 0/11 | 4096 | 0 | `8820f50b` | `-` | **FAIL** | 11 chunk(s) 404/HTML |
| `test-4k-xl` | 200 | 0/2 | 4096 | 0 | `8820f50b` | `-` | **FAIL** | 2 chunk(s) 404/HTML |
| `test-4k-xxl` | 200 | 0/1 | 4096 | 0 | `8820f50b` | `-` | **FAIL** | 1 chunk(s) 404/HTML |
| `test-64k-l` | 200 | 0/43 | 65536 | 0 | `d031aa66` | `-` | **FAIL** | 43 chunk(s) 404/HTML |
| `test-64k-m` | 200 | 0/86 | 65536 | 0 | `d031aa66` | `-` | **FAIL** | 86 chunk(s) 404/HTML |
| `test-64k-s` | 200 | 0/171 | 65536 | 0 | `d031aa66` | `-` | **FAIL** | 171 chunk(s) 404/HTML |
| `test-64k-xl` | 200 | 0/22 | 65536 | 0 | `d031aa66` | `-` | **FAIL** | 22 chunk(s) 404/HTML |
| `test-64k-xxl` | 200 | 0/11 | 65536 | 0 | `d031aa66` | `-` | **FAIL** | 11 chunk(s) 404/HTML |
| `test-8k-l` | 200 | 0/6 | 8192 | 0 | `ebda4f25` | `-` | **FAIL** | 6 chunk(s) 404/HTML |
| `test-8k-m` | 200 | 0/11 | 8192 | 0 | `ebda4f25` | `-` | **FAIL** | 11 chunk(s) 404/HTML |
| `test-8k-s` | 200 | 0/22 | 8192 | 0 | `ebda4f25` | `-` | **FAIL** | 22 chunk(s) 404/HTML |
| `test-8k-xl` | 200 | 0/3 | 8192 | 0 | `ebda4f25` | `-` | **FAIL** | 3 chunk(s) 404/HTML |
| `test-8k-xxl` | 200 | 0/2 | 8192 | 0 | `ebda4f25` | `-` | **FAIL** | 2 chunk(s) 404/HTML |

## Negative Fixtures

| Fixture | HTTP | Bytes | Expected Failure Behavior | Result |
|---|---|---|---|---|
| `bad_crc.json` | 200 | 141 | EXPECTED_REJECT (crc=deadbeef) | **PASS** |
| `bad_version.json` | 200 | 142 | EXPECTED_REJECT (v=99) | **PASS** |
| `invalid_b64.txt` | 200 | 16 | EXPECTED_REJECT (invalid base64) | **PASS** |
| `missing_chunk.json` | 200 | 148 | EXPECTED_404 (chunk status=404) | **PASS** |
| `truncated.txt` | 200 | 100 | EXPECTED_REJECT (truncated 100 chars) | **PASS** |
| `wrong_order.json` | 200 | 154 | EXPECTED_REJECT (swapped chunkCrc) | **PASS** |
