import geolocation from '@system.geolocation';

var DEG_TO_RAD = Math.PI / 180.0;
var EARTH_R_M = 6371000.0;
var WEAK_TIMEOUT_MS = 8000;
var STALE_TIMEOUT_MS = 12000;
var UI_REFRESH_MS = 1000;

function haversineM(lat1, lon1, lat2, lon2) {
  var dLat = (lat2 - lat1) * DEG_TO_RAD;
  var dLon = (lon2 - lon1) * DEG_TO_RAD;
  var a = Math.sin(dLat * 0.5) * Math.sin(dLat * 0.5) +
    Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) *
    Math.sin(dLon * 0.5) * Math.sin(dLon * 0.5);
  return EARTH_R_M * 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(a < 1 ? 1 - a : 0));
}

function isValidCoord(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') {
    return false;
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return false;
  }
  if (lat === 0 && lon === 0) {
    return false;
  }
  return true;
}

export function createGpsProbe(onUiUpdate) {
  var state = {
    active: false,
    destroyed: false,
    status: 'WAITING GPS',
    statusColor: '#FFB547',
    validFixes: 0,
    invalidFixes: 0,
    lastLat: null,
    lastLon: null,
    lastRawTime: 0,
    lastRxTime: 0,
    lastAcc: -1,
    minAcc: -1,
    maxAcc: -1,
    sumIntervalMs: 0,
    intervalCount: 0,
    maxGapMs: 0,
    totalDistM: 0,
    estSpeedKmh: 0,
    sessionStartMs: 0,
    lastErr: '-',
    tickTimer: null,
    lastUiPushMs: 0
  };

  function clearTick() {
    if (state.tickTimer !== null) {
      clearTimeout(state.tickTimer);
      state.tickTimer = null;
    }
  }

  function buildSnapshot() {
    var now = Date.now();
    var elapsedS = state.sessionStartMs > 0 ? Math.floor((now - state.sessionStartMs) / 1000) : 0;
    var avgInt = state.intervalCount > 0 ? (state.sumIntervalMs / state.intervalCount / 1000).toFixed(1) + 's' : '--';
    var lastFixAge = state.lastRxTime > 0 ? Math.floor((now - state.lastRxTime) / 1000) + 's ago' : '--';
    var maxGap = state.maxGapMs > 0 ? (state.maxGapMs / 1000).toFixed(1) + 's' : '--';

    // Determine stale/weak transitions based on actual receive time
    if (state.active && state.validFixes > 0) {
      var ageMs = now - state.lastRxTime;
      if (ageMs >= STALE_TIMEOUT_MS) {
        state.status = 'GPS STALE';
        state.statusColor = '#FF5252';
      } else if (ageMs >= WEAK_TIMEOUT_MS) {
        state.status = 'GPS WEAK';
        state.statusColor = '#FFB547';
      } else if (state.lastAcc > 30) {
        state.status = 'GPS WEAK';
        state.statusColor = '#FFB547';
      } else {
        state.status = 'GPS ACTIVE';
        state.statusColor = '#42E6A4';
      }
    }

    return {
      status: state.status,
      statusColor: state.statusColor,
      fixes: '' + state.validFixes,
      invalidFixes: '' + state.invalidFixes,
      acc: state.lastAcc >= 0 ? Math.round(state.lastAcc) + ' m' : '--',
      minAcc: state.minAcc >= 0 ? Math.round(state.minAcc) + ' m' : '--',
      maxAcc: state.maxAcc >= 0 ? Math.round(state.maxAcc) + ' m' : '--',
      lastFix: lastFixAge,
      interval: avgInt,
      maxGap: maxGap,
      distance: state.totalDistM >= 1000 ? (state.totalDistM / 1000).toFixed(2) + ' km' : Math.round(state.totalDistM) + ' m',
      speed: state.estSpeedKmh.toFixed(1) + ' km/h',
      elapsed: elapsedS + ' s',
      error: state.lastErr,
      lat: state.lastLat !== null ? state.lastLat.toFixed(6) : '--',
      lon: state.lastLon !== null ? state.lastLon.toFixed(6) : '--',
      rawTs: state.lastRawTime > 0 ? '' + state.lastRawTime : '--',
      rxTs: state.lastRxTime > 0 ? '' + state.lastRxTime : '--'
    };
  }

  function pushUi(force) {
    if (state.destroyed || typeof onUiUpdate !== 'function') {
      return;
    }
    var now = Date.now();
    if (!force && (now - state.lastUiPushMs) < UI_REFRESH_MS) {
      return;
    }
    state.lastUiPushMs = now;
    onUiUpdate(buildSnapshot());
  }

  function scheduleTick() {
    clearTick();
    if (!state.active || state.destroyed) {
      return;
    }
    state.tickTimer = setTimeout(function () {
      state.tickTimer = null;
      if (!state.active || state.destroyed) {
        return;
      }
      pushUi(true);
      scheduleTick();
    }, UI_REFRESH_MS);
  }

  function handleLocation(data) {
    if (!state.active || state.destroyed) {
      return;
    }
    var rxNow = Date.now();
    if (!data || !isValidCoord(data.latitude, data.longitude)) {
      state.invalidFixes += 1;
      pushUi(false);
      return;
    }
    var rawTs = (typeof data.time === 'number' && data.time > 0) ? data.time : 0;
    // Reject duplicate or backward timestamps when available
    if (rawTs > 0 && state.lastRawTime > 0 && rawTs <= state.lastRawTime) {
      state.invalidFixes += 1;
      pushUi(false);
      return;
    }

    if (state.lastRxTime > 0) {
      var gapMs = rxNow - state.lastRxTime;
      state.sumIntervalMs += gapMs;
      state.intervalCount += 1;
      if (gapMs > state.maxGapMs) {
        state.maxGapMs = gapMs;
      }
      if (state.lastLat !== null && state.lastLon !== null && gapMs > 0) {
        var stepM = haversineM(state.lastLat, state.lastLon, data.latitude, data.longitude);
        if (stepM >= 1 && stepM < 500) {
          state.totalDistM += stepM;
          state.estSpeedKmh = (stepM / (gapMs / 1000)) * 3.6;
        }
      }
    }

    state.lastLat = data.latitude;
    state.lastLon = data.longitude;
    state.lastRawTime = rawTs;
    state.lastRxTime = rxNow;
    state.validFixes += 1;
    state.lastErr = '-';

    // Do NOT read undeclared data.speed property!
    if (typeof data.accuracy === 'number' && data.accuracy >= 0) {
      state.lastAcc = data.accuracy;
      if (state.minAcc < 0 || data.accuracy < state.minAcc) {
        state.minAcc = data.accuracy;
      }
      if (state.maxAcc < 0 || data.accuracy > state.maxAcc) {
        state.maxAcc = data.accuracy;
      }
    }

    state.status = (state.lastAcc > 30) ? 'GPS WEAK' : 'GPS ACTIVE';
    state.statusColor = (state.lastAcc > 30) ? '#FFB547' : '#42E6A4';
    pushUi(false);
  }

  function start() {
    // Prevent duplicate subscriptions on repeated START!
    if (state.active || state.destroyed) {
      return;
    }
    if (!geolocation || typeof geolocation.subscribe !== 'function') {
      state.status = 'GPS ERROR';
      state.statusColor = '#FF5252';
      state.lastErr = 'NO_API';
      pushUi(true);
      return;
    }
    state.active = true;
    state.sessionStartMs = Date.now();
    state.status = 'WAITING GPS';
    state.statusColor = '#FFB547';
    state.lastErr = '-';
    pushUi(true);
    scheduleTick();

    try {
      geolocation.subscribe({
        coordType: 'wgs84',
        success: function (data) {
          handleLocation(data);
        },
        fail: function (data, code) {
          if (!state.active || state.destroyed) {
            return;
          }
          var errStr = '' + (code !== undefined ? code : 'ERR');
          if (code === 601 || code === 201 || code === 800) {
            state.status = 'PERMISSION DENIED';
          } else {
            state.status = 'GPS ERROR';
          }
          state.statusColor = '#FF5252';
          state.lastErr = errStr;
          pushUi(true);
        }
      });
    } catch (e) {
      state.active = false;
      clearTick();
      state.status = 'GPS ERROR';
      state.statusColor = '#FF5252';
      state.lastErr = 'EXC';
      pushUi(true);
    }
  }

  function stop() {
    clearTick();
    if (state.active) {
      state.active = false;
      try {
        if (geolocation && typeof geolocation.unsubscribe === 'function') {
          geolocation.unsubscribe();
        }
      } catch (e) {}
    }
    state.status = 'GPS STOPPED';
    state.statusColor = '#A0A7B0';
    pushUi(true);
  }

  function reset() {
    stop();
    state.validFixes = 0;
    state.invalidFixes = 0;
    state.lastLat = null;
    state.lastLon = null;
    state.lastRawTime = 0;
    state.lastRxTime = 0;
    state.lastAcc = -1;
    state.minAcc = -1;
    state.maxAcc = -1;
    state.sumIntervalMs = 0;
    state.intervalCount = 0;
    state.maxGapMs = 0;
    state.totalDistM = 0;
    state.estSpeedKmh = 0;
    state.sessionStartMs = 0;
    state.lastErr = '-';
    state.status = 'WAITING GPS';
    state.statusColor = '#FFB547';
    pushUi(true);
  }

  return {
    start: start,
    stop: stop,
    reset: reset,
    refresh: function () { pushUi(true); },
    destroy: function () {
      state.destroyed = true;
      clearTick();
      if (state.active) {
        state.active = false;
        try {
          if (geolocation && typeof geolocation.unsubscribe === 'function') {
            geolocation.unsubscribe();
          }
        } catch (e) {}
      }
      state.lastLat = null;
      state.lastLon = null;
    }
  };
}

