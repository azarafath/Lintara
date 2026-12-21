#!/usr/bin/env python3
"""Automated interaction & routing audit for Lintara Lite Wearable MVP.

Checks:
- All pages registered in entry/src/main/config.json
- Every HML onclick="handler" resolves to a matching JS method
- ZERO Lite-unsupported router.push() / router.back() / router.clear() calls across ALL MainAbility JS
- Every router.replace({ uri: '...' }) destination is registered in config.json
- Every secondary page has a working return route back to pages/index/index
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
    missing_returns = []

    # Scan ALL MainAbility JS files for prohibited ArkUI.Full router methods
    for root, _, files in os.walk(ABILITY_DIR):
        for fn in sorted(files):
            if not fn.endswith(".js"):
                continue
            fpath = os.path.join(root, fn)
            rel_js = os.path.relpath(fpath, ABILITY_DIR).replace(os.sep, "/")
            js_txt = re.sub(r"//.*", "", open(fpath, encoding="utf-8", errors="replace").read())
            for bad in ("router.push(", "router.back(", "router.clear("):
                if bad in js_txt:
                    unsupported_router.append((rel_js, bad[:-1]))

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

        page_dests = []
        for m in re.finditer(r"['\"](pages/[a-zA-Z0-9_/]+)['\"]", js):
            dest = m.group(1)
            page_dests.append(dest)
            if dest in page_set:
                valid_routes.append((rel, dest))
            else:
                invalid_routes.append((rel, dest))

        if rel != "pages/index/index" and "pages/index/index" not in page_dests:
            missing_returns.append(rel)

    print(f"Interactive onclick components: {total_clicks}")
    print(f"Resolved JS handlers: {resolved_clicks}/{total_clicks}")
    print(f"Missing handlers: {len(missing_handlers)}")
    for rel, h in missing_handlers:
        print(f"  [FAIL] {rel}: missing handler '{h}'")

    print(f"Unsupported Lite router calls (push/back/clear): {len(unsupported_router)}")
    for rel, call in unsupported_router:
        print(f"  [FAIL] {rel}: uses unsupported {call}() (ArkUI.Full only!)")

    print(f"Secondary pages missing return to home: {len(missing_returns)}")
    for rel in missing_returns:
        print(f"  [FAIL] {rel}: no return route to pages/index/index")

    print(f"Valid navigation edges ({len(valid_routes)}):")
    for src, dst in sorted(set(valid_routes)):
        print(f"  {src} -> {dst}")

    print(f"Invalid navigation targets: {len(invalid_routes)}")
    for src, dst in invalid_routes:
        print(f"  [FAIL] {src} -> {dst} (not in config.json)")

    failed = bool(missing_handlers or unsupported_router or invalid_routes or missing_returns)
    print(f"Audit result: {'FAIL' if failed else 'PASS'}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
