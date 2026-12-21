#!/usr/bin/env python3
"""
Deterministic synthetic payload, Base64 chunk, HTTP probe, and negative fixture
generator for Lintara Phase 1.5B.2 Cloud-to-Watch Transfer Engine.
Uses Python standard library only.
"""
import base64
import json
import os
import shutil
import struct
import zipfile
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
PAYLOADS_DIR = os.path.join(PUBLIC, "payloads")
MANIFESTS_DIR = os.path.join(PUBLIC, "manifests")
PROBES_DIR = os.path.join(PUBLIC, "probes")
FIXTURES_DIR = os.path.join(PUBLIC, "fixtures")
RAW_DIR = os.path.join(ROOT, "raw")

SIZES = [
    ("1k", 1024),
    ("4k", 4096),
    ("8k", 8192),
    ("16k", 16384),
    ("32k", 32768),
    ("64k", 65536),
]

PROFILES = [
    ("S", 384),    # 512 Base64 chars
    ("M", 768),    # 1024 Base64 chars
    ("L", 1536),   # 2048 Base64 chars
    ("XL", 3072),  # 4096 Base64 chars
    ("XXL", 6144), # 8192 Base64 chars (optional)
]

PROBE_SIZES = [256, 512, 1024, 2048, 4096, 8192]


def crc32_hex(data: bytes) -> str:
    return f"{zlib.crc32(data) & 0xFFFFFFFF:08x}"


def build_synthetic_int16le(size_bytes: int) -> bytes:
    """Deterministic signed Int16LE coordinates representing local map geometry."""
    assert size_bytes % 2 == 0
    words = size_bytes // 2
    out = bytearray(size_bytes)
    for idx in range(words):
        # Mix positive and negative values representative of quantized local meters
        mag = ((idx * 17) + 123) % 30000
        val = mag if (idx & 1) == 0 else -mag
        struct.pack_into("<h", out, idx * 2, val)
    return bytes(out)


def build_ascii_probe(size_bytes: int) -> bytes:
    """Deterministic position-specific ASCII payload for HTTP size probe."""
    hex_chars = "0123456789ABCDEF"
    buf = bytearray(size_bytes)
    for pos in range(size_bytes):
        rec = pos >> 4
        col = pos & 15
        if col < 6:
            ch = hex_chars[(rec >> ((5 - col) * 4)) & 15]
        elif col == 6:
            ch = ":"
        elif col == 15:
            ch = "\n"
        else:
            tag = (rec * 2654435761) & 0x7FFFFFFF
            ch = hex_chars[(tag >> (((col - 7) * 4) % 28)) & 15]
        buf[pos] = ord(ch)
    return bytes(buf)


def clean_dirs():
    for d in (PUBLIC, RAW_DIR):
        if os.path.exists(d):
            shutil.rmtree(d)
    for d in (PAYLOADS_DIR, MANIFESTS_DIR, PROBES_DIR, FIXTURES_DIR, RAW_DIR):
        os.makedirs(d, exist_ok=True)


