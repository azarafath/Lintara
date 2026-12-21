import router from '@system.router';
import kv from '@system.storage';
import file from '@system.file';
import { DEMO_META, DEMO_ROUTE } from '../../data/trunojoyo_data.js';

export default {
  data: {
    mode: 'LIST',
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
        if (!val) { self.hasSynced = false; self.syncedObj = null; return; }
        try {
          var m = JSON.parse(val);
          if (m && m.size && m.crc32) {
            self.syncedObj = m;
            self.syncName = m.name || m.id || 'Synced Route';
            self.syncMeta = m.size + ' B • CRC ' + m.crc32 + ' • Offline';
            self.hasSynced = true;
          }
        } catch (e) {
          self.hasSynced = false;
        }
      },
      fail: function () { self.hasSynced = false; }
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
  onOpenDemo: function () {
    this.selected = 'demo';
    this.detName = DEMO_META.name;
    this.detMeta = (DEMO_META.distM / 1000).toFixed(2) + ' km • ' + DEMO_META.turns + ' turns • Offline';
    this.detDeletable = false;
    this.mode = 'DETAIL';
    this.drawPreview();
  },
  onOpenSynced: function () {
    if (!this.syncedObj) { return; }
    this.selected = 'synced';
    this.detName = this.syncName;
    this.detMeta = this.syncMeta;
    this.detDeletable = true;
    this.mode = 'DETAIL';
    this.drawPreview();
  },
  onStartSelected: function () {
    try {
      kv.set({
        key: 'lintara_active_route',
        value: JSON.stringify({ id: DEMO_META.id, name: this.detName, distM: DEMO_META.distM })
      });
    } catch (e) {}
    router.push({ uri: 'pages/nav/nav' });
  },
  onAskDelete: function () {
    this.mode = 'CONFIRM';
  },
  onCancelDelete: function () {
    this.mode = 'DETAIL';
  },
  onConfirmDelete: function () {
    try { kv.delete({ key: 'lintara_transfer_meta' }); } catch (e) {}
    try { file.delete({ uri: 'internal://app/lintara_transfer_test.bin' }); } catch (e) {}
    this.hasSynced = false;
    this.syncedObj = null;
    this.mode = 'LIST';
  },
  onBackList: function () {
    this.mode = 'LIST';
  },
  onBackHome: function () {
    router.back();
  }
};

