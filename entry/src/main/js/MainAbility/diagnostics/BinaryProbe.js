import file from '@system.file';

var FILE_URI_BIN = 'internal://app/lintara_bin_test.bin';
var FILE_URI_NEG = 'internal://app/lintara_bin_neg.bin';
var FULL_BIN_SIZE = 32768;
var CHUNK_SIZE = 4096;
var SCHEDULE_DELAY_MS = 50;
var WATCHDOG_MS = 5000;

// Includes unaligned byte offset 257 to validate byte-level decoding without unsafe Int16 views
var RAND_OFFSETS = [0, 256, 257, 4096, 8192, 12288, 16384, 24576, 28672, 32512];
var RAND_LENGTHS = [256, 512, 1024, 2048, 4096];
var NEG_CASES = ['CORRUPT_BYTE', 'TRUNCATED', 'WRONG_EXP', 'WRONG_OFF', 'REP_CHUNK'];

// Deterministic signed Int16 value for word index (negative + positive values)
function expectedInt16(wordIdx) {
  var mag = ((wordIdx * 17) + 123) % 30000;
  return (wordIdx & 1) === 0 ? mag : -mag;
}

// Explicit little-endian byte value at arbitrary byte offset `pos`
function expectedByteLE(pos) {
  var wordIdx = Math.floor(pos / 2);
  var val = expectedInt16(wordIdx);
  var u16 = val < 0 ? (val + 65536) : val;
  return (pos & 1) === 0 ? (u16 & 255) : ((u16 >> 8) & 255);
}

// Explicit little-endian signed Int16 decoder from Uint8Array
function readInt16LE(bytes, byteIdx) {
  var lo = bytes[byteIdx] & 255;
  var hi = bytes[byteIdx + 1] & 255;
  var u = lo | (hi << 8);
  return (u & 32768) ? (u - 65536) : u;
}

function writeInt16LE(bytes, byteIdx, val) {
  var u = val < 0 ? (val + 65536) : val;
  bytes[byteIdx] = u & 255;
  bytes[byteIdx + 1] = (u >> 8) & 255;
}

function verifyBytesAtOffset(bytes, startOffset, len) {
  if (!bytes || bytes.length !== len) {
    return { ok: false, reason: 'LEN_' + (bytes ? bytes.length : 0) };
  }
  var i;
  // Use explicit Int16 LE decoding when aligned & even length
  if ((startOffset & 1) === 0 && (len & 1) === 0) {
    var startWord = Math.floor(startOffset / 2);
    var words = Math.floor(len / 2);
    for (i = 0; i < words; i += 1) {
      if (readInt16LE(bytes, i * 2) !== expectedInt16(startWord + i)) {
        return { ok: false, reason: 'I16_' + (startWord + i) };
      }
    }
    return { ok: true, reason: 'OK' };
  }
  // Safe byte-level verification for unaligned offset / odd length
  for (i = 0; i < len; i += 1) {
    if ((bytes[i] & 255) !== expectedByteLE(startOffset + i)) {
      return { ok: false, reason: 'B_' + (startOffset + i) };
    }
  }
  return { ok: true, reason: 'OK' };
}

