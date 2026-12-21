#!/usr/bin/env python3
"""Fetch & cache real OSM building footprints near Jalan Trunojoyo / PLN Pusat,
and emit a super-compact ES5 stroke+hatch dataset (trunojoyo_bldgs.js).
"""
import json
import math
import os
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(ROOT))
sys.path.insert(0, ROOT)
from ltra_compiler import LocalProj, rdp_simplify  # noqa: E402

ORIGIN_LAT = -6.23988
ORIGIN_LON = 106.80057
CACHE = os.path.join(ROOT, "cache", "trunojoyo_buildings.json")
OUT_JS = os.path.join(REPO, "entry", "src", "main", "js", "MainAbility", "data", "trunojoyo_bldgs.js")


def poly_area(pts):
    a = 0.0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5


def hatch_segments(pts, step=16.0):
    """Horizontal scanline hatch segments inside a polygon (pure stroke, no fill()!)."""
    ys = [p[1] for p in pts]
    min_y, max_y = min(ys), max(ys)
    segs = []
    y = min_y + step * 0.5
    n = len(pts)
    while y < max_y:
        xs = []
        for i in range(n):
            x1, y1 = pts[i]
            x2, y2 = pts[(i + 1) % n]
            if (y1 <= y < y2) or (y2 <= y < y1):
                t = (y - y1) / (y2 - y1)
                xs.append(x1 + t * (x2 - x1))
        xs.sort()
        for k in range(0, len(xs) - 1, 2):
            if xs[k + 1] - xs[k] >= 8:
                segs.append((int(round(xs[k])), int(round(y)), int(round(xs[k + 1])), int(round(y))))
        y += step
    return segs


def main():
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    if not os.path.isfile(CACHE):
        q = '[out:json][timeout:45];(way["building"](around:420,-6.23988,106.80057););out body geom;'
        raw = None
        for ep in ("https://lz4.overpass-api.de/api/interpreter", "https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"):
            try:
                req = urllib.request.Request(
                    ep,
                    data=urllib.parse.urlencode({"data": q}).encode("utf-8"),
                    headers={"User-Agent": "Lintara-MapCompiler/0.3 (https://lintara.azf.my.id)"},
                )
                print(f"Fetching real OSM buildings from {ep} ...")
                cand = urllib.request.urlopen(req, timeout=45).read()
                json.loads(cand.decode("utf-8"))
                raw = cand
                break
            except Exception as exc:
                print(f"  Mirror failed ({ep}): {exc}")
        if raw is None:
            raise RuntimeError("All Overpass mirrors unavailable")
        open(CACHE, "wb").write(raw)
        print(f"Cached {CACHE} ({len(raw)} bytes)")
    else:
        raw = open(CACHE, "rb").read()
        print(f"Using cached {CACHE} ({len(raw)} bytes)")

    obj = json.loads(raw.decode("utf-8"))
    proj = LocalProj(ORIGIN_LAT, ORIGIN_LON)

    # Rank buildings by footprint area (largest landmarks like PLN Pusat first!)
    cands = []
    for el in obj.get("elements", []):
        if el.get("type") != "way":
            continue
        geom = el.get("geometry", [])
        if len(geom) < 4:
            continue
        pts = [proj.to_local(g["lat"], g["lon"]) for g in geom]
        if math.hypot(pts[0][0], pts[0][1]) > 550:
            continue
        area = poly_area(pts)
        if area < 400:
            continue
        cands.append((area, pts))

    cands.sort(key=lambda x: -x[0])
    picked = cands[:14]

    outline = []
    hatch = []
    for area, pts in picked:
        # Simplify outline gently (keep trapezoid/corner shapes crisp!)
        simp = rdp_simplify(pts, 5.0)
        if len(simp) < 4:
            simp = pts
        for i in range(len(simp) - 1):
            outline.extend([int(round(simp[i][0])), int(round(simp[i][1])), int(round(simp[i + 1][0])), int(round(simp[i + 1][1]))])
        # Hatch largest landmarks for that solid Suunto blue-slate feel!
        if area >= 1500 and len(hatch) < 4 * 40:
            for x1, y1, x2, y2 in hatch_segments(simp[:-1] if simp[0] == simp[-1] else simp, step=22.0):
                hatch.extend([x1, y1, x2, y2])

    lines = [
        "// Auto-generated real OpenStreetMap building footprints (c) OSM contributors (ODbL).",
        f"// Top {len(picked)} buildings near Jalan Trunojoyo / PLN Pusat.",
        "export var BLDG_OUT = [" + ",".join(map(str, outline)) + "];",
        "export var BLDG_HAT = [" + ",".join(map(str, hatch)) + "];",
        "",
    ]
    open(OUT_JS, "w", encoding="utf-8").write("\n".join(lines))
    print(f"Wrote {OUT_JS}: {os.path.getsize(OUT_JS)} B | buildings={len(picked)} | out_segs={len(outline)//4} | hatch_segs={len(hatch)//4}")


if __name__ == "__main__":
    main()
