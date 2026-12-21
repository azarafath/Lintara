import router from '@system.router';
import kv from '@system.storage';
import file from '@system.file';
import { DEMO_META, DEMO_ROUTE, DEMO_SEGS } from '../../data/trunojoyo_data.js';
import { decodeLtra } from '../../core/LtraDecoder.js';

function drawStrokeMarker(ctx, x, y, color, isStart) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (isStart) {
    // Crisp green circle/diamond start marker
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x + 9, y);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x - 9, y);
    ctx.lineTo(x, y - 9);
  } else {
    // Red square/cross finish marker
    ctx.moveTo(x - 8, y - 8);
    ctx.lineTo(x + 8, y - 8);
    ctx.lineTo(x + 8, y + 8);
    ctx.lineTo(x - 8, y + 8);
    ctx.lineTo(x - 8, y - 8);
  }
  ctx.stroke();
}

export default {
  data: {
    showList: true,
    showDetail: false,
    showConfirm: false,
    showEmpty: true,
    showBackOnly: true,
    builtInName: DEMO_META.name,
    builtInMeta: '1.24 km · Offline',
    hasSynced: false,
    syncName: '',
    syncMeta: '',
    detName: DEMO_META.name,
    detMeta: '1.24 km · 4 turns',
    detDeletable: false
  },
  onInit: function () {
    this.syncedObj = null;
    this.previewRoute = DEMO_ROUTE;
    this.previewSegs = DEMO_SEGS;
    this.selected = 'builtin';
  },
  onShow: function () {
    this.loadSynced();
  },
  setMode: function (m) {
    this.showList = (m === 'LIST');
    this.showDetail = (m === 'DETAIL');
    this.showConfirm = (m === 'CONFIRM');
  },
  loadSynced: function () {
    var self = this;
    kv.get({
      key: 'lintara_saved_route',
      success: function (val) {
        if (!val) {
          self.hasSynced = false;
          self.showEmpty = true;
          self.syncedObj = null;
          return;
        }
        try {
          var m = JSON.parse(val);
          if (m && m.id && m.name && m.size > 0) {
            self.syncedObj = m;
            self.syncName = m.name;
            self.syncMeta = ((m.distance || 0) / 1000).toFixed(2) + ' km · Offline';
            self.hasSynced = true;
            self.showEmpty = false;
          }
        } catch (e) {
          self.hasSynced = false;
          self.showEmpty = true;
        }
      },
      fail: function () {
        self.hasSynced = false;
        self.showEmpty = true;
      }
    });
  },
  drawPreview: function (routeArr, segsArr) {
    var self = this;
    setTimeout(function () {
      var el = self.$refs.prevCanvas;
      if (!el || typeof el.getContext !== 'function') { return; }
      var ctx = el.getContext('2d');
      if (!ctx) { return; }
      var w = 344, h = 176;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      var minX = 99999, maxX = -99999, minY = 99999, maxY = -99999;
      var i;
      for (i = 0; i < routeArr.length; i += 3) {
        if (routeArr[i] < minX) { minX = routeArr[i]; }
        if (routeArr[i] > maxX) { maxX = routeArr[i]; }
        if (routeArr[i + 1] < minY) { minY = routeArr[i + 1]; }
        if (routeArr[i + 1] > maxY) { maxY = routeArr[i + 1]; }
      }
      var dx = Math.max(40, maxX - minX);
      var dy = Math.max(40, maxY - minY);
      var pad = 24;
      var sc = Math.min((w - 2 * pad) / dx, (h - 2 * pad) / dy);
      var ox = (w - dx * sc) / 2;
      var oy = (h - dy * sc) / 2;

      // Nearby real street geometry (muted)
      ctx.strokeStyle = '#303740';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (i = 0; i < segsArr.length; i += 5) {
        var x1 = ox + (segsArr[i] - minX) * sc;
        var y1 = h - (oy + (segsArr[i + 1] - minY) * sc);
        var x2 = ox + (segsArr[i + 2] - minX) * sc;
        var y2 = h - (oy + (segsArr[i + 3] - minY) * sc);
        if (Math.max(x1, x2) < 0 || Math.min(x1, x2) > w || Math.max(y1, y2) < 0 || Math.min(y1, y2) > h) { continue; }
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Active route polyline
      ctx.strokeStyle = '#159DFF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (i = 0; i < routeArr.length; i += 3) {
        var px = ox + (routeArr[i] - minX) * sc;
        var py = h - (oy + (routeArr[i + 1] - minY) * sc);
        if (i === 0) { ctx.moveTo(px, py); } else { ctx.lineTo(px, py); }
      }
      ctx.stroke();

      // Start (green) & Finish (red) markers
      var n = routeArr.length;
      if (n >= 6) {
        var sx = ox + (routeArr[0] - minX) * sc;
        var sy = h - (oy + (routeArr[1] - minY) * sc);
        var fx = ox + (routeArr[n - 3] - minX) * sc;
        var fy = h - (oy + (routeArr[n - 2] - minY) * sc);
        drawStrokeMarker(ctx, sx, sy, '#42E6A4', true);
        if (Math.abs(fx - sx) < 12 && Math.abs(fy - sy) < 12) { fx += 14; }
        drawStrokeMarker(ctx, fx, fy, '#FF5252', false);
      }
    }, 80);
  },
  onOpenBuiltIn: function () {
    this.selected = 'builtin';
    this.detName = DEMO_META.name;
    this.detMeta = (DEMO_META.distM / 1000).toFixed(2) + ' km · ' + DEMO_META.turns + ' turns';
    this.detDeletable = false;
    this.showBackOnly = true;
    this.setMode('DETAIL');
    this.drawPreview(DEMO_ROUTE, DEMO_SEGS);
  },
  onOpenSynced: function () {
    if (!this.syncedObj) { return; }
    var self = this;
    this.selected = 'synced';
    this.detName = this.syncedObj.name;
    this.detMeta = ((this.syncedObj.distance || 0) / 1000).toFixed(2) + ' km · ' + (this.syncedObj.turns || 0) + ' turns';
    this.detDeletable = true;
    this.showBackOnly = false;
    this.setMode('DETAIL');
    file.readArrayBuffer({
      uri: 'internal://app/lintara_route_' + this.syncedObj.id + '.ltra',
      position: 0,
      length: Math.min(65536, this.syncedObj.size),
      success: function (res) {
        var buf = res && res.buffer ? res.buffer : null;
        var dec = buf ? decodeLtra(buf) : { ok: false };
        if (dec.ok) {
          self.drawPreview(dec.route, dec.segs);
        } else {
          self.drawPreview(DEMO_ROUTE, DEMO_SEGS);
        }
      },
      fail: function () {
        self.drawPreview(DEMO_ROUTE, DEMO_SEGS);
      }
    });
  },
  saveSelectionAndGo: function (mode) {
    var payload = { id: DEMO_META.id, name: DEMO_META.name, distM: DEMO_META.distM, source: 'builtin' };
    if (this.selected === 'synced' && this.syncedObj) {
      payload = {
        id: this.syncedObj.id,
        name: this.syncedObj.name,
        distM: this.syncedObj.distance || DEMO_META.distM,
        size: this.syncedObj.size || 0,
        source: 'ltra'
      };
    }
    try { kv.set({ key: 'lintara_active_route', value: JSON.stringify(payload) }); } catch (e) {}
    try { kv.set({ key: 'lintara_nav_mode', value: mode }); } catch (e2) {}
    try { router.replace({ uri: 'pages/nav/nav' }); } catch (e3) {}
  },
  onStartGps: function () { this.saveSelectionAndGo('GPS'); },
  onStartSim: function () { this.saveSelectionAndGo('SIM'); },
  onAskDelete: function () { this.setMode('CONFIRM'); },
  onCancelDelete: function () { this.setMode('DETAIL'); },
  onConfirmDelete: function () {
    var oldId = this.syncedObj ? this.syncedObj.id : '';
    try { kv.delete({ key: 'lintara_saved_route' }); } catch (e) {}
    try { kv.delete({ key: 'lintara_active_route' }); } catch (e2) {}
    if (oldId) {
      try { file.delete({ uri: 'internal://app/lintara_route_' + oldId + '.ltra' }); } catch (e3) {}
    }
    this.hasSynced = false;
    this.showEmpty = true;
    this.syncedObj = null;
    this.setMode('LIST');
  },
  onGoSync: function () { try { router.replace({ uri: 'pages/sync/sync' }); } catch (e) {} },
  onBackList: function () { this.setMode('LIST'); },
  onBackHome: function () { try { router.replace({ uri: 'pages/index/index' }); } catch (e) {} }
};
