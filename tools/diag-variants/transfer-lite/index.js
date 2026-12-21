import app from '@system.app';
import fetch from '@system.fetch';
import file from '@system.file';
import kv from '@system.storage';

var BASE = 'https://lintara.azf.my.id';
var PART = 'internal://app/lintara_transfer_test.part';
var BIN = 'internal://app/lintara_transfer_test.bin';
var MKEY = 'lintara_transfer_meta';
var SZ = ['1k', '4k', '16k', '32k', '64k'];
var SZ_BTN = ['1K', '4K', '16K', '32K', '64K'];
var SZ_LBL = ['1 KB', '4 KB', '16 KB', '32 KB', '64 KB'];
var PF = ['M', 'L', 'XL'];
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
  for (var i = 0; i < n; i++) {
    c = T[(c ^ u[i]) & 255] ^ (c >>> 8);
  }
  return c >>> 0;
}

function crcHex(c) {
  var s = ((c ^ 0xFFFFFFFF) >>> 0).toString(16);
  while (s.length < 8) { s = '0' + s; }
  return s;
}

function b64Val(ch) {
  if (ch === '=') { return -2; }
  return B64.indexOf(ch);
}

function b64Dec(s) {
  if (typeof s !== 'string' || s.length === 0 || (s.length & 3) !== 0) { return null; }
  var pad = 0;
  if (s.charAt(s.length - 1) === '=') { pad += 1; }
  if (s.charAt(s.length - 2) === '=') { pad += 1; }
  var outLen = ((s.length >> 2) * 3) - pad;
  var out = new Uint8Array(outLen);
  var o = 0;
  for (var i = 0; i < s.length; i += 4) {
    var a = b64Val(s.charAt(i));
    var b = b64Val(s.charAt(i + 1));
    var c = b64Val(s.charAt(i + 2));
    var d = b64Val(s.charAt(i + 3));
    if (a < 0 || b < 0 || c === -1 || d === -1) { return null; }
    if ((c === -2 && d !== -2) || ((c === -2 || d === -2) && i + 4 < s.length)) { return null; }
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

function validManifest(m) {
  if (!m || m.v !== 1 || m.encoding !== 'base64' || m.format !== 'int16le') { return 'BAD_M'; }
  if (typeof m.id !== 'string' || !m.id || m.id.indexOf('..') >= 0 || m.id.indexOf('/') >= 0) { return 'BAD_ID'; }
  if (typeof m.size !== 'number' || m.size <= 0 || m.size > 65536) { return 'BAD_SZ'; }
  if (typeof m.chunkSize !== 'number' || m.chunkSize <= 0 || m.chunkSize > 4096) { return 'BAD_CS'; }
  if (m.count !== Math.ceil(m.size / m.chunkSize) || !m.chunkCrc || m.chunkCrc.length !== m.count) { return 'BAD_CNT'; }
  if (typeof m.crc32 !== 'string' || m.crc32.length !== 8) { return 'BAD_CRC'; }
  return '';
}

export default {
  data: {
    si: 0, pi: 0,
    szBtn: '1K', szLabel: '1 KB', pf: 'M',
    st: 'READY', sc: '#B0BAC9',
    chk: '0/2', rcv: '0 B', wr: '0 B',
    crc: '-', ms: '-', err: '-'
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
  onSz: function () {
    this.si = (this.si + 1) % SZ.length;
    this.szBtn = SZ_BTN[this.si];
    this.szLabel = SZ_LBL[this.si];
  },
  onPf: function () {
    this.pi = (this.pi + 1) % PF.length;
    this.pf = PF[this.pi];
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
      cb(false, 0, null, 'NET_TMO', true);
    });
    fetch.fetch({
      url: url, method: 'GET', responseType: rt,
      success: function (r) {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        var c = (r && typeof r.code === 'number') ? r.code : 0;
        var ok = (c >= 200 && c < 300);
        cb(ok, c, r ? r.data : null, ok ? '-' : 'H' + c, c >= 500 || c === 0);
      },
      fail: function (d, c) {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        cb(false, 0, null, '' + (c !== undefined ? c : 'NET'), true);
      }
    });
  },
  verFile: function (op, uri, expSz, expCrc, cb) {
    var self = this;
    var done = false;
    this.armTm(op, 5000, function () {
      if (done) { return; }
      done = true;
      cb(false, -1, '-', 'FS_TMO');
    });
    file.get({
      uri: uri,
      success: function (info) {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        var al = (info && typeof info.length === 'number') ? info.length : -1;
        if (al !== expSz) { cb(false, al, '-', 'SZ_' + al); return; }
        var off = 0;
        var crc = crcInit();
        function step() {
          if (op !== self.op) { return; }
          if (off >= expSz) {
            var h = crcHex(crc);
            cb(h === expCrc, al, h, h === expCrc ? '-' : 'CRC_ERR');
            return;
          }
          var rd = false;
          self.armTm(op, 5000, function () {
            if (rd) { return; }
            rd = true;
            cb(false, al, '-', 'FS_TMO');
          });
          file.readArrayBuffer({
            uri: uri, position: off, length: Math.min(4096, expSz - off),
            success: function (res) {
              if (rd || op !== self.op) { return; }
              rd = true; self.clrTm();
              var b = res && res.buffer ? res.buffer : null;
              if (!b || b.length === 0) { cb(false, al, '-', 'EOF'); return; }
              crc = crcUpd(crc, b, b.length);
              off += b.length;
              self.armTm(op, 50, step);
            },
            fail: function (d, c) {
              if (rd || op !== self.op) { return; }
              rd = true; self.clrTm();
              cb(false, al, '-', 'R' + c);
            }
          });
        }
        self.armTm(op, 50, step);
      },
      fail: function (d, c) {
        if (done || op !== self.op) { return; }
        done = true; self.clrTm();
        cb(false, -1, '-', 'G' + c);
      }
    });
  },
  onGo: function () {
    if (this.busy) { return; }
    var self = this;
    this.busy = true;
    this.op += 1;
    var op = this.op;
    var t0 = Date.now();
    var pkg = 'test-' + SZ[this.si] + '-' + this.pf.toLowerCase();
    var scrc = crcInit();
    this.st = 'DOWNLOADING'; this.sc = '#FFB547';
    this.chk = '0/0'; this.rcv = '0 B'; this.wr = '0 B';
    this.crc = '-'; this.ms = '0 ms'; this.err = '-';

    this.get(op, BASE + '/manifests/' + pkg + '.json', 'json', function (ok, code, data, err) {
      if (!ok) { self.fail(op, err === 'NET_TMO' ? 'TIMEOUT' : 'FAILED', err, t0); return; }
      var m = data;
      if (typeof m === 'string') {
        try { m = JSON.parse(m); } catch (e) { self.fail(op, 'FAILED', 'BAD_JSON', t0); return; }
      }
      var me = validManifest(m);
      if (me) { self.fail(op, 'FAILED', me, t0); return; }
      var idx = 0;
      var rb = 0;
      var wb = 0;
      var cr = 0;
      self.chk = '0/' + m.count;

      function next() {
        if (op !== self.op) { return; }
        if (idx >= m.count) {
          if (crcHex(scrc) !== m.crc32) { self.fail(op, 'FAILED', 'STR_CRC', t0); return; }
          self.st = 'VERIFYING';
          self.verFile(op, PART, m.size, m.crc32, function (vOk, al, h, vErr) {
            if (!vOk) { self.fail(op, 'FAILED', vErr, t0); return; }
            self.crc = h;
            var mv = false;
            self.armTm(op, 5000, function () {
              if (mv) { return; }
              mv = true;
              self.fail(op, 'FAILED', 'MV_TMO', t0);
            });
            file.move({
              srcUri: PART, dstUri: BIN,
              success: function () {
                if (mv || op !== self.op) { return; }
                mv = true; self.clrTm();
                try { kv.set({ key: MKEY, value: JSON.stringify({ id: m.id, size: m.size, crc32: h }) }); } catch (e) {}
                self.busy = false;
                self.st = 'PASS';
                self.sc = '#42E6A4';
                self.wr = al + ' B';
                self.ms = (Date.now() - t0) + ' ms';
                self.err = '-';
              },
              fail: function (d, c) {
                if (mv || op !== self.op) { return; }
                mv = true; self.clrTm();
                self.busy = false;
                self.st = 'FAILED';
                self.sc = '#FFB547';
                self.ms = (Date.now() - t0) + ' ms';
                self.err = 'M' + c;
              }
            });
          });
          return;
        }
        self.get(op, BASE + '/payloads/' + m.id + '/' + pad4(idx) + '.txt', 'text', function (ok2, c2, txt, e2, retry) {
          if (!ok2) {
            if (retry && cr < 2) {
              cr += 1;
              self.armTm(op, 400, next);
              return;
            }
            self.fail(op, e2 === 'NET_TMO' ? 'TIMEOUT' : 'FAILED', e2, t0);
            return;
          }
          cr = 0;
          self.st = 'DECODING';
          var buf = b64Dec(txt);
          if (!buf) { self.fail(op, 'FAILED', 'BAD_B64', t0); return; }
          if (crcHex(crcUpd(crcInit(), buf, buf.length)) !== m.chunkCrc[idx]) {
            self.fail(op, 'FAILED', 'CRC_' + idx, t0);
            return;
          }
          rb += buf.length;
          self.rcv = rb + ' B';
          scrc = crcUpd(scrc, buf, buf.length);
          self.st = 'SAVING';
          var wd = false;
          var off = wb;
          self.armTm(op, 5000, function () {
            if (wd) { return; }
            wd = true;
            self.fail(op, 'TIMEOUT', 'WR_TMO', t0);
          });
          file.writeArrayBuffer({
            uri: PART, buffer: buf, position: off, append: off > 0,
            success: function () {
              if (wd || op !== self.op) { return; }
              wd = true; self.clrTm();
              wb += buf.length;
              idx += 1;
              self.wr = wb + ' B';
              self.chk = idx + '/' + m.count;
              self.st = 'DOWNLOADING';
              self.armTm(op, 50, next);
            },
            fail: function (d, c) {
              if (wd || op !== self.op) { return; }
              wd = true; self.clrTm();
              self.fail(op, 'FAILED', 'W' + c, t0);
            }
          });
        });
      }
      self.armTm(op, 50, next);
    });
  },
  onVer: function () {
    if (this.busy) { return; }
    var self = this;
    this.busy = true;
    this.op += 1;
    var op = this.op;
    var t0 = Date.now();
    this.st = 'VERIFYING'; this.sc = '#FFB547'; this.err = '-';
    kv.get({
      key: MKEY,
      success: function (val) {
        if (op !== self.op) { return; }
        var meta = null;
        try { meta = val ? JSON.parse(val) : null; } catch (e) {}
        if (!meta || !meta.size || !meta.crc32) {
          self.fail(op, 'FAILED', 'NO_META', t0);
          return;
        }
        self.verFile(op, BIN, meta.size, meta.crc32, function (vOk, al, h, vErr) {
          if (op !== self.op) { return; }
          self.busy = false;
          self.wr = (al >= 0 ? al : 0) + ' B';
          self.crc = h;
          self.ms = (Date.now() - t0) + ' ms';
          self.st = vOk ? 'OFFLINE PASS' : 'FAILED';
          self.sc = vOk ? '#42E6A4' : '#FF5252';
          self.err = vErr;
        });
      },
      fail: function () {
        self.fail(op, 'FAILED', 'KV_ERR', t0);
      }
    });
  },
  onCancel: function () {
    this.op += 1;
    this.busy = false;
    this.clrTm();
    this.st = 'CANCELLED';
    this.sc = '#FFB547';
  },
  onExit: function () {
    this.onCancel();
    if (app && typeof app.terminate === 'function') { app.terminate(); }
  }
};

