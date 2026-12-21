#!/usr/bin/env python3
"""Lintara v0.3.0 Real OSM Route Suite & Static Catalog Builder.

Uses cached real OpenStreetMap ways around Jalan Trunojoyo / PLN Pusat
(-6.23988, 106.80057, Kebayoran Baru, Jakarta Selatan) to build:
- trunojoyo-short (~1.2-1.5 km real street route with refined maneuvers)
- trunojoyo-loop  (~2.0-2.9 km real street loop returning near start)
Exports:
- .ltra v1 binary packages (verified CRC32, <= 32 KiB preferred)
- .gpx exports
- Static catalog.json + manifests + Base64 XL chunks
- Standalone ZIP: exports/lintara-v0.3-catalog.zip
- Refined watch fallback JS: entry/src/main/js/MainAbility/data/trunojoyo_data.js
"""
import base64
import heapq
import json
import math
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(ROOT))
sys.path.insert(0, ROOT)
from ltra_compiler import (  # noqa: E402
    CLASS_MAP,
    RESTRICTED_ACCESS,
    LocalProj,
    collect_corridor_segments,
    crc32_hex,
    pack_ltra,
    rdp_simplify,
    write_gpx,
)

ORIGIN_LAT = -6.23988
ORIGIN_LON = 106.80057
CACHE_PATH = os.path.join(ROOT, "cache", "trunojoyo_osm_1000m.json")
OUT_DIR = os.path.join(ROOT, "out_v03")


def compute_refined_turns(route_pts):
    """Only emit genuine intersection-like maneuvers (>= 38 deg, >= 25 m spacing)."""
    if len(route_pts) < 2:
        return []
    cum = [0.0]
    for i in range(1, len(route_pts)):
        cum.append(cum[-1] + math.hypot(route_pts[i][0] - route_pts[i - 1][0], route_pts[i][1] - route_pts[i - 1][1]))
    turns = []
    last_cum = 0.0
    for i in range(1, len(route_pts) - 1):
        # Measure incoming/outgoing vectors over ~25m window to ignore tiny kinks
        p_prev = route_pts[i - 1]
        p_curr = route_pts[i]
        p_next = route_pts[i + 1]
        v1x, v1y = p_curr[0] - p_prev[0], p_curr[1] - p_prev[1]
        v2x, v2y = p_next[0] - p_curr[0], p_next[1] - p_curr[1]
        l1, l2 = math.hypot(v1x, v1y), math.hypot(v2x, v2y)
        if l1 < 18 or l2 < 18 or (cum[i] - last_cum) < 40:
            continue
        diff = math.degrees(math.atan2(v2y, v2x) - math.atan2(v1y, v1x))
        while diff > 180:
            diff -= 360
        while diff < -180:
            diff += 360
        ad = abs(diff)
        if ad < 38:
            continue
        if ad > 145:
            code = 5
        elif ad < 62:
            code = 3 if diff > 0 else 4
        else:
            code = 1 if diff > 0 else 2
        turns.append((i, code, min(65535, int(round(cum[i] - last_cum)))))
        last_cum = cum[i]
    turns.append((len(route_pts) - 1, 6, min(65535, int(round(cum[-1] - last_cum)))))
    return turns


def build_graph(osm_ways, proj, max_radius=850):
    adj = {}
    coords = {}
    for w in osm_ways:
        tags = w.get("tags", {})
        if tags.get("access") in RESTRICTED_ACCESS or tags.get("foot") == "no":
            continue
        hw = tags.get("highway", "")
        if hw not in CLASS_MAP:
            continue
        geom = w.get("geometry", [])
        nodes = w.get("nodes", [])
        if len(geom) < 2 or len(nodes) != len(geom):
            continue
        for nid, g in zip(nodes, geom):
            coords[nid] = proj.to_local(g["lat"], g["lon"])
        for i in range(len(nodes) - 1):
            a, b = nodes[i], nodes[i + 1]
            ax, ay = coords[a]
            bx, by = coords[b]
            if max(abs(ax), abs(ay), abs(bx), abs(by)) > max_radius:
                continue
            d = math.hypot(bx - ax, by - ay)
            if d <= 0:
                continue
            wgt = d * (0.9 if hw in ("pedestrian", "footway", "path") else (1.0 if hw in ("residential", "tertiary", "secondary") else 1.2))
            adj.setdefault(a, []).append((b, wgt, d))
            adj.setdefault(b, []).append((a, wgt, d))
    return adj, coords


