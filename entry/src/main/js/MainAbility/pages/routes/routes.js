import router from '@system.router';
import kv from '@system.storage';
import file from '@system.file';
import { DEMO_META, DEMO_ROUTE } from '../../data/trunojoyo_data.js';

export default {
  data: {
    showList: true,
    showDetail: false,
    showConfirm: false,
    showEmpty: true,
    demoName: DEMO_META.name,
    demoMeta: '1.25 km • 11 turns • Built-in',
    hasSynced: false,
    syncName: '',
    syncMeta: '',
    detName: DEMO_META.name,
    detMeta: '1.25 km • 11 turns • Offline',
    detDeletable: false
  },
  onInit: function () {
    this.syncedObj = null;
    this.selected = 'demo';
  },
  onShow: function () {
    this.loadSynced();
  },
  loadSynced: function () {
    var self = this;
    kv.get({
      key: 'lintara_transfer_meta',
      success: function (val) {
        if (!val) { self.hasSynced = false; self.showEmpty = true; self.syncedObj = null; return; }
        try {
          var m = JSON.parse(val);
          if (m && m.size && m.crc32) {
            self.syncedObj = m;
            self.syncName = m.name || m.id || 'Synced Route';
            self.syncMeta = m.size + ' B • CRC ' + m.crc32 + ' • Offline';
            self.hasSynced = true;
            self.showEmpty = false;
          }
        } catch (e) {
          self.hasSynced = false;
          self.showEmpty = true;
        }
      },
      fail: function () { self.hasSynced = false; self.showEmpty = true; }
    });
  },
  drawPreview: function () {
    var self = this;
    setTimeout(function () {
      var el = self.$refs.prevCanvas;
      if (!el || typeof el.getContext !== 'function') { return; }
      var ctx = el.getContext('2d');
      if (!ctx) { return; }
      ctx.fillStyle = '#101722';
      ctx.fillRect(0, 0, 340, 180);
      var minX = 99999, maxX = -99999, minY = 99999, maxY = -99999;
      var i;
      for (i = 0; i < DEMO_ROUTE.length; i += 3) {
        var rx = DEMO_ROUTE[i], ry = DEMO_ROUTE[i + 1];
        if (rx < minX) { minX = rx; }
        if (rx > maxX) { maxX = rx; }
        if (ry < minY) { minY = ry; }
        if (ry > maxY) { maxY = ry; }
      }
      var dx = Math.max(1, maxX - minX);
      var dy = Math.max(1, maxY - minY);
      var sc = Math.min(280 / dx, 130 / dy);
      var ox = (340 - dx * sc) / 2;
      var oy = (180 - dy * sc) / 2;
      ctx.strokeStyle = '#159DFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (i = 0; i < DEMO_ROUTE.length; i += 3) {
        var px = ox + (DEMO_ROUTE[i] - minX) * sc;
        var py = 180 - (oy + (DEMO_ROUTE[i + 1] - minY) * sc);
        if (i === 0) { ctx.moveTo(px, py); } else { ctx.lineTo(px, py); }
      }
      ctx.stroke();
    }, 80);
  },
  setMode: function (m) {
    this.showList = (m === 'LIST');
    this.showDetail = (m === 'DETAIL');
    this.showConfirm = (m === 'CONFIRM');
  },
  onOpenDemo: function () {
    this.selected = 'demo';
    this.detName = DEMO_META.name;
    this.detMeta = (DEMO_META.distM / 1000).toFixed(2) + ' km • ' + DEMO_META.turns + ' turns • Offline';
    this.detDeletable = false;
    this.setMode('DETAIL');
    this.drawPreview();
  },
  onOpenSynced: function () {
    if (!this.syncedObj) { return; }
    this.selected = 'synced';
    this.detName = this.syncName;
    this.detMeta = this.syncMeta;
    this.detDeletable = true;
    this.setMode('DETAIL');
    this.drawPreview();
  },
  onStartSelected: function () {
    try {
      kv.set({
        key: 'lintara_active_route',
        value: JSON.stringify({ id: DEMO_META.id, name: this.detName, distM: DEMO_META.distM })
      });
    } catch (e) {}
    try { router.replace({ uri: 'pages/nav/nav' }); } catch (e2) {}
  },
  onAskDelete: function () {
    this.setMode('CONFIRM');
  },
  onCancelDelete: function () {
    this.setMode('DETAIL');
  },
  onConfirmDelete: function () {
    try { kv.delete({ key: 'lintara_transfer_meta' }); } catch (e) {}
    try { file.delete({ uri: 'internal://app/lintara_transfer_test.bin' }); } catch (e) {}
    this.hasSynced = false;
    this.showEmpty = true;
    this.syncedObj = null;
    this.setMode('LIST');
  },
  onBackList: function () {
    this.setMode('LIST');
  },
  onBackHome: function () {
    try { router.replace({ uri: 'pages/index/index' }); } catch (e) {}
  }
};

