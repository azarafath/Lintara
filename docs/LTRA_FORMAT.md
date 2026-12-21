# Lintara Binary Package Format (`.ltra` v1)

All multi-byte integers are **little-endian**. Coordinates are projected to local metric coordinates (`meters`) relative to the package geographic origin (`originLatE7`, `originLonE7`) using an equirectangular projection suitable for short urban routes near the equator.

## Header (48 bytes)
| Offset | Size | Type | Field | Description |
|---|---|---|---|---|
| `0` | `4` | `ASCII` | `magic` | `"LTRA"` (`0x4C 0x54 0x52 0x41`) |
| `4` | `1` | `u8` | `version` | `1` |
| `5` | `1` | `u8` | `flags` | bit0: hasStreetTiles, bit1: hasTurns |
| `6` | `1` | `u8` | `units` | `0` = metric |
| `7` | `1` | `u8` | `reserved` | `0` |
| `8` | `4` | `i32` | `originLatE7` | Origin latitude × `10^7` |
| `12` | `4` | `i32` | `originLonE7` | Origin longitude × `10^7` |
| `16` | `4` | `u32` | `totalDistM` | Total route distance in meters |
| `20` | `2` | `u16` | `tileSizeM` | Spatial tile width/height (default `250` m) |
| `22` | `2` | `u16` | `tileCount` | Number of spatial tiles |
| `24` | `2` | `u16` | `routeCount` | Number of route polyline points |
| `26` | `2` | `u16` | `turnCount` | Number of turn instructions |
| `28` | `4` | `u32` | `tileTableOff` | Byte offset of tile index table |
| `32` | `4` | `u32` | `routeOff` | Byte offset of route points section |
| `36` | `4` | `u32` | `turnOff` | Byte offset of turn instructions section |
| `40` | `4` | `u32` | `segDataOff` | Byte offset of packed road segment data |
| `44` | `4` | `u32` | `payloadCrc32` | IEEE 802.3 CRC32 of bytes `[48..EOF]` |

## Sections
1. **Tile Index Table (`12` bytes × `tileCount`)**:
   - `tx` (`i16`), `ty` (`i16`), `segOffset` (`u32`, byte offset relative to `segDataOff`), `segCount` (`u16`), `reserved` (`u16`).
2. **Route Points (`8` bytes × `routeCount`)**:
   - `x` (`i16`, meters east), `y` (`i16`, meters north), `cumDistM` (`u32`, cumulative meters from start).
3. **Turn Instructions (`6` bytes × `turnCount`)**:
   - `pointIdx` (`u16`), `turnCode` (`u8`: `0=STRAIGHT, 1=LEFT, 2=RIGHT, 3=SLIGHT_L, 4=SLIGHT_R, 5=UTURN, 6=ARRIVE`), `reserved` (`u8`), `distM` (`u16`, meters to turn from previous turn / start).
4. **Road Segment Data (`10` bytes × total segments)**:
   - `x1` (`i16`), `y1` (`i16`), `x2` (`i16`), `y2` (`i16`), `cls` (`u8`: `1=major, 2=minor, 3=footway`), `reserved` (`u8`).

## Size Budget
- **Preferred**: `<= 32 KiB` (`32,768` B)
- **Maximum supported**: `<= 64 KiB` (`65,536` B)

