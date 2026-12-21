#!/usr/bin/env python3
"""Lintara External Map & Route Compiler (.ltra v1).

Converts real cached OpenStreetMap JSON + GPX route (or graph-derived demo route)
into a compact deterministic .ltra v1 binary package, GPX file, Base64 transfer
chunks + manifest, and optional embedded ES5 JS demo fallback.
"""
import base64
import heapq
import json
import math
import os
import struct
import sys
import xml.etree.ElementTree as ET
import zlib

MAGIC = b"LTRA"
VERSION = 1
TILE_SIZE_M = 250
MAX_PREFERRED = 32768
MAX_HARD = 65536
EARTH_R = 6371000.0

CLASS_MAP = {
    "primary": 1,
    "primary_link": 1,
    "secondary": 1,
    "secondary_link": 1,
    "tertiary": 1,
    "tertiary_link": 1,
    "residential": 2,
    "unclassified": 2,
    "service": 2,
    "living_street": 2,
    "pedestrian": 3,
    "footway": 3,
    "path": 3,
}

RESTRICTED_ACCESS = {"private", "no", "military", "restricted"}


def crc32_u32(data: bytes) -> int:
    return zlib.crc32(data) & 0xFFFFFFFF


def crc32_hex(data: bytes) -> str:
    return f"{crc32_u32(data):08x}"


class LocalProj:
    def __init__(self, origin_lat: float, origin_lon: float):
        self.origin_lat = origin_lat
        self.origin_lon = origin_lon
        self.cos_lat = math.cos(math.radians(origin_lat))

    def to_local(self, lat: float, lon: float):
        x = math.radians(lon - self.origin_lon) * EARTH_R * self.cos_lat
        y = math.radians(lat - self.origin_lat) * EARTH_R
        return x, y

    def to_geo(self, x: float, y: float):
        lat = self.origin_lat + math.degrees(y / EARTH_R)
        lon = self.origin_lon + math.degrees(x / (EARTH_R * self.cos_lat))
        return lat, lon


def rdp_simplify(pts, eps):
    if len(pts) <= 2:
        return pts
    ax, ay = pts[0]
    bx, by = pts[-1]
    dx, dy = bx - ax, by - ay
    denom = math.hypot(dx, dy)
    max_d = -1.0
    idx = 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        if denom == 0:
            d = math.hypot(px - ax, py - ay)
        else:
            d = abs(dy * px - dx * py + bx * ay - by * ax) / denom
        if d > max_d:
            max_d = d
            idx = i
    if max_d > eps:
        left = rdp_simplify(pts[: idx + 1], eps)
        right = rdp_simplify(pts[idx:], eps)
        return left[:-1] + right
    return [pts[0], pts[-1]]


def dist_point_to_seg(px, py, x1, y1, x2, y2):
    dx, dy = x2 - x1, y2 - y1
    l2 = dx * dx + dy * dy
    if l2 == 0:
        return math.hypot(px - x1, py - y1)
    t = max(0.0, min(1.0, ((px - x1) * dx + (py - y1) * dy) / l2))
    return math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))


def compute_turns(route_pts):
    """Turn codes: 0=STRAIGHT, 1=LEFT, 2=RIGHT, 3=SLIGHT_L, 4=SLIGHT_R, 5=UTURN, 6=ARRIVE."""
    if len(route_pts) < 2:
        return []
    cum = [0.0]
    for i in range(1, len(route_pts)):
        cum.append(cum[-1] + math.hypot(route_pts[i][0] - route_pts[i - 1][0], route_pts[i][1] - route_pts[i - 1][1]))
    turns = []
    last_cum = 0.0
    for i in range(1, len(route_pts) - 1):
        v1x = route_pts[i][0] - route_pts[i - 1][0]
        v1y = route_pts[i][1] - route_pts[i - 1][1]
        v2x = route_pts[i + 1][0] - route_pts[i][0]
        v2y = route_pts[i + 1][1] - route_pts[i][1]
        if math.hypot(v1x, v1y) < 12 or math.hypot(v2x, v2y) < 12:
            continue
        a1 = math.atan2(v1y, v1x)
        a2 = math.atan2(v2y, v2x)
        diff = math.degrees(a2 - a1)
        while diff > 180:
            diff -= 360
        while diff < -180:
            diff += 360
        ad = abs(diff)
        if ad < 28:
            continue
        if ad > 145:
            code = 5
        elif ad < 55:
            code = 3 if diff > 0 else 4
        else:
            code = 1 if diff > 0 else 2
        dm = int(round(cum[i] - last_cum))
        turns.append((i, code, min(65535, max(0, dm))))
        last_cum = cum[i]
    turns.append((len(route_pts) - 1, 6, min(65535, max(0, int(round(cum[-1] - last_cum))))))
    return turns


