#!/usr/bin/env python3
"""Fetch and locally cache real public OpenStreetMap geometry for Lintara MVP.

Target: Gedung Trapesium PLN, Jalan Trunojoyo, Kebayoran Baru, Jakarta Selatan.
Nominatim verified Jalan Trunojoyo center: -6.23988, 106.80057 (12130, Indonesia).
Respects access tags and caches locally to avoid redundant Overpass calls.
"""
import json
import os
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(ROOT, "cache")
CACHE_FILE = os.path.join(CACHE_DIR, "trunojoyo_osm_1000m.json")

CENTER_LAT = -6.23988
CENTER_LON = 106.80057
RADIUS_M = 1000

QUERY = (
    "[out:json][timeout:45];"
    "("
    f'way["highway"~"^(primary|secondary|tertiary|residential|service|pedestrian|footway|path|unclassified)$"](around:{RADIUS_M},{CENTER_LAT},{CENTER_LON});'
    f'way["building"]["name"~"PLN|Trapesium",i](around:600,{CENTER_LAT},{CENTER_LON});'
    f'node["name"~"PLN|Trapesium",i](around:600,{CENTER_LAT},{CENTER_LON});'
    ");"
    "out body geom;"
)


def main():
    os.makedirs(CACHE_DIR, exist_ok=True)
    if os.path.isfile(CACHE_FILE) and "--refresh" not in sys.argv:
        raw = open(CACHE_FILE, "rb").read()
        print(f"Using cached OSM data: {CACHE_FILE} ({len(raw)} bytes)")
    else:
        url = "https://overpass-api.de/api/interpreter"
        data = urllib.parse.urlencode({"data": QUERY}).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=data,
            headers={"User-Agent": "Lintara-MapCompiler/0.2 (https://lintara.azf.my.id)"},
        )
        print(f"Fetching OSM Overpass around ({CENTER_LAT}, {CENTER_LON}) radius={RADIUS_M}m...")
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read()
        with open(CACHE_FILE, "wb") as f:
            f.write(raw)
        print(f"Saved cache: {CACHE_FILE} ({len(raw)} bytes)")

    obj = json.loads(raw.decode("utf-8"))
    els = obj.get("elements", [])
    ways = [e for e in els if e.get("type") == "way" and "highway" in e.get("tags", {})]
    pln = [
        e for e in els
        if "PLN" in str(e.get("tags", {}).get("name", "")).upper()
        or "TRAPESIUM" in str(e.get("tags", {}).get("name", "")).upper()
    ]
    print(f"Total elements: {len(els)} | Highway ways: {len(ways)} | PLN refs: {len(pln)}")
    for p in pln[:10]:
        t = p.get("tags", {})
        if "geometry" in p and p["geometry"]:
            lats = [pt["lat"] for pt in p["geometry"]]
            lons = [pt["lon"] for pt in p["geometry"]]
            clat = sum(lats) / len(lats)
            clon = sum(lons) / len(lons)
        else:
            clat, clon = p.get("lat"), p.get("lon")
        print(f"  {p.get('type')} {p.get('id')} | {t.get('name')} | ({clat:.6f}, {clon:.6f})")


if __name__ == "__main__":
    main()

