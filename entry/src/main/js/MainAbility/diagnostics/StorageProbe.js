import storage from '@system.storage';
import file from '@system.file';

var KV_KEY = 'lintara_probe';
var KV_VALUE = 'LINTARA_STORAGE_TEST_V1';
var FILE_URI_TEXT = 'internal://app/lintara_probe.txt';
var FILE_URI_BIN = 'internal://app/lintara_probe.bin';

var TEXT_SIZES = [1024, 2048, 4096, 4097, 8192, 16384, 32768, 65536];
var BIN_SIZES = [256, 1024, 2048, 4096, 8192, 16384, 32768];
var CHUNK_SIZES = [4096, 2048, 1024];
var HEX = '0123456789ABCDEF';
var MAX_CHUNKS_GUARD = 128;

function toHex6(n) {
  var s = '';
  var i;
  for (i = 5; i >= 0; i -= 1) {
    s += HEX.charAt((n >> (i * 4)) & 15);
  }
  return s;
}

// Position-specific deterministic ASCII byte at exact file offset `pos`.
// Every 16-byte record: "XXXXXX:YYYYYYYY\n" (unique per offset so repeated reads always fail!)
function expectedAsciiChar(pos) {
  var rec = pos >> 4;
  var col = pos & 15;
  if (col < 6) {
    return HEX.charAt((rec >> ((5 - col) * 4)) & 15);
  }
  if (col === 6) {
    return ':';
  }
  if (col === 15) {
    return '\n';
  }
  var tag = (rec * 2654435761) & 0x7fffffff;
  return HEX.charAt((tag >> (((col - 7) * 4) % 28)) & 15);
}

function buildTextChunk(offset, len) {
  var out = '';
  var i;
  for (i = 0; i < len; i += 1) {
    out += expectedAsciiChar(offset + i);
  }
  return out;
}

function verifyTextChunk(text, offset, expectedLen) {
  if (typeof text !== 'string') {
    return { ok: false, reason: 'BAD_TYPE', len: 0 };
  }
  if (text.length !== expectedLen) {
    return { ok: false, reason: 'LEN_' + text.length + '!=' + expectedLen, len: text.length };
  }
  var i;
  for (i = 0; i < expectedLen; i += 1) {
    if (text.charAt(i) !== expectedAsciiChar(offset + i)) {
      return { ok: false, reason: 'OFF_' + (offset + i), len: text.length };
    }
  }
  return { ok: true, reason: 'OK', len: text.length };
}

// Deterministic signed Int16 value for word index (includes negative coords & distinct values)
function expectedInt16(wordIdx) {
  var mag = ((wordIdx * 17) + 123) % 30000;
  return (wordIdx & 1) === 0 ? mag : -mag;
}

function formatSizeLabel(bytes) {
  if (bytes >= 1024 && (bytes % 1024) === 0) {
    return Math.round(bytes / 1024) + ' KB';
  }
  return bytes + ' B';
}

export function getBinaryCapabilities() {
  return {
    arrayBuffer: (typeof ArrayBuffer === 'function'),
    uint8Array: (typeof Uint8Array === 'function'),
    int16Array: (typeof Int16Array === 'function'),
    dataView: (typeof DataView === 'function'),
    fileWriteBin: !!(file && typeof file.writeArrayBuffer === 'function'),
    fileReadBin: !!(file && typeof file.readArrayBuffer === 'function'),
    fileGet: !!(file && typeof file.get === 'function')
  };
}

