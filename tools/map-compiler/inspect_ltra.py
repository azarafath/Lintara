#!/usr/bin/env python3
"""Inspect and validate a Lintara .ltra v1 binary package."""
import os
import struct
import sys
import zlib


def inspect(path: str):
    blob = open(path, "rb").read()
    if len(blob) < 48:
        raise ValueError(f"File too small: {len(blob)} B")
    magic, ver, flags, units, _res, lat_e7, lon_e7, total_m, tile_sz, tile_cnt, route_cnt, turn_cnt, t_off, r_off, tu_off, s_off, pcrc = struct.unpack(
        "<4sBBBBiiIHHHHIIIII", blob[:48]
    )
    assert magic == b"LTRA", f"Bad magic: {magic}"
    assert ver == 1, f"Bad version: {ver}"
    actual_crc = zlib.crc32(blob[48:]) & 0xFFFFFFFF
    assert actual_crc == pcrc, f"CRC mismatch: {actual_crc:08x} != {pcrc:08x}"
    print(f"File: {os.path.basename(path)} ({len(blob)} bytes)")
    print(f"  Magic/Ver: {magic.decode()} v{ver} | Flags: {flags} | Units: {'metric' if units == 0 else units}")
    print(f"  Origin: ({lat_e7/1e7:.6f}, {lon_e7/1e7:.6f})")
    print(f"  Route: {route_cnt} pts, {total_m} m | Turns: {turn_cnt} | Tiles: {tile_cnt} ({tile_sz} m)")
    print(f"  Offsets: tiles={t_off}, route={r_off}, turns={tu_off}, segs={s_off}")
    print(f"  Payload CRC32: {actual_crc:08x} (MATCH)")
    print(f"  Total Segments: {(len(blob) - s_off) // 10}")
    return True


if __name__ == "__main__":
    p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "trunojoyo-demo.ltra")
    inspect(p)