def build_demo_route(osm_ways, proj, target_min=1100, target_max=2600):
    """Build a connected real-street loop/path near origin using Dijkstra on public OSM ways."""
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
        if len(geom) < 2:
            continue
        # Only use ways within 650m of origin for the demo route
        nodes = w.get("nodes", [])
        if len(nodes) != len(geom):
            continue
        for nid, g in zip(nodes, geom):
            x, y = proj.to_local(g["lat"], g["lon"])
            coords[nid] = (x, y)
        for i in range(len(nodes) - 1):
            a, b = nodes[i], nodes[i + 1]
            ax, ay = coords[a]
            bx, by = coords[b]
            if max(abs(ax), abs(ay), abs(bx), abs(by)) > 650:
                continue
            d = math.hypot(bx - ax, by - ay)
            if d <= 0:
                continue
            # Prefer pedestrian/footway/tertiary/secondary slightly over raw primary
            wgt = d * (0.85 if hw in ("pedestrian", "footway", "path") else (1.0 if hw in ("residential", "tertiary", "secondary") else 1.25))
            adj.setdefault(a, []).append((b, wgt, d))
            adj.setdefault(b, []).append((a, wgt, d))

    if not adj:
        raise RuntimeError("No connected public OSM nodes found near origin")

    # Start at nearest node to origin (0, 0)
    start = min(adj.keys(), key=lambda n: math.hypot(coords[n][0], coords[n][1]))

    def dijkstra(src):
        dist = {src: 0.0}
        real = {src: 0.0}
        prev = {}
        pq = [(0.0, src)]
        while pq:
            d, u = heapq.heappop(pq)
            if d > dist[u]:
                continue
            for v, wgt, rd in adj.get(u, []):
                nd = d + wgt
                if nd < dist.get(v, 1e18):
                    dist[v] = nd
                    real[v] = real[u] + rd
                    prev[v] = u
                    heapq.heappush(pq, (nd, v))
        return real, prev

    real_d, prev = dijkstra(start)
    # Pick a clean destination 1.3–2.2 km away with good angular spread
    candidates = [n for n, d in real_d.items() if target_min <= d <= target_max]
    if not candidates:
        candidates = sorted(real_d.keys(), key=lambda n: abs(real_d[n] - 1500))[:5]
    end = max(candidates, key=lambda n: real_d[n] if real_d[n] <= 1900 else 1900 - (real_d[n] - 1900))

    path_nodes = []
    cur = end
    while cur in prev or cur == start:
        path_nodes.append(cur)
        if cur == start:
            break
        cur = prev[cur]
    path_nodes.reverse()
    raw_pts = [coords[n] for n in path_nodes]
    return rdp_simplify(raw_pts, 6.0)


def parse_gpx(path: str, proj: LocalProj):
    tree = ET.parse(path)
    root = tree.getroot()
    pts = []
    for elem in root.iter():
        if elem.tag.endswith("trkpt") or elem.tag.endswith("rtept"):
            lat = float(elem.attrib["lat"])
            lon = float(elem.attrib["lon"])
            pts.append(proj.to_local(lat, lon))
    return rdp_simplify(pts, 6.0)


def write_gpx(path: str, route_pts, proj: LocalProj, name: str):
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<gpx version="1.1" creator="Lintara Map Compiler" xmlns="http://www.topografix.com/GPX/1/1">',
        f'  <metadata><name>{name}</name></metadata>',
        f'  <trk><name>{name}</name><trkseg>',
    ]
    for x, y in route_pts:
        lat, lon = proj.to_geo(x, y)
        lines.append(f'    <trkpt lat="{lat:.7f}" lon="{lon:.7f}" />')
    lines += ["  </trkseg></trk>", "</gpx>"]
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")


