import storage from '@system.storage';
import file from '@system.file';

var KV_KEY = 'lintara_probe';
var KV_VALUE = 'LINTARA_STORAGE_TEST_V1';
var FILE_URI_TEXT = 'internal://app/lintara_probe.txt';
var FILE_URI_BIN = 'internal://app/lintara_probe.bin';
var PAYLOAD_SIZES = [1024, 2048, 4096, 8192, 16384, 32768];
var BIN_SAMPLE_COORDS = [0, 0, 0, 80, -60, 80];

function buildAsciiPayload(sizeBytes) {
  var header = 'LINTARA_' + sizeBytes + '_';
  var block = '0123456789ABCDEF';
  var out = header;
  while (out.length + block.length <= sizeBytes) {
    out += block;
  }
  if (out.length < sizeBytes) {
    out += block.slice(0, sizeBytes - out.length);
  }
  return out;
}

function checkPayloadMatch(text, expectedSize) {
  var header = 'LINTARA_' + expectedSize + '_';
  if (typeof text !== 'string') {
    return false;
  }
  if (text.length !== expectedSize) {
    return false;
  }
  if (text.indexOf(header) !== 0) {
    return false;
  }
  var expected = buildAsciiPayload(expectedSize);
  var ok = (text === expected);
  expected = null;
  return ok;
}

export function getBinaryCapabilities() {
  var caps = {
    arrayBuffer: (typeof ArrayBuffer === 'function'),
    uint8Array: (typeof Uint8Array === 'function'),
    int16Array: (typeof Int16Array === 'function'),
    dataView: (typeof DataView === 'function'),
    fileWriteBin: !!(file && typeof file.writeArrayBuffer === 'function'),
    fileReadBin: !!(file && typeof file.readArrayBuffer === 'function')
  };
  return caps;
}

