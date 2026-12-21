#!/usr/bin/env python3
"""Verify exported Lintara HAP archive integrity and compute SHA-256."""
import hashlib
import os
import sys
import zipfile


def main():
    if len(sys.argv) < 2:
        print("Usage: py tools/verify_hap_artifact.py <path-to-hap>")
        sys.exit(2)
    path = sys.argv[1]
    if not os.path.isfile(path):
        print(f"FAIL: file not found: {path}")
        sys.exit(1)

    data = open(path, "rb").read()
    sha = hashlib.sha256(data).hexdigest()
    print(f"=== HAP Artifact Verification ===")
    print(f"  File: {os.path.basename(path)}")
    print(f"  Size: {len(data)} bytes")
    print(f"  SHA-256: {sha}")

    try:
        with zipfile.ZipFile(path) as z:
            bad = z.testzip()
            if bad is not None:
                print(f"  [FAIL] Corrupt ZIP entry: {bad}")
                sys.exit(1)
            names = z.namelist()
            print(f"  [PASS] ZIP integrity OK ({len(names)} entries)")
            for info in z.infolist():
                print(f"    - {info.filename} ({info.file_size} B, crc={info.CRC:08x})")
            has_bin = any(n.endswith(".bin") for n in names)
            print(f"  [{'PASS' if has_bin else 'FAIL'}] Signed Lite .bin present")
            if not has_bin:
                sys.exit(1)
    except Exception as e:
        print(f"  [FAIL] Archive error: {e}")
        sys.exit(1)

    print("  [UNVERIFIED] Physical watch installation (requires on-device install test)")


if __name__ == "__main__":
    main()