def dijkstra(adj, src, blocked_edges=None):
    dist = {src: 0.0}
    real = {src: 0.0}
    prev = {}
    pq = [(0.0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, wgt, rd in adj.get(u, []):
            if blocked_edges and ((u, v) in blocked_edges or (v, u) in blocked_edges):
                continue
            nd = d + wgt
            if nd < dist.get(v, 1e18):
                dist[v] = nd
                real[v] = real[u] + rd
                prev[v] = u
                heapq.heappush(pq, (nd, v))
    return real, prev


def trace(prev, src, dst):
    out = []
    cur = dst
    while cur in prev or cur == src:
        out.append(cur)
        if cur == src:
            break
        cur = prev[cur]
    out.reverse()
    return out


def export_route(pkg_id, name, code, route_pts, osm_ways, proj, pub_dir):
    turns = compute_refined_turns(route_pts)
    segs = collect_corridor_segments(osm_ways, proj, route_pts, 280, 2, 7.0)
    blob, total_m, tile_cnt = pack_ltra(ORIGIN_LAT, ORIGIN_LON, route_pts, turns, segs)
    if len(blob) > 32768:
        segs = collect_corridor_segments(osm_ways, proj, route_pts, 220, 2, 10.0)
        blob, total_m, tile_cnt = pack_ltra(ORIGIN_LAT, ORIGIN_LON, route_pts, turns, segs)

    ltra_path = os.path.join(OUT_DIR, f"{pkg_id}.ltra")
    open(ltra_path, "wb").write(blob)
    write_gpx(os.path.join(OUT_DIR, f"{pkg_id}.gpx"), route_pts, proj, name)

    chunk_sz = 3072
    cdir = os.path.join(pub_dir, "payloads", pkg_id)
    os.makedirs(cdir, exist_ok=True)
    chunk_crcs = []
    for i in range(0, len(blob), chunk_sz):
        part = blob[i : i + chunk_sz]
        open(os.path.join(cdir, f"{i // chunk_sz:04d}.txt"), "w", encoding="ascii").write(
            base64.b64encode(part).decode("ascii")
        )
        chunk_crcs.append(crc32_hex(part))

    manifest = {
        "v": 1,
        "id": pkg_id,
        "name": name,
        "code": code,
        "size": len(blob),
        "chunkSize": chunk_sz,
        "count": len(chunk_crcs),
        "encoding": "base64",
        "format": "ltra1",
        "distance": total_m,
        "turns": len(turns),
        "crc32": crc32_hex(blob),
        "chunkCrc": chunk_crcs,
    }
    os.makedirs(os.path.join(pub_dir, "manifests"), exist_ok=True)
    mpath = os.path.join(pub_dir, "manifests", f"{pkg_id}.json")
    open(mpath, "w", encoding="utf-8").write(json.dumps(manifest, separators=(",", ":")))
    print(f"[ROUTE {pkg_id}] {total_m} m | {len(route_pts)} pts | {len(turns)} turns | {len(segs)} segs | {tile_cnt} tiles | {len(blob)} B | crc={manifest['crc32']}")
    return manifest, segs, turns, total_m


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    pub_dir = os.path.join(OUT_DIR, "public")
    os.makedirs(pub_dir, exist_ok=True)

    obj = json.load(open(CACHE_PATH, encoding="utf-8"))
    osm_ways = [e for e in obj["elements"] if e.get("type") == "way" and "highway" in e.get("tags", {})]
    proj = LocalProj(ORIGIN_LAT, ORIGIN_LON)
    adj, coords = build_graph(osm_ways, proj)
    start = min(adj.keys(), key=lambda n: math.hypot(coords[n][0], coords[n][1]))

    # 1. Trunojoyo Short (~1.25 km)
    real_d, prev = dijkstra(adj, start)
    c_short = [n for n, d in real_d.items() if 1150 <= d <= 1450]
    end_short = min(c_short, key=lambda n: abs(real_d[n] - 1250)) if c_short else max(real_d, key=real_d.get)
    short_nodes = trace(prev, start, end_short)
    short_pts = rdp_simplify([coords[n] for n in short_nodes], 4.0)

    # 2. Trunojoyo Loop (~2.0-2.6 km) — outbound to ~1.0 km, return via blocked outbound edges
    c_mid = [n for n, d in real_d.items() if 850 <= d <= 1200]
    mid_node = min(c_mid, key=lambda n: abs(real_d[n] - 1000)) if c_mid else end_short
    out_nodes = trace(prev, start, mid_node)
    blocked = set()
    for i in range(1, len(out_nodes) - 2):
        blocked.add((out_nodes[i], out_nodes[i + 1]))
    ret_d, ret_prev = dijkstra(adj, mid_node, blocked_edges=blocked)
    if start in ret_d:
        back_nodes = trace(ret_prev, mid_node, start)
        loop_nodes = out_nodes + back_nodes[1:]
    else:
        loop_nodes = out_nodes + list(reversed(out_nodes[:-1]))
    loop_pts = rdp_simplify([coords[n] for n in loop_nodes], 5.0)

    m1, segs1, turns1, dist1 = export_route("trunojoyo-short", "Trunojoyo Short", "100201", short_pts, osm_ways, proj, pub_dir)
    m2, _, _, _ = export_route("trunojoyo-loop", "Trunojoyo Loop", "100202", loop_pts, osm_ways, proj, pub_dir)

    catalog = {
        "version": 1,
        "routes": [
            {"id": m1["id"], "name": m1["name"], "code": m1["code"], "distance": m1["distance"], "turns": m1["turns"], "size": m1["size"], "manifest": f"manifests/{m1['id']}.json"},
            {"id": m2["id"], "name": m2["name"], "code": m2["code"], "distance": m2["distance"], "turns": m2["turns"], "size": m2["size"], "manifest": f"manifests/{m2['id']}.json"},
        ],
    }
    open(os.path.join(pub_dir, "catalog.json"), "w", encoding="utf-8").write(json.dumps(catalog, indent=2))
    open(os.path.join(pub_dir, "health.txt"), "w", encoding="ascii").write("LINTARA_OK")

    # Package static deployment ZIP
    zpath = os.path.join(REPO, "exports", "lintara-v0.3-catalog.zip")
    os.makedirs(os.path.dirname(zpath), exist_ok=True)
    with zipfile.ZipFile(zpath, "w", compression=zipfile.ZIP_DEFLATED) as z:
        for r, _, fs in os.walk(pub_dir):
            for fn in sorted(fs):
                fp = os.path.join(r, fn)
                z.write(fp, os.path.relpath(fp, pub_dir).replace(os.sep, "/"))
    print(f"Packaged catalog ZIP: {zpath} ({os.path.getsize(zpath)} B)")

    # Update refined watch fallback JS (trunojoyo_data.js)
    segs1.sort(key=lambda s: s[4])
    emb_segs = []
    for x1, y1, x2, y2, c in segs1[:90]:
        emb_segs.extend([int(round(x1)), int(round(y1)), int(round(x2)), int(round(y2)), c])
    emb_route = []
    cum = 0.0
    for i, (x, y) in enumerate(short_pts):
        if i > 0:
            cum += math.hypot(x - short_pts[i - 1][0], y - short_pts[i - 1][1])
        emb_route.extend([int(round(x)), int(round(y)), int(round(cum))])
    emb_turns = []
    for pi, co, dm in turns1:
        emb_turns.extend([pi, co, dm])

    q = chr(39)
    js_path = os.path.join(REPO, "entry", "src", "main", "js", "MainAbility", "data", "trunojoyo_data.js")
    lines = [
        "// Auto-generated from real OpenStreetMap data (c) OSM contributors (ODbL).",
        "// Refined maneuvers (>=38 deg intersection turns only).",
        f"export var DEMO_META = {{ id: {q}trunojoyo-short{q}, name: {q}Trunojoyo Short{q}, oLat: {ORIGIN_LAT}, oLon: {ORIGIN_LON}, distM: {int(round(cum))}, turns: {len(turns1)} }};",
        "export var DEMO_SEGS = [" + ",".join(map(str, emb_segs)) + "];",
        "export var DEMO_ROUTE = [" + ",".join(map(str, emb_route)) + "];",
        "export var DEMO_TURNS = [" + ",".join(map(str, emb_turns)) + "];",
        "",
    ]
    open(js_path, "w", encoding="utf-8").write("\n".join(lines))
    print(f"Updated {js_path}: {os.path.getsize(js_path)} B ({len(short_pts)} pts, {len(turns1)} refined turns, {len(segs1[:90])} segs)")


if __name__ == "__main__":
    main()

