import router from '@system.router';
import geolocation from '@system.geolocation';
import file from '@system.file';
import kv from '@system.storage';
import vibrator from '@system.vibrator';
import brightness from '@system.brightness';
import { DEMO_META, DEMO_ROUTE, DEMO_SEGS, DEMO_TURNS } from '../../data/trunojoyo_data.js';
import { BLDG_BOX } from '../../data/trunojoyo_bldgs.js';

var EARTH_R = 6371000, SPEEDS = [1, 3, 5, 10], SCALES = [0.5, 0.8, 1.15, 1.6];

function fmtD(m, u) {
  return u === 'IMP' ? (m >= 400 ? (m / 1609.34).toFixed(1) + ' mi' : Math.round(m * 3.281) + ' ft') : (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.max(0, Math.round(m)) + ' m');
}
function fmtT(s) { var m = Math.floor(s / 60), r = Math.floor(s % 60); return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; }
function u16(b, o) { return (b[o] | (b[o + 1] << 8)) >>> 0; }
function i16(b, o) { var v = u16(b, o); return (v & 32768) ? v - 65536 : v; }
function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
function i32(b, o) { var v = u32(b, o); return (v & 0x80000000) ? v - 4294967296 : v; }

function readLtra(b) {
  if (!b || b.length < 48 || b.length > 65536 || b[0] !== 76 || b[1] !== 84 || b[2] !== 82 || b[3] !== 65 || b[4] !== 1) { return null; }
  var dm = u32(b, 16), rc = u16(b, 24), tc = u16(b, 26), ro = u32(b, 32), to = u32(b, 36), so = u32(b, 40);
  if (ro < 48 || to < ro + rc * 8 || so < to + tc * 6 || so > b.length) { return null; }
  var rt = [], tr = [], sg = [], i, p;
  for (i = 0; i < rc; i++) { p = ro + i * 8; rt.push(i16(b, p), i16(b, p + 2), u32(b, p + 4)); }
  for (i = 0; i < tc; i++) { p = to + i * 6; tr.push(u16(b, p), b[p + 2], u16(b, p + 4)); }
  var sn = Math.min(Math.floor((b.length - so) / 10), 125);
  for (i = 0; i < sn; i++) { p = so + i * 10; sg.push(i16(b, p), i16(b, p + 2), i16(b, p + 4), i16(b, p + 6), b[p + 8]); }
  return { oLat: i32(b, 8) / 1e7, oLon: i32(b, 12) / 1e7, distM: dm, route: rt, turns: tr, segs: sg };
}

function drawArrow(ctx, c, ax, ay, col) {
  var P = [
    [0,18,0,-14,99,-10,-4,0,-14,10,-4],
    [12,18,12,-6,-12,-6,99,-2,-16,-12,-6,-2,4],
    [-12,18,-12,-6,12,-6,99,2,-16,12,-6,2,4],
    [8,18,-8,-12,99,-12,-1,-8,-12,4,-8],
    [-8,18,8,-12,99,-4,-8,8,-12,12,-1],
    [10,16,10,-10,-10,-10,-10,12,99,-18,3,-10,12,-2,3],
    [-12,-12,12,-12,12,12,-12,12,-12,-12]
  ], a = P[c] || P[0], i = 2;
  ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(ax + a[0], ay + a[1]);
  while (i < a.length) {
    if (a[i] === 99) { ctx.moveTo(ax + a[i + 1], ay + a[i + 2]); i += 3; }
    else { ctx.lineTo(ax + a[i], ay + a[i + 1]); i += 2; }
  }
  ctx.stroke();
}

