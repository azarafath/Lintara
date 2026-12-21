import router from '@system.router';
import geolocation from '@system.geolocation';
import file from '@system.file';
import kv from '@system.storage';
import vibrator from '@system.vibrator';
import brightness from '@system.brightness';
import { DEMO_META, DEMO_ROUTE, DEMO_SEGS, DEMO_TURNS } from '../../data/trunojoyo_data.js';

var EARTH_R = 6371000;
var SPEEDS = [1, 3, 5, 10];
var SCALES = [0.42, 0.65, 0.95, 1.35];

function fmtD(m, u) {
  return u === 'IMP' ? (m >= 400 ? (m / 1609.34).toFixed(2) + ' mi' : Math.round(m * 3.281) + ' ft') : (m >= 1000 ? (m / 1000).toFixed(2) + ' km' : Math.max(0, Math.round(m)) + ' m');
}
function fmtTP(m, u) {
  var s = fmtD(m, u).split(' '); return { n: s[0], u: s[1] };
}
function fmtT(s) {
  var m = Math.floor(s / 60), r = Math.floor(s % 60);
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}
function u16(b, o) { return (b[o] | (b[o + 1] << 8)) >>> 0; }
function i16(b, o) { var v = u16(b, o); return (v & 32768) ? v - 65536 : v; }
function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
function i32(b, o) { var v = u32(b, o); return (v & 0x80000000) ? v - 4294967296 : v; }

// Fast validated reader for CRC32-verified .ltra v1 files saved by Sync
function readLtra(b) {
  if (!b || b.length < 48 || b.length > 65536) { return null; }
  if (b[0] !== 76 || b[1] !== 84 || b[2] !== 82 || b[3] !== 65 || b[4] !== 1) { return null; }
  var dm = u32(b, 16), rc = u16(b, 24), tc = u16(b, 26);
  var ro = u32(b, 32), to = u32(b, 36), so = u32(b, 40);
  if (ro < 48 || to < ro + rc * 8 || so < to + tc * 6 || so > b.length) { return null; }
  var rt = [], tr = [], sg = [], i, p;
  for (i = 0; i < rc; i++) { p = ro + i * 8; rt.push(i16(b, p), i16(b, p + 2), u32(b, p + 4)); }
  for (i = 0; i < tc; i++) { p = to + i * 6; tr.push(u16(b, p), b[p + 2], u16(b, p + 4)); }
  var sn = Math.min(Math.floor((b.length - so) / 10), 120);
  for (i = 0; i < sn; i++) { p = so + i * 10; sg.push(i16(b, p), i16(b, p + 2), i16(b, p + 4), i16(b, p + 6), b[p + 8]); }
  return { oLat: i32(b, 8) / 1e7, oLon: i32(b, 12) / 1e7, distM: dm, route: rt, turns: tr, segs: sg };
}

function drawArrow(ctx, c, ax, ay) {
  var P = [
    [0,18,0,-14,99,-10,-4,0,-14,10,-4],
    [12,18,12,-6,-12,-6,99,-2,-16,-12,-6,-2,4],
    [-12,18,-12,-6,12,-6,99,2,-16,12,-6,2,4],
    [8,18,-8,-12,99,-12,-1,-8,-12,4,-8],
    [-8,18,8,-12,99,-4,-8,8,-12,12,-1],
    [10,16,10,-10,-10,-10,-10,12,99,-18,3,-10,12,-2,3],
    [-12,-12,12,-12,12,12,-12,12,-12,-12]
  ], a = P[c] || P[0], i = 2;
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(ax + a[0], ay + a[1]);
  while (i < a.length) {
    if (a[i] === 99) { ctx.moveTo(ax + a[i + 1], ay + a[i + 2]); i += 3; }
    else { ctx.lineTo(ax + a[i], ay + a[i + 1]); i += 2; }
  }
  ctx.stroke();
}

