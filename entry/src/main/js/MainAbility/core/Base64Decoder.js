// Lightweight ES5 Base64 decoder for Huawei Lite Wearable.
// Does NOT use atob, btoa, Buffer, TextDecoder, or external libraries.
// Validates strict alphabet, length multiple of 4, and padding.

var B64_LOOKUP = null;

function ensureLookup() {
  if (B64_LOOKUP !== null) {
    return B64_LOOKUP;
  }
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  var tbl = new Array(128);
  var i;
  for (i = 0; i < 128; i += 1) {
    tbl[i] = -1;
  }
  for (i = 0; i < 64; i += 1) {
    tbl[chars.charCodeAt(i)] = i;
  }
  B64_LOOKUP = tbl;
  return tbl;
}

// Returns { ok: true, bytes: Uint8Array, length: number } or { ok: false, error: string }
export function decodeBase64(input) {
  if (typeof input !== 'string') {
    return { ok: false, error: 'B64_TYPE' };
  }
  var len = input.length;
  if (len === 0) {
    return { ok: false, error: 'B64_EMPTY' };
  }
  if ((len & 3) !== 0) {
    return { ok: false, error: 'B64_LEN' };
  }

  var pad = 0;
  if (input.charCodeAt(len - 1) === 61) { pad += 1; }
  if (input.charCodeAt(len - 2) === 61) { pad += 1; }
  if (pad === 2 && len < 4) {
    return { ok: false, error: 'B64_PAD' };
  }

  var outLen = ((len >> 2) * 3) - pad;
  if (outLen <= 0) {
    return { ok: false, error: 'B64_PAD' };
  }

  var tbl = ensureLookup();
  var out = new Uint8Array(new ArrayBuffer(outLen));
  var i = 0;
  var o = 0;
  var c0;
  var c1;
  var c2;
  var c3;
  var v0;
  var v1;
  var v2;
  var v3;

  while (i < len) {
    c0 = input.charCodeAt(i);
    c1 = input.charCodeAt(i + 1);
    c2 = input.charCodeAt(i + 2);
    c3 = input.charCodeAt(i + 3);

    if (c0 > 127 || c1 > 127 || c2 > 127 || c3 > 127) {
      return { ok: false, error: 'B64_CHAR' };
    }
    v0 = tbl[c0];
    v1 = tbl[c1];
    if (v0 < 0 || v1 < 0) {
      return { ok: false, error: 'B64_CHAR' };
    }

    if (c2 === 61) {
      // Only valid in final quartet as ==
      if (i + 4 !== len || c3 !== 61) {
        return { ok: false, error: 'B64_PAD' };
      }
      out[o] = ((v0 << 2) | (v1 >>> 4)) & 0xFF;
      o += 1;
      break;
    }

    v2 = tbl[c2];
    if (v2 < 0) {
      return { ok: false, error: 'B64_CHAR' };
    }

    if (c3 === 61) {
      if (i + 4 !== len) {
        return { ok: false, error: 'B64_PAD' };
      }
      out[o] = ((v0 << 2) | (v1 >>> 4)) & 0xFF;
      out[o + 1] = (((v1 & 15) << 4) | (v2 >>> 2)) & 0xFF;
      o += 2;
      break;
    }

    v3 = tbl[c3];
    if (v3 < 0) {
      return { ok: false, error: 'B64_CHAR' };
    }

    out[o] = ((v0 << 2) | (v1 >>> 4)) & 0xFF;
    out[o + 1] = (((v1 & 15) << 4) | (v2 >>> 2)) & 0xFF;
    out[o + 2] = (((v2 & 3) << 6) | v3) & 0xFF;
    o += 3;
    i += 4;
  }

  if (o !== outLen) {
    return { ok: false, error: 'B64_OUTLEN' };
  }
  return { ok: true, bytes: out, length: outLen };
}
