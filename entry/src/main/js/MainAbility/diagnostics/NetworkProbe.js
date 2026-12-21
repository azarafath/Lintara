import fetch from '@system.fetch';

var WATCHDOG_MS = 15000;

// Independently verified public static HTTPS endpoints (no auth, no personal data sent)
export var NETWORK_ENDPOINTS = {
  TEST1: {
    id: 'TEST1',
    label: 'HTTPS GET',
    url: 'https://example.com/',
    responseType: 'text'
  },
  TEST2: {
    id: 'TEST2',
    label: 'JSON GET',
    url: 'https://jsonplaceholder.typicode.com/todos/1',
    responseType: 'json'
  },
  TEST3: {
    id: 'TEST3',
    label: 'TEXT GET',
    url: 'https://www.cloudflare.com/cdn-cgi/trace',
    responseType: 'text'
  }
};

function interpretError(code) {
  if (code === 'NO_API') { return 'API unavailable'; }
  if (code === 'TIMEOUT') { return 'Timeout (15s)'; }
  if (code === 'EXC') { return 'JS exception'; }
  if (code === '-6' || code === -6) { return 'Proxy/socket err'; }
  if (code === '200' || code === 200) { return 'HTTP 200'; }
  return 'Native fail';
}

function measureData(data) {
  if (data === null || data === undefined) {
    return { type: 'none', size: 0, text: '' };
  }
  if (typeof data === 'string') {
    return { type: 'string', size: data.length, text: data };
  }
  if (typeof data === 'object') {
    try {
      var s = JSON.stringify(data);
      return { type: 'object', size: s.length, text: s };
    } catch (e) {
      return { type: 'object', size: -1, text: '[obj]' };
    }
  }
  var asStr = '' + data;
  return { type: typeof data, size: asStr.length, text: asStr };
}

