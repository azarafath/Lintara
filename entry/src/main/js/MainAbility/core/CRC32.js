// ES5 IEEE 802.3 CRC32 compatible with Python zlib.crc32(data) & 0xFFFFFFFF.
// Supports incremental updates across binary chunks without full-file buffering.

var CRC_TABLE = null;
var HEX = '0123456789abcdef';

function ensureTable() {
  if (CRC_TABLE !== null) {
    return CRC_TABLE;
  }
  var table = new Array(256);
  var i;
  var j;
  var c;
  for (i = 0; i < 256; i += 1) {
    c = i;
    for (j = 0; j < 8; j += 1) {
      if ((c & 1) !== 0) {
        c = 0xEDB88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    table[i] = c >>> 0;
  }
  CRC_TABLE = table;
  return table;
}

export function crc32Init() {
  return 0xFFFFFFFF;
}

export function crc32Update(crc, bytes, length) {
  var table = ensureTable();
  var c = crc >>> 0;
  var len = (length !== undefined) ? length : bytes.length;
  var i;
  for (i = 0; i < len; i += 1) {
    c = table[(c ^ (bytes[i] & 0xFF)) & 0xFF] ^ (c >>> 8);
  }
  return c >>> 0;
}

export function crc32Finalize(crc) {
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

export function crc32Hex(crcVal) {
  var u = crcVal >>> 0;
  var out = '';
  var i;
  for (i = 7; i >= 0; i -= 1) {
    out += HEX.charAt((u >>> (i * 4)) & 15);
  }
  return out;
}

export function crc32BytesHex(bytes, length) {
  return crc32Hex(crc32Finalize(crc32Update(crc32Init(), bytes, length)));
}