def pack_ltra(origin_lat, origin_lon, route_pts, turns, segments, tile_size=TILE_SIZE_M):
    # Bucket segments into 250x250m spatial tiles (midpoint bucket + border handling)
    tiles = {}
    for x1, y1, x2, y2, cls in segments:
        mx, my = (x1 + x2) * 0.5, (y1 + y2) * 0.5
        tx, ty = int(math.floor(mx / tile_size)), int(math.floor(my / tile_size))
        tiles.setdefault((tx, ty), []).append((x1, y1, x2, y2, cls))
        # Border segment check: also register in neighbor tile if endpoint crosses
        for ex, ey in ((x1, y1), (x2, y2)):
            ntx, nty = int(math.floor(ex / tile_size)), int(math.floor(ey / tile_size))
            if (ntx, nty) != (tx, ty):
                tiles.setdefault((ntx, nty), []).append((x1, y1, x2, y2, cls))

    sorted_keys = sorted(tiles.keys())
    tile_index = bytearray()
    seg_data = bytearray()
    for tx, ty in sorted_keys:
        segs = tiles[(tx, ty)]
        seg_off = len(seg_data)
        for x1, y1, x2, y2, cls in segs:
            ix1 = max(-32768, min(32767, int(round(x1))))
            iy1 = max(-32768, min(32767, int(round(y1))))
            ix2 = max(-32768, min(32767, int(round(x2))))
            iy2 = max(-32768, min(32767, int(round(y2))))
            seg_data.extend(struct.pack("<hhhhBB", ix1, iy1, ix2, iy2, cls, 0))
        tile_index.extend(struct.pack("<hhIHH", tx, ty, seg_off, len(segs), 0))

    # Route points with cumulative distance
    route_buf = bytearray()
    cum_m = 0.0
    for i, (x, y) in enumerate(route_pts):
        if i > 0:
            cum_m += math.hypot(x - route_pts[i - 1][0], y - route_pts[i - 1][1])
        ix = max(-32768, min(32767, int(round(x))))
        iy = max(-32768, min(32767, int(round(y))))
        route_buf.extend(struct.pack("<hhI", ix, iy, int(round(cum_m))))
    total_dist_m = int(round(cum_m))

    # Turns
    turn_buf = bytearray()
    for pt_idx, code, dist_m in turns:
        turn_buf.extend(struct.pack("<HBBH", pt_idx, code, 0, dist_m))

    tile_table_off = 48
    route_off = tile_table_off + len(tile_index)
    turn_off = route_off + len(route_buf)
    seg_data_off = turn_off + len(turn_buf)
    body = bytes(tile_index) + bytes(route_buf) + bytes(turn_buf) + bytes(seg_data)
    payload_crc = crc32_u32(body)
    flags = (1 if sorted_keys else 0) | (2 if turns else 0)
    header = struct.pack(
        "<4sBBBBiiIHHHHIIIII",
        MAGIC, VERSION, flags, 0, 0,
        int(round(origin_lat * 1e7)),
        int(round(origin_lon * 1e7)),
        total_dist_m,
        tile_size, len(sorted_keys), len(route_pts), len(turns),
        tile_table_off, route_off, turn_off, seg_data_off,
        payload_crc,
    )
    # Note: header is 52 bytes with the extra I — let's match docs exactly (48 B) by packing cleanly:
    header = struct.pack(
        "<4sBBBBiiIHHHHIIII",
        MAGIC, VERSION, flags, 0, 0,
        int(round(origin_lat * 1e7)),
        int(round(origin_lon * 1e7)),
        total_dist_m,
        tile_size, len(sorted_keys), len(route_pts), len(turns),
        tile_table_off, route_off, turn_off, seg_data_off,
    )
    header = header[:44] + struct.pack("<I", payload_crc)
    # Wait: 4+4+8+4+8+16 = 44 bytes before payloadCrc32 -> +4 = 48 bytes! Exact match.
    assert len(header) == 48, f"Header len {len(header)} != 48"
    return header + body, total_dist_m, len(sorted_keys)


def collect_corridor_segments(osm_ways, proj, route_pts, corridor_m, max_cls, simp_eps):
    segs = []
    for w in osm_ways:
        tags = w.get("tags", {})
        if tags.get("access") in RESTRICTED_ACCESS:
            continue
        cls = CLASS_MAP.get(tags.get("highway", ""))
        if cls is None or cls > max_cls:
            continue
        geom = w.get("geometry", [])
        if len(geom) < 2:
            continue
        pts = [proj.to_local(g["lat"], g["lon"]) for g in geom]
        pts = rdp_simplify(pts, simp_eps)
        for i in range(len(pts) - 1):
            x1, y1 = pts[i]
            x2, y2 = pts[i + 1]
            mx, my = (x1 + x2) * 0.5, (y1 + y2) * 0.5
            # Keep if within corridor of ANY route segment
            near = False
            for j in range(len(route_pts) - 1):
                if dist_point_to_seg(mx, my, route_pts[j][0], route_pts[j][1], route_pts[j + 1][0], route_pts[j + 1][1]) <= corridor_m:
                    near = True
                    break
            if near:
                segs.append((x1, y1, x2, y2, cls))
    return segs


