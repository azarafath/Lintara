// Cooperative ES5 Cloud-to-Watch Transfer Engine (Phase 1.5B.2).
// Single active transfer, single network request in flight, single fs op in flight.
import fetch from '@system.fetch';
import storageKv from '@system.storage';
import { TRANSFER_CONFIG } from './TransferConfig.js';
import { decodeBase64 } from './Base64Decoder.js';
import { crc32BytesHex, crc32Finalize, crc32Hex, crc32Init, crc32Update } from './CRC32.js';
import { createBinaryStorage } from './BinaryStorage.js';

function validateManifest(m, maxSize) {
  if (!m || typeof m !== 'object') { return 'MANIFEST_EMPTY'; }
  if (m.v !== 1) { return 'BAD_VERSION'; }
  if (m.encoding !== 'base64') { return 'BAD_ENC'; }
  if (m.format !== 'int16le') { return 'BAD_FMT'; }
  if (typeof m.id !== 'string' || m.id.length === 0 || m.id.indexOf('..') >= 0 || m.id.indexOf('/') >= 0) {
    return 'BAD_ID';
  }
  if (typeof m.size !== 'number' || m.size <= 0 || m.size > maxSize) { return 'BAD_SIZE'; }
  if (typeof m.chunkSize !== 'number' || m.chunkSize <= 0 || m.chunkSize > 8192) { return 'BAD_CSIZE'; }
  if (typeof m.count !== 'number' || m.count <= 0) { return 'BAD_COUNT'; }
  var expectedCount = Math.ceil(m.size / m.chunkSize);
  if (m.count !== expectedCount) { return 'COUNT_MISMATCH'; }
  if (typeof m.crc32 !== 'string' || m.crc32.length !== 8) { return 'BAD_CRC'; }
  if (!m.chunkCrc || m.chunkCrc.length !== m.count) { return 'BAD_CCRC'; }
  return null;
}

function joinUrl(base, path) {
  var b = base || '';
  while (b.length > 0 && b.charAt(b.length - 1) === '/') {
    b = b.slice(0, b.length - 1);
  }
  var p = path || '';
  if (p.length > 0 && p.charAt(0) !== '/') {
    p = '/' + p;
  }
  return b + p;
}

function pad4(n) {
  var s = '' + n;
  while (s.length < 4) { s = '0' + s; }
  return s;
}

function trimStr(s) {
  if (typeof s !== 'string') { return ''; }
  return s.replace(/^\s+|\s+$/g, '');
}

