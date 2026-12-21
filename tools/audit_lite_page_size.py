#!/usr/bin/env python3
"""Audit compiled Lite Wearable JS page sizes against Lintara safety budgets.

Thresholds:
- Preferred target: <= 28 KiB (28,672 B)
- Max internal target (fail threshold): <= 32 KiB (32,768 B)
- Warning threshold: 36 KiB (36,864 B)
- Huawei documented guidance: 48 KB (48,000 / 49,152 B) per JS page

Usage:
  py tools/audit_lite_page_size.py [--max-bytes 32768] [--label TransferLite]
"""
import argparse
import os
import re
import sys

PREFERRED_BYTES = 28 * 1024   # 28 KiB
MAX_TARGET_BYTES = 32 * 1024  # 32 KiB
WARN_BYTES = 36 * 1024        # 36 KiB
HUAWEI_GUIDE_BYTES = 48 * 1024

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES_DIR = os.path.join(
    REPO_ROOT,
    "entry", "build", "default", "intermediates", "loader_out_lite", "default", "js", "MainAbility", "pages"
)
APP_JS = os.path.join(
    REPO_ROOT,
    "entry", "build", "default", "intermediates", "loader_out_lite", "default", "js", "MainAbility", "app.js"
)


def inspect_modules(path: str):
    txt = open(path, encoding="utf-8", errors="replace").read()
    parts = re.split(r"(?=/\*\*\*/\s+\d+:)", txt)
    mods = []
    for pt in parts:
        m = re.match(r"/\*\*\*/\s+(\d+):", pt)
        if m:
            hints = []
            for kw in ["_c(", "classSelectors", "TRANSFER_CONFIG", "crc32", "decodeBase64", "createBinaryStorage", "createTransferEngine", "MapRenderer", "StorageProbe", "geolocation", "ViewModel"]:
                if kw in pt:
                    hints.append(kw)
            mods.append((m.group(1), len(pt.encode("utf-8")), ",".join(hints)))
    return mods


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max-bytes", type=int, default=MAX_TARGET_BYTES)
    ap.add_argument("--label", default="Build")
    args = ap.parse_args()

    if not os.path.isdir(PAGES_DIR):
        print(f"ERROR: loader_out_lite pages dir not found: {PAGES_DIR}")
        sys.exit(2)

    print(f"=== Lite Wearable JS Page Size Audit [{args.label}] ===")
    print(f"Budgets: preferred <= {PREFERRED_BYTES} B (28 KiB) | max target <= {args.max_bytes} B | warn > {WARN_BYTES} B (36 KiB) | Huawei guide: 48 KB")

    if os.path.isfile(APP_JS):
        print(f"  app.js: {os.path.getsize(APP_JS)} B")

    pages = []
    for root, _, files in os.walk(PAGES_DIR):
        for fn in sorted(files):
            if fn.endswith(".js"):
                full = os.path.join(root, fn)
                rel = os.path.relpath(full, PAGES_DIR).replace(os.sep, "/")
                pages.append((rel, full, os.path.getsize(full)))

    if not pages:
        print("ERROR: No compiled JS pages found.")
        sys.exit(2)

    failed = False
    largest = 0
    for rel, full, sz in sorted(pages):
        largest = max(largest, sz)
        status = "OK"
        if sz > HUAWEI_GUIDE_BYTES:
            status = "FAIL (>48 KB HUAWEI LIMIT)"
            failed = True
        elif sz > WARN_BYTES:
            status = "FAIL (>36 KiB WARN)"
            failed = True
        elif sz > args.max_bytes:
            status = f"FAIL (>{args.max_bytes} B TARGET)"
            failed = True
        elif sz > PREFERRED_BYTES:
            status = "WARN (>28 KiB PREFERRED)"
        print(f"\nPage: {rel} -> {sz} B ({sz/1024:.2f} KiB) [{status}]")
        mods = inspect_modules(full)
        print(f"  Webpack modules: {len(mods)}")
        for mid, msz, hint in sorted(mods, key=lambda x: -x[1])[:8]:
            print(f"    mod {mid:>4s}: {msz:6d} B  {hint}")
        # Check for unexpected heavyweight modules
        txt = open(full, encoding="utf-8", errors="replace").read()
        for bad in ["MapRenderer", "StorageProbe", "geolocation", "demo_map"]:
            if bad in txt:
                print(f"  ALERT: unexpected reference '{bad}' found in {rel}!")

    print(f"\nLargest compiled JS page: {largest} B ({largest/1024:.2f} KiB)")
    print(f"Audit result: {'FAIL' if failed else 'PASS'}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