function drawSegs(ctx, arr, wantMajor, col, lw, cx, cy, ox, oy, sc, w, h) {
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
  for (var i = 0; i < arr.length; i += 5) {
    if ((arr[i + 4] === 1) !== wantMajor) { continue; }
    var x1 = ox + (arr[i] - cx) * sc, y1 = oy - (arr[i + 1] - cy) * sc;
    var x2 = ox + (arr[i + 2] - cx) * sc, y2 = oy - (arr[i + 3] - cy) * sc;
    if (Math.max(x1, x2) < -10 || Math.min(x1, x2) > w + 10 || Math.max(y1, y2) < -10 || Math.min(y1, y2) > h + 10) { continue; }
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  }
  ctx.stroke();
}

function drawPoly(ctx, r, i0, i1, col, cx, cy, ox, oy, sc) {
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath();
  for (var i = i0; i <= i1; i += 3) {
    var x = ox + (r[i] - cx) * sc, y = oy - (r[i + 1] - cy) * sc;
    if (i === i0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
  }
  ctx.stroke();
}

export default {
  data: {
    showCanvas: true, showWait: true, showGuidance: false, showSimBadge: false,
    showAlert: false, showCtrl: false, showConfirm: false, showSummary: false,
    simBadgeText: 'SIM 3x', turnDistNum: '--', turnDistUnit: 'm', remText: '1.24 km',
    alertText: '', alertColor: '#FFB547', ctrlTitle: 'Session', pauseLabel: 'Pause',
    sumStatus: 'Finished', sumRoute: DEMO_META.name, sumTime: '00:00', sumDist: '0 m', sumPace: '--', sumPct: '0%'
  },
  onInit: function () {
    this.routeName = DEMO_META.name; this.oLat = DEMO_META.oLat; this.oLon = DEMO_META.oLon;
    this.totalDistM = DEMO_META.distM; this.routeArr = DEMO_ROUTE; this.segsArr = DEMO_SEGS; this.turnsArr = DEMO_TURNS;
    this.mode = 'GPS'; this.hasFix = false; this.paused = false; this.autoRecenter = true;
    this.autoR = true; this.detail = 'STANDARD'; this.vibeOn = true; this.unit = 'MET';
    this.scaleIdx = 1; this.speedIdx = 1; this.cx = 0; this.cy = 0; this.lastX = 0; this.lastY = 0;
    this.traveledM = 0; this.nearestIdx = 0; this.curTurnCode = 0; this.lastAl = -1; this.hdg = -Math.PI / 2;
    this.offAt = 0; this.simDistM = 0; this.simTimer = null; this.gpsActive = false;
    this.startTs = Date.now(); this.pausedMs = 0; this.pauseStart = 0; this.renderLevel = 3; this.slowFrames = 0;
    var s = this;
    kv.get({ key: 'lintara_set_detail', success: function (v) { if (v) { s.detail = v; } } });
    kv.get({ key: 'lintara_set_vibe', success: function (v) { if (v === 'OFF') { s.vibeOn = false; } } });
    kv.get({ key: 'lintara_set_unit', success: function (v) { if (v === 'IMP' || v === 'MET') { s.unit = v; } } });
    kv.get({ key: 'lintara_set_recenter', success: function (v) { if (v === 'OFF') { s.autoR = false; } } });
    this.loadRoute();
    try { brightness.setKeepScreenOn({ keepScreenOn: true }); } catch (e) {}
  },
  onDestroy: function () { this.stopGps(); this.stopSim(); try { brightness.setKeepScreenOn({ keepScreenOn: false }); } catch (e) {} },
  loadRoute: function () {
    var s = this;
    kv.get({
      key: 'lintara_active_route',
      success: function (val) {
        if (val) {
          try {
            var ar = JSON.parse(val);
            if (ar && ar.source === 'ltra' && ar.id && ar.size > 0) {
              file.readArrayBuffer({
                uri: 'internal://app/lintara_route_' + ar.id + '.ltra', position: 0, length: Math.min(65536, ar.size),
                success: function (res) {
                  var d = (res && res.buffer) ? readLtra(res.buffer) : null;
                  if (d) { s.routeName = ar.name || s.routeName; s.oLat = d.oLat; s.oLon = d.oLon; s.totalDistM = d.distM; s.routeArr = d.route; s.segsArr = d.segs; s.turnsArr = d.turns; }
                  s.initMode();
                },
                fail: function () { s.initMode(); }
              });
              return;
            }
          } catch (e) {}
        }
        s.initMode();
      },
      fail: function () { s.initMode(); }
    });
  },
  initMode: function () {
    var s = this;
    kv.get({
      key: 'lintara_nav_mode',
      success: function (m) {
        s.remText = fmtD(s.totalDistM, s.unit);
        if (m === 'SIM') { s.startSim(); } else { s.showWait = true; s.showGuidance = false; s.showSimBadge = false; s.drawOverview(); s.startGps(); }
      },
      fail: function () { s.drawOverview(); s.startGps(); }
    });
  },
  startGps: function () {
    if (this.gpsActive || this.mode === 'SIM') { return; }
    var s = this; this.gpsActive = true;
    try {
      geolocation.subscribe({
        coordType: 'wgs84',
        success: function (p) {
          if (s.mode !== 'GPS' || !p || typeof p.latitude !== 'number' || typeof p.longitude !== 'number') { return; }
          if (Math.abs(p.latitude) > 90 || Math.abs(p.longitude) > 180) { return; }
          var acc = (typeof p.accuracy === 'number' && p.accuracy > 0) ? p.accuracy : -1;
          var lx = (p.longitude - s.oLon) * Math.PI / 180 * EARTH_R * Math.cos(s.oLat * Math.PI / 180);
          var ly = (p.latitude - s.oLat) * Math.PI / 180 * EARTH_R;
          if (!s.hasFix) { s.hasFix = true; s.showWait = false; s.showGuidance = true; s.cx = lx; s.cy = ly; }
          if (!s.paused) {
            var st = Math.sqrt((lx - s.lastX) * (lx - s.lastX) + (ly - s.lastY) * (ly - s.lastY));
            if (st >= 2 && st < 120) { s.traveledM += st; s.hdg = Math.atan2(-(ly - s.lastY), lx - s.lastX); }
            s.lastX = lx; s.lastY = ly;
          }
          if (s.autoR && Math.sqrt((lx - s.cx) * (lx - s.cx) + (ly - s.cy) * (ly - s.cy)) >= 15) { s.cx = lx; s.cy = ly; }
          s.update(lx, ly, (acc > 0 && acc > 30) ? 'Weak GPS signal' : '');
          if (s.showGuidance) { s.drawNav(); }
        },
        fail: function () { s.showAlert = true; s.alertText = 'GPS signal lost'; s.alertColor = '#FF5252'; }
      });
    } catch (e) { this.gpsActive = false; }
  },
  stopGps: function () { if (this.gpsActive) { this.gpsActive = false; try { geolocation.unsubscribe(); } catch (e) {} } },
  startSim: function () {
    this.stopGps(); this.stopSim(); this.mode = 'SIM'; this.hasFix = true; this.simDistM = 0; this.traveledM = 0;
    this.startTs = Date.now(); this.paused = false; this.showWait = false; this.showGuidance = true;
    this.showSimBadge = true; this.simBadgeText = 'SIM ' + SPEEDS[this.speedIdx] + 'x';
    var s = this; this.stepSim();
    this.simTimer = setInterval(function () { if (!s.paused && s.showGuidance) { s.stepSim(); } }, 1000);
  },
  stopSim: function () { if (this.simTimer !== null) { clearInterval(this.simTimer); this.simTimer = null; } },
  stepSim: function () {
    this.simDistM = Math.min(this.totalDistM, this.simDistM + 3.0 * SPEEDS[this.speedIdx]);
    this.traveledM = this.simDistM;
    if (this.simDistM >= this.totalDistM) { this.stopSim(); }
    var r = this.routeArr, px = r[0], py = r[1], i;
    for (i = 0; i < r.length - 3; i += 3) {
      if (this.simDistM >= r[i + 2] && this.simDistM <= r[i + 5]) {
        var f = (r[i + 5] > r[i + 2]) ? ((this.simDistM - r[i + 2]) / (r[i + 5] - r[i + 2])) : 0;
        px = r[i] + (r[i + 3] - r[i]) * f; py = r[i + 1] + (r[i + 4] - r[i + 1]) * f;
        this.hdg = Math.atan2(-(r[i + 4] - r[i + 1]), r[i + 3] - r[i]); break;
      }
    }
    if (this.simDistM >= this.totalDistM && r.length >= 3) { px = r[r.length - 3]; py = r[r.length - 2]; }
    this.cx = px; this.cy = py; this.lastX = px; this.lastY = py;
    this.update(px, py, ''); this.drawNav();
  },
  update: function (px, py, warn) {
    var r = this.routeArr, bi = this.nearestIdx, bd = 999999, i;
    var si = Math.max(0, bi - 2), ei = Math.min((r.length / 3) - 1, bi + 5);
    for (i = si; i <= ei; i++) {
      var d = Math.sqrt((px - r[i * 3]) * (px - r[i * 3]) + (py - r[i * 3 + 1]) * (py - r[i * 3 + 1]));
      if (d < bd) { bd = d; bi = i; }
    }
    this.nearestIdx = bi;
    var cc = (this.mode === 'SIM') ? this.simDistM : (r[bi * 3 + 2] || 0);
    this.remText = fmtD(Math.max(0, this.totalDistM - cc), this.unit);
    var ti = 0;
    for (i = 0; i < this.turnsArr.length; i += 3) { if (this.turnsArr[i] >= bi) { ti = i; break; } }
    var code = this.turnsArr[ti + 1] || 0;
    var dt = Math.max(0, (r[(this.turnsArr[ti] || 0) * 3 + 2] || this.totalDistM) - cc);
    var tp = fmtTP(dt, this.unit);
    this.curTurnCode = code; this.turnDistNum = tp.n; this.turnDistUnit = tp.u;
    if (dt < 35 && this.lastAl !== ti && this.vibeOn && this.mode === 'GPS' && code !== 6) {
      this.lastAl = ti; try { vibrator.vibrate({ mode: 'short' }); } catch (e) {}
    }
    var now = Date.now();
    if (bd > 30 && this.mode === 'GPS') {
      if (!this.offAt) { this.offAt = now; }
      if (now - this.offAt >= 8000) { this.showAlert = true; this.alertText = 'Off route ' + Math.round(bd) + 'm'; this.alertColor = '#FF5252'; }
    } else if (warn) { this.showAlert = true; this.alertText = warn; this.alertColor = '#FFB547'; }
    else { this.offAt = 0; this.showAlert = false; }
  },
  drawOverview: function () {
    var el = this.$refs.navCanvas, ctx = el && el.getContext ? el.getContext('2d') : null;
    if (!ctx) { return; }
    var w = 408, h = 480, r = this.routeArr, mnx = 99999, mxx = -99999, mny = 99999, mxy = -99999, i;
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h);
    for (i = 0; i < r.length; i += 3) {
      if (r[i] < mnx) { mnx = r[i]; } if (r[i] > mxx) { mxx = r[i]; }
      if (r[i + 1] < mny) { mny = r[i + 1]; } if (r[i + 1] > mxy) { mxy = r[i + 1]; }
    }
    var dx = Math.max(40, mxx - mnx), dy = Math.max(40, mxy - mny), sc = Math.min(310 / dx, 220 / dy);
    var cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2;
    drawSegs(ctx, this.segsArr, false, '#303740', 2, cx, cy, 204, 240, sc, w, h);
    drawSegs(ctx, this.segsArr, true, '#505C69', 2, cx, cy, 204, 240, sc, w, h);
    drawPoly(ctx, r, 0, r.length - 3, '#159DFF', cx, cy, 204, 240, sc);
  },
  drawNav: function () {
    var t0 = Date.now(), el = this.$refs.navCanvas, ctx = el && el.getContext ? el.getContext('2d') : null;
    if (!ctx) { return; }
    var w = 408, h = 480, ox = 204, oy = 300, sc = SCALES[this.scaleIdx], r = this.routeArr;
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h);
    var lv = (this.detail === 'LOW') ? 2 : (this.detail === 'AUTO' ? this.renderLevel : 3);
    if (lv >= 3) { drawSegs(ctx, this.segsArr, false, '#303740', 2, this.cx, this.cy, ox, oy, sc, w, h); }
    if (lv >= 2) { drawSegs(ctx, this.segsArr, true, '#505C69', 3, this.cx, this.cy, ox, oy, sc, w, h); }
    if (this.nearestIdx > 0) { drawPoly(ctx, r, 0, this.nearestIdx * 3, '#164A78', this.cx, this.cy, ox, oy, sc); }
    drawPoly(ctx, r, this.nearestIdx * 3, r.length - 3, '#159DFF', this.cx, this.cy, ox, oy, sc);
    var a = this.hdg, cs = Math.cos(a), sn = Math.sin(a);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.beginPath();
    ctx.moveTo(ox - 14 * cs + 13 * sn, oy - 14 * sn - 13 * cs);
    ctx.lineTo(ox + 17 * cs, oy + 17 * sn);
    ctx.lineTo(ox - 14 * cs - 13 * sn, oy - 14 * sn + 13 * cs); ctx.stroke();
    drawArrow(ctx, this.curTurnCode, 54, 42);
    ctx.strokeStyle = '#FF5252'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(352, 66); ctx.lineTo(358, 48); ctx.lineTo(364, 66); ctx.stroke();
    if (Date.now() - t0 > 250) { this.slowFrames += 1; if (this.slowFrames >= 3 && this.renderLevel > 1) { this.renderLevel -= 1; this.slowFrames = 0; } } else { this.slowFrames = 0; }
  },
  onSwitchToSim: function () { this.startSim(); },
  onCycleSpeed: function () { this.speedIdx = (this.speedIdx + 1) % SPEEDS.length; this.simBadgeText = 'SIM ' + SPEEDS[this.speedIdx] + 'x'; },
  onZoomIn: function () { if (this.scaleIdx < SCALES.length - 1) { this.scaleIdx += 1; this.drawNav(); } },
  onZoomOut: function () { if (this.scaleIdx > 0) { this.scaleIdx -= 1; this.drawNav(); } },
  onRecenter: function () { this.cx = this.lastX; this.cy = this.lastY; this.drawNav(); },
  onOpenControls: function () { this.showGuidance = false; this.showSimBadge = false; this.showAlert = false; this.showCtrl = true; },
  onResumeMap: function () { this.showCtrl = false; this.showGuidance = true; this.showSimBadge = (this.mode === 'SIM'); var s = this; setTimeout(function () { s.drawNav(); }, 60); },
  onTogglePause: function () {
    this.paused = !this.paused;
    this.ctrlTitle = this.paused ? 'Paused' : 'Session';
    this.pauseLabel = this.paused ? 'Resume' : 'Pause';
    if (this.paused) { this.pauseStart = Date.now(); } else { this.pausedMs += Date.now() - this.pauseStart; }
  },
  onAskFinish: function () { this.showCtrl = false; this.showConfirm = true; },
  onCancelFinish: function () { this.showConfirm = false; this.showCtrl = true; },
  onConfirmFinish: function () {
    this.stopGps(); this.stopSim();
    var m = Math.max(0, Math.floor((Date.now() - this.startTs - this.pausedMs - (this.paused ? Date.now() - this.pauseStart : 0)) / 1000));
    var dm = Math.max(0, Math.round(this.traveledM)), p = Math.min(100, Math.round(dm * 100 / Math.max(1, this.totalDistM)));
    this.sumRoute = this.routeName; this.sumStatus = (this.mode === 'SIM' ? 'Simulated · ' : '') + (p >= 90 ? 'Completed' : 'Stopped');
    this.sumTime = fmtT(m); this.sumDist = fmtD(dm, this.unit); this.sumPct = p + '%';
    this.sumPace = (dm >= 20 && m > 0) ? fmtT(m / (dm / 1000)) + (this.unit === 'IMP' ? '/mi' : '/km') : '--';
    this.showConfirm = false; this.showCanvas = false; this.showSummary = true;
  },
  onExitHome: function () { this.stopGps(); this.stopSim(); try { brightness.setKeepScreenOn({ keepScreenOn: false }); } catch (e) {} try { router.replace({ uri: 'pages/index/index' }); } catch (e2) {} }
};
