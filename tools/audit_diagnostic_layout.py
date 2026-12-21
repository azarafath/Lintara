#!/usr/bin/env python3
"""Automated compiled layout audit for Lintara Lite Wearable diagnostic pages.

Validates the compiled loader_out_lite JS output (template + styleSheet) for:
- Root/panel/row/button explicit heights (prevents ACE Lite flex collapse)
- Required text labels & event handlers
- Live base URL & zero placeholder URLs
- Reports PASS / WARNING / FAIL / UNVERIFIED
"""
import argparse
import os
import sys

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX_JS = os.path.join(
    REPO_ROOT, "entry", "build", "default", "intermediates",
    "loader_out_lite", "default", "js", "MainAbility", "pages", "index", "index.js"
)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--variant", choices=["transfer-lite", "http-probe"], required=True)
    args = ap.parse_args()

    if not os.path.isfile(INDEX_JS):
        print(f"FAIL: compiled index.js missing: {INDEX_JS}")
        sys.exit(2)

    txt = open(INDEX_JS, encoding="utf-8", errors="replace").read()
    failed = False

    def check(name, ok, detail="", level_fail="FAIL"):
        nonlocal failed
        status = "PASS" if ok else level_fail
        if not ok and level_fail == "FAIL":
            failed = True
        print(f"  [{status}] {name}" + (f" ({detail})" if detail else ""))

    print(f"=== Diagnostic Layout Audit [{args.variant}] ===")
    check("Live base URL present", "https://lintara.azf.my.id" in txt)
    check("No placeholder URL", ("YOUR-NETLIFY-SITE" not in txt and "netlify.app" not in txt))
    check("No forbidden unsupported modules", all(k not in txt for k in ["MapRenderer", "StorageProbe", "geolocation", "demo_map"]))

    # Explicit height checks in compiled styleSheet
    for cls in ["diag-root", "diag-title", "diag-status", "diag-panel", "diag-row", "diag-btn-row"]:
        present = f'"{cls}"' in txt or f"'{cls}'" in txt or cls in txt
        check(f"Class .{cls} in compiled bundle", present)
    check("Explicit panel height present", ('"height":192' in txt or '"height":180' in txt or '"height":160' in txt))
    check("Explicit btn-row height present", ('"height":54' in txt or '"height":46' in txt))
    check("Explicit button height present", ('"height":46' in txt or '"height":44' in txt))

    if args.variant == "transfer-lite":
        for lbl in ["LINTARA TRANSFER", "SIZE:", "PROFILE:", "CHUNK:", "RECEIVED:", "STORED:", "CRC:", "TIME:", "ERR:", "START", "OFFLINE", "CANCEL", "EXIT"]:
            check(f"Label '{lbl}'", lbl in txt)
        for ev in ["onSz", "onPf", "onGo", "onVer", "onCancel", "onExit"]:
            check(f"Handler '{ev}'", ev in txt)
    else:
        for lbl in ["LINTARA HTTP PROBE", "HTTP:", "LEN:", "VER:", "TIME:", "ERR:", "HEALTH", "PROBE", "CANCEL", "EXIT"]:
            check(f"Label '{lbl}'", lbl in txt)
        for ev in ["onHealth", "onNext", "onProbe", "onCancel", "onExit"]:
            check(f"Handler '{ev}'", ev in txt)

    print("  [UNVERIFIED] Physical Watch Fit 4 Pro visual rendering (requires on-device photo)")
    print(f"Audit result: {'FAIL' if failed else 'PASS'}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

