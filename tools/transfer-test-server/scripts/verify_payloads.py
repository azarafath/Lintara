#!/usr/bin/env python3
"""Independently reconstructs and verifies every generated payload & probe."""
import base64
import json
import os
import sys
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
PAYLOADS_DIR = os.path.join(PUBLIC, "payloads")
MANIFESTS_DIR = os.path.join(PUBLIC, "manifests")
PROBES_DIR = os.path.join(PUBLIC, "probes")
RAW_DIR = os.path.join(ROOT, "raw")


def crc32_hex(data: bytes) -> str:
    return f"{zlib.crc32(data) & 0xFFFFFFFF:08x}"


def main():
    checked = 0
    errors = 0

    for fname in sorted(os.listdir(MANIFESTS_DIR)):
        if not fname.endswith(".json"):
            continue
        with open(os.path.join(MANIFESTS_DIR, fname), "r", encoding="utf-8") as f:
            m = json.load(f)

        assert m["v"] == 1 and m["encoding"] == "base64" and m["format"] == "int16le"
        pkg_id = m["id"]
        size_key = pkg_id.split("-")[1]
        with open(os.path.join(RAW_DIR, f"test_{size_key}.bin"), "rb") as f:
            orig = f.read()

        if len(orig) != m["size"]:
            print("FAIL size mismatch:", pkg_id)
            errors += 1
            continue

        reconstructed = bytearray()
        for i in range(m["count"]):
            cpath = os.path.join(PAYLOADS_DIR, pkg_id, f"{i:04d}.txt")
            with open(cpath, "r", encoding="ascii") as f:
                b64 = f.read()
            if "\n" in b64 or "\r" in b64 or " " in b64:
                print("FAIL whitespace in base64:", cpath)
                errors += 1
                continue
            decoded = base64.b64decode(b64, validate=True)
            if crc32_hex(decoded) != m["chunkCrc"][i]:
                print("FAIL chunk CRC:", cpath)
                errors += 1
                continue
            if i < m["count"] - 1 and len(decoded) != m["chunkSize"]:
                print("FAIL non-final partial chunk:", cpath)
                errors += 1
                continue
            reconstructed.extend(decoded)

        if bytes(reconstructed) != orig or crc32_hex(bytes(reconstructed)) != m["crc32"]:
            print("FAIL reconstructed mismatch:", pkg_id)
            errors += 1
        else:
            checked += 1

    # Verify HTTP size probes
    for sz in [256, 512, 1024, 2048, 4096, 8192]:
        pp = os.path.join(PROBES_DIR, f"probe_{sz}.txt")
        with open(pp, "rb") as f:
            data = f.read()
        if len(data) != sz:
            print("FAIL probe size:", pp, len(data))
            errors += 1

    print(f"Verified {checked} payload packages and 6 HTTP probes. Errors: {errors}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
