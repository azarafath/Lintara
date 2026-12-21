# Lintara — Transfer Error Handling & Recovery (Phase 1.5B.2)

- **Network timeout**: `15,000 ms` per request.
- **Filesystem timeout**: `5,000 ms` per operation.
- **Retries**: max **`2`** retries per failed transient network chunk (`400 ms` delay).
- **Never retried**: invalid manifest, bad version, unsupported format/encoding, malformed Base64, CRC32 mismatch, unsupported API.
- **Duplicate append prevention**: each chunk writes at explicit `offset = storedB` after previous chunk confirms success.
- **Cancellation & stale callbacks**: `opId` incremented on start/cancel/destroy; late callbacks are silently discarded.
- **Resumable transfer**: deferred (current safe fallback restarts cleanly from zero into `.part` without overwriting `.bin`).
