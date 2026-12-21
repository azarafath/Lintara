import app from '@system.app';
import fetch from '@system.fetch';

var BASE = 'https://lintara.azf.my.id';
var SIZES = [256, 512, 1024, 2048, 4096, 8192];

export default {
  data: {
    i: 0,
    sz: '256',
    st: 'READY',
    sc: '#B0BAC9',
    http: '--',
    len: '0 B',
    ver: '--',
    ms: '-',
    err: '-'
  },
  onInit: function () {
    this.busy = false;
    this.op = 0;
    this.tm = null;
  },
  onDestroy: function () {
    this.onCancel();
  },
  onNext: function () {
    this.i = (this.i + 1) % SIZES.length;
    this.sz = '' + SIZES[this.i];
  },
  runGet: function (path, expectLen, isHealth) {
    if (this.busy) { return; }
    var self = this;
    this.busy = true;
    this.op += 1;
    var op = this.op;
    var t0 = Date.now();
    this.st = isHealth ? 'HEALTH...' : 'PROBING...';
    this.sc = '#FFB547';
    this.http = '--';
    this.len = '0 B';
    this.ver = '--';
    this.ms = '0 ms';
    this.err = '-';
    if (this.tm !== null) { clearTimeout(this.tm); }
    this.tm = setTimeout(function () {
      if (op !== self.op) { return; }
      self.tm = null;
      self.busy = false;
      self.st = 'TIMEOUT';
      self.sc = '#FF5252';
      self.ms = (Date.now() - t0) + ' ms';
      self.err = 'TIMEOUT';
    }, 15000);
    try {
      fetch.fetch({
        url: BASE + path,
        method: 'GET',
        responseType: 'text',
        success: function (r) {
          if (op !== self.op) { return; }
          if (self.tm !== null) { clearTimeout(self.tm); self.tm = null; }
          self.busy = false;
          var code = (r && typeof r.code === 'number') ? r.code : 0;
          var d = (r && typeof r.data === 'string') ? r.data : '';
          var ok = false;
          if (code >= 200 && code < 300) {
            if (isHealth) {
              ok = (d.replace(/^\s+|\s+$/g, '') === 'LINTARA_OK');
            } else {
              ok = (d.length === expectLen);
            }
          }
          self.http = '' + code;
          self.len = d.length + ' B';
          self.ms = (Date.now() - t0) + ' ms';
          self.ver = ok ? 'MATCH' : 'FAIL';
          self.st = ok ? (isHealth ? 'HEALTH OK' : 'PASS') : 'FAILED';
          self.sc = ok ? '#42E6A4' : '#FF5252';
          self.err = ok ? '-' : (code >= 200 && code < 300 ? 'BAD_BODY' : 'H' + code);
        },
        fail: function (d, c) {
          if (op !== self.op) { return; }
          if (self.tm !== null) { clearTimeout(self.tm); self.tm = null; }
          self.busy = false;
          self.ms = (Date.now() - t0) + ' ms';
          self.st = 'FAILED';
          self.sc = '#FF5252';
          self.err = '' + (c !== undefined ? c : 'ERR');
        }
      });
    } catch (e) {
      if (this.tm !== null) { clearTimeout(this.tm); this.tm = null; }
      this.busy = false;
      this.st = 'FAILED';
      this.sc = '#FF5252';
      this.err = 'EXC';
    }
  },
  onHealth: function () {
    this.runGet('/health.txt', 0, true);
  },
  onProbe: function () {
    var n = SIZES[this.i];
    this.runGet('/probes/probe_' + n + '.txt', n, false);
  },
  onCancel: function () {
    this.op += 1;
    this.busy = false;
    if (this.tm !== null) { clearTimeout(this.tm); this.tm = null; }
    this.st = 'CANCELLED';
    this.sc = '#FFB547';
  },
  onExit: function () {
    this.onCancel();
    if (app && typeof app.terminate === 'function') { app.terminate(); }
  }
};

