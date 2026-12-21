import router from '@system.router';
import fetch from '@system.fetch';
import file from '@system.file';
import kv from '@system.storage';

var BASE = 'https://lintara.azf.my.id';
var PART = 'internal://app/lintara_transfer_test.part';
var BIN = 'internal://app/lintara_transfer_test.bin';
var MKEY = 'lintara_transfer_meta';
var PKGS = [
  { id: 'test-1k-m', label: 'Demo 1 KB (M)' },
  { id: 'test-16k-xl', label: 'Demo 16 KB (XL)' },
  { id: 'test-64k-xl', label: 'Demo 64 KB (XL)' }
];
var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
var T = null;

function crcInit() {
  if (!T) {
    T = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var j = 0; j < 8; j++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      T[i] = c >>> 0;
    }
  }
  return 0xFFFFFFFF;
}

function crcUpd(c, u, n) {
  for (var i = 0; i < n; i++) { c = T[(c ^ u[i]) & 255] ^ (c >>> 8); }
  return c >>> 0;
}

function crcHex(c) {
  var s = ((c ^ 0xFFFFFFFF) >>> 0).toString(16);
  while (s.length < 8) { s = '0' + s; }
  return s;
}

function b64Dec(s) {
  if (typeof s !== 'string' || s.length === 0 || (s.length & 3) !== 0) { return null; }
  var pad = (s.charAt(s.length - 1) === '=' ? 1 : 0) + (s.charAt(s.length - 2) === '=' ? 1 : 0);
  var outLen = ((s.length >> 2) * 3) - pad;
  var out = new Uint8Array(outLen);
  var o = 0;
  for (var i = 0; i < s.length; i += 4) {
    var ch = function (x) { return x === '=' ? -2 : B64.indexOf(x); };
    var a = ch(s.charAt(i)), b = ch(s.charAt(i + 1)), c = ch(s.charAt(i + 2)), d = ch(s.charAt(i + 3));
    if (a < 0 || b < 0 || c === -1 || d === -1) { return null; }
    var v = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
    out[o++] = (v >>> 16) & 255;
    if (c >= 0 && o < outLen) { out[o++] = (v >>> 8) & 255; }
    if (d >= 0 && o < outLen) { out[o++] = v & 255; }
  }
  return out;
}

function pad4(n) {
  var s = '' + n;
  while (s.length < 4) { s = '0' + s; }
  return s;
}

export default {
  data: {
    pi: 0,
    pkgLabel: PKGS[0].label,
    st: 'READY',
    sc: '#A6B1BF',
    chk: '0/0',
    wr: '0 B',
    ms: '-',
    err: 'Tap Download'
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
  onNextPkg: function () {
    if (this.busy) { return; }
    this.pi = (this.pi + 1) % PKGS.length;
    this.pkgLabel = PKGS[this.pi].label;
  },
  fail: function (op, label, err, t0) {
    if (op !== this.op) { return; }
    this.clrTm();
    this.busy = false;
    this.st = label;
    this.sc = '#FF5252';
    this.err = err;
    this.ms = (Date.now() - t0) + ' ms';
  },
  get: function (op, url, rt, cb) {
    var self = this;
    var done = false;
    this.armTm(op, 15000, function () {
      if (done) { return; }
      done = true;
      cb(false, null, 'Timeout', true);
    });
    fetch.fetch({
      url: url, method: 'GET', responseType: rt,
      success: function (r) {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        var c = (r && typeof r.code === 'number') ? r.code : 0;
        var ok = (c >= 200 && c < 300);
        cb(ok, r ? r.data : null, ok ? '-' : 'HTTP ' + c, c >= 500 || c === 0);
      },
      fail: function (d, c) {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        cb(false, null, 'Net ' + (c !== undefined ? c : ''), true);
      }
    });
  },
  onDownload: function () {
    if (this.busy) { return; }
    var self = this;
    var pkg = PKGS[this.pi];
    this.busy = true;
    this.op += 1;
    var op = this.op;
    var t0 = Date.now();
    var scrc = crcInit();
    this.st = 'CONNECTING'; this.sc = '#FFB547';
    this.chk = '0/0'; this.wr = '0 B'; this.ms = '0 ms'; this.err = '-';

    this.get(op, BASE + '/manifests/' + pkg.id + '.json', 'json', function (ok, data, err) {
      if (!ok) { self.fail(op, 'RETRY LATER', err, t0); return; }
      var m = (typeof data === 'string') ? null : data;
      if (typeof data === 'string') { try { m = JSON.parse(data); } catch (e) {} }
      if (!m || m.v !== 1 || !m.size || m.size > 65536 || !m.count || !m.chunkCrc) {
        self.fail(op, 'FAILED', 'Invalid route', t0);
        return;
      }
      var idx = 0, wb = 0, cr = 0;
      self.st = 'DOWNLOADING';
      self.chk = '0/' + m.count;

      function next() {
        if (op !== self.op) { return; }
        if (idx >= m.count) {
          if (crcHex(scrc) !== m.crc32) { self.fail(op, 'FAILED', 'Verify err', t0); return; }
          self.st = 'SAVING';
          file.move({
            srcUri: PART, dstUri: BIN,
            success: function () {
              if (op !== self.op) { return; }
              try {
                kv.set({
                  key: MKEY,
                  value: JSON.stringify({ id: m.id, name: pkg.label, size: m.size, crc32: m.crc32 })
                });
              } catch (e) {}
              self.busy = false;
              self.st = 'SYNCED';
              self.sc = '#42E6A4';
              self.ms = (Date.now() - t0) + ' ms';
              self.err = 'Offline ready';
            },
            fail: function () {
              self.fail(op, 'FAILED', 'Save err', t0);
            }
          });
          return;
        }
        self.get(op, BASE + '/payloads/' + m.id + '/' + pad4(idx) + '.txt', 'text', function (ok2, txt, e2, retry) {
          if (!ok2) {
            if (retry && cr < 2) { cr += 1; self.armTm(op, 400, next); return; }
            self.fail(op, 'RETRY LATER', e2, t0);
            return;
          }
          cr = 0;
          var buf = b64Dec(txt);
          if (!buf || crcHex(crcUpd(crcInit(), buf, buf.length)) !== m.chunkCrc[idx]) {
            self.fail(op, 'FAILED', 'Data err', t0);
            return;
          }
          scrc = crcUpd(scrc, buf, buf.length);
          var off = wb;
          file.writeArrayBuffer({
            uri: PART, buffer: buf, position: off, append: off > 0,
            success: function () {
              if (op !== self.op) { return; }
              wb += buf.length;
              idx += 1;
              self.wr = wb + ' B';
              self.chk = idx + '/' + m.count;
              self.armTm(op, 50, next);
            },
            fail: function () { self.fail(op, 'FAILED', 'Write err', t0); }
          });
        });
      }
      self.armTm(op, 50, next);
    });
  },
  onCancel: function () {
    this.op += 1;
    this.busy = false;
    this.clrTm();
    this.st = 'CANCELLED';
    this.sc = '#FFB547';
  },
  onBack: function () {
    this.onCancel();
    try { router.replace({ uri: 'pages/index/index' }); } catch (e) {}
  }
};

