#!/usr/bin/env python3
"""Automated interaction & routing audit for Lintara Lite Wearable MVP.

Checks:
- All pages registered in entry/src/main/config.json
- Every HML onclick="handler" resolves to a matching JS method
- ZERO Lite-unsupported router.push() / router.back() calls
- Every router.replace({ uri: '...' }) destination is registered in config.json
- Prints full navigation graph & summary counts
"""
import json
import os
import re
import sys

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG_PATH = os.path.join(REPO_ROOT, "entry", "src", "main", "config.json")
ABILITY_DIR = os.path.join(REPO_ROOT, "entry", "src", "main", "js", "MainAbility")


def main():
    cfg = json.load(open(CFG_PATH, encoding="utf-8"))
    pages = cfg["module"]["js"][0]["pages"]
    page_set = set(pages)
    print(f"=== Lintara MVP Interaction & Routing Audit ===")
    print(f"Registered pages ({len(pages)}): {', '.join(pages)}")

    total_clicks = 0
    resolved_clicks = 0
    missing_handlers = []
    unsupported_router = []
    valid_routes = []
    invalid_routes = []

    for rel in pages:
        base = os.path.join(ABILITY_DIR, rel.replace("/", os.sep))
        hml_path = base + ".hml"
        js_path = base + ".js"
        hml = open(hml_path, encoding="utf-8").read()
        js = open(js_path, encoding="utf-8").read()

        clicks = re.findall(r'onclick="([A-Za-z0-9_]+)"', hml)
        methods = set(re.findall(r'^\s*([A-Za-z0-9_]+)\s*:\s*function', js, re.M))
        total_clicks += len(clicks)

        for c in clicks:
            if c in methods:
                resolved_clicks += 1
            else:
                missing_handlers.append((rel, c))

        js_no_comments = re.sub(r"//.*", "", js)
        if "router.push(" in js_no_comments:
            unsupported_router.append((rel, "router.push"))
        if "router.back(" in js_no_comments:
            unsupported_router.append((rel, "router.back"))

        for m in re.finditer(r"['\"](pages/[a-zA-Z0-9_/]+)['\"]", js):
            dest = m.group(1)
            if dest in page_set:
                valid_routes.append((rel, dest))
            else:
                invalid_routes.append((rel, dest))

    print(f"Interactive onclick components: {total_clicks}")
    print(f"Resolved JS handlers: {resolved_clicks}/{total_clicks}")
    print(f"Missing handlers: {len(missing_handlers)}")
    for rel, h in missing_handlers:
        print(f"  [FAIL] {rel}: missing handler '{h}'")

    print(f"Unsupported Lite router calls (push/back): {len(unsupported_router)}")
    for rel, call in unsupported_router:
        print(f"  [FAIL] {rel}: uses unsupported {call}() (ArkUI.Full only!)")

    print(f"Valid navigation edges ({len(valid_routes)}):")
    for src, dst in sorted(set(valid_routes)):
        print(f"  {src} -> {dst}")

    print(f"Invalid navigation targets: {len(invalid_routes)}")
    for src, dst in invalid_routes:
        print(f"  [FAIL] {src} -> {dst} (not in config.json)")

    failed = bool(missing_handlers or unsupported_router or invalid_routes)
    print(f"Audit result: {'FAIL' if failed else 'PASS'}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
