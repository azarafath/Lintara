// Compact ES5 decoder for Lintara .ltra v1 binary packages.
// Matches docs/LTRA_FORMAT.md and tools/map-compiler/ltra_compiler.py exactly.
import { crc32Finalize, crc32Init, crc32Update } from './CRC32.js';

function u16(b, o) {
  return (b[o] | (b[o + 1] << 8)) >>> 0;
}

function i16(b, o) {
  var v = u16(b, o);
  return (v & 0x8000) ? (v - 0x10000) : v;
}

function u32(b, o) {
  return ((b[o]) | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}

function i32(b, o) {
  var v = u32(b, o);
  return (v & 0x80000000) ? (v - 0x100000000) : v;
}

export function decodeLtra(bytes) {
  if (!bytes || bytes.length < 48 || bytes.length > 65536) {
    return { ok: false, error: 'BAD_LEN' };
  }
  // Magic "LTRA" (0x4C 0x54 0x52 0x41)
  if (bytes[0] !== 76 || bytes[1] !== 84 || bytes[2] !== 82 || bytes[3] !== 65) {
    return { ok: false, error: 'BAD_MAGIC' };
  }
  var ver = bytes[4];
  if (ver !== 1) {
    return { ok: false, error: 'BAD_VER' };
  }
  var flags = bytes[5];
  var units = bytes[6];
  var oLat = i32(bytes, 8) / 10000000;
  var oLon = i32(bytes, 12) / 10000000;
  var totalDistM = u32(bytes, 16);
  var tileSizeM = u16(bytes, 20);
  var tileCount = u16(bytes, 22);
  var routeCount = u16(bytes, 24);
  var turnCount = u16(bytes, 26);
  var tileOff = u32(bytes, 28);
  var routeOff = u32(bytes, 32);
  var turnOff = u32(bytes, 36);
  var segOff = u32(bytes, 40);
  var payloadCrc = u32(bytes, 44);

  // Bounds validation
  if (tileOff < 48 || routeOff < tileOff || turnOff < routeOff || segOff < turnOff || segOff > bytes.length) {
    return { ok: false, error: 'BAD_OFF' };
  }
  if (tileOff + tileCount * 12 > routeOff || routeOff + routeCount * 8 > turnOff || turnOff + turnCount * 6 > segOff) {
    return { ok: false, error: 'BAD_RANGE' };
  }

  // Verify payload CRC32
  var crc = crc32Init();
  var payload = new Uint8Array(bytes.buffer, bytes.byteOffset + 48, bytes.length - 48);
  crc = crc32Update(crc, payload, payload.length);
  if (crc32Finalize(crc) !== payloadCrc) {
    return { ok: false, error: 'CRC_FAIL' };
  }

  // Decode route points into flat array [x, y, cumDistM, ...]
  var route = [];
  var i, p;
  for (i = 0; i < routeCount; i++) {
    p = routeOff + i * 8;
    route.push(i16(bytes, p), i16(bytes, p + 2), u32(bytes, p + 4));
  }

  // Decode turns into flat array [pointIdx, turnCode, distM, ...]
  var turns = [];
  for (i = 0; i < turnCount; i++) {
    p = turnOff + i * 6;
    turns.push(u16(bytes, p), bytes[p + 2], u16(bytes, p + 4));
  }

  // Decode bounded street segments (up to 120 unique segments)
  var segs = [];
  var segTotal = Math.floor((bytes.length - segOff) / 10);
  var cap = Math.min(segTotal, 120);
  for (i = 0; i < cap; i++) {
    p = segOff + i * 10;
    segs.push(i16(bytes, p), i16(bytes, p + 2), i16(bytes, p + 4), i16(bytes, p + 6), bytes[p + 8]);
  }

  return {
    ok: true,
    version: ver,
    flags: flags,
    units: units,
    oLat: oLat,
    oLon: oLon,
    distM: totalDistM,
    tileSizeM: tileSizeM,
    tileCount: tileCount,
    route: route,
    turns: turns,
    segs: segs
  };
}