export function createTransferEngine(onUpdate) {
  var storage = createBinaryStorage(TRANSFER_CONFIG);
  var state = {
    busy: false,
    destroyed: false,
    cancelled: false,
    opId: 0,
    schedTimer: null,
    netTimer: null,
    manifest: null,
    lastValidSize: 0,
    lastValidCrc: '-'
  };

  function clearTimers() {
    if (state.schedTimer !== null) {
      clearTimeout(state.schedTimer);
      state.schedTimer = null;
    }
    if (state.netTimer !== null) {
      clearTimeout(state.netTimer);
      state.netTimer = null;
    }
  }

  function clearNetTimer() {
    if (state.netTimer !== null) {
      clearTimeout(state.netTimer);
      state.netTimer = null;
    }
  }

  function saveMeta(id, size, crc) {
    if (!storageKv || typeof storageKv.set !== 'function') { return; }
    try {
      storageKv.set({
        key: TRANSFER_CONFIG.META_KEY,
        value: JSON.stringify({ id: id, size: size, crc32: crc })
      });
    } catch (e) {}
  }

  function loadMeta(cb) {
    if (!storageKv || typeof storageKv.get !== 'function') {
      cb(null);
      return;
    }
    try {
      storageKv.get({
        key: TRANSFER_CONFIG.META_KEY,
        success: function (val) {
          if (typeof val !== 'string' || val.length === 0) { cb(null); return; }
          try { cb(JSON.parse(val)); } catch (pe) { cb(null); }
        },
        fail: function () { cb(null); }
      });
    } catch (e) {
      cb(null);
    }
  }

  function emit(patch) {
    if (!state.destroyed && typeof onUpdate === 'function') {
      onUpdate(patch);
    }
  }

  function schedule(myOpId, delayMs, fn) {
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
    }, delayMs);
  }

  function httpGet(myOpId, url, responseType, cb) {
    if (!fetch || typeof fetch.fetch !== 'function') {
      cb({ ok: false, http: 0, data: null, err: 'NO_FETCH', retryable: false });
      return;
    }
    var settled = false;
    var t0 = Date.now();
    clearNetTimer();
    state.netTimer = setTimeout(function () {
      state.netTimer = null;
      if (myOpId !== state.opId || state.destroyed || settled) {
        return;
      }
      settled = true;
      cb({ ok: false, http: 0, data: null, err: 'NET_TIMEOUT', ms: Date.now() - t0, retryable: true });
    }, TRANSFER_CONFIG.NET_TIMEOUT_MS);

    try {
      fetch.fetch({
        url: url,
        method: 'GET',
        responseType: responseType,
        success: function (res) {
          if (myOpId !== state.opId || state.destroyed || settled) {
            return;
          }
          settled = true;
          clearNetTimer();
          var code = (res && typeof res.code === 'number') ? res.code : 0;
          var ok = (code >= 200 && code < 300);
          cb({ ok: ok, http: code, data: res ? res.data : null, err: ok ? '-' : 'HTTP_' + code, ms: Date.now() - t0, retryable: (code >= 500 || code === 0) });
        },
        fail: function (data, code) {
          if (myOpId !== state.opId || state.destroyed || settled) {
            return;
          }
          settled = true;
          clearNetTimer();
          cb({ ok: false, http: 0, data: null, err: '' + (code !== undefined ? code : 'NET_FAIL'), ms: Date.now() - t0, retryable: true });
        }
      });
    } catch (e) {
      if (settled) { return; }
      settled = true;
      clearNetTimer();
      cb({ ok: false, http: 0, data: null, err: 'EXC', ms: Date.now() - t0, retryable: false });
    }
  }

  function startTransfer(sizeKey, profileKey) {
    if (state.busy || state.destroyed) {
      return;
    }
    clearTimers();
    state.busy = true;
    state.cancelled = false;
    state.opId += 1;
    var myOpId = state.opId;
    var pkgId = 'test-' + sizeKey + '-' + profileKey.toLowerCase();
    var baseUrl = TRANSFER_CONFIG.BASE_URL;
    var tStart = Date.now();
    var netMs = 0;
    var decMs = 0;
    var fsMs = 0;
    var verMs = 0;
    var retries = 0;
    var receivedB = 0;
    var storedB = 0;
    var lastOp = 'INIT';
    var streamCrc = crc32Init();

    function finishErr(statusLabel, errCode, httpCode) {
      if (myOpId !== state.opId || state.destroyed) { return; }
      clearTimers();
      state.busy = false;
      emit({
        status: statusLabel,
        statusColor: '#FF5252',
        http: httpCode ? '' + httpCode : '--',
        err: errCode,
        lastOp: lastOp,
        netMs: netMs + 'ms',
        decMs: decMs + 'ms',
        fsMs: fsMs + 'ms',
        verMs: verMs + 'ms',
        time: (Date.now() - tStart) + ' ms',
        retries: '' + retries
      });
    }

    emit({
      status: 'FETCH_MANIFEST',
      statusColor: '#FFB547',
      chunk: '0/0',
      received: '0 B',
      stored: '0 B',
      verify: '--',
      time: '0 ms',
      err: '-',
      http: '--',
      expCrc: '-',
      actCrc: '-',
      lastOp: 'MANIFEST',
      retries: '0',
      throughput: '--'
    });

    var manifestUrl = joinUrl(baseUrl, '/manifests/' + pkgId + '.json');
    httpGet(myOpId, manifestUrl, 'json', function (res) {
      netMs += (res.ms || 0);
      lastOp = 'MANIFEST';
      if (!res.ok) {
        finishErr('FAILED', res.err, res.http);
        return;
      }
      var manifest = res.data;
      if (typeof manifest === 'string') {
        try { manifest = JSON.parse(manifest); } catch (pe) { finishErr('FAILED', 'BAD_JSON', res.http); return; }
      }
      var mErr = validateManifest(manifest, TRANSFER_CONFIG.MAX_FILE_SIZE);
      if (mErr !== null) {
        finishErr('FAILED', mErr, res.http);
        return;
      }
      state.manifest = manifest;
      emit({
        status: 'FETCH_CHUNK',
        http: '' + res.http,
        expCrc: manifest.crc32,
        chunk: '0/' + manifest.count
      });

      var idx = 0;
      var chunkRetries = 0;

      function processNextChunk() {
        if (myOpId !== state.opId || state.destroyed || state.cancelled) {
          finishErr('CANCELLED', 'CANCEL', 0);
          return;
        }
        if (idx >= manifest.count) {
          // Verify stream CRC first, then full independent storage read-back + CRC32!
          var streamHex = crc32Hex(crc32Finalize(streamCrc));
          if (streamHex !== manifest.crc32) {
            finishErr('FAILED', 'STREAM_CRC', 200);
            return;
          }
          lastOp = 'VERIFY_STORAGE';
          emit({ status: 'VERIFY_STORAGE', statusColor: '#FFB547', chunk: manifest.count + '/' + manifest.count, stored: storedB + ' B' });
          var vt0 = Date.now();
          storage.verifyFileCrc(
            TRANSFER_CONFIG.TEMP_URI,
            manifest.size,
            manifest.crc32,
            function () { return myOpId !== state.opId || state.destroyed || state.cancelled; },
            function (vRes) {
              verMs = Date.now() - vt0;
              if (!vRes.ok) {
                finishErr('FAILED', vRes.error, 200);
                return;
              }
              lastOp = 'PROMOTE';
              storage.promoteTemp(TRANSFER_CONFIG.TEMP_URI, TRANSFER_CONFIG.FINAL_URI, function (pOk, pErr) {
                if (myOpId !== state.opId || state.destroyed) { return; }
                var totalMs = Math.max(1, Date.now() - tStart);
                var bps = Math.round((manifest.size * 1000) / totalMs);
                clearTimers();
                state.busy = false;
                if (pOk) {
                  state.lastValidSize = manifest.size;
                  state.lastValidCrc = vRes.crc;
                  saveMeta(manifest.id, manifest.size, vRes.crc);
                }
                emit({
                  status: pOk ? 'COMPLETE' : 'PROMOTE_FAIL',
                  statusColor: pOk ? '#42E6A4' : '#FFB547',
                  chunk: manifest.count + '/' + manifest.count,
                  received: receivedB + ' B',
                  stored: vRes.actualSize + ' B',
                  verify: pOk ? 'PASS' : 'TEMP PASS',
                  actCrc: vRes.crc,
                  time: totalMs + ' ms',
                  netMs: netMs + 'ms',
                  decMs: decMs + 'ms',
                  fsMs: fsMs + 'ms',
                  verMs: verMs + 'ms',
                  throughput: bps + ' B/s',
                  retries: '' + retries,
                  lastOp: pOk ? 'COMPLETE' : 'PROMOTE:' + pErr,
                  err: pOk ? '-' : pErr
                });
              });
            }
          );
          return;
        }

        var chunkUrl = joinUrl(baseUrl, '/payloads/' + manifest.id + '/' + pad4(idx) + '.txt');
        lastOp = 'GET ' + pad4(idx);
        httpGet(myOpId, chunkUrl, 'text', function (cRes) {
          netMs += (cRes.ms || 0);
          if (!cRes.ok) {
            if (cRes.retryable && chunkRetries < TRANSFER_CONFIG.MAX_RETRIES) {
              chunkRetries += 1;
              retries += 1;
              schedule(myOpId, TRANSFER_CONFIG.RETRY_DELAY_MS, processNextChunk);
              return;
            }
            finishErr(cRes.err === 'NET_TIMEOUT' ? 'TIMEOUT' : 'FAILED', cRes.err, cRes.http);
            return;
          }
          chunkRetries = 0;

          // Decode Base64
          var dt0 = Date.now();
          var dec = decodeBase64(typeof cRes.data === 'string' ? cRes.data : '');
          decMs += (Date.now() - dt0);
          if (!dec.ok) {
            finishErr('FAILED', dec.error, cRes.http);
            return;
          }
          // Verify chunk CRC32
          var cHex = crc32BytesHex(dec.bytes, dec.length);
          if (cHex !== manifest.chunkCrc[idx]) {
            dec.bytes = null;
            finishErr('FAILED', 'CHUNK_CRC_' + idx, cRes.http);
            return;
          }
          receivedB += dec.length;
          streamCrc = crc32Update(streamCrc, dec.bytes, dec.length);

          // Write decoded chunk to temporary .part file (never append on uncertain offset)
          var wt0 = Date.now();
          var writeOffset = storedB;
          lastOp = 'WRITE ' + pad4(idx);
          storage.writeChunk(TRANSFER_CONFIG.TEMP_URI, dec.bytes, writeOffset, (writeOffset > 0), function (wOk, wErr) {
            dec.bytes = null;
            fsMs += (Date.now() - wt0);
            if (!wOk) {
              finishErr(wErr === 'FS_TIMEOUT' ? 'TIMEOUT' : 'FAILED', 'FS_' + wErr, cRes.http);
              return;
            }
            storedB += dec.length;
            idx += 1;
            emit({
              chunk: idx + '/' + manifest.count,
              received: receivedB + ' B',
              stored: storedB + ' B',
              retries: '' + retries,
              lastOp: 'OK ' + pad4(idx - 1)
            });
            schedule(myOpId, TRANSFER_CONFIG.SCHEDULE_DELAY_MS, processNextChunk);
          });
        });
      }

      schedule(myOpId, TRANSFER_CONFIG.SCHEDULE_DELAY_MS, processNextChunk);
    });
  }

  function checkHealth() {
    if (state.busy || state.destroyed) {
      return;
    }
    clearTimers();
    state.busy = true;
    state.cancelled = false;
    state.opId += 1;
    var myOpId = state.opId;
    var url = joinUrl(TRANSFER_CONFIG.BASE_URL, '/health.txt');
    emit({
      status: 'HEALTH CHECK',
      statusColor: '#FFB547',
      http: '--',
      received: '0 B',
      verify: '--',
      time: '0 ms',
      err: '-',
      lastOp: 'HEALTH'
    });
    httpGet(myOpId, url, 'text', function (res) {
      if (myOpId !== state.opId || state.destroyed) { return; }
      state.busy = false;
      var raw = (typeof res.data === 'string') ? res.data : '';
      var trimmed = trimStr(raw);
      var match = res.ok && trimmed === 'LINTARA_OK';
      emit({
        status: match ? 'HEALTH OK' : 'HEALTH FAIL',
        statusColor: match ? '#42E6A4' : '#FF5252',
        http: res.http ? '' + res.http : '--',
        received: raw.length + ' B',
        verify: match ? 'MATCH' : 'MISMATCH',
        time: (res.ms || 0) + ' ms',
        err: res.ok ? (match ? '-' : 'BAD_BODY') : res.err,
        lastOp: 'HEALTH'
      });
    });
  }

  function probeHttpSize(sizeBytes) {
    if (state.busy || state.destroyed) {
      return;
    }
    clearTimers();
    state.busy = true;
    state.cancelled = false;
    state.opId += 1;
    var myOpId = state.opId;
    var url = joinUrl(TRANSFER_CONFIG.BASE_URL, '/probes/probe_' + sizeBytes + '.txt');
    emit({ status: 'PROBING ' + sizeBytes + 'B', statusColor: '#FFB547', err: '-', lastOp: 'PROBE' });
    httpGet(myOpId, url, 'text', function (res) {
      if (myOpId !== state.opId || state.destroyed) { return; }
      state.busy = false;
      var len = (res.ok && typeof res.data === 'string') ? res.data.length : 0;
      var ok = res.ok && len === sizeBytes;
      emit({
        status: ok ? 'PROBE PASS' : 'PROBE FAIL',
        statusColor: ok ? '#42E6A4' : '#FF5252',
        http: res.http ? '' + res.http : '--',
        received: len + ' B',
        time: (res.ms || 0) + ' ms',
        verify: ok ? 'SIZE OK' : 'MISMATCH',
        err: res.ok ? (ok ? '-' : 'LEN_' + len) : res.err
      });
    });
  }

  function verifyStoredOffline() {
    if (state.busy || state.destroyed) {
      return;
    }
    clearTimers();
    state.busy = true;
    state.cancelled = false;
    state.opId += 1;
    var myOpId = state.opId;

    function runVerify(expSize, expCrc) {
      if (myOpId !== state.opId || state.destroyed) { return; }
      if (expSize <= 0) {
        storage.getFileSize(TRANSFER_CONFIG.FINAL_URI, function (sz, gErr) {
          if (myOpId !== state.opId || state.destroyed) { return; }
          state.busy = false;
          emit({
            status: sz > 0 ? 'NO META ' + sz + 'B' : 'NO FILE',
            statusColor: '#FFB547',
            stored: sz > 0 ? sz + ' B' : '0 B',
            verify: sz > 0 ? 'UNVERIFIED' : '--',
            err: sz > 0 ? 'NO_META' : gErr,
            lastOp: 'VERIFY_OFFLINE'
          });
        });
        return;
      }
      var vt0 = Date.now();
      emit({ status: 'VERIFYING...', statusColor: '#FFB547', expCrc: expCrc || '-', lastOp: 'VERIFY_OFFLINE' });
      storage.verifyFileCrc(
        TRANSFER_CONFIG.FINAL_URI,
        expSize,
        expCrc,
        function () { return myOpId !== state.opId || state.destroyed || state.cancelled; },
        function (vRes) {
          if (myOpId !== state.opId || state.destroyed) { return; }
          state.busy = false;
          emit({
            status: vRes.ok ? 'OFFLINE PASS' : 'VERIFY FAIL',
            statusColor: vRes.ok ? '#42E6A4' : '#FF5252',
            stored: vRes.actualSize >= 0 ? vRes.actualSize + ' B' : '0 B',
            verify: vRes.ok ? 'PASS' : 'FAIL',
            expCrc: expCrc || '-',
            actCrc: vRes.crc,
            verMs: (Date.now() - vt0) + 'ms',
            err: vRes.error
          });
        }
      );
    }

    if (state.lastValidSize > 0 && state.lastValidCrc !== '-') {
      runVerify(state.lastValidSize, state.lastValidCrc);
      return;
    }
    loadMeta(function (meta) {
      if (meta && typeof meta.size === 'number' && meta.size > 0 && typeof meta.crc32 === 'string') {
        state.lastValidSize = meta.size;
        state.lastValidCrc = meta.crc32;
        runVerify(meta.size, meta.crc32);
      } else {
        runVerify(0, '');
      }
    });
  }

  return {
    health: checkHealth,
    start: startTransfer,
    probe: probeHttpSize,
    verifyOffline: verifyStoredOffline,
    cancel: function () {
      state.cancelled = true;
      state.opId += 1;
      clearTimers();
      state.busy = false;
      emit({ status: 'CANCELLED', statusColor: '#FFB547', lastOp: 'CANCEL' });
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

