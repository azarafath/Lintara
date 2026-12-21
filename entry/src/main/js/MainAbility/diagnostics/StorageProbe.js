import storage from '@system.storage';
import file from '@system.file';

var KV_KEY = 'lintara_probe';
var KV_VALUE = 'LINTARA_STORAGE_TEST_V1';
var FILE_URI_TEXT = 'internal://app/lintara_probe.txt';
var FILE_URI_BIN = 'internal://app/lintara_probe.bin';

var TEXT_SIZES = [1024, 2048, 4096, 4097, 8192, 16384, 32768, 65536];
var BIN_SIZES = [256, 1024, 2048, 4096, 8192, 16384, 32768];
var CHUNK_SIZES = [4096, 2048, 1024];
var RANDOM_OFFSETS = [0, 4096, 8192, 16384, 24576, 28672];
var HEX = '0123456789ABCDEF';

var SCHEDULE_DELAY_MS = 50;
var WATCHDOG_MS = 5000;
var MAX_CHUNKS_GUARD = 128;
var EXP_MODES = ['A-DIR', 'B-50', 'C-200', 'D-MAN', 'E-QUIET'];

// Position-specific deterministic ASCII byte at exact file offset `pos`.
// Every 16-byte record: "XXXXXX:YYYYYYYY\n"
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
    return { ok: false, reason: 'BAD_TYPE' };
  }
  if (text.length !== expectedLen) {
    return { ok: false, reason: 'LEN_' + text.length };
  }
  var i;
  for (i = 0; i < expectedLen; i += 1) {
    if (text.charAt(i) !== expectedAsciiChar(offset + i)) {
      return { ok: false, reason: 'OFF_' + (offset + i) };
    }
  }
  return { ok: true, reason: 'OK' };
}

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

