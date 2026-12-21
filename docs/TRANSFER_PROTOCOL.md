# Lintara — Transfer Protocol v1 (Phase 1.5B.2)

## End-to-End Pipeline
```text
Static HTTPS Server -> manifest.json -> Base64 chunks (0000.txt..NNNN.txt)
  -> ES5 Base64 decode -> Chunk CRC32 verify -> Write .part file
  -> Final stream CRC32 -> Full storage read-back + CRC32 verify
  -> Promote .part -> .bin -> Restart offline verify
```

## Manifest Schema (`v: 1`)
```json
{
  "v": 1,
  "id": "test-32k-xl",
  "size": 32768,
  "chunkSize": 3072,
  "count": 11,
  "encoding": "base64",
  "format": "int16le",
  "crc32": "<8-hex-lowercase>",
  "chunkCrc": ["<8-hex>", "..."]
}
```

## Transport Profiles
| Profile | Binary Bytes / Chunk | Base64 Chars / Chunk |
|---|---|---|
| `S` | `384 B` | `512` chars |
| `M` | `768 B` | `1024` chars |
| `L` | `1536 B` | `2048` chars |
| `XL` | `3072 B` | `4096` chars |
| `XXL` (optional) | `6144 B` | `8192` chars |

## Integrity & Safety Rules
- **CRC32** (IEEE 802.3, matching Python `zlib.crc32`) detects accidental corruption — **not** authentication.
- Validates `v === 1`, `encoding === "base64"`, `format === "int16le"`, `0 < size <= 65536`, `count === ceil(size/chunkSize)`, strict Base64 alphabet & padding, per-chunk CRC32, stream CRC32, and full storage read-back CRC32.
- Only promotes `internal://app/lintara_transfer_test.part` → `internal://app/lintara_transfer_test.bin` **after** full storage verification passes.
- Does **not** assume `file.move` is atomic; if promotion fails, status reports `PROMOTE_FAIL`, `FINAL_URI` is left untouched, and persisted metadata is **not** updated.
- Persists lightweight integrity metadata (`{ id, size, crc32 }`) in `@system.storage` under key `lintara_transfer_meta` **only** after successful promotion, enabling true post-restart offline CRC32 verification.
- All endpoint paths are joined via `joinUrl()` against `https://lintara.azf.my.id` (no trailing slash).

