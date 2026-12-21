import router from '@system.router';
import fetch from '@system.fetch';
import file from '@system.file';
import kv from '@system.storage';
import { CATALOG_BASE_URL } from '../../core/AppVersion.js';
import { crc32Finalize, crc32Hex, crc32Init, crc32Update } from '../../core/CRC32.js';
import { decodeBase64 } from '../../core/Base64Decoder.js';

var ROUTES = [
  { id: 'trunojoyo-short', name: 'Trunojoyo Short', distance: 1241, sizeLabel: '3.3 KB', turns: 4 },
  { id: 'trunojoyo-loop', name: 'Trunojoyo Loop', distance: 1978, sizeLabel: '3.6 KB', turns: 5 }
];

function pad4(n) {
  var s = '' + n;
  while (s.length < 4) { s = '0' + s; }
  return s;
}

export default {
  data: {
    ri: 0,
    routeName: ROUTES[0].name,
    routeMeta: '1.24 km · 3.3 KB',
    progressText: 'Tap card to switch route',
    st: 'Ready',
    sc: '#ADB8C7',
    showDl: true,
    showOpen: false,
    showCancel: false
  },
  onInit: function () {
    this.busy = false;
    this.op = 0;
    this.tm = null;
  },
  onDestroy: function () {
    this.onCancel();
  },
  clrTm: function () {
    if (this.tm !== null) { clearTimeout(this.tm); this.tm = null; }
  },
  armTm: function (op, ms, fn) {
    var self = this;
    this.clrTm();
    this.tm = setTimeout(function () {
      self.tm = null;
      if (op === self.op) { fn(); }
    }, ms);
  },
  onNextRoute: function () {
    if (this.busy) { return; }
    this.ri = (this.ri + 1) % ROUTES.length;
    var r = ROUTES[this.ri];
    this.routeName = r.name;
    this.routeMeta = (r.distance / 1000).toFixed(2) + ' km · ' + r.sizeLabel;
    this.progressText = 'Tap Download to save offline';
    this.showDl = true;
    this.showOpen = false;
    this.showCancel = false;
    this.st = 'Ready';
    this.sc = '#ADB8C7';
  },
  fail: function (op, msg) {
    if (op !== this.op) { return; }
    this.clrTm();
    this.busy = false;
    this.st = 'Could not download';
    this.sc = '#FF5252';
    this.progressText = msg;
    this.showDl = true;
    this.showOpen = false;
    this.showCancel = false;
  },
  get: function (op, url, rt, cb) {
    var self = this;
    var done = false;
    this.armTm(op, 15000, function () {
      if (done) { return; }
      done = true;
      cb(false, null, 'Connection timed out');
    });
    fetch.fetch({
      url: url, method: 'GET', responseType: rt,
      success: function (r) {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        var c = (r && typeof r.code === 'number') ? r.code : 0;
        var ok = (c >= 200 && c < 300);
        cb(ok, r ? r.data : null, ok ? '' : 'Route not published yet');
      },
      fail: function () {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        cb(false, null, 'Check phone connection');
      }
    });
  },
  onDownload: function () {
    if (this.busy) { return; }
    var self = this;
    var r = ROUTES[this.ri];
    var partUri = 'internal://app/lintara_route_' + r.id + '.part';
    var dstUri = 'internal://app/lintara_route_' + r.id + '.ltra';
    this.busy = true;
    this.op += 1;
    var op = this.op;
    var scrc = crc32Init();
    this.st = 'Connecting...';
    this.sc = '#FFB547';
    this.progressText = 'Checking route package';
    this.showDl = false;
    this.showOpen = false;
    this.showCancel = true;

    this.get(op, CATALOG_BASE_URL + '/manifests/' + r.id + '.json', 'json', function (ok, data, err) {
      if (!ok) { self.fail(op, err); return; }
      var m = (typeof data === 'string') ? null : data;
      if (typeof data === 'string') { try { m = JSON.parse(data); } catch (e) {} }
      if (!m || m.v !== 1 || m.format !== 'ltra1' || !m.size || m.size > 65536 || !m.count || !m.chunkCrc) {
        self.fail(op, 'Invalid route package');
        return;
      }
      var idx = 0, wb = 0;
      self.st = 'Downloading';
      self.progressText = '0%';

      function next() {
        if (op !== self.op) { return; }
        if (idx >= m.count) {
          if (crc32Hex(crc32Finalize(scrc)) !== m.crc32) {
            self.fail(op, 'Verification failed');
            return;
          }
          self.st = 'Saving offline...';
          file.move({
            srcUri: partUri, dstUri: dstUri,
            success: function () {
              if (op !== self.op) { return; }
              var meta = { id: r.id, name: r.name, distance: m.distance || r.distance, turns: m.turns || r.turns, size: m.size, crc32: m.crc32 };
              try { kv.set({ key: 'lintara_saved_route', value: JSON.stringify(meta) }); } catch (e) {}
              try { kv.set({ key: 'lintara_active_route', value: JSON.stringify({ id: r.id, name: r.name, distM: meta.distance, size: m.size, source: 'ltra' }) }); } catch (e2) {}
              self.busy = false;
              self.st = 'Saved offline';
              self.sc = '#42E6A4';
              self.progressText = 'Ready to navigate';
              self.showDl = false;
              self.showOpen = true;
              self.showCancel = false;
            },
            fail: function () { self.fail(op, 'Unable to save route'); }
          });
          return;
        }
        self.get(op, CATALOG_BASE_URL + '/payloads/' + m.id + '/' + pad4(idx) + '.txt', 'text', function (ok2, txt, e2) {
          if (!ok2) { self.fail(op, e2); return; }
          var dec = decodeBase64(typeof txt === 'string' ? txt : '');
          if (!dec.ok) { self.fail(op, 'Corrupt route data'); return; }
          scrc = crc32Update(scrc, dec.bytes, dec.length);
          var off = wb;
          file.writeArrayBuffer({
            uri: partUri, buffer: dec.bytes, position: off, append: off > 0,
            success: function () {
              if (op !== self.op) { return; }
              wb += dec.length;
              idx += 1;
              self.progressText = Math.round((idx / m.count) * 100) + '%';
              self.armTm(op, 50, next);
            },
            fail: function () { self.fail(op, 'Storage error'); }
          });
        });
      }
      self.armTm(op, 50, next);
    });
  },
  onOpenRoute: function () {
    try { router.replace({ uri: 'pages/routes/routes' }); } catch (e) {}
  },
  onCancel: function () {
    this.op += 1;
    this.busy = false;
    this.clrTm();
    this.st = 'Cancelled';
    this.sc = '#FFB547';
    this.progressText = 'Tap Download to retry';
    this.showDl = true;
    this.showOpen = false;
    this.showCancel = false;
  },
  onBack: function () {
    this.onCancel();
    try { router.replace({ uri: 'pages/index/index' }); } catch (e) {}
  }
};