def compile_from_cache(cache_path, out_dir, pkg_id="trunojoyo-demo", origin_lat=-6.23988, origin_lon=106.80057):
    os.makedirs(out_dir, exist_ok=True)
    obj = json.load(open(cache_path, "r", encoding="utf-8"))
    osm_ways = [e for e in obj.get("elements", []) if e.get("type") == "way" and "highway" in e.get("tags", {})]
    proj = LocalProj(origin_lat, origin_lon)
    route_pts = build_demo_route(osm_ways, proj)
    turns = compute_turns(route_pts)

    # Adaptive budget ladder (never truncates route or turns!)
    attempts = [
        (320, 3, 5.0),
        (260, 2, 7.0),
        (220, 2, 9.0),
        (180, 2, 12.0),
        (160, 1, 14.0),
        (120, 1, 16.0),
    ]
    chosen = None
    for corridor_m, max_cls, simp_eps in attempts:
        segs = collect_corridor_segments(osm_ways, proj, route_pts, corridor_m, max_cls, simp_eps)
        blob, total_m, tile_cnt = pack_ltra(origin_lat, origin_lon, route_pts, turns, segs)
        if len(blob) <= MAX_PREFERRED:
            chosen = (blob, total_m, tile_cnt, segs, corridor_m, max_cls)
            break
        if len(blob) <= MAX_HARD and chosen is None:
            chosen = (blob, total_m, tile_cnt, segs, corridor_m, max_cls)

    if chosen is None:
        raise RuntimeError("Package exceeded 64 KiB hard budget even after pruning!")

    blob, total_m, tile_cnt, segs, corridor_m, max_cls = chosen
    ltra_path = os.path.join(out_dir, f"{pkg_id}.ltra")
    with open(ltra_path, "wb") as f:
        f.write(blob)

    gpx_path = os.path.join(out_dir, f"{pkg_id}.gpx")
    write_gpx(gpx_path, route_pts, proj, "Trunojoyo PLN Demo (Dev)")

    # Transfer manifest & Base64 chunks (XL = 3072 B bin / 4096 B64 chars)
    chunk_sz = 3072
    cdir = os.path.join(out_dir, "chunks", pkg_id)
    os.makedirs(cdir, exist_ok=True)
    chunk_crcs = []
    for i in range(0, len(blob), chunk_sz):
        part = blob[i : i + chunk_sz]
        b64 = base64.b64encode(part).decode("ascii")
        with open(os.path.join(cdir, f"{i // chunk_sz:04d}.txt"), "w", encoding="ascii") as f:
            f.write(b64)
        chunk_crcs.append(crc32_hex(part))

    manifest = {
        "v": 1,
        "id": pkg_id,
        "name": "Trunojoyo PLN Demo",
        "size": len(blob),
        "chunkSize": chunk_sz,
        "count": len(chunk_crcs),
        "encoding": "base64",
        "format": "ltra1",
        "crc32": crc32_hex(blob),
        "chunkCrc": chunk_crcs,
    }
    mpath = os.path.join(out_dir, f"{pkg_id}.manifest.json")
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(manifest, f, separators=(",", ":"))

    # Also write a compact watch-ready embedded JS demo dataset (flat arrays, ES5, tiny!)
    # Strictly capped to <= 120 street segments + complete route + turns for zero-latency offline preview
    emb_segs = []
    for x1, y1, x2, y2, cls in segs[:120]:
        emb_segs.extend([int(round(x1)), int(round(y1)), int(round(x2)), int(round(y2)), cls])
    emb_route = []
    cum = 0.0
    for i, (x, y) in enumerate(route_pts):
        if i > 0:
            cum += math.hypot(x - route_pts[i - 1][0], y - route_pts[i - 1][1])
        emb_route.extend([int(round(x)), int(round(y)), int(round(cum))])
    emb_turns = []
    for pt_idx, code, dist_m in turns:
        emb_turns.extend([pt_idx, code, dist_m])

    meta = {
        "pkg_id": pkg_id,
        "origin_lat": origin_lat,
        "origin_lon": origin_lon,
        "total_dist_m": total_m,
        "ltra_bytes": len(blob),
        "tile_count": tile_cnt,
        "route_points": len(route_pts),
        "turn_count": len(turns),
        "segment_count": len(segs),
        "corridor_m": corridor_m,
        "max_cls": max_cls,
        "crc32": crc32_hex(blob),
        "attribution": "© OpenStreetMap contributors (ODbL)",
    }
    with open(os.path.join(out_dir, f"{pkg_id}.meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(json.dumps(meta, indent=2))
    return meta, emb_segs, emb_route, emb_turns


def main():
    root = os.path.dirname(os.path.abspath(__file__))
    cache_path = os.path.join(root, "cache", "trunojoyo_osm_1000m.json")
    out_dir = os.path.join(root, "out")
    compile_from_cache(cache_path, out_dir)


if __name__ == "__main__":
    main()