export function createBinaryProbe(onTelemetry) {
  var state = {
    busy: false,
    destroyed: false,
    cancelled: false,
    opId: 0,
    opStartMs: 0,
    hasWrittenThisRun: false,
    randOffIdx: 0,
    randLenIdx: 0,
    negIdx: 0,
    schedTimer: null,
    watchdogTimer: null,
    // Separate metadata callbacks vs data callbacks vs logical verified chunks
    metaSub: 0,
    metaOk: 0,
    metaFail: 0,
    metaComp: 0,
    dataSub: 0,
    dataOk: 0,
    dataFail: 0,
    dataComp: 0,
    verChunks: 0,
    verBytes: 0
  };

  function resetCounters() {
    state.metaSub = 0;
    state.metaOk = 0;
    state.metaFail = 0;
    state.metaComp = 0;
    state.dataSub = 0;
    state.dataOk = 0;
    state.dataFail = 0;
    state.dataComp = 0;
    state.verChunks = 0;
    state.verBytes = 0;
  }

  function clearTimers() {
    if (state.schedTimer !== null) {
      clearTimeout(state.schedTimer);
      state.schedTimer = null;
    }
    if (state.watchdogTimer !== null) {
      clearTimeout(state.watchdogTimer);
      state.watchdogTimer = null;
    }
  }

  function clearWatchdog() {
    if (state.watchdogTimer !== null) {
      clearTimeout(state.watchdogTimer);
      state.watchdogTimer = null;
    }
  }

  function formatMetaLine() {
    return 'META S' + state.metaSub + ' OK' + state.metaOk + ' F' + state.metaFail + ' C' + state.metaComp;
  }

  function formatDataLine() {
    return 'DATA S' + state.dataSub + ' OK' + state.dataOk + ' F' + state.dataFail + ' C' + state.dataComp;
  }

  function formatVerLine(totalChunks) {
    return 'VER ' + state.verChunks + (totalChunks ? '/' + totalChunks : '') + ' (' + state.verBytes + 'B)';
  }

  function emit(patch) {
    if (state.destroyed || typeof onTelemetry !== 'function') {
      return;
    }
    if (patch.elapsed === undefined && state.opStartMs > 0) {
      patch.elapsed = (Date.now() - state.opStartMs) + 'ms';
    }
    onTelemetry(patch);
  }

  function beginOp(opName) {
    if (state.busy || state.destroyed) {
      return -1;
    }
    clearTimers();
    resetCounters();
    state.busy = true;
    state.cancelled = false;
    state.opId += 1;
    state.opStartMs = Date.now();
    emit({
      op: opName,
      stage: 'PREPARE',
      metaLine: formatMetaLine(),
      dataLine: formatDataLine(),
      verLine: formatVerLine(0),
      detail: '-',
      result: 'BUSY',
      err: '-',
      elapsed: '0ms'
    });
    return state.opId;
  }

  function endOp(myOpId, patch) {
    if (myOpId !== state.opId || state.destroyed) {
      return;
    }
    clearTimers();
    state.busy = false;
    patch.metaLine = formatMetaLine();
    patch.dataLine = formatDataLine();
    if (patch.verLine === undefined) {
      patch.verLine = formatVerLine(0);
    }
    emit(patch);
  }

  function armWatchdog(myOpId) {
    clearWatchdog();
    state.watchdogTimer = setTimeout(function () {
      state.watchdogTimer = null;
      if (myOpId !== state.opId || state.destroyed || !state.busy) {
        return;
      }
      state.cancelled = true;
      endOp(myOpId, { stage: 'TIMEOUT', result: 'TIMEOUT', err: 'WD_5000' });
    }, WATCHDOG_MS);
  }

  function scheduleNext(myOpId, fn) {
    if (myOpId !== state.opId || state.destroyed || state.cancelled) {
      return;
    }
    if (state.schedTimer !== null) {
      clearTimeout(state.schedTimer);
      state.schedTimer = null;
    }
    state.schedTimer = setTimeout(function () {
      state.schedTimer = null;
      if (myOpId !== state.opId || state.destroyed || state.cancelled) {
        return;
      }
      fn();
    }, SCHEDULE_DELAY_MS);
  }

  function querySize(myOpId, uri, done) {
    var settled = false;
    state.metaSub += 1;
    armWatchdog(myOpId);
    try {
      file.get({
        uri: uri,
        success: function (info) {
          if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          state.metaOk += 1;
          var len = (info && typeof info.length === 'number') ? info.length : -1;
          scheduleNext(myOpId, function () { done(len, '-'); });
        },
        fail: function (data, code) {
          if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          state.metaFail += 1;
          scheduleNext(myOpId, function () { done(-1, '' + (code !== undefined ? code : 'ERR')); });
        },
        complete: function () {
          if (myOpId !== state.opId || state.destroyed) {
            return;
          }
          state.metaComp += 1;
        }
      });
    } catch (e) {
      state.metaFail += 1;
      clearWatchdog();
      scheduleNext(myOpId, function () { done(-1, 'EXC'); });
    }
  }

  function runWrite32K() {
    var myOpId = beginOp('BIN-WR 32K');
    if (myOpId < 0) {
      return;
    }
    if (typeof ArrayBuffer !== 'function' || typeof Uint8Array !== 'function' || !file || typeof file.writeArrayBuffer !== 'function') {
      endOp(myOpId, { stage: 'FINISH', result: 'UNSUP', err: 'NO_BIN' });
      return;
    }
    var totalChunks = Math.ceil(FULL_BIN_SIZE / CHUNK_SIZE);
    var offset = 0;

    function writeNext() {
      if (myOpId !== state.opId || state.destroyed || state.cancelled) {
        return;
      }
      if (offset >= FULL_BIN_SIZE) {
        querySize(myOpId, FILE_URI_BIN, function (actualLen, gErr) {
          state.hasWrittenThisRun = true;
          var ok = (actualLen === FULL_BIN_SIZE);
          endOp(myOpId, {
            stage: 'FINISH',
            result: ok ? 'WRITE OK' : 'SIZE ' + actualLen,
            detail: 'ACT ' + actualLen + 'B',
            verLine: formatVerLine(totalChunks),
            err: ok ? '-' : (gErr !== '-' ? gErr : 'SIZE')
          });
        });
        return;
      }
      var len = Math.min(CHUNK_SIZE, FULL_BIN_SIZE - offset);
      var bytes = new Uint8Array(new ArrayBuffer(len));
      var i;
      for (i = 0; i < len; i += 1) {
        bytes[i] = expectedByteLE(offset + i);
      }
      var settled = false;
      state.dataSub += 1;
      armWatchdog(myOpId);
      try {
        file.writeArrayBuffer({
          uri: FILE_URI_BIN,
          buffer: bytes,
          position: offset,
          append: (offset > 0),
          success: function () {
            bytes = null;
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            state.dataOk += 1;
            offset += len;
            state.verChunks += 1;
            state.verBytes = offset;
            scheduleNext(myOpId, writeNext);
          },
          fail: function (data, code) {
            bytes = null;
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            state.dataFail += 1;
            endOp(myOpId, { stage: 'FAIL', result: 'WR FAIL', err: '' + (code !== undefined ? code : 'ERR') });
          },
          complete: function () {
            if (myOpId !== state.opId || state.destroyed) {
              return;
            }
            state.dataComp += 1;
          }
        });
      } catch (e) {
        bytes = null;
        state.dataFail += 1;
        endOp(myOpId, { stage: 'FAIL', result: 'WR EXC', err: 'EXC' });
      }
    }
    scheduleNext(myOpId, writeNext);
  }

  function runReadVerify32K() {
    var myOpId = beginOp('BIN-RD 32K');
    if (myOpId < 0) {
      return;
    }
    querySize(myOpId, FILE_URI_BIN, function (actualLen, gErr) {
      if (actualLen !== FULL_BIN_SIZE) {
        endOp(myOpId, {
          stage: 'FINISH',
          result: actualLen < 0 ? 'NOT FOUND' : 'SIZE ' + actualLen,
          detail: 'EXP ' + FULL_BIN_SIZE + ' ACT ' + actualLen,
          err: gErr !== '-' ? gErr : 'SIZE'
        });
        return;
      }
      var totalChunks = Math.ceil(FULL_BIN_SIZE / CHUNK_SIZE);
      var offset = 0;
      var prevOffset = -1;

      function readNext() {
        if (myOpId !== state.opId || state.destroyed || state.cancelled) {
          return;
        }
        if (offset === prevOffset) {
          endOp(myOpId, { stage: 'FINISH', result: 'REP_OFF', err: 'REP_OFF' });
          return;
        }
        if (offset >= FULL_BIN_SIZE) {
          var allOk = (state.verBytes === FULL_BIN_SIZE) &&
            (state.verChunks === totalChunks) &&
            (state.dataOk === totalChunks) &&
            (state.dataFail === 0);
          endOp(myOpId, {
            stage: 'FINISH',
            result: allOk ? (state.hasWrittenThisRun ? 'PASS' : 'RESTART OK') : 'VERIFY FAIL',
            detail: 'ACT ' + actualLen + 'B',
            verLine: formatVerLine(totalChunks),
            err: allOk ? '-' : 'CHECK'
          });
          return;
        }
        prevOffset = offset;
        var reqLen = Math.min(CHUNK_SIZE, FULL_BIN_SIZE - offset);
        var settled = false;
        state.dataSub += 1;
        armWatchdog(myOpId);
        try {
          file.readArrayBuffer({
            uri: FILE_URI_BIN,
            position: offset,
            length: reqLen,
            success: function (res) {
              if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                return;
              }
              settled = true;
              clearWatchdog();
              state.dataOk += 1;
              var buf = (res && res.buffer) ? res.buffer : null;
              if (!buf || buf.length === 0) {
                endOp(myOpId, { stage: 'FINISH', result: 'EMPTY EOF', verLine: formatVerLine(totalChunks), err: 'EOF' });
                return;
              }
              var retLen = buf.length;
              var v = verifyBytesAtOffset(buf, offset, retLen);
              buf = null;
              if (!v.ok) {
                endOp(myOpId, {
                  stage: 'FINISH',
                  result: 'MISMATCH',
                  detail: 'OFF ' + offset + ' ' + v.reason,
                  verLine: formatVerLine(totalChunks),
                  err: v.reason
                });
                return;
              }
              offset += retLen;
              state.verChunks += 1;
              state.verBytes = offset;
              scheduleNext(myOpId, readNext);
            },
            fail: function (data, code) {
              if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                return;
              }
              settled = true;
              clearWatchdog();
              state.dataFail += 1;
              endOp(myOpId, { stage: 'FAIL', result: 'RD FAIL', err: '' + (code !== undefined ? code : 'ERR') });
            },
            complete: function () {
              if (myOpId !== state.opId || state.destroyed) {
                return;
              }
              state.dataComp += 1;
            }
          });
        } catch (e) {
          state.dataFail += 1;
          endOp(myOpId, { stage: 'FAIL', result: 'RD EXC', err: 'EXC' });
        }
      }
      readNext();
    });
  }

  function runRandomAccess() {
    var reqOff = RAND_OFFSETS[state.randOffIdx];
    var reqLen = RAND_LENGTHS[state.randLenIdx];
    var myOpId = beginOp('BIN-RAND');
    if (myOpId < 0) {
      return;
    }
    querySize(myOpId, FILE_URI_BIN, function (actualLen, gErr) {
      if (actualLen <= 0) {
        endOp(myOpId, { stage: 'FINISH', result: 'NO FILE', err: gErr !== '-' ? gErr : 'EMPTY' });
        return;
      }
      if (reqOff + reqLen > actualLen) {
        endOp(myOpId, {
          stage: 'FINISH',
          result: 'SKIP >LEN',
          detail: 'o=' + reqOff + ' l=' + reqLen + ' >' + actualLen,
          err: 'RANGE'
        });
        return;
      }
      var settled = false;
      var rdStart = Date.now();
      state.dataSub += 1;
      armWatchdog(myOpId);
      try {
        file.readArrayBuffer({
          uri: FILE_URI_BIN,
          position: reqOff,
          length: reqLen,
          success: function (res) {
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            state.dataOk += 1;
            var rdMs = Date.now() - rdStart;
            var buf = (res && res.buffer) ? res.buffer : null;
            var vfStart = Date.now();
            var v = verifyBytesAtOffset(buf, reqOff, reqLen);
            var vfMs = Date.now() - vfStart;
            var retLen = buf ? buf.length : 0;
            buf = null;
            if (v.ok) {
              state.verChunks = 1;
              state.verBytes = retLen;
            }
            endOp(myOpId, {
              stage: 'FINISH',
              result: v.ok ? 'RAND PASS' : 'MISMATCH',
              detail: 'o=' + reqOff + ' l=' + retLen + ' r' + rdMs + '/v' + vfMs + 'ms',
              verLine: formatVerLine(1),
              err: v.ok ? '-' : v.reason
            });
          },
          fail: function (data, code) {
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            state.dataFail += 1;
            endOp(myOpId, { stage: 'FAIL', result: 'RAND FAIL', err: '' + (code !== undefined ? code : 'ERR') });
          },
          complete: function () {
            if (myOpId !== state.opId || state.destroyed) {
              return;
            }
            state.dataComp += 1;
          }
        });
      } catch (e) {
        state.dataFail += 1;
        endOp(myOpId, { stage: 'FAIL', result: 'RAND EXC', err: 'EXC' });
      }
    });
  }

  // Negative tests on separate temporary file (never touches lintara_bin_test.bin!)
  function runNegativeTest() {
    var testName = NEG_CASES[state.negIdx];
    state.negIdx = (state.negIdx + 1) % NEG_CASES.length;
    var myOpId = beginOp('NEG ' + testName);
    if (myOpId < 0) {
      return;
    }
    var writeLen = (testName === 'TRUNCATED') ? 128 : 256;
    var bytes = new Uint8Array(new ArrayBuffer(writeLen));
    var i;
    var srcOff = (testName === 'WRONG_OFF') ? 256 : 0;
    for (i = 0; i < writeLen; i += 1) {
      bytes[i] = expectedByteLE(srcOff + i);
    }
    if (testName === 'CORRUPT_BYTE') {
      bytes[100] = (bytes[100] ^ 255) & 255;
    }
    var settled = false;
    state.dataSub += 1;
    armWatchdog(myOpId);
    file.writeArrayBuffer({
      uri: FILE_URI_NEG,
      buffer: bytes,
      append: false,
      success: function () {
        bytes = null;
        if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
          return;
        }
        settled = true;
        clearWatchdog();
        state.dataOk += 1;
        scheduleNext(myOpId, function () {
          var settledR = false;
          state.dataSub += 1;
          armWatchdog(myOpId);
          file.readArrayBuffer({
            uri: FILE_URI_NEG,
            position: 0,
            length: 256,
            success: function (res) {
              if (myOpId !== state.opId || state.destroyed || state.cancelled || settledR) {
                return;
              }
              settledR = true;
              clearWatchdog();
              state.dataOk += 1;
              var buf = (res && res.buffer) ? res.buffer : null;
              var checkOff = (testName === 'WRONG_EXP' || testName === 'REP_CHUNK') ? 4096 : 0;
              var v = verifyBytesAtOffset(buf, checkOff, 256);
              buf = null;
              // Negative test PASSES when corruption/mismatch is correctly caught!
              endOp(myOpId, {
                stage: 'FINISH',
                result: v.ok ? 'NEG FAILED' : 'CAUGHT OK',
                detail: testName + ' -> ' + v.reason,
                verLine: formatVerLine(1),
                err: v.ok ? 'NO_DET' : '-'
              });
            },
            fail: function (data, code) {
              clearWatchdog();
              state.dataFail += 1;
              endOp(myOpId, { stage: 'FAIL', result: 'RD FAIL', err: '' + (code !== undefined ? code : 'ERR') });
            },
            complete: function () {
              state.dataComp += 1;
            }
          });
        });
      },
      fail: function (data, code) {
        bytes = null;
        clearWatchdog();
        state.dataFail += 1;
        endOp(myOpId, { stage: 'FAIL', result: 'WR FAIL', err: '' + (code !== undefined ? code : 'ERR') });
      },
      complete: function () {
        state.dataComp += 1;
      }
    });
  }

  return {
    getRandLabel: function () {
      return 'o=' + RAND_OFFSETS[state.randOffIdx] + ' l=' + RAND_LENGTHS[state.randLenIdx];
    },
    nextRandOff: function () {
      state.randOffIdx = (state.randOffIdx + 1) % RAND_OFFSETS.length;
    },
    nextRandLen: function () {
      state.randLenIdx = (state.randLenIdx + 1) % RAND_LENGTHS.length;
    },
    write32K: runWrite32K,
    read32K: runReadVerify32K,
    randomRead: runRandomAccess,
    runNegative: runNegativeTest,
    destroy: function () {
      state.cancelled = true;
      state.destroyed = true;
      state.opId += 1;
      clearTimers();
      state.busy = false;
    }
  };
}