export default {
  data: {
    showCanvas: true, showWait: true, showGuidance: false, showExplore: false, showSimBadge: false,
    showCtrl: false, showConfirm: false, showSummary: false,
    simBadgeText: 'SIM 3x', turnDistNum: '--', turnDistUnit: 'm', turnCol: '#FFFFFF', remText: '1.2 km left',
    ctrlTitle: 'Session', pauseLabel: 'Pause',
    sumStatus: 'Finished', sumRoute: DEMO_META.name, sumTime: '00:00', sumDist: '0 m', sumPace: '--', sumPct: '0%'
  },
  onInit: function () {
    this.routeName = DEMO_META.name; this.oLat = DEMO_META.oLat; this.oLon = DEMO_META.oLon;
    this.totalDistM = DEMO_META.distM; this.routeArr = DEMO_ROUTE; this.segsArr = DEMO_SEGS; this.turnsArr = DEMO_TURNS;
    this.mode = 'GPS'; this.hasFix = false; this.paused = false; this.detail = 'STANDARD'; this.vibeOn = true; this.unit = 'MET';
    this.scaleIdx = 1; this.speedIdx = 1; this.cx = 0; this.cy = 0; this.lastX = 0; this.lastY = 0;
    this.traveledM = 0; this.nearestIdx = 0; this.curTurnCode = 0; this.turnProg = 0; this.lastAl = -1;
    this.hdg = Math.PI / 2; this.offX = 0; this.offY = 0; this.isOff = false; this.offAt = 0;
    this.simDistM = 0; this.simTimer = null; this.gpsActive = false; this.destroyed = false;
    this.lastDrawX = -9999; this.lastDrawY = -9999; this.lastDrawH = -99; this.lastDrawT = -1;
    this.drawCount = 0; this.totalDraws = 0; this.lastDrawTs = 0; this.recycling = false; this.recycleTimer = null;
    this.ctx = null; this.startTs = Date.now(); this.pausedMs = 0; this.pauseStart = 0;
    var s = this;
    kv.get({ key: 'lintara_set_detail', success: function (v) { if (v) { s.detail = v; } } });
    kv.get({ key: 'lintara_set_vibe', success: function (v) { if (v === 'OFF') { s.vibeOn = false; } } });
    kv.get({ key: 'lintara_set_unit', success: function (v) { if (v === 'IMP' || v === 'MET') { s.unit = v; } } });
    this.loadRoute();
    try { brightness.setKeepScreenOn({ keepScreenOn: true }); } catch (e) {}
  },
  onDestroy: function () {
    this.destroyed = true; this.ctx = null;
    this.stopGps(); this.stopSim(); this.stopRecycle();
    try { brightness.setKeepScreenOn({ keepScreenOn: false }); } catch (e) {}
  },
  getCtx: function () {
    if (!this.ctx) {
      var el = this.$refs.navCanvas;
      if (el && el.getContext) { this.ctx = el.getContext('2d'); }
    }
    return this.ctx;
  },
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
        if (s.destroyed) { return; }
        if (m === 'SIM') { s.startSim(); }
        else if (m === 'MAP') { s.mode = 'MAP'; s.showWait = false; s.showGuidance = false; s.showExplore = true; s.showSimBadge = false; s.remText = 'Explore map'; setTimeout(function () { if (!s.destroyed) { try { s.drawNav(); } catch (e) {} } }, 100); s.startGps(); }
        else { s.remText = fmtD(s.totalDistM, s.unit) + ' left'; s.showWait = true; s.showGuidance = false; s.showSimBadge = false; s.drawOverview(); s.startGps(); }
      },
      fail: function () { if (!s.destroyed) { s.drawOverview(); s.startGps(); } }
    });
  },
  startGps: function () {
    if (this.gpsActive || this.mode === 'SIM') { return; }
    var s = this; this.gpsActive = true;
    try {
      geolocation.subscribe({
        coordType: 'wgs84',
        success: function (p) {
          if (s.destroyed || (s.mode !== 'GPS' && s.mode !== 'MAP') || !p || typeof p.latitude !== 'number' || typeof p.longitude !== 'number') { return; }
          if (Math.abs(p.latitude) > 90 || Math.abs(p.longitude) > 180) { return; }
          var lx = (p.longitude - s.oLon) * Math.PI / 180 * EARTH_R * Math.cos(s.oLat * Math.PI / 180);
          var ly = (p.latitude - s.oLat) * Math.PI / 180 * EARTH_R;
          if (!s.hasFix) { s.hasFix = true; if (s.mode === 'GPS') { s.showWait = false; s.showGuidance = true; } }
          if (!s.paused) {
            var st = Math.sqrt((lx - s.lastX) * (lx - s.lastX) + (ly - s.lastY) * (ly - s.lastY));
            if (st >= 2 && st < 120) { s.traveledM += st; s.hdg = Math.atan2(ly - s.lastY, lx - s.lastX); }
            s.lastX = lx; s.lastY = ly;
          }
          s.cx = lx; s.cy = ly;
          if (s.mode === 'GPS') { s.update(lx, ly); if (s.showGuidance) { s.maybeDraw(false); } }
          else if (s.showExplore) { s.maybeDraw(false); }
        }
      });
    } catch (e) { this.gpsActive = false; }
  },
  stopGps: function () { if (this.gpsActive) { this.gpsActive = false; try { geolocation.unsubscribe(); } catch (e) {} } },
  startSim: function () {
    this.stopGps(); this.stopSim(); this.mode = 'SIM'; this.hasFix = true; this.simDistM = 0; this.traveledM = 0;
    this.nearestIdx = 0; this.startTs = Date.now(); this.paused = false; this.showWait = false; this.showExplore = false;
    this.showGuidance = true; this.showSimBadge = true; this.simBadgeText = 'SIM ' + SPEEDS[this.speedIdx] + 'x';
    var s = this;
    this.simTimer = setTimeout(function () { s.simTimer = null; s.stepSim(); }, 100);
  },
  stopSim: function () { if (this.simTimer !== null) { clearTimeout(this.simTimer); this.simTimer = null; } },
  stopRecycle: function () { if (this.recycleTimer !== null) { clearTimeout(this.recycleTimer); this.recycleTimer = null; } this.recycling = false; },
  // Destroy & recreate <canvas> node via HML `if` so firmware flushes its
  // native CanvasRenderingContext2D instruction queue before the ~13-draw limit.
  recycleCanvas: function () {
    if (this.destroyed || this.recycling) { return; }
    var s = this;
    this.recycling = true; this.ctx = null; this.showCanvas = false;
    this.recycleTimer = setTimeout(function () {
      s.recycleTimer = null;
      if (s.destroyed) { s.recycling = false; return; }
      s.showCanvas = true;
      s.recycleTimer = setTimeout(function () {
        s.recycleTimer = null;
        s.recycling = false; s.drawCount = 0; s.lastDrawX = -9999;
        if (!s.destroyed && (s.showGuidance || s.showExplore)) { s.maybeDraw(true); }
      }, 90);
    }, 90);
  },
  // Cooperative setTimeout (NEVER overlaps frames or floods JerryScript GC!)
  maybeDraw: function (force) {
    if (this.destroyed || this.recycling || !this.showCanvas) { return; }
    var now = Date.now();
    var dx = this.cx - this.lastDrawX, dy = this.cy - this.lastDrawY;
    var dh = Math.abs(this.hdg - this.lastDrawH);
    if (dh > Math.PI) { dh = 2 * Math.PI - dh; }
    if (!force && (now - this.lastDrawTs) < 3000) { return; }
    if (!force && (dx * dx + dy * dy) < 1225 && dh < 0.35 && this.curTurnCode === this.lastDrawT) { return; }
    if (this.drawCount >= 4) { this.recycleCanvas(); return; }
    this.lastDrawX = this.cx; this.lastDrawY = this.cy; this.lastDrawH = this.hdg; this.lastDrawT = this.curTurnCode;
    this.lastDrawTs = now; this.drawCount += 1; this.totalDraws += 1;
    if (this.mode === 'SIM') { this.simBadgeText = 'SIM ' + SPEEDS[this.speedIdx] + 'x · D' + this.totalDraws; }
    try { this.drawNav(); } catch (e) {}
  },
  stepSim: function () {
    if (this.destroyed || this.mode !== 'SIM') { return; }
    var s = this;
    var stepM = (this.mode === 'SIM') ? (4.5 * SPEEDS[this.speedIdx]) : 0;
    if (!this.paused && this.showGuidance) {
      this.simDistM = Math.min(this.totalDistM, this.simDistM + stepM);
      this.traveledM = this.simDistM;
      var r = this.routeArr, px = r[0], py = r[1], i;
      for (i = 0; i < r.length - 3; i += 3) {
        if (this.simDistM >= r[i + 2] && this.simDistM <= r[i + 5]) {
          var f = (r[i + 5] > r[i + 2]) ? ((this.simDistM - r[i + 2]) / (r[i + 5] - r[i + 2])) : 0;
          px = r[i] + (r[i + 3] - r[i]) * f; py = r[i + 1] + (r[i + 4] - r[i + 1]) * f;
          this.hdg = Math.atan2(r[i + 4] - r[i + 1], r[i + 3] - r[i]); break;
        }
      }
      if (this.simDistM >= this.totalDistM && r.length >= 3) { px = r[r.length - 3]; py = r[r.length - 2]; }
      this.cx = px; this.cy = py; this.lastX = px; this.lastY = py;
      this.update(px, py);
      this.maybeDraw(false);
      if (this.simDistM >= this.totalDistM) { this.maybeDraw(true); return; }
    }
    this.simTimer = setTimeout(function () { s.simTimer = null; s.stepSim(); }, 1500);
  },
  update: function (px, py) {
    var r = this.routeArr, bi = this.nearestIdx, bd = 999999, i;
    var si = Math.max(0, bi - 2), ei = Math.min((r.length / 3) - 1, bi + 5);
    for (i = si; i <= ei; i++) {
      var dx = px - r[i * 3], dy = py - r[i * 3 + 1], d = Math.sqrt(dx * dx + dy * dy);
      if (d < bd) { bd = d; bi = i; }
    }
    this.nearestIdx = bi;
    var cc = (this.mode === 'SIM') ? this.simDistM : (r[bi * 3 + 2] || 0);
    this.remText = fmtD(Math.max(0, this.totalDistM - cc), this.unit) + ' left';
    var ti = 0;
    for (i = 0; i < this.turnsArr.length; i += 3) { if (this.turnsArr[i] >= bi) { ti = i; break; } }
    var code = this.turnsArr[ti + 1] || 0, span = Math.max(1, this.turnsArr[ti + 2] || 200);
    var dt = Math.max(0, (r[(this.turnsArr[ti] || 0) * 3 + 2] || this.totalDistM) - cc);
    this.curTurnCode = code;
    this.turnProg = Math.max(0, Math.min(1, 1 - dt / span));
    this.offX = r[bi * 3]; this.offY = r[bi * 3 + 1];
    var now = Date.now();
    if (bd > 30 && this.mode === 'GPS') { if (!this.offAt) { this.offAt = now; } this.isOff = (now - this.offAt >= 5000); }
    else { this.offAt = 0; this.isOff = false; }
    var sp = fmtD(this.isOff ? bd : dt, this.unit).split(' ');
    this.turnDistNum = sp[0]; this.turnDistUnit = sp[1]; this.turnCol = this.isOff ? '#FF5252' : '#FFFFFF';
    if (!this.isOff && dt < 35 && this.lastAl !== ti && this.vibeOn && this.mode === 'GPS' && code !== 6) {
      this.lastAl = ti; try { vibrator.vibrate({ mode: 'short' }); } catch (e) {}
    }
  },
  drawOverview: function () {
    var ctx = this.getCtx(); if (!ctx) { return; }
    var r = this.routeArr, mnx = 99999, mxx = -99999, mny = 99999, mxy = -99999, i;
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 408, 480);
    for (i = 0; i < r.length; i += 3) {
      if (r[i] < mnx) { mnx = r[i]; } if (r[i] > mxx) { mxx = r[i]; }
      if (r[i + 1] < mny) { mny = r[i + 1]; } if (r[i + 1] > mxy) { mxy = r[i + 1]; }
    }
    var sc = Math.min(310 / Math.max(40, mxx - mnx), 220 / Math.max(40, mxy - mny)), cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2;
    ctx.strokeStyle = '#3B4248'; ctx.lineWidth = 2; ctx.beginPath();
    for (i = 0; i < this.segsArr.length; i += 5) {
      ctx.moveTo(204 + (this.segsArr[i] - cx) * sc, 240 - (this.segsArr[i + 1] - cy) * sc);
      ctx.lineTo(204 + (this.segsArr[i + 2] - cx) * sc, 240 - (this.segsArr[i + 3] - cy) * sc);
    }
    ctx.stroke();
    ctx.strokeStyle = '#2196FF'; ctx.lineWidth = 5; ctx.beginPath();
    for (i = 0; i < r.length; i += 3) {
      var px = 204 + (r[i] - cx) * sc, py = 240 - (r[i + 1] - cy) * sc;
      if (i === 0) { ctx.moveTo(px, py); } else { ctx.lineTo(px, py); }
    }
    ctx.stroke();
  },
  // ZERO heap allocations per frame! All coordinates computed as scalar locals.
  drawNav: function () {
    var el = this.$refs.navCanvas;
    var ctx = (el && el.getContext) ? el.getContext('2d') : null;
    if (!ctx) { return; }
    var w = 408, h = 480, ox = 204, oy = (this.mode === 'MAP' ? 240 : 328), sc = SCALES[this.scaleIdx];
    var rot = (this.mode === 'MAP' ? 0 : (Math.PI / 2 - this.hdg)), cs = Math.cos(rot), sn = Math.sin(rot);
    var cx = this.cx, cy = this.cy, i, rx, ry, x1, y1, x2, y2, bw, bh;
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h);

    // 1. Solid blue-slate landmark buildings (tight viewport cull)
    if (this.detail !== 'LOW') {
      ctx.fillStyle = '#18324C';
      for (i = 0; i < BLDG_BOX.length; i += 4) {
        rx = BLDG_BOX[i] - cx; ry = BLDG_BOX[i + 1] - cy;
        x1 = ox + (rx * cs - ry * sn) * sc; y1 = oy - (rx * sn + ry * cs) * sc;
        bw = Math.max(8, BLDG_BOX[i + 2] * sc); bh = Math.max(8, BLDG_BOX[i + 3] * sc);
        if (x1 + bw * 0.5 < 0 || x1 - bw * 0.5 > w || y1 + bh * 0.5 < 0 || y1 - bh * 0.5 > h) { continue; }
        ctx.fillRect(Math.round(x1 - bw * 0.5), Math.round(y1 - bh * 0.5), Math.round(bw), Math.round(bh));
      }
    }

    // 2. Minor roads (#4A525A) & Major roads (#7D8790) — scalar zero-alloc
    var sg = this.segsArr;
    if (this.detail !== 'LOW') {
      ctx.strokeStyle = '#4A525A'; ctx.lineWidth = 2; ctx.beginPath();
      for (i = 0; i < sg.length; i += 5) {
        if (sg[i + 4] === 1) { continue; }
        rx = sg[i] - cx; ry = sg[i + 1] - cy; x1 = ox + (rx * cs - ry * sn) * sc; y1 = oy - (rx * sn + ry * cs) * sc;
        rx = sg[i + 2] - cx; ry = sg[i + 3] - cy; x2 = ox + (rx * cs - ry * sn) * sc; y2 = oy - (rx * sn + ry * cs) * sc;
        if ((x1 < -10 && x2 < -10) || (x1 > w + 10 && x2 > w + 10) || (y1 < -10 && y2 < -10) || (y1 > h + 10 && y2 > h + 10)) { continue; }
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = '#7D8790'; ctx.lineWidth = 3; ctx.beginPath();
    for (i = 0; i < sg.length; i += 5) {
      if (sg[i + 4] !== 1) { continue; }
      rx = sg[i] - cx; ry = sg[i + 1] - cy; x1 = ox + (rx * cs - ry * sn) * sc; y1 = oy - (rx * sn + ry * cs) * sc;
      rx = sg[i + 2] - cx; ry = sg[i + 3] - cy; x2 = ox + (rx * cs - ry * sn) * sc; y2 = oy - (rx * sn + ry * cs) * sc;
      if ((x1 < -10 && x2 < -10) || (x1 > w + 10 && x2 > w + 10) || (y1 < -10 && y2 < -10) || (y1 > h + 10 && y2 > h + 10)) { continue; }
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    }
    ctx.stroke();

    // 3. Route polyline (hidden in free Explore mode)
    if (this.mode !== 'MAP') {
      var r = this.routeArr;
      if (this.nearestIdx > 0) {
        ctx.strokeStyle = '#1A4E7A'; ctx.lineWidth = 6; ctx.beginPath();
        for (i = 0; i <= this.nearestIdx * 3; i += 3) {
          rx = r[i] - cx; ry = r[i + 1] - cy; x1 = ox + (rx * cs - ry * sn) * sc; y1 = oy - (rx * sn + ry * cs) * sc;
          if (i === 0) { ctx.moveTo(x1, y1); } else { ctx.lineTo(x1, y1); }
        }
        ctx.stroke();
      }
      ctx.strokeStyle = '#2196FF'; ctx.lineWidth = 6; ctx.beginPath();
      for (i = this.nearestIdx * 3; i < r.length; i += 3) {
        rx = r[i] - cx; ry = r[i + 1] - cy; x1 = ox + (rx * cs - ry * sn) * sc; y1 = oy - (rx * sn + ry * cs) * sc;
        if (i === this.nearestIdx * 3) { ctx.moveTo(x1, y1); } else { ctx.lineTo(x1, y1); }
      }
      ctx.stroke();
    }

    // 4. Off-route red line back to route
    if (this.mode === 'GPS' && this.isOff) {
      rx = this.offX - cx; ry = this.offY - cy; x1 = ox + (rx * cs - ry * sn) * sc; y1 = oy - (rx * sn + ry * cs) * sc;
      ctx.strokeStyle = '#FF5252'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.fillStyle = '#FF5252'; ctx.fillRect(x1 - 5, y1 - 5, 10, 10);
    }

    // 5. Crisp white upward arrow
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.beginPath();
    ctx.moveTo(ox - 12, oy + 16); ctx.lineTo(ox, oy - 16); ctx.lineTo(ox + 12, oy + 16);
    ctx.moveTo(ox, oy - 16); ctx.lineTo(ox, oy + 10); ctx.stroke();

    // 6. Top turn arrow + yellow approach bar
    if (this.mode !== 'MAP') {
      drawArrow(ctx, this.isOff ? 0 : this.curTurnCode, 120, 48, this.turnCol);
      if (!this.isOff) {
        ctx.fillStyle = '#3A3F45'; ctx.fillRect(102, 82, 204, 6);
        ctx.fillStyle = '#F5D000'; ctx.fillRect(102, 82, Math.max(8, Math.round(204 * this.turnProg)), 6);
      }
    }

    // 7. Compass red needle pointing true North
    ctx.strokeStyle = '#FF5252'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(360, 148); ctx.lineTo(360 + Math.round(-sn * 16), 148 - Math.round(cs * 16)); ctx.stroke();
  },
  onSwitchToSim: function () { this.startSim(); },
  onCycleSpeed: function () { this.speedIdx = (this.speedIdx + 1) % SPEEDS.length; this.simBadgeText = 'SIM ' + SPEEDS[this.speedIdx] + 'x'; },
  onZoomIn: function () { if (this.scaleIdx < SCALES.length - 1) { this.scaleIdx += 1; this.maybeDraw(true); } },
  onZoomOut: function () { if (this.scaleIdx > 0) { this.scaleIdx -= 1; this.maybeDraw(true); } },
  onOpenControls: function () { this.showGuidance = false; this.showExplore = false; this.showSimBadge = false; this.showCtrl = true; },
  onResumeMap: function () { this.showCtrl = false; this.showExplore = (this.mode === 'MAP'); this.showGuidance = (this.mode !== 'MAP'); this.showSimBadge = (this.mode === 'SIM'); var s = this; setTimeout(function () { if (!s.destroyed) { s.maybeDraw(true); } }, 80); },
  onTogglePause: function () {
    this.paused = !this.paused; this.ctrlTitle = this.paused ? 'Paused' : 'Session'; this.pauseLabel = this.paused ? 'Resume' : 'Pause';
    if (this.paused) { this.pauseStart = Date.now(); } else { this.pausedMs += Date.now() - this.pauseStart; }
  },
  onAskFinish: function () { this.showCtrl = false; this.showConfirm = true; },
  onCancelFinish: function () { this.showConfirm = false; this.showCtrl = true; },
  onConfirmFinish: function () {
    this.stopGps(); this.stopSim(); this.stopRecycle();
    var m = Math.max(0, Math.floor((Date.now() - this.startTs - this.pausedMs - (this.paused ? Date.now() - this.pauseStart : 0)) / 1000));
    var dm = Math.max(0, Math.round(this.traveledM)), p = Math.min(100, Math.round(dm * 100 / Math.max(1, this.totalDistM)));
    this.sumRoute = this.routeName; this.sumStatus = (this.mode === 'SIM' ? 'Simulated · ' : '') + (p >= 90 ? 'Completed' : 'Stopped');
    this.sumTime = fmtT(m); this.sumDist = fmtD(dm, this.unit); this.sumPct = p + '%';
    this.sumPace = (dm >= 20 && m > 0) ? fmtT(m / (dm / 1000)) + (this.unit === 'IMP' ? '/mi' : '/km') : '--';
    this.showConfirm = false; this.showCanvas = false; this.showSummary = true;
  },
  onExitHome: function () { this.destroyed = true; this.ctx = null; this.stopGps(); this.stopSim(); this.stopRecycle(); try { brightness.setKeepScreenOn({ keepScreenOn: false }); } catch (e) {} try { router.replace({ uri: 'pages/index/index' }); } catch (e2) {} }
};
