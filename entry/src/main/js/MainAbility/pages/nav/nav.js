import router from '@system.router';
import geolocation from '@system.geolocation';
import kv from '@system.storage';
import vibrator from '@system.vibrator';
import { DEMO_META, DEMO_ROUTE, DEMO_SEGS, DEMO_TURNS } from '../../data/trunojoyo_data.js';

var TURN_NAMES = ['STRAIGHT', 'LEFT', 'RIGHT', 'SLIGHT L', 'SLIGHT R', 'U-TURN', 'ARRIVE'];
var EARTH_R = 6371000;
var SCALE = 0.65; // px per meter on 408x480 viewport

function fmtDist(m) {
  if (m >= 1000) { return (m / 1000).toFixed(2) + ' km'; }
  return Math.max(0, Math.round(m)) + ' m';
}

function fmtTime(sec) {
  var m = Math.floor(sec / 60);
  var s = Math.floor(sec % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

export default {
  data: {
    showMap: true,
    showCtrl: false,
    showConfirm: false,
    showSummary: false,
    showGpsChip: true,
    paused: false,
    ctrlTitle: 'SESSION',
    pauseLabel: 'PAUSE',
    turnDir: 'STRAIGHT',
    turnDist: '--',
    remText: fmtDist(DEMO_META.distM),
    gpsAlert: true,
    gpsText: 'GPS SEARCHING',
    gpsColor: '#FFB547',
    sumStatus: 'FINISHED',
    sumTime: '00:00',
    sumDist: '0 m',
    sumPace: '--',
    sumPct: '0%'
  },
  onInit: function () {
    this.cx = 0;
    this.cy = 0;
    this.hasFix = false;
    this.lastX = 0;
    this.lastY = 0;
    this.traveledM = 0;
    this.nearestIdx = 0;
    this.lastTurnAlert = -1;
    this.startTs = Date.now();
    this.pausedMs = 0;
    this.pauseStart = 0;
    this.detail = 'STANDARD';
    this.vibeOn = true;
    this.gpsActive = false;
    var self = this;
    kv.get({
      key: 'lintara_set_detail',
      success: function (v) { if (v === 'LOW' || v === 'STANDARD') { self.detail = v; self.draw(); } },
      fail: function () {}
    });
    kv.get({
      key: 'lintara_set_vibe',
      success: function (v) { if (v === 'ON' || v === 'OFF') { self.vibeOn = (v === 'ON'); } },
      fail: function () {}
    });
    this.updateGuidance(0, 0);
  },
  onReady: function () {
    this.draw();
    this.startGps();
  },
  onDestroy: function () {
    this.stopGps();
  },
  startGps: function () {
    if (this.gpsActive) { return; }
    var self = this;
    this.gpsActive = true;
    try {
      geolocation.subscribe({
        coordType: 'wgs84',
        success: function (pos) {
          if (!pos || typeof pos.latitude !== 'number' || typeof pos.longitude !== 'number') { return; }
          if (Math.abs(pos.latitude) > 90 || Math.abs(pos.longitude) > 180) { return; }
          // Conservative handling: accuracy === 0 is NOT assumed perfect
          var acc = (typeof pos.accuracy === 'number' && pos.accuracy > 0) ? pos.accuracy : -1;
          var cosL = Math.cos(DEMO_META.oLat * Math.PI / 180);
          var lx = (pos.longitude - DEMO_META.oLon) * Math.PI / 180 * EARTH_R * cosL;
          var ly = (pos.latitude - DEMO_META.oLat) * Math.PI / 180 * EARTH_R;
          if (!self.paused) {
            if (self.hasFix) {
              var dx = lx - self.lastX, dy = ly - self.lastY;
              var step = Math.sqrt(dx * dx + dy * dy);
              if (step >= 2 && step < 120) { self.traveledM += step; }
            }
            self.lastX = lx;
            self.lastY = ly;
          }
          self.hasFix = true;
          self.cx = lx;
          self.cy = ly;
          var gStatus = (acc > 0 && acc > 30) ? 'WEAK GPS' : '';
          self.updateGuidance(lx, ly, gStatus);
          if (self.showMap) { self.draw(); }
        },
        fail: function () {
          self.gpsAlert = true;
          self.gpsText = 'GPS UNAVAIL';
          self.gpsColor = '#FF5252';
        }
      });
    } catch (e) {
      this.gpsActive = false;
    }
  },
  stopGps: function () {
    if (!this.gpsActive) { return; }
    this.gpsActive = false;
    try { geolocation.unsubscribe(); } catch (e) {}
  },
  updateGuidance: function (px, py, gpsWarn) {
    var bestI = 0, bestD = 999999;
    var i;
    for (i = 0; i < DEMO_ROUTE.length; i += 3) {
      var dx = px - DEMO_ROUTE[i], dy = py - DEMO_ROUTE[i + 1];
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { bestD = d; bestI = i / 3; }
    }
    this.nearestIdx = bestI;
    var curCum = DEMO_ROUTE[bestI * 3 + 2] || 0;
    var rem = Math.max(0, DEMO_META.distM - curCum);
    this.remText = fmtDist(rem);

    // Next turn ahead
    var tIdx = 0;
    for (i = 0; i < DEMO_TURNS.length; i += 3) {
      if (DEMO_TURNS[i] >= bestI) { tIdx = i; break; }
    }
    var ptI = DEMO_TURNS[tIdx] || 0;
    var tCode = DEMO_TURNS[tIdx + 1] || 0;
    var tCum = DEMO_ROUTE[ptI * 3 + 2] || DEMO_META.distM;
    var dTurn = Math.max(0, tCum - curCum);
    this.turnDir = TURN_NAMES[tCode] || 'STRAIGHT';
    this.turnDist = fmtDist(dTurn);

    // Optional vibration cue when within 35m of a turn
    if (this.hasFix && dTurn < 35 && this.lastTurnAlert !== tIdx && this.vibeOn && tCode !== 6) {
      this.lastTurnAlert = tIdx;
      try { vibrator.vibrate({ mode: 'short' }); } catch (e) {}
    }

    if (this.hasFix && bestD > 35) {
      this.gpsAlert = true;
      this.gpsText = 'OFF ROUTE ' + Math.round(bestD) + 'm';
      this.gpsColor = '#FF5252';
    } else if (gpsWarn) {
      this.gpsAlert = true;
      this.gpsText = gpsWarn;
      this.gpsColor = '#FFB547';
    } else if (!this.hasFix) {
      this.gpsAlert = true;
      this.gpsText = 'GPS SEARCHING';
      this.gpsColor = '#FFB547';
    } else {
      this.gpsAlert = false;
    }
    this.showGpsChip = (this.showMap && this.gpsAlert);
  },
  setView: function (v) {
    this.showMap = (v === 'MAP');
    this.showCtrl = (v === 'CTRL');
    this.showConfirm = (v === 'CONFIRM');
    this.showSummary = (v === 'SUMMARY');
    this.showGpsChip = (this.showMap && this.gpsAlert);
  },
  draw: function () {
    var el = this.$refs.navCanvas;
    if (!el || typeof el.getContext !== 'function') { return; }
    var ctx = el.getContext('2d');
    if (!ctx) { return; }
    var w = 408, h = 480;
    var ox = 204, oy = 290;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    var i, sx1, sy1, sx2, sy2;
    // 1. Roads (pure stroke() — skips minor/footway on LOW detail)
    var showMinor = (this.detail === 'STANDARD');
    if (showMinor) {
      ctx.strokeStyle = '#34383D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (i = 0; i < DEMO_SEGS.length; i += 5) {
        if (DEMO_SEGS[i + 4] === 1) { continue; }
        sx1 = ox + (DEMO_SEGS[i] - this.cx) * SCALE;
        sy1 = oy - (DEMO_SEGS[i + 1] - this.cy) * SCALE;
        sx2 = ox + (DEMO_SEGS[i + 2] - this.cx) * SCALE;
        sy2 = oy - (DEMO_SEGS[i + 3] - this.cy) * SCALE;
        if (Math.max(sx1, sx2) < -20 || Math.min(sx1, sx2) > w + 20 || Math.max(sy1, sy2) < -20 || Math.min(sy1, sy2) > h + 20) { continue; }
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = '#565D66';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (i = 0; i < DEMO_SEGS.length; i += 5) {
      if (DEMO_SEGS[i + 4] !== 1) { continue; }
      sx1 = ox + (DEMO_SEGS[i] - this.cx) * SCALE;
      sy1 = oy - (DEMO_SEGS[i + 1] - this.cy) * SCALE;
      sx2 = ox + (DEMO_SEGS[i + 2] - this.cx) * SCALE;
      sy2 = oy - (DEMO_SEGS[i + 3] - this.cy) * SCALE;
      if (Math.max(sx1, sx2) < -20 || Math.min(sx1, sx2) > w + 20 || Math.max(sy1, sy2) < -20 || Math.min(sy1, sy2) > h + 20) { continue; }
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
    }
    ctx.stroke();

    // 2. Completed route (#15528C)
    if (this.nearestIdx > 0) {
      ctx.strokeStyle = '#15528C';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (i = 0; i <= this.nearestIdx * 3; i += 3) {
        sx1 = ox + (DEMO_ROUTE[i] - this.cx) * SCALE;
        sy1 = oy - (DEMO_ROUTE[i + 1] - this.cy) * SCALE;
        if (i === 0) { ctx.moveTo(sx1, sy1); } else { ctx.lineTo(sx1, sy1); }
      }
      ctx.stroke();
    }

    // 3. Active remaining route (#159DFF)
    ctx.strokeStyle = '#159DFF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (i = this.nearestIdx * 3; i < DEMO_ROUTE.length; i += 3) {
      sx1 = ox + (DEMO_ROUTE[i] - this.cx) * SCALE;
      sy1 = oy - (DEMO_ROUTE[i + 1] - this.cy) * SCALE;
      if (i === this.nearestIdx * 3) { ctx.moveTo(sx1, sy1); } else { ctx.lineTo(sx1, sy1); }
    }
    ctx.stroke();

    // 4. White stroke-based position chevron (physically verified primitive)
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ox - 12, oy + 14);
    ctx.lineTo(ox, oy - 16);
    ctx.lineTo(ox + 12, oy + 14);
    ctx.stroke();

    // 5. Red stroke-based north pointer
    ctx.strokeStyle = '#FF5252';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(352, 74);
    ctx.lineTo(358, 56);
    ctx.lineTo(364, 74);
    ctx.stroke();
  },
  onOpenControls: function () {
    this.setView('CTRL');
  },
  onResumeMap: function () {
    this.setView('MAP');
    var self = this;
    setTimeout(function () { self.draw(); }, 60);
  },
  onTogglePause: function () {
    if (this.paused) {
      this.paused = false;
      this.ctrlTitle = 'SESSION';
      this.pauseLabel = 'PAUSE';
      this.pausedMs += (Date.now() - this.pauseStart);
    } else {
      this.paused = true;
      this.ctrlTitle = 'PAUSED';
      this.pauseLabel = 'RESUME';
      this.pauseStart = Date.now();
    }
  },
  onAskFinish: function () {
    this.setView('CONFIRM');
  },
  onCancelFinish: function () {
    this.setView('CTRL');
  },
  onConfirmFinish: function () {
    this.stopGps();
    var totalMs = Date.now() - this.startTs - this.pausedMs - (this.paused ? (Date.now() - this.pauseStart) : 0);
    var activeSec = Math.max(0, Math.floor(totalMs / 1000));
    var distM = Math.max(0, Math.round(this.traveledM));
    var pct = Math.min(100, Math.round((distM / Math.max(1, DEMO_META.distM)) * 100));
    this.sumStatus = pct >= 90 ? 'COMPLETED' : 'STOPPED';
    this.sumTime = fmtTime(activeSec);
    this.sumDist = fmtDist(distM);
    this.sumPct = pct + '%';
    if (distM >= 20 && activeSec > 0) {
      var paceSec = activeSec / (distM / 1000);
      this.sumPace = fmtTime(paceSec) + '/km';
    } else {
      this.sumPace = '--';
    }
    this.setView('SUMMARY');
  },
  onDone: function () {
    try { router.replace({ uri: 'pages/index/index' }); } catch (e) {}
  }
};