export function createStorageProbe() {
  var state = {
    busy: false,
    destroyed: false,
    modeIndex: 0, // 0=KV, 1=FILE, 2=BIN
    sizeIndex: 0,
    lastReadText: null,
    lastReadLen: 0,
    lastReadBinOk: false,
    hasWrittenThisRun: false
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

  function getCurrentPayloadSize() {
    if (state.modeIndex === 0) {
      return KV_VALUE.length;
    }
    if (state.modeIndex === 2) {
      return BIN_SAMPLE_COORDS.length * 2;
    }
    return PAYLOAD_SIZES[state.sizeIndex];
  }

  function getCurrentSizeLabel() {
    if (state.modeIndex === 0) {
      return KV_VALUE.length + ' B';
    }
    if (state.modeIndex === 2) {
      return (BIN_SAMPLE_COORDS.length * 2) + ' B';
    }
    return Math.round(PAYLOAD_SIZES[state.sizeIndex] / 1024) + ' KB';
  }

  function finish(cb, res) {
    state.busy = false;
    if (!state.destroyed && typeof cb === 'function') {
      cb(res);
    }
  }

  function begin() {
    if (state.busy || state.destroyed) {
      return false;
    }
    state.busy = true;
    return true;
  }

  function doWrite(cb) {
    if (!begin()) {
      return;
    }
    var mode = getModeName();

    if (mode === 'KV') {
      if (!storage || typeof storage.set !== 'function') {
        finish(cb, { ok: false, op: 'WRITE', code: 'NO_API', msg: 'NO_KV_API' });
        return;
      }
      try {
        storage.set({
          key: KV_KEY,
          value: KV_VALUE,
          success: function () {
            state.hasWrittenThisRun = true;
            finish(cb, { ok: true, op: 'WRITE', code: '0', msg: 'OK' });
          },
          fail: function (data, code) {
            finish(cb, { ok: false, op: 'WRITE', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, op: 'WRITE', code: 'EXC', msg: 'FAIL' });
      }
      return;
    }

    if (mode === 'FILE') {
      if (!file || typeof file.writeText !== 'function') {
        finish(cb, { ok: false, op: 'WRITE', code: 'NO_API', msg: 'NO_FILE_API' });
        return;
      }
      var sizeBytes = PAYLOAD_SIZES[state.sizeIndex];
      var payload = buildAsciiPayload(sizeBytes);
      try {
        file.writeText({
          uri: FILE_URI_TEXT,
          text: payload,
          success: function () {
            payload = null;
            state.hasWrittenThisRun = true;
            finish(cb, { ok: true, op: 'WRITE', code: '0', msg: 'OK' });
          },
          fail: function (data, code) {
            payload = null;
            finish(cb, { ok: false, op: 'WRITE', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
          }
        });
      } catch (e) {
        payload = null;
        finish(cb, { ok: false, op: 'WRITE', code: 'EXC', msg: 'FAIL' });
      }
      return;
    }

    // BIN mode (Experiment D)
    var caps = getBinaryCapabilities();
    if (!caps.arrayBuffer || !caps.uint8Array || !caps.int16Array || !caps.fileWriteBin) {
      finish(cb, { ok: false, op: 'WRITE', code: 'NO_BIN', msg: 'UNSUP' });
      return;
    }
    try {
      var ab = new ArrayBuffer(BIN_SAMPLE_COORDS.length * 2);
      var i16 = new Int16Array(ab);
      var i;
      for (i = 0; i < BIN_SAMPLE_COORDS.length; i += 1) {
        i16[i] = BIN_SAMPLE_COORDS[i];
      }
      var bytes = new Uint8Array(ab);
      file.writeArrayBuffer({
        uri: FILE_URI_BIN,
        buffer: bytes,
        success: function () {
          ab = null;
          i16 = null;
          bytes = null;
          state.hasWrittenThisRun = true;
          finish(cb, { ok: true, op: 'WRITE', code: '0', msg: 'OK' });
        },
        fail: function (data, code) {
          ab = null;
          i16 = null;
          bytes = null;
          finish(cb, { ok: false, op: 'WRITE', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
        }
      });
    } catch (e) {
      finish(cb, { ok: false, op: 'WRITE', code: 'EXC', msg: 'FAIL' });
    }
  }

  function doRead(cb) {
    if (!begin()) {
      return;
    }
    var mode = getModeName();
    state.lastReadText = null;
    state.lastReadLen = 0;
    state.lastReadBinOk = false;

    if (mode === 'KV') {
      if (!storage || typeof storage.get !== 'function') {
        finish(cb, { ok: false, op: 'READ', code: 'NO_API', msg: 'NO_KV_API' });
        return;
      }
      try {
        storage.get({
          key: KV_KEY,
          default: '__MISSING__',
          success: function (val) {
            if (val === '__MISSING__' || val === '' || val === undefined || val === null) {
              finish(cb, { ok: false, op: 'READ', code: 'EMPTY', msg: 'MISSING' });
              return;
            }
            state.lastReadText = '' + val;
            state.lastReadLen = state.lastReadText.length;
            finish(cb, {
              ok: true,
              op: 'READ',
              code: '0',
              msg: 'OK',
              persisted: !state.hasWrittenThisRun
            });
          },
          fail: function (data, code) {
            finish(cb, { ok: false, op: 'READ', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, op: 'READ', code: 'EXC', msg: 'FAIL' });
      }
      return;
    }

    if (mode === 'FILE') {
      if (!file || typeof file.readText !== 'function') {
        finish(cb, { ok: false, op: 'READ', code: 'NO_API', msg: 'NO_FILE_API' });
        return;
      }
      try {
        file.readText({
          uri: FILE_URI_TEXT,
          success: function (res) {
            var txt = res && typeof res.text === 'string' ? res.text : '';
            state.lastReadText = txt;
            state.lastReadLen = txt.length;
            finish(cb, {
              ok: true,
              op: 'READ',
              code: '0',
              msg: 'OK ' + txt.length + 'B',
              persisted: !state.hasWrittenThisRun
            });
          },
          fail: function (data, code) {
            finish(cb, { ok: false, op: 'READ', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, op: 'READ', code: 'EXC', msg: 'FAIL' });
      }
      return;
    }

    // BIN mode
    var caps = getBinaryCapabilities();
    if (!caps.fileReadBin || !caps.int16Array || !caps.uint8Array) {
      finish(cb, { ok: false, op: 'READ', code: 'NO_BIN', msg: 'UNSUP' });
      return;
    }
    try {
      file.readArrayBuffer({
        uri: FILE_URI_BIN,
        position: 0,
        length: BIN_SAMPLE_COORDS.length * 2,
        success: function (res) {
          var buf = res && res.buffer ? res.buffer : null;
          if (!buf || buf.length !== BIN_SAMPLE_COORDS.length * 2) {
            finish(cb, { ok: false, op: 'READ', code: 'LEN', msg: 'MISMATCH' });
            return;
          }
          var i16 = new Int16Array(buf.buffer, buf.byteOffset, BIN_SAMPLE_COORDS.length);
          var match = true;
          var i;
          for (i = 0; i < BIN_SAMPLE_COORDS.length; i += 1) {
            if (i16[i] !== BIN_SAMPLE_COORDS[i]) {
              match = false;
              break;
            }
          }
          state.lastReadBinOk = match;
          state.lastReadLen = buf.length;
          finish(cb, {
            ok: true,
            op: 'READ',
            code: '0',
            msg: 'OK ' + buf.length + 'B',
            persisted: !state.hasWrittenThisRun
          });
        },
        fail: function (data, code) {
          finish(cb, { ok: false, op: 'READ', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
        }
      });
    } catch (e) {
      finish(cb, { ok: false, op: 'READ', code: 'EXC', msg: 'FAIL' });
    }
  }

  function doVerify() {
    var mode = getModeName();
    if (mode === 'KV') {
      if (state.lastReadText === null) {
        return { ok: false, msg: 'READ FIRST' };
      }
      var kvOk = (state.lastReadText === KV_VALUE);
      state.lastReadText = null;
      return { ok: kvOk, msg: kvOk ? 'MATCH' : 'MISMATCH' };
    }
    if (mode === 'FILE') {
      if (state.lastReadText === null) {
        return { ok: false, msg: 'READ FIRST' };
      }
      var fOk = checkPayloadMatch(state.lastReadText, PAYLOAD_SIZES[state.sizeIndex]);
      state.lastReadText = null;
      return { ok: fOk, msg: fOk ? 'MATCH' : 'MISMATCH' };
    }
    if (state.lastReadLen === 0) {
      return { ok: false, msg: 'READ FIRST' };
    }
    return { ok: state.lastReadBinOk, msg: state.lastReadBinOk ? 'MATCH' : 'MISMATCH' };
  }

  function doDelete(cb) {
    if (!begin()) {
      return;
    }
    var mode = getModeName();
    state.lastReadText = null;
    state.lastReadLen = 0;
    state.lastReadBinOk = false;

    if (mode === 'KV') {
      if (!storage || typeof storage.delete !== 'function') {
        finish(cb, { ok: false, op: 'DEL', code: 'NO_API', msg: 'NO_KV_API' });
        return;
      }
      try {
        storage.delete({
          key: KV_KEY,
          success: function () {
            state.hasWrittenThisRun = false;
            finish(cb, { ok: true, op: 'DEL', code: '0', msg: 'DELETED' });
          },
          fail: function (data, code) {
            finish(cb, { ok: false, op: 'DEL', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
          }
        });
      } catch (e) {
        finish(cb, { ok: false, op: 'DEL', code: 'EXC', msg: 'FAIL' });
      }
      return;
    }

    if (!file || typeof file.delete !== 'function') {
      finish(cb, { ok: false, op: 'DEL', code: 'NO_API', msg: 'NO_FILE_API' });
      return;
    }
    try {
      file.delete({
        uri: mode === 'BIN' ? FILE_URI_BIN : FILE_URI_TEXT,
        success: function () {
          state.hasWrittenThisRun = false;
          finish(cb, { ok: true, op: 'DEL', code: '0', msg: 'DELETED' });
        },
        fail: function (data, code) {
          finish(cb, { ok: false, op: 'DEL', code: '' + (code !== undefined ? code : 'ERR'), msg: 'FAIL' });
        }
      });
    } catch (e) {
      finish(cb, { ok: false, op: 'DEL', code: 'EXC', msg: 'FAIL' });
    }
  }

  return {
    getModeName: getModeName,
    getCurrentPayloadSize: getCurrentPayloadSize,
    getCurrentSizeLabel: getCurrentSizeLabel,
    nextMode: function () {
      if (state.busy) {
        return;
      }
      state.lastReadText = null;
      state.lastReadLen = 0;
      state.lastReadBinOk = false;
      state.hasWrittenThisRun = false;
      state.modeIndex = (state.modeIndex + 1) % 3;
    },
    nextSize: function () {
      if (state.busy) {
        return;
      }
      state.lastReadText = null;
      state.lastReadLen = 0;
      state.hasWrittenThisRun = false;
      state.sizeIndex = (state.sizeIndex + 1) % PAYLOAD_SIZES.length;
    },
    write: doWrite,
    read: doRead,
    verify: doVerify,
    remove: doDelete,
    destroy: function () {
      state.destroyed = true;
      state.lastReadText = null;
    }
  };
}