export function createStorageProbe() {
  var state = {
    busy: false,
    destroyed: false,
    cancelled: false,
    modeIndex: 0, // 0=KV, 1=FILE, 2=BIN
    textSizeIndex: 0,
    binSizeIndex: 0,
    chunkSizeIndex: 0,
    hasWrittenThisRun: false,
    lastActualSize: -1,
    lastReadTotal: 0,
    lastChunkDone: 0,
    lastChunkTotal: 0,
    lastMatchOk: false,
    lastReadComplete: false,
    lastKvText: null
  };

  function getModeName() {
    if (state.modeIndex === 1) {
      return 'FILE';
    }
    if (state.modeIndex === 2) {
      return 'BIN';
    }
    return 'KV';
  }

  function getTargetSize() {
    if (state.modeIndex === 0) {
      return KV_VALUE.length;
    }
    if (state.modeIndex === 1) {
      return TEXT_SIZES[state.textSizeIndex];
    }
    return BIN_SIZES[state.binSizeIndex];
  }

  function getChunkSize() {
    return CHUNK_SIZES[state.chunkSizeIndex];
  }

  function getTargetLabel() {
    return formatSizeLabel(getTargetSize());
  }

  function getChunkLabel() {
    return formatSizeLabel(getChunkSize());
  }

  function begin() {
    if (state.busy || state.destroyed) {
      return false;
    }
    state.busy = true;
    state.cancelled = false;
    return true;
  }

  function finish(cb, res) {
    state.busy = false;
    if (!state.destroyed && typeof cb === 'function') {
      cb(res);
    }
  }

  function emitProgress(onProgress, text) {
    if (!state.destroyed && typeof onProgress === 'function') {
      onProgress(text);
    }
  }

  function inspectFileSize(uri, cb) {
    if (!file || typeof file.get !== 'function') {
      cb(-1, 'NO_GET');
      return;
    }
    try {
      file.get({
        uri: uri,
        success: function (info) {
          var len = (info && typeof info.length === 'number') ? info.length : -1;
          cb(len, '0');
        },
        fail: function (data, code) {
          cb(-1, '' + (code !== undefined ? code : 'ERR'));
        }
      });
    } catch (e) {
      cb(-1, 'EXC');
    }
  }

  function doWrite(cb, onProgress) {
    if (!begin()) {
      return;
    }
    var mode = getModeName();
    state.lastActualSize = -1;
    state.lastReadTotal = 0;
    state.lastChunkDone = 0;
    state.lastChunkTotal = 0;
    state.lastMatchOk = false;
    state.lastReadComplete = false;

    if (mode === 'KV') {
      if (!storage || typeof storage.set !== 'function') {
        finish(cb, { ok: false, code: 'NO_API', writeMsg: 'UNSUPPORTED', actual: '-' });
        return;
      }
      try {
        storage.set({
          key: KV_KEY,
          value: KV_VALUE,
          success: function () {
            state.hasWrittenThisRun = true;
            state.lastActualSize = KV_VALUE.length;
            finish(cb, { ok: true, code: '-', writeMsg: 'WRITE OK', actual: KV_VALUE.length + ' B' });
          },
          fail: function (data, code) {
            finish(cb, { ok: false, code: '' + (code !== undefined ? code : 'ERR'), writeMsg: 'FAIL', actual: '-' });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, code: 'EXC', writeMsg: 'FAIL', actual: '-' });
      }
      return;
    }

    if (mode === 'FILE') {
      if (!file || typeof file.writeText !== 'function') {
        finish(cb, { ok: false, code: 'NO_API', writeMsg: 'UNSUPPORTED', actual: '-' });
        return;
      }
      var target = getTargetSize();
      var step = getChunkSize();
      var totalChunks = Math.ceil(target / step);
      var written = 0;
      var chunkIdx = 0;

      function writeNextTextChunk() {
        if (state.destroyed || state.cancelled) {
          finish(cb, { ok: false, code: 'CANCEL', writeMsg: 'CANCELLED', actual: '-' });
          return;
        }
        if (written >= target) {
          inspectFileSize(FILE_URI_TEXT, function (actualLen, gCode) {
            state.lastActualSize = actualLen;
            state.hasWrittenThisRun = true;
            var sizeMsg = (actualLen === target) ? 'SIZE MATCH' : (actualLen >= 0 ? 'SIZE ' + actualLen : 'WRITE OK');
            finish(cb, {
              ok: (actualLen < 0 || actualLen === target),
              code: actualLen >= 0 ? (actualLen === target ? '-' : 'SIZE') : gCode,
              writeMsg: sizeMsg,
              actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
              chunkText: chunkIdx + '/' + totalChunks
            });
          });
          return;
        }
        if (chunkIdx >= MAX_CHUNKS_GUARD) {
          finish(cb, { ok: false, code: 'LOOP', writeMsg: 'ABORTED', actual: '-' });
          return;
        }
        var len = Math.min(step, target - written);
        var chunkStr = buildTextChunk(written, len);
        var isAppend = (written > 0);
        emitProgress(onProgress, chunkIdx + '/' + totalChunks);
        try {
          file.writeText({
            uri: FILE_URI_TEXT,
            text: chunkStr,
            append: isAppend,
            success: function () {
              chunkStr = null;
              written += len;
              chunkIdx += 1;
              writeNextTextChunk();
            },
            fail: function (data, code) {
              chunkStr = null;
              finish(cb, {
                ok: false,
                code: '' + (code !== undefined ? code : 'ERR'),
                writeMsg: 'FAIL',
                actual: '-',
                chunkText: chunkIdx + '/' + totalChunks
              });
            }
          });
        } catch (e) {
          chunkStr = null;
          finish(cb, { ok: false, code: 'EXC', writeMsg: 'FAIL', actual: '-' });
        }
      }
      writeNextTextChunk();
      return;
    }

    // BIN mode (Experiment D + expanded binary sizes)
    var caps = getBinaryCapabilities();
    if (!caps.arrayBuffer || !caps.uint8Array || !caps.int16Array || !caps.fileWriteBin) {
      finish(cb, { ok: false, code: 'NO_BIN', writeMsg: 'UNSUPPORTED', actual: '-' });
      return;
    }
    var bTarget = getTargetSize();
    var bStep = getChunkSize();
    var bTotalChunks = Math.ceil(bTarget / bStep);
    var bWritten = 0;
    var bChunkIdx = 0;

    function writeNextBinChunk() {
      if (state.destroyed || state.cancelled) {
        finish(cb, { ok: false, code: 'CANCEL', writeMsg: 'CANCELLED', actual: '-' });
        return;
      }
      if (bWritten >= bTarget) {
        inspectFileSize(FILE_URI_BIN, function (actualLen, gCode) {
          state.lastActualSize = actualLen;
          state.hasWrittenThisRun = true;
          var sizeMsg = (actualLen === bTarget) ? 'SIZE MATCH' : (actualLen >= 0 ? 'SIZE ' + actualLen : 'WRITE OK');
          finish(cb, {
            ok: (actualLen < 0 || actualLen === bTarget),
            code: actualLen >= 0 ? (actualLen === bTarget ? '-' : 'SIZE') : gCode,
            writeMsg: sizeMsg,
            actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
            chunkText: bChunkIdx + '/' + bTotalChunks
          });
        });
        return;
      }
      var len = Math.min(bStep, bTarget - bWritten);
      var words = Math.floor(len / 2);
      var startWord = Math.floor(bWritten / 2);
      try {
        var ab = new ArrayBuffer(len);
        var i16 = new Int16Array(ab);
        var i;
        for (i = 0; i < words; i += 1) {
          i16[i] = expectedInt16(startWord + i);
        }
        var bytes = new Uint8Array(ab);
        emitProgress(onProgress, bChunkIdx + '/' + bTotalChunks);
        file.writeArrayBuffer({
          uri: FILE_URI_BIN,
          buffer: bytes,
          position: bWritten,
          append: (bWritten > 0),
          success: function () {
            ab = null;
            i16 = null;
            bytes = null;
            bWritten += len;
            bChunkIdx += 1;
            writeNextBinChunk();
          },
          fail: function (data, code) {
            ab = null;
            i16 = null;
            bytes = null;
            finish(cb, {
              ok: false,
              code: '' + (code !== undefined ? code : 'ERR'),
              writeMsg: 'FAIL',
              actual: '-',
              chunkText: bChunkIdx + '/' + bTotalChunks
            });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, code: 'EXC', writeMsg: 'FAIL', actual: '-' });
      }
    }
    writeNextBinChunk();
  }

  // Sequential chunked read + per-chunk offset verification (never loads full file into RAM!)
  function doReadAndVerify(cb, onProgress) {
    if (!begin()) {
      return;
    }
    var mode = getModeName();
    state.lastReadTotal = 0;
    state.lastChunkDone = 0;
    state.lastChunkTotal = 0;
    state.lastMatchOk = false;
    state.lastReadComplete = false;
    state.lastKvText = null;

    if (mode === 'KV') {
      if (!storage || typeof storage.get !== 'function') {
        finish(cb, { ok: false, code: 'NO_API', readMsg: 'UNSUPPORTED', matchMsg: '-', actual: '-', chunkText: '-' });
        return;
      }
      try {
        storage.get({
          key: KV_KEY,
          default: '__MISSING__',
          success: function (val) {
            if (val === '__MISSING__' || val === '' || val === undefined || val === null) {
              finish(cb, { ok: false, code: 'EMPTY', readMsg: 'MISSING', matchMsg: '-', actual: '0 B', chunkText: '-' });
              return;
            }
            var str = '' + val;
            var ok = (str === KV_VALUE);
            state.lastReadTotal = str.length;
            state.lastActualSize = str.length;
            state.lastReadComplete = true;
            state.lastMatchOk = ok;
            finish(cb, {
              ok: ok,
              code: ok ? '-' : 'MISMATCH',
              readMsg: 'FULL ' + str.length + 'B',
              matchMsg: ok ? 'PASS' : 'MISMATCH',
              actual: str.length + ' B',
              chunkText: '1/1',
              persisted: !state.hasWrittenThisRun
            });
          },
          fail: function (data, code) {
            finish(cb, { ok: false, code: '' + (code !== undefined ? code : 'ERR'), readMsg: 'FAIL', matchMsg: '-', actual: '-', chunkText: '-' });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, code: 'EXC', readMsg: 'FAIL', matchMsg: '-', actual: '-', chunkText: '-' });
      }
      return;
    }

    var uri = (mode === 'BIN') ? FILE_URI_BIN : FILE_URI_TEXT;
    var target = getTargetSize();
    var step = getChunkSize();

    // Verify actual file size on disk first using file.get
    inspectFileSize(uri, function (actualLen, gCode) {
      state.lastActualSize = actualLen;
      var readLimit = (actualLen >= 0) ? actualLen : target;
      if (actualLen === 0) {
        finish(cb, { ok: false, code: 'EMPTY', readMsg: 'EMPTY 0B', matchMsg: 'MISMATCH', actual: '0 B', chunkText: '0/0' });
        return;
      }
      var totalChunks = Math.ceil(readLimit / step);
      var offset = 0;
      var prevOffset = -1;
      var chunkIdx = 0;
      var allMatch = true;
      var failCode = '-';

      function readNextChunk() {
        if (state.destroyed || state.cancelled) {
          finish(cb, { ok: false, code: 'CANCEL', readMsg: 'CANCELLED', matchMsg: '-', actual: actualLen >= 0 ? actualLen + ' B' : 'N/A', chunkText: chunkIdx + '/' + totalChunks });
          return;
        }
        if (offset === prevOffset) {
          finish(cb, { ok: false, code: 'REP_OFF', readMsg: 'PARTIAL ' + offset + 'B', matchMsg: 'MISMATCH', actual: actualLen >= 0 ? actualLen + ' B' : 'N/A', chunkText: chunkIdx + '/' + totalChunks });
          return;
        }
        if (offset >= readLimit) {
          var fullMatch = (offset === target) && (actualLen < 0 || actualLen === target) && allMatch;
          state.lastReadTotal = offset;
          state.lastChunkDone = chunkIdx;
          state.lastChunkTotal = totalChunks;
          state.lastReadComplete = (offset === target);
          state.lastMatchOk = fullMatch;
          finish(cb, {
            ok: fullMatch,
            code: fullMatch ? '-' : (failCode !== '-' ? failCode : 'SIZE'),
            readMsg: (offset === target ? 'FULL ' : 'PARTIAL ') + offset + 'B',
            matchMsg: fullMatch ? 'PASS' : 'MISMATCH',
            actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
            chunkText: chunkIdx + '/' + totalChunks,
            persisted: !state.hasWrittenThisRun
          });
          return;
        }
        if (chunkIdx >= MAX_CHUNKS_GUARD) {
          finish(cb, { ok: false, code: 'LOOP', readMsg: 'PARTIAL ' + offset + 'B', matchMsg: 'MISMATCH', actual: actualLen >= 0 ? actualLen + ' B' : 'N/A', chunkText: chunkIdx + '/' + totalChunks });
          return;
        }

        prevOffset = offset;
        var reqLen = Math.min(step, readLimit - offset);
        emitProgress(onProgress, (chunkIdx + 1) + '/' + totalChunks);

        if (mode === 'FILE') {
          if (!file || typeof file.readText !== 'function') {
            finish(cb, { ok: false, code: 'NO_API', readMsg: 'UNSUPPORTED', matchMsg: '-', actual: actualLen >= 0 ? actualLen + ' B' : 'N/A', chunkText: '-' });
            return;
          }
          try {
            file.readText({
              uri: uri,
              position: offset,
              length: reqLen,
              success: function (res) {
                var txt = (res && typeof res.text === 'string') ? res.text : '';
                if (txt.length === 0) {
                  finish(cb, {
                    ok: false,
                    code: 'EOF',
                    readMsg: 'PARTIAL ' + offset + 'B',
                    matchMsg: 'MISMATCH',
                    actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
                    chunkText: chunkIdx + '/' + totalChunks
                  });
                  return;
                }
                var v = verifyTextChunk(txt, offset, txt.length);
                var retLen = txt.length;
                txt = null;
                if (!v.ok) {
                  allMatch = false;
                  failCode = v.reason;
                  finish(cb, {
                    ok: false,
                    code: failCode,
                    readMsg: 'PARTIAL ' + (offset + retLen) + 'B',
                    matchMsg: 'MISMATCH',
                    actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
                    chunkText: (chunkIdx + 1) + '/' + totalChunks
                  });
                  return;
                }
                offset += retLen;
                chunkIdx += 1;
                readNextChunk();
              },
              fail: function (data, code) {
                finish(cb, {
                  ok: false,
                  code: '' + (code !== undefined ? code : 'ERR'),
                  readMsg: offset > 0 ? 'PARTIAL ' + offset + 'B' : 'FAIL',
                  matchMsg: '-',
                  actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
                  chunkText: chunkIdx + '/' + totalChunks
                });
              }
            });
          } catch (e) {
            finish(cb, { ok: false, code: 'EXC', readMsg: 'FAIL', matchMsg: '-', actual: actualLen >= 0 ? actualLen + ' B' : 'N/A', chunkText: chunkIdx + '/' + totalChunks });
          }
          return;
        }

        // BIN chunked read
        var caps = getBinaryCapabilities();
        if (!caps.fileReadBin || !caps.int16Array || !caps.uint8Array) {
          finish(cb, { ok: false, code: 'NO_BIN', readMsg: 'UNSUPPORTED', matchMsg: '-', actual: actualLen >= 0 ? actualLen + ' B' : 'N/A', chunkText: '-' });
          return;
        }
        try {
          file.readArrayBuffer({
            uri: uri,
            position: offset,
            length: reqLen,
            success: function (res) {
              var buf = (res && res.buffer) ? res.buffer : null;
              if (!buf || buf.length === 0) {
                finish(cb, {
                  ok: false,
                  code: 'EOF',
                  readMsg: 'PARTIAL ' + offset + 'B',
                  matchMsg: 'MISMATCH',
                  actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
                  chunkText: chunkIdx + '/' + totalChunks
                });
                return;
              }
              var retLen = buf.length;
              var words = Math.floor(retLen / 2);
              var startWord = Math.floor(offset / 2);
              var i16 = new Int16Array(buf.buffer, buf.byteOffset, words);
              var i;
              for (i = 0; i < words; i += 1) {
                if (i16[i] !== expectedInt16(startWord + i)) {
                  allMatch = false;
                  failCode = 'BIN_' + (startWord + i);
                  buf = null;
                  i16 = null;
                  finish(cb, {
                    ok: false,
                    code: failCode,
                    readMsg: 'PARTIAL ' + (offset + retLen) + 'B',
                    matchMsg: 'MISMATCH',
                    actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
                    chunkText: (chunkIdx + 1) + '/' + totalChunks
                  });
                  return;
                }
              }
              buf = null;
              i16 = null;
              offset += retLen;
              chunkIdx += 1;
              readNextChunk();
            },
            fail: function (data, code) {
              finish(cb, {
                ok: false,
                code: '' + (code !== undefined ? code : 'ERR'),
                readMsg: offset > 0 ? 'PARTIAL ' + offset + 'B' : 'FAIL',
                matchMsg: '-',
                actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
                chunkText: chunkIdx + '/' + totalChunks
              });
            }
          });
        } catch (e) {
          finish(cb, { ok: false, code: 'EXC', readMsg: 'FAIL', matchMsg: '-', actual: actualLen >= 0 ? actualLen + ' B' : 'N/A', chunkText: chunkIdx + '/' + totalChunks });
        }
      }

      if (actualLen === -1 && gCode !== '0' && gCode !== 'NO_GET') {
        finish(cb, { ok: false, code: gCode, readMsg: 'NOT FOUND', matchMsg: '-', actual: '-', chunkText: '0/0' });
        return;
      }
      readNextChunk();
    });
  }

  function doDelete(cb) {
    if (!begin()) {
      return;
    }
    var mode = getModeName();
    state.lastActualSize = -1;
    state.lastReadTotal = 0;
    state.lastChunkDone = 0;
    state.lastChunkTotal = 0;
    state.lastMatchOk = false;
    state.lastReadComplete = false;

    if (mode === 'KV') {
      if (!storage || typeof storage.delete !== 'function') {
        finish(cb, { ok: false, code: 'NO_API', writeMsg: 'UNSUPPORTED' });
        return;
      }
      try {
        storage.delete({
          key: KV_KEY,
          success: function () {
            state.hasWrittenThisRun = false;
            finish(cb, { ok: true, code: '-', writeMsg: 'DELETED' });
          },
          fail: function (data, code) {
            finish(cb, { ok: false, code: '' + (code !== undefined ? code : 'ERR'), writeMsg: 'FAIL' });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, code: 'EXC', writeMsg: 'FAIL' });
      }
      return;
    }

    if (!file || typeof file.delete !== 'function') {
      finish(cb, { ok: false, code: 'NO_API', writeMsg: 'UNSUPPORTED' });
      return;
    }
    try {
      file.delete({
        uri: mode === 'BIN' ? FILE_URI_BIN : FILE_URI_TEXT,
        success: function () {
          state.hasWrittenThisRun = false;
          finish(cb, { ok: true, code: '-', writeMsg: 'DELETED' });
        },
        fail: function (data, code) {
          finish(cb, { ok: false, code: '' + (code !== undefined ? code : 'ERR'), writeMsg: 'FAIL' });
        }
      });
    } catch (e) {
      finish(cb, { ok: false, code: 'EXC', writeMsg: 'FAIL' });
    }
  }

  return {
    getModeName: getModeName,
    getTargetLabel: getTargetLabel,
    getChunkLabel: getChunkLabel,
    nextMode: function () {
      if (state.busy) {
        return;
      }
      state.hasWrittenThisRun = false;
      state.modeIndex = (state.modeIndex + 1) % 3;
    },
    nextSize: function () {
      if (state.busy) {
        return;
      }
      state.hasWrittenThisRun = false;
      if (state.modeIndex === 1) {
        state.textSizeIndex = (state.textSizeIndex + 1) % TEXT_SIZES.length;
      } else if (state.modeIndex === 2) {
        state.binSizeIndex = (state.binSizeIndex + 1) % BIN_SIZES.length;
      }
    },
    nextChunkSize: function () {
      if (state.busy) {
        return;
      }
      state.chunkSizeIndex = (state.chunkSizeIndex + 1) % CHUNK_SIZES.length;
    },
    write: doWrite,
    readAndVerify: doReadAndVerify,
    remove: doDelete,
    cancel: function () {
      state.cancelled = true;
    },
    destroy: function () {
      state.cancelled = true;
      state.destroyed = true;
    }
  };
}