def generate_all():
    clean_dirs()

    # Basic health & landing files
    with open(os.path.join(PUBLIC, "health.txt"), "w", encoding="ascii", newline="") as f:
        f.write("LINTARA_OK")
    with open(os.path.join(PUBLIC, "index.html"), "w", encoding="utf-8") as f:
        f.write(
            "<!doctype html><html><head><meta charset='utf-8'>"
            "<title>Lintara Transfer Test Server</title></head>"
            "<body><h1>Lintara Transfer Test Server</h1>"
            "<p>Static synthetic fixtures for Phase 1.5B.2 testing.</p></body></html>\n"
        )

    # HTTP payload size probes
    for sz in PROBE_SIZES:
        raw = build_ascii_probe(sz)
        with open(os.path.join(PROBES_DIR, f"probe_{sz}.txt"), "wb") as f:
            f.write(raw)

    # Binary payloads + Base64 chunks + compact manifests
    for size_key, size_bytes in SIZES:
        raw = build_synthetic_int16le(size_bytes)
        raw_path = os.path.join(RAW_DIR, f"test_{size_key}.bin")
        with open(raw_path, "wb") as f:
            f.write(raw)
        full_crc = crc32_hex(raw)

        for prof_key, chunk_size in PROFILES:
            pkg_id = f"test-{size_key}-{prof_key.lower()}"
            chunk_dir = os.path.join(PAYLOADS_DIR, pkg_id)
            os.makedirs(chunk_dir, exist_ok=True)

            chunk_crcs = []
            offset = 0
            idx = 0
            while offset < size_bytes:
                chunk = raw[offset:offset + chunk_size]
                chunk_crcs.append(crc32_hex(chunk))
                b64 = base64.b64encode(chunk).decode("ascii")
                with open(os.path.join(chunk_dir, f"{idx:04d}.txt"), "w", encoding="ascii", newline="") as f:
                    f.write(b64)
                offset += len(chunk)
                idx += 1

            manifest = {
                "v": 1,
                "id": pkg_id,
                "size": size_bytes,
                "chunkSize": chunk_size,
                "count": idx,
                "encoding": "base64",
                "format": "int16le",
                "crc32": full_crc,
                "chunkCrc": chunk_crcs,
            }
            with open(os.path.join(MANIFESTS_DIR, f"{pkg_id}.json"), "w", encoding="utf-8", newline="\n") as f:
                json.dump(manifest, f, separators=(",", ":"))

    # Negative test fixtures (isolated from valid payloads)
    sample = build_synthetic_int16le(768)
    valid_b64 = base64.b64encode(sample).decode("ascii")
    neg_dir = os.path.join(FIXTURES_DIR, "neg")
    os.makedirs(neg_dir, exist_ok=True)

    # 1. Invalid Base64
    with open(os.path.join(neg_dir, "invalid_b64.txt"), "w", encoding="ascii", newline="") as f:
        f.write("!!!NOT_BASE64!!!")
    # 2. Truncated chunk
    with open(os.path.join(neg_dir, "truncated.txt"), "w", encoding="ascii", newline="") as f:
        f.write(valid_b64[:100])
    # 3. Bad manifest version
    with open(os.path.join(neg_dir, "bad_version.json"), "w", encoding="utf-8") as f:
        json.dump({"v": 99, "id": "neg-ver", "size": 768, "chunkSize": 768, "count": 1, "encoding": "base64", "format": "int16le", "crc32": crc32_hex(sample), "chunkCrc": [crc32_hex(sample)]}, f, separators=(",", ":"))
    # 4. Bad CRC manifest
    with open(os.path.join(neg_dir, "bad_crc.json"), "w", encoding="utf-8") as f:
        json.dump({"v": 1, "id": "neg-crc", "size": 768, "chunkSize": 768, "count": 1, "encoding": "base64", "format": "int16le", "crc32": "deadbeef", "chunkCrc": ["deadbeef"]}, f, separators=(",", ":"))
    # 5. Missing chunk manifest (points to non-existent id)
    with open(os.path.join(neg_dir, "missing_chunk.json"), "w", encoding="utf-8") as f:
        json.dump({"v": 1, "id": "does-not-exist", "size": 768, "chunkSize": 768, "count": 1, "encoding": "base64", "format": "int16le", "crc32": crc32_hex(sample), "chunkCrc": [crc32_hex(sample)]}, f, separators=(",", ":"))
    # 6. Wrong chunk order manifest (chunk 0 crc != chunk 1 crc)
    c0, c1 = sample[:384], sample[384:]
    with open(os.path.join(neg_dir, "wrong_order.json"), "w", encoding="utf-8") as f:
        json.dump({"v": 1, "id": "test-1k-s", "size": 768, "chunkSize": 384, "count": 2, "encoding": "base64", "format": "int16le", "crc32": crc32_hex(sample), "chunkCrc": [crc32_hex(c1), crc32_hex(c0)]}, f, separators=(",", ":"))

    # Create standalone Netlify drag-and-drop ZIP containing public/
    zip_out = os.path.abspath(os.path.join(ROOT, "..", "..", "exports", "lintara-transfer-fixtures.zip"))
    os.makedirs(os.path.dirname(zip_out), exist_ok=True)
    with zipfile.ZipFile(zip_out, "w", zipfile.ZIP_DEFLATED) as zf:
        for base, _, files in os.walk(PUBLIC):
            for name in files:
                full = os.path.join(base, name)
                arc = os.path.relpath(full, PUBLIC)
                zf.write(full, arc)

    print(f"Generated {len(SIZES) * len(PROFILES)} package manifests, {len(PROBE_SIZES)} HTTP probes, 6 negative fixtures.")
    print(f"Packaged Netlify ZIP: {zip_out} ({os.path.getsize(zip_out)} bytes)")


if __name__ == "__main__":
    generate_all()
