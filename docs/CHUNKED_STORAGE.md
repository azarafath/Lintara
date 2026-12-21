# Lintara — Chunked Storage Strategy (`0.1.0-alpha`, Phase 1.5A.1)

## 1. Root Cause of the 4096-Byte Read on Watch Fit 4 Pro
Physical test result on `FILE 32 KB` (Phase 1.5A):
- `Write`: `OK`
- `Read`: `OK 4096B`
- `Match`: `MISMATCH`
- `Error`: none

**Inspection of Phase 1.5A `StorageProbe.js`**:
- `file.readText({ uri: FILE_URI_TEXT })` did **NOT** specify `position` or `length`.
- Per official Huawei Lite Wearable docs (`@system.file`), when `length` is omitted on `readText`, the firmware defaults to reading **`4096` bytes**.
- The verifier compared the `4096`-byte partial read against the `32,768`-byte expected payload, producing `MISMATCH`.
- This does **NOT** mean `4096` bytes is the maximum file size.

## 2. Installed SDK Offset & Length Support (`@system.file.d.ts`, API `24`)
| Method | `position?: number` | `length?: number` | `append?: boolean` |
|---|---|---|---|
| `file.readText` | **Yes** | **Yes** | N/A |
| `file.writeText` | No | No | **Yes** |
| `file.readArrayBuffer` | **Yes** | **Yes** | N/A |
| `file.writeArrayBuffer` | **Yes** | No | **Yes** |
| `file.get` | N/A | Returns `FileResponse.length` | N/A |

## 3. Implemented Sequential Chunk Reader (`StorageProbe.js`)
- **Single request in flight**: Next chunk is requested only inside the previous chunk's `success` callback.
- **Chunk sizes**: Default `4096 B`; manual fallback `2048 B` and `1024 B` via `Chunk` button.
- **Size verification**: Calls `file.get({ uri })` before reading to record `ACTUAL` bytes on disk.
- **Explicit offset & length**: Passes `position: offset, length: Math.min(chunkSize, remaining)` on every call.
- **Safety guards**:
  - Advances by **actual bytes returned** (`retLen`).
  - Rejects empty reads (`0` bytes before EOF).
  - Rejects repeated/non-advancing offsets (`REP_OFF`).
  - Rejects unexpected EOF / partial reads (`PARTIAL`).
  - Hard loop cap (`MAX_CHUNKS_GUARD = 128`).
  - `busy` lock + `cancel()` / `destroy()` cleanup flags.
- **Position-specific ASCII payload** (no false PASS from repeated chunks):
  - Every 16-byte record encodes its exact hex offset: `XXXXXX:YYYYYYYY\n`.
  - Verifies **one chunk at a time** against `expectedAsciiChar(offset + i)`. Never allocates the full 32 KB or 64 KB expected string in RAM.
- **Chunked write**: `writeText` writes in `chunkSize` segments (`append: false` for chunk 0, `append: true` for chunks 1..N).
- **Binary chunked round-trip (`BIN`)**: `writeArrayBuffer`/`readArrayBuffer` with signed deterministic `Int16Array` values (`expectedInt16(wordIdx)`, includes negative coordinates), sizes `256 B`, `1 KB`, `2 KB`, `4 KB`, `8 KB`, `16 KB`, `32 KB`.
- **Fallback if offset reads fail on device**: Split route data into numbered static files (`tile_0.txt`, `tile_1.txt`, ... <= 4096 B each) in Phase 1.5B / Phase 2.

