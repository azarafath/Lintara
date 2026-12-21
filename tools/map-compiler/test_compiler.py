#!/usr/bin/env python3
"""Host-side unit tests for Lintara .ltra v1 projection, simplification, turns, and packing."""
import math
import os
import struct
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ltra_compiler import LocalProj, compute_turns, pack_ltra, rdp_simplify  # noqa: E402


def test_projection_roundtrip():
    p = LocalProj(-6.23988, 106.80057)
    for lat, lon in [(-6.23988, 106.80057), (-6.235, 106.805), (-6.245, 106.795)]:
        x, y = p.to_local(lat, lon)
        rlat, rlon = p.to_geo(x, y)
        assert abs(rlat - lat) < 1e-6 and abs(rlon - lon) < 1e-6, "Projection roundtrip drift!"
    # 0.001 deg lat near equator ~111 m
    _, dy = p.to_local(-6.23888, 106.80057)
    assert 108 < dy < 114, f"Unexpected meters/deg: {dy}"
    print("[PASS] projection roundtrip & scale")


def test_rdp_and_turns():
    pts = [(0, 0), (100, 0), (200, 0), (200, 150), (350, 150)]
    simp = rdp_simplify(pts, 5.0)
    assert len(simp) == 4, f"Expected 4 simplified pts, got {simp}"
    turns = compute_turns(simp)
    assert len(turns) == 3, f"Expected 2 turns + ARRIVE, got {turns}"
    assert turns[0][1] == 1 and turns[1][1] == 2 and turns[2][1] == 6
    print("[PASS] rdp simplification & turn detection")


def test_pack_ltra_header_and_crc():
    route = [(0, 0), (200, 0), (200, 180), (400, 180)]
    turns = compute_turns(route)
    segs = [(-20, 0, 220, 0, 1), (200, -10, 200, 200, 2), (180, 180, 420, 180, 3)]
    blob, total_m, tile_cnt = pack_ltra(-6.23988, 106.80057, route, turns, segs)
    assert total_m == 580 and tile_cnt >= 2
    magic, ver, flags, units, _, lat_e7, lon_e7, dm, tsz, tc, rc, tuc, t_off, r_off, tu_off, s_off, pcrc = struct.unpack(
        "<4sBBBBiiIHHHHIIIII", blob[:48]
    )
    assert magic == b"LTRA" and ver == 1 and units == 0 and dm == 580
    assert (zlib.crc32(blob[48:]) & 0xFFFFFFFF) == pcrc
    print(f"[PASS] .ltra v1 pack/CRC ({len(blob)} B, {tile_cnt} tiles, {total_m} m)")


if __name__ == "__main__":
    test_projection_roundtrip()
    test_rdp_and_turns()
    test_pack_ltra_header_and_crc()
    print("ALL COMPILER TESTS PASS")