export function createStorageProbe(onTelemetry) {
  var state = {
    busy: false,
    destroyed: false,
    cancelled: false,
    opId: 0,
    modeIndex: 1, // Default to FILE for Phase 1.5A.2 investigation (0=KV, 1=FILE, 2=BIN)
    textSizeIndex: 6, // Default 32 KB
    binSizeIndex: 1,  // Default 1 KB
    chunkSizeIndex: 0, // Default 4096 B
    stepOffset: 0,
    stepChunkIdx: 0,
    randIdx: 0,
    expIndex: 1, // Default B-50 (0=A-DIR, 1=B-50, 2=C-200, 3=D-MAN, 4=E-QUIET)
    actualFileSize: -1,
    hasWrittenThisRun: false,
    schedTimer: null,
    watchdogTimer: null,
    opStartMs: 0,
    cntSub: 0,
    cntOk: 0,
    cntFail: 0,
    cntComp: 0,
    cntVer: 0
  };

  function getExpName() {
    return EXP_MODES[state.expIndex];
  }

  function isQuietExp() {
    return state.expIndex === 4;
  }

  function resetCounters() {
    state.cntSub = 0;
    state.cntOk = 0;
    state.cntFail = 0;
    state.cntComp = 0;
    state.cntVer = 0;
  }

  function countersSummary() {
    return 'S' + state.cntSub + ' OK' + state.cntOk + ' F' + state.cntFail + ' C' + state.cntComp + ' V' + state.cntVer;
  }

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

  function getUri() {
    return (state.modeIndex === 2) ? FILE_URI_BIN : FILE_URI_TEXT;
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
      op: opName + ' ' + getExpName(),
      stage: 'PREPARE',
      cb: 'NONE',
      err: '-',
      result: 'BUSY',
      elapsed: '0ms',
      counters: countersSummary()
    });
    return state.opId;
  }

  function endOp(myOpId, patch) {
    if (myOpId !== state.opId || state.destroyed) {
      return;
    }
    clearTimers();
    state.busy = false;
    patch.counters = countersSummary();
    emit(patch);
  }

  function armWatchdog(myOpId, stageInfo) {
    clearWatchdog();
    state.watchdogTimer = setTimeout(function () {
      state.watchdogTimer = null;
      if (myOpId !== state.opId || state.destroyed || !state.busy) {
        return;
      }
      state.cancelled = true;
      endOp(myOpId, {
        stage: 'TIMEOUT',
        result: 'TIMEOUT',
        err: 'WD_5000',
        cb: stageInfo || 'NONE'
      });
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
    var exp = getExpName();
    // Experiment A: direct callback chaining (no setTimeout trampoline)
    if (exp === 'A-DIR') {
      if (!isQuietExp()) {
        emit({ stage: 'SCHEDULE', counters: countersSummary() });
      }
      fn();
      return;
    }
    var delayMs = (exp === 'C-200') ? 200 : SCHEDULE_DELAY_MS;
    if (!isQuietExp()) {
      emit({ stage: 'SCHEDULE', counters: countersSummary() });
    }
    state.schedTimer = setTimeout(function () {
      state.schedTimer = null;
      if (myOpId !== state.opId || state.destroyed || state.cancelled) {
        return;
      }
      fn();
    }, delayMs);
  }

  function queryFileSize(myOpId, uri, done) {
    if (!file || typeof file.get !== 'function') {
      done(-1, 'NO_GET');
      return;
    }
    var settled = false;
    var foundLen = -1;
    var foundErr = '-';
    state.cntSub += 1;
    if (!isQuietExp()) {
      emit({ stage: 'REQUEST', cb: 'GET', counters: countersSummary() });
    }
    armWatchdog(myOpId, 'GET');
    try {
      file.get({
        uri: uri,
        success: function (info) {
          if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          state.cntOk += 1;
          foundLen = (info && typeof info.length === 'number') ? info.length : -1;
          state.actualFileSize = foundLen;
          if (!isQuietExp()) {
            emit({ stage: 'SUCCESS', cb: 'SUCCESS', actual: foundLen >= 0 ? foundLen + ' B' : 'N/A', counters: countersSummary() });
          }
          scheduleNext(myOpId, function () { done(foundLen, '-'); });
        },
        fail: function (data, code) {
          if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          state.cntFail += 1;
          foundErr = '' + (code !== undefined ? code : 'ERR');
          if (!isQuietExp()) {
            emit({ stage: 'FAIL', cb: 'FAIL', err: foundErr, counters: countersSummary() });
          }
          scheduleNext(myOpId, function () { done(-1, foundErr); });
        },
        complete: function () {
          if (myOpId !== state.opId || state.destroyed) {
            return;
          }
          state.cntComp += 1;
          if (!isQuietExp()) {
            emit({ cb: 'COMPLETE', counters: countersSummary() });
          }
        }
      });
    } catch (e) {
      clearWatchdog();
      scheduleNext(myOpId, function () { done(-1, 'EXC'); });
    }
  }

  // Cooperative chunked write (no direct recursive native calls!)
  function runWrite() {
    var mode = getModeName();
    var myOpId = beginOp(mode === 'KV' ? 'WR-KV' : (mode === 'BIN' ? 'WR-B' : 'WR-F'));
    if (myOpId < 0) {
      return;
    }

    if (mode === 'KV') {
      if (!storage || typeof storage.set !== 'function') {
        endOp(myOpId, { stage: 'FINISH', result: 'UNSUP', err: 'NO_API' });
        return;
      }
      armWatchdog(myOpId, 'KV_SET');
      try {
        storage.set({
          key: KV_KEY,
          value: KV_VALUE,
          success: function () {
            if (myOpId !== state.opId || state.destroyed || state.cancelled) {
              return;
            }
            clearWatchdog();
            state.hasWrittenThisRun = true;
            state.actualFileSize = KV_VALUE.length;
            endOp(myOpId, {
              stage: 'FINISH',
              cb: 'SUCCESS',
              result: 'WRITE OK',
              chunk: 'req=0 ok=1/1',
              offset: '0 +' + KV_VALUE.length,
              total: KV_VALUE.length + ' B',
              actual: KV_VALUE.length + ' B',
              err: '-'
            });
          },
          fail: function (data, code) {
            if (myOpId !== state.opId || state.destroyed || state.cancelled) {
              return;
            }
            clearWatchdog();
            endOp(myOpId, { stage: 'FAIL', cb: 'FAIL', result: 'FAIL', err: '' + (code !== undefined ? code : 'ERR') });
          }
        });
      } catch (e) {
        endOp(myOpId, { stage: 'FAIL', result: 'FAIL', err: 'EXC' });
      }
      return;
    }

    var uri = getUri();
    var target = getTargetSize();
    var step = getChunkSize();
    var totalChunks = Math.ceil(target / step);
    var confirmed = 0;
    var okCount = 0;

    function issueWriteChunk() {
      if (myOpId !== state.opId || state.destroyed || state.cancelled) {
        return;
      }
      if (confirmed >= target) {
        queryFileSize(myOpId, uri, function (actualLen, gErr) {
          var sizeOk = (actualLen < 0 || actualLen === target);
          state.hasWrittenThisRun = true;
          endOp(myOpId, {
            stage: 'FINISH',
            result: actualLen === target ? 'SIZE MATCH' : (actualLen >= 0 ? 'SIZE ' + actualLen : 'WRITE OK'),
            actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
            total: confirmed + ' B',
            chunk: 'req=- ok=' + okCount + '/' + totalChunks,
            err: sizeOk ? '-' : (gErr !== '-' ? gErr : 'SIZE')
          });
        });
        return;
      }
      if (okCount >= MAX_CHUNKS_GUARD) {
        endOp(myOpId, { stage: 'FINISH', result: 'ABORT LOOP', err: 'LOOP' });
        return;
      }

      var reqIdx = okCount;
      var len = Math.min(step, target - confirmed);
      var isAppend = (confirmed > 0);
      var settled = false;

      state.cntSub += 1;
      if (!isQuietExp()) {
        emit({
          stage: 'REQUEST',
          cb: 'NONE',
          chunk: 'req=' + reqIdx + ' ok=' + okCount + '/' + totalChunks,
          offset: confirmed + ' +' + len,
          total: confirmed + ' B',
          counters: countersSummary()
        });
      }
      armWatchdog(myOpId, 'WR_' + reqIdx);

      if (mode === 'FILE') {
        var textChunk = buildTextChunk(confirmed, len);
        try {
          file.writeText({
            uri: uri,
            text: textChunk,
            append: isAppend,
            success: function () {
              textChunk = null;
              if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                return;
              }
              settled = true;
              clearWatchdog();
              state.cntOk += 1;
              confirmed += len;
              okCount += 1;
              if (!isQuietExp()) {
                emit({
                  stage: 'SUCCESS',
                  cb: 'SUCCESS',
                  chunk: 'req=' + reqIdx + ' ok=' + okCount + '/' + totalChunks,
                  total: confirmed + ' B',
                  counters: countersSummary()
                });
              }
              scheduleNext(myOpId, issueWriteChunk);
            },
            fail: function (data, code) {
              textChunk = null;
              if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                return;
              }
              settled = true;
              clearWatchdog();
              state.cntFail += 1;
              endOp(myOpId, {
                stage: 'FAIL',
                cb: 'FAIL',
                result: 'WR FAIL',
                err: '' + (code !== undefined ? code : 'ERR')
              });
            },
            complete: function () {
              if (myOpId !== state.opId || state.destroyed) {
                return;
              }
              state.cntComp += 1;
              if (!isQuietExp()) {
                emit({ cb: 'COMPLETE', counters: countersSummary() });
              }
            }
          });
        } catch (e) {
          textChunk = null;
          endOp(myOpId, { stage: 'FAIL', result: 'WR EXC', err: 'EXC' });
        }
        return;
      }

      // BIN write chunk
      var words = Math.floor(len / 2);
      var startWord = Math.floor(confirmed / 2);
      try {
        var ab = new ArrayBuffer(len);
        var i16 = new Int16Array(ab);
        var i;
        for (i = 0; i < words; i += 1) {
          i16[i] = expectedInt16(startWord + i);
        }
        var bytes = new Uint8Array(ab);
        file.writeArrayBuffer({
          uri: uri,
          buffer: bytes,
          position: confirmed,
          append: isAppend,
          success: function () {
            ab = null;
            i16 = null;
            bytes = null;
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            confirmed += len;
            okCount += 1;
            emit({
              stage: 'SUCCESS',
              cb: 'SUCCESS',
              chunk: 'req=' + reqIdx + ' ok=' + okCount + '/' + totalChunks,
              total: confirmed + ' B'
            });
            scheduleNext(myOpId, issueWriteChunk);
          },
          fail: function (data, code) {
            ab = null;
            i16 = null;
            bytes = null;
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            endOp(myOpId, {
              stage: 'FAIL',
              cb: 'FAIL',
              result: 'WR FAIL',
              err: '' + (code !== undefined ? code : 'ERR')
            });
          },
          complete: function () {
            if (myOpId !== state.opId || state.destroyed) {
              return;
            }
            emit({ cb: 'COMPLETE' });
          }
        });
      } catch (e) {
        endOp(myOpId, { stage: 'FAIL', result: 'WR EXC', err: 'EXC' });
      }
    }

    scheduleNext(myOpId, issueWriteChunk);
  }

  // Cooperative chunked read (no direct recursive native calls!)
  function runRead() {
    var mode = getModeName();
    var myOpId = beginOp(mode === 'KV' ? 'RD-KV' : (mode === 'BIN' ? 'RD-B' : 'RD-F'));
    if (myOpId < 0) {
      return;
    }

    if (mode === 'KV') {
      if (!storage || typeof storage.get !== 'function') {
        endOp(myOpId, { stage: 'FINISH', result: 'UNSUP', err: 'NO_API' });
        return;
      }
      armWatchdog(myOpId, 'KV_GET');
      try {
        storage.get({
          key: KV_KEY,
          default: '__MISSING__',
          success: function (val) {
            if (myOpId !== state.opId || state.destroyed || state.cancelled) {
              return;
            }
            clearWatchdog();
            if (val === '__MISSING__' || val === '' || val === undefined || val === null) {
              endOp(myOpId, { stage: 'FINISH', cb: 'SUCCESS', result: 'MISSING', err: 'EMPTY' });
              return;
            }
            var str = '' + val;
            var ok = (str === KV_VALUE);
            endOp(myOpId, {
              stage: 'FINISH',
              cb: 'SUCCESS',
              result: ok ? (state.hasWrittenThisRun ? 'PASS' : 'RESTART OK') : 'MISMATCH',
              chunk: 'req=0 ok=1/1',
              offset: '0 +' + str.length,
              total: str.length + ' B',
              actual: str.length + ' B',
              err: ok ? '-' : 'MISMATCH'
            });
          },
          fail: function (data, code) {
            if (myOpId !== state.opId || state.destroyed || state.cancelled) {
              return;
            }
            clearWatchdog();
            endOp(myOpId, { stage: 'FAIL', cb: 'FAIL', result: 'FAIL', err: '' + (code !== undefined ? code : 'ERR') });
          }
        });
      } catch (e) {
        endOp(myOpId, { stage: 'FAIL', result: 'FAIL', err: 'EXC' });
      }
      return;
    }

    var uri = getUri();
    var target = getTargetSize();
    var step = getChunkSize();

    queryFileSize(myOpId, uri, function (actualLen, gErr) {
      if (actualLen === -1 && gErr !== '-' && gErr !== 'NO_GET') {
        endOp(myOpId, { stage: 'FINISH', result: 'NOT FOUND', err: gErr });
        return;
      }
      if (actualLen === 0) {
        endOp(myOpId, { stage: 'FINISH', result: 'EMPTY 0B', err: 'EMPTY' });
        return;
      }
      var readLimit = (actualLen >= 0) ? actualLen : target;
      var totalChunks = Math.ceil(readLimit / step);
      var offset = 0;
      var okCount = 0;
      var prevOffset = -1;

      function issueReadChunk() {
        if (myOpId !== state.opId || state.destroyed || state.cancelled) {
          return;
        }
        if (offset === prevOffset) {
          endOp(myOpId, { stage: 'FINISH', result: 'REP_OFF', err: 'REP_OFF' });
          return;
        }
        if (offset >= readLimit) {
          var full = (offset === target) && (actualLen < 0 || actualLen === target);
          endOp(myOpId, {
            stage: 'FINISH',
            result: full ? (state.hasWrittenThisRun ? 'PASS' : 'RESTART OK') : 'PARTIAL ' + offset,
            chunk: 'req=- ok=' + okCount + '/' + totalChunks,
            total: offset + ' B',
            actual: actualLen >= 0 ? actualLen + ' B' : 'N/A',
            err: full ? '-' : 'SIZE'
          });
          return;
        }
        if (okCount >= MAX_CHUNKS_GUARD) {
          endOp(myOpId, { stage: 'FINISH', result: 'ABORT LOOP', err: 'LOOP' });
          return;
        }

        prevOffset = offset;
        var reqIdx = okCount;
        var reqLen = Math.min(step, readLimit - offset);
        var settled = false;

        state.cntSub += 1;
        if (!isQuietExp()) {
          emit({
            stage: 'REQUEST',
            cb: 'NONE',
            chunk: 'req=' + reqIdx + ' ok=' + okCount + '/' + totalChunks,
            offset: offset + ' +' + reqLen,
            total: offset + ' B',
            counters: countersSummary()
          });
        }
        armWatchdog(myOpId, 'RD_' + reqIdx);

        if (mode === 'FILE') {
          try {
            file.readText({
              uri: uri,
              position: offset,
              length: reqLen,
              success: function (res) {
                if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                  return;
                }
                settled = true;
                clearWatchdog();
                state.cntOk += 1;
                if (!isQuietExp()) {
                  emit({ stage: 'VERIFY', cb: 'SUCCESS', counters: countersSummary() });
                }
                var txt = (res && typeof res.text === 'string') ? res.text : '';
                if (txt.length === 0) {
                  endOp(myOpId, { stage: 'FINISH', result: 'EMPTY EOF', err: 'EOF' });
                  return;
                }
                var v = verifyTextChunk(txt, offset, txt.length);
                var retLen = txt.length;
                txt = null;
                if (!v.ok) {
                  endOp(myOpId, {
                    stage: 'FINISH',
                    result: 'MISMATCH',
                    chunk: 'req=' + reqIdx + ' ok=' + okCount + '/' + totalChunks,
                    total: (offset + retLen) + ' B',
                    err: v.reason
                  });
                  return;
                }
                offset += retLen;
                okCount += 1;
                state.cntVer += 1;
                if (!isQuietExp()) {
                  emit({
                    stage: 'SUCCESS',
                    chunk: 'req=' + reqIdx + ' ok=' + okCount + '/' + totalChunks,
                    total: offset + ' B',
                    counters: countersSummary()
                  });
                }
                scheduleNext(myOpId, issueReadChunk);
              },
              fail: function (data, code) {
                if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                  return;
                }
                settled = true;
                clearWatchdog();
                state.cntFail += 1;
                endOp(myOpId, {
                  stage: 'FAIL',
                  cb: 'FAIL',
                  result: 'RD FAIL',
                  err: '' + (code !== undefined ? code : 'ERR')
                });
              },
              complete: function () {
                if (myOpId !== state.opId || state.destroyed) {
                  return;
                }
                state.cntComp += 1;
                if (!isQuietExp()) {
                  emit({ cb: 'COMPLETE', counters: countersSummary() });
                }
              }
            });
          } catch (e) {
            endOp(myOpId, { stage: 'FAIL', result: 'RD EXC', err: 'EXC' });
          }
          return;
        }

        // BIN read chunk
        try {
          file.readArrayBuffer({
            uri: uri,
            position: offset,
            length: reqLen,
            success: function (res) {
              if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                return;
              }
              settled = true;
              clearWatchdog();
              emit({ stage: 'VERIFY', cb: 'SUCCESS' });
              var buf = (res && res.buffer) ? res.buffer : null;
              if (!buf || buf.length === 0) {
                endOp(myOpId, { stage: 'FINISH', result: 'EMPTY EOF', err: 'EOF' });
                return;
              }
              var retLen = buf.length;
              var words = Math.floor(retLen / 2);
              var startWord = Math.floor(offset / 2);
              var i16 = new Int16Array(buf.buffer, buf.byteOffset, words);
              var i;
              for (i = 0; i < words; i += 1) {
                if (i16[i] !== expectedInt16(startWord + i)) {
                  buf = null;
                  i16 = null;
                  endOp(myOpId, {
                    stage: 'FINISH',
                    result: 'MISMATCH',
                    err: 'BIN_' + (startWord + i)
                  });
                  return;
                }
              }
              buf = null;
              i16 = null;
              offset += retLen;
              okCount += 1;
              emit({
                stage: 'SUCCESS',
                chunk: 'req=' + reqIdx + ' ok=' + okCount + '/' + totalChunks,
                total: offset + ' B'
              });
              scheduleNext(myOpId, issueReadChunk);
            },
            fail: function (data, code) {
              if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
                return;
              }
              settled = true;
              clearWatchdog();
              endOp(myOpId, { stage: 'FAIL', cb: 'FAIL', result: 'RD FAIL', err: '' + (code !== undefined ? code : 'ERR') });
            },
            complete: function () {
              if (myOpId !== state.opId || state.destroyed) {
                return;
              }
              emit({ cb: 'COMPLETE' });
            }
          });
        } catch (e) {
          endOp(myOpId, { stage: 'FAIL', result: 'RD EXC', err: 'EXC' });
        }
      }

      issueReadChunk();
    });
  }

  // Manual single-step read: each user tap reads EXACTLY ONE chunk!
  function runSingleStep() {
    var mode = getModeName();
    if (mode !== 'FILE') {
      emit({ op: 'STEP', result: 'FILE ONLY', err: '-' });
      return;
    }
    var myOpId = beginOp('STEP');
    if (myOpId < 0) {
      return;
    }
    var step = getChunkSize();
    var reqIdx = state.stepChunkIdx;
    var reqOff = state.stepOffset;
    var settled = false;

    emit({
      stage: 'REQUEST',
      chunk: 'step=' + reqIdx + ' off=' + reqOff,
      offset: reqOff + ' +' + step,
      cb: 'NONE'
    });
    armWatchdog(myOpId, 'STEP_' + reqIdx);

    try {
      file.readText({
        uri: FILE_URI_TEXT,
        position: reqOff,
        length: step,
        success: function (res) {
          if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          var txt = (res && typeof res.text === 'string') ? res.text : '';
          if (txt.length === 0) {
            endOp(myOpId, { stage: 'FINISH', cb: 'SUCCESS', result: 'EOF (RESET)', err: '-' });
            state.stepOffset = 0;
            state.stepChunkIdx = 0;
            return;
          }
          var v = verifyTextChunk(txt, reqOff, txt.length);
          var retLen = txt.length;
          txt = null;
          if (v.ok) {
            state.stepOffset += retLen;
            state.stepChunkIdx += 1;
          }
          endOp(myOpId, {
            stage: 'FINISH',
            cb: 'SUCCESS',
            result: v.ok ? 'STEP PASS' : 'MISMATCH',
            chunk: 'ok=' + state.stepChunkIdx + ' req=' + reqIdx,
            offset: reqOff + ' +' + retLen,
            total: state.stepOffset + ' B',
            err: v.ok ? '-' : v.reason
          });
        },
        fail: function (data, code) {
          if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          endOp(myOpId, { stage: 'FAIL', cb: 'FAIL', result: 'STEP FAIL', err: '' + (code !== undefined ? code : 'ERR') });
        },
        complete: function () {
          if (myOpId !== state.opId || state.destroyed) {
            return;
          }
          emit({ cb: 'COMPLETE' });
        }
      });
    } catch (e) {
      endOp(myOpId, { stage: 'FAIL', result: 'STEP EXC', err: 'EXC' });
    }
  }

  // Independent read-only random access test at [0, 4096, 8192, 16384, 24576, 28672]
  function runRandomAccess() {
    var mode = getModeName();
    if (mode !== 'FILE') {
      emit({ op: 'RAND', result: 'FILE ONLY', err: '-' });
      return;
    }
    var myOpId = beginOp('RAND');
    if (myOpId < 0) {
      return;
    }
    var testOff = RANDOM_OFFSETS[state.randIdx];
    state.randIdx = (state.randIdx + 1) % RANDOM_OFFSETS.length;

    queryFileSize(myOpId, FILE_URI_TEXT, function (actualLen, gErr) {
      if (actualLen <= 0) {
        endOp(myOpId, { stage: 'FINISH', result: 'NO FILE', err: gErr !== '-' ? gErr : 'EMPTY' });
        return;
      }
      if (testOff >= actualLen) {
        endOp(myOpId, {
          stage: 'FINISH',
          result: 'SKIP >LEN',
          offset: testOff + ' /' + actualLen,
          actual: actualLen + ' B',
          err: 'RANGE'
        });
        return;
      }
      var reqLen = Math.min(256, actualLen - testOff);
      var settled = false;
      emit({
        stage: 'REQUEST',
        offset: testOff + ' +' + reqLen,
        actual: actualLen + ' B',
        cb: 'NONE'
      });
      armWatchdog(myOpId, 'RAND_' + testOff);
      try {
        file.readText({
          uri: FILE_URI_TEXT,
          position: testOff,
          length: reqLen,
          success: function (res) {
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            var txt = (res && typeof res.text === 'string') ? res.text : '';
            var v = verifyTextChunk(txt, testOff, txt.length);
            var retLen = txt.length;
            txt = null;
            endOp(myOpId, {
              stage: 'FINISH',
              cb: 'SUCCESS',
              result: (v.ok && retLen > 0) ? 'RAND PASS' : 'MISMATCH',
              offset: testOff + ' +' + retLen,
              total: retLen + ' B',
              actual: actualLen + ' B',
              err: v.ok ? '-' : v.reason
            });
          },
          fail: function (data, code) {
            if (myOpId !== state.opId || state.destroyed || state.cancelled || settled) {
              return;
            }
            settled = true;
            clearWatchdog();
            endOp(myOpId, { stage: 'FAIL', cb: 'FAIL', result: 'RAND FAIL', err: '' + (code !== undefined ? code : 'ERR') });
          },
          complete: function () {
            if (myOpId !== state.opId || state.destroyed) {
              return;
            }
            emit({ cb: 'COMPLETE' });
          }
        });
      } catch (e) {
        endOp(myOpId, { stage: 'FAIL', result: 'RAND EXC', err: 'EXC' });
      }
    });
  }

  function runDelete() {
    var mode = getModeName();
    var myOpId = beginOp('DEL');
    if (myOpId < 0) {
      return;
    }
    state.stepOffset = 0;
    state.stepChunkIdx = 0;
    state.hasWrittenThisRun = false;

    if (mode === 'KV') {
      armWatchdog(myOpId, 'KV_DEL');
      storage.delete({
        key: KV_KEY,
        success: function () {
          clearWatchdog();
          endOp(myOpId, { stage: 'FINISH', cb: 'SUCCESS', result: 'DELETED', err: '-' });
        },
        fail: function (data, code) {
          clearWatchdog();
          endOp(myOpId, { stage: 'FAIL', cb: 'FAIL', result: 'FAIL', err: '' + (code !== undefined ? code : 'ERR') });
        }
      });
      return;
    }

    armWatchdog(myOpId, 'FILE_DEL');
    file.delete({
      uri: getUri(),
      success: function () {
        clearWatchdog();
        state.actualFileSize = -1;
        endOp(myOpId, { stage: 'FINISH', cb: 'SUCCESS', result: 'DELETED', actual: '-', err: '-' });
      },
      fail: function (data, code) {
        clearWatchdog();
        endOp(myOpId, { stage: 'FAIL', cb: 'FAIL', result: 'FAIL', err: '' + (code !== undefined ? code : 'ERR') });
      }
    });
  }

  return {
    getModeName: getModeName,
    getExpName: getExpName,
    getTargetLabel: function () { return formatSizeLabel(getTargetSize()); },
    getChunkLabel: function () { return formatSizeLabel(getChunkSize()); },
    nextExp: function () {
      if (state.busy) {
        return;
      }
      state.expIndex = (state.expIndex + 1) % EXP_MODES.length;
    },
    nextMode: function () {
      if (state.busy) {
        return;
      }
      state.hasWrittenThisRun = false;
      state.stepOffset = 0;
      state.stepChunkIdx = 0;
      state.modeIndex = (state.modeIndex + 1) % 3;
    },
    nextSize: function () {
      if (state.busy) {
        return;
      }
      state.hasWrittenThisRun = false;
      state.stepOffset = 0;
      state.stepChunkIdx = 0;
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
      state.stepOffset = 0;
      state.stepChunkIdx = 0;
      state.chunkSizeIndex = (state.chunkSizeIndex + 1) % CHUNK_SIZES.length;
    },
    resetStep: function () {
      state.stepOffset = 0;
      state.stepChunkIdx = 0;
    },
    write: runWrite,
    read: runRead,
    stepRead: runSingleStep,
    randomRead: runRandomAccess,
    remove: runDelete,
    cancel: function () {
      state.cancelled = true;
      state.opId += 1;
      clearTimers();
      state.busy = false;
      emit({ stage: 'FINISH', result: 'CANCELLED', err: '-' });
    },
    destroy: function () {
      state.cancelled = true;
      state.destroyed = true;
      state.opId += 1;
      clearTimers();
      state.busy = false;
    }
  };
}