export function createNetworkProbe(onUpdate) {
  var state = {
    busy: false,
    destroyed: false,
    opId: 0,
    watchdogTimer: null
  };

  function clearWatchdog() {
    if (state.watchdogTimer !== null) {
      clearTimeout(state.watchdogTimer);
      state.watchdogTimer = null;
    }
  }

  function emit(info) {
    if (!state.destroyed && typeof onUpdate === 'function') {
      onUpdate(info);
    }
  }

  function runTest(testKey) {
    if (state.busy || state.destroyed) {
      return;
    }
    var cfg = NETWORK_ENDPOINTS[testKey];
    if (!cfg) {
      return;
    }

    state.busy = true;
    state.opId += 1;
    var myOpId = state.opId;
    var startTs = Date.now();
    var settled = false;
    var completeSeen = false;

    emit({
      status: 'WAITING...',
      statusColor: '#FFB547',
      mode: cfg.label,
      testId: cfg.id,
      url: cfg.url,
      http: '--',
      size: '--',
      time: '--',
      cb: 'REQUESTED',
      rawErr: '-',
      rawMsg: '-',
      note: 'In flight',
      respType: '-',
      startTs: '' + startTs,
      endTs: '-'
    });

    if (!fetch || typeof fetch.fetch !== 'function') {
      state.busy = false;
      emit({
        status: 'API UNAVAIL',
        statusColor: '#FF5252',
        cb: 'NONE',
        rawErr: 'NO_API',
        rawMsg: '@system.fetch missing',
        note: interpretError('NO_API'),
        endTs: '' + Date.now(),
        time: (Date.now() - startTs) + ' ms'
      });
      return;
    }

    clearWatchdog();
    state.watchdogTimer = setTimeout(function () {
      state.watchdogTimer = null;
      if (myOpId !== state.opId || state.destroyed || settled) {
        return;
      }
      settled = true;
      state.busy = false;
      var endTs = Date.now();
      emit({
        status: 'TIMEOUT',
        statusColor: '#FF5252',
        cb: completeSeen ? 'COMPLETE' : 'TIMEOUT',
        rawErr: 'TIMEOUT',
        rawMsg: 'No callback in 15s',
        note: interpretError('TIMEOUT'),
        endTs: '' + endTs,
        time: (endTs - startTs) + ' ms'
      });
    }, WATCHDOG_MS);

    try {
      fetch.fetch({
        url: cfg.url,
        method: 'GET',
        responseType: cfg.responseType,
        success: function (res) {
          if (myOpId !== state.opId || state.destroyed || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          state.busy = false;
          var endTs = Date.now();
          var httpCode = (res && typeof res.code === 'number') ? res.code : -1;
          var measured = measureData(res ? res.data : null);
          var ok = (httpCode >= 200 && httpCode < 300 && measured.size > 0);
          var note = ok ? 'OK' : ('HTTP ' + httpCode);

          // Test 2 JSON structure check (safe parsing for string or object)
          if (ok && cfg.id === 'TEST2') {
            var parsed = null;
            if (measured.type === 'object' && res && res.data) {
              parsed = res.data;
            } else if (measured.type === 'string') {
              try {
                parsed = JSON.parse(measured.text);
              } catch (pe) {
                ok = false;
                note = 'JSON parse err';
              }
            }
            if (parsed && parsed.id === 1) {
              note = 'JSON id=1 OK';
            } else if (ok) {
              ok = false;
              note = 'Missing id=1';
            }
          } else if (ok && cfg.id === 'TEST3') {
            if (measured.text.indexOf('fl=') >= 0 || measured.text.indexOf('ts=') >= 0) {
              note = 'TRACE TEXT OK';
            } else {
              note = 'Unexpected txt';
            }
          }

          emit({
            status: ok ? 'PASS' : 'BAD RESP',
            statusColor: ok ? '#42E6A4' : '#FF5252',
            http: '' + httpCode,
            size: measured.size >= 0 ? measured.size + ' B' : 'N/A',
            time: (endTs - startTs) + ' ms',
            cb: completeSeen ? 'SUCCESS+COMP' : 'SUCCESS',
            respType: measured.type,
            rawErr: '-',
            rawMsg: '-',
            note: note,
            endTs: '' + endTs
          });
        },
        fail: function (data, code) {
          if (myOpId !== state.opId || state.destroyed || settled) {
            return;
          }
          settled = true;
          clearWatchdog();
          state.busy = false;
          var endTs = Date.now();
          var errCode = (code !== undefined && code !== null) ? ('' + code) : 'ERR';
          var errMsg = (data !== undefined && data !== null) ? ('' + data).slice(0, 48) : '-';
          emit({
            status: 'FAIL',
            statusColor: '#FF5252',
            http: '--',
            size: '--',
            time: (endTs - startTs) + ' ms',
            cb: completeSeen ? 'FAIL+COMP' : 'FAIL',
            rawErr: errCode,
            rawMsg: errMsg,
            note: interpretError(errCode),
            endTs: '' + endTs
          });
        },
        complete: function () {
          if (myOpId !== state.opId || state.destroyed) {
            return;
          }
          completeSeen = true;
          if (settled) {
            emit({ cb: 'COMPLETE' });
          }
        }
      });
    } catch (err) {
      if (settled) {
        return;
      }
      settled = true;
      clearWatchdog();
      state.busy = false;
      var endTs = Date.now();
      var em = (err && err.message) ? ('' + err.message).slice(0, 48) : 'exception';
      emit({
        status: 'EXC',
        statusColor: '#FF5252',
        cb: 'NONE',
        rawErr: 'EXC',
        rawMsg: em,
        note: interpretError('EXC'),
        endTs: '' + endTs,
        time: (endTs - startTs) + ' ms'
      });
    }
  }

  return {
    runTest: runTest,
    reset: function () {
      if (state.busy) {
        return;
      }
      clearWatchdog();
      emit({
        status: 'IDLE',
        statusColor: '#A0A7B0',
        mode: 'HTTPS GET',
        testId: '-',
        url: '-',
        http: '--',
        size: '--',
        time: '--',
        cb: '--',
        respType: '-',
        rawErr: '-',
        rawMsg: '-',
        note: '-',
        startTs: '-',
        endTs: '-'
      });
    },
    destroy: function () {
      state.destroyed = true;
      state.opId += 1;
      clearWatchdog();
      state.busy = false;
    }
  };
}

