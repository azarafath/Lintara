# Lintara — Binary Random Access Design (Phase 1.5B.1)

## 1. Test Parameters (`internal://app/lintara_bin_test.bin`, `32,768` bytes)
- **Offsets**: `0, 256, 257 (unaligned!), 4096, 8192, 12288, 16384, 24576, 28672, 32512`
- **Lengths**: `256, 512, 1024, 2048, 4096`
- Ranges exceeding `actualFileSize` are safely skipped (`SKIP >LEN`, `ERR: RANGE`).

## 2. Safe Explicit Little-Endian Decoding
- Deterministic signed `Int16` pattern: `mag = ((wordIdx * 17) + 123) % 30000`, alternating `+`/`-` (tests negative coordinates explicitly).
- **Aligned & even length**: decoded with explicit `readInt16LE(bytes, i * 2)` — zero unsafe `Int16Array(buf.buffer, unalignedOffset)` views, zero full-file allocation, zero `ArrayBuffer` copies.
- **Unaligned offset (`257`) or odd length**: verified byte-by-byte against `expectedByteLE(startOffset + i)`.

## 3. Timing & Scheduling
- Cooperative `50 ms` `setTimeout` scheduling, single request in flight, `5000 ms` watchdog.
- Records separate **read duration (`r..ms`)** and **verify duration (`v..ms`)**.
- **Physical verification status**: Pending Watch Fit 4 Pro test with `Lintara_0.1.0_Phase1_5B_BinaryTest.hap`.

