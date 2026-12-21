import router from '@system.router';
import kv from '@system.storage';
import { APP_ATTRIBUTION, APP_AUTHOR, APP_NAME, APP_TAGLINE, APP_VERSION } from '../../core/AppVersion.js';

var DETAILS = ['Auto', 'Standard', 'Low'];

export default {
  data: {
    showMain: true,
    showAbout: false,
    detail: 'Standard',
    vibe: 'On',
    unit: 'Metric',
    recenter: 'On',
    appName: APP_NAME,
    appVer: APP_VERSION,
    appTag: APP_TAGLINE,
    appAuthor: APP_AUTHOR,
    appAttr: APP_ATTRIBUTION
  },
  onInit: function () {
    var self = this;
    kv.get({ key: 'lintara_set_detail', success: function (v) { if (v === 'LOW') { self.detail = 'Low'; } else if (v === 'AUTO') { self.detail = 'Auto'; } }, fail: function () {} });
    kv.get({ key: 'lintara_set_vibe', success: function (v) { if (v === 'OFF') { self.vibe = 'Off'; } }, fail: function () {} });
    kv.get({ key: 'lintara_set_unit', success: function (v) { if (v === 'IMP') { self.unit = 'Imperial'; } }, fail: function () {} });
    kv.get({ key: 'lintara_set_recenter', success: function (v) { if (v === 'OFF') { self.recenter = 'Off'; } }, fail: function () {} });
  },
  onCycleDetail: function () {
    var i = (DETAILS.indexOf(this.detail) + 1) % DETAILS.length;
    this.detail = DETAILS[i];
    try { kv.set({ key: 'lintara_set_detail', value: this.detail.toUpperCase() }); } catch (e) {}
  },
  onToggleVibe: function () {
    this.vibe = (this.vibe === 'On') ? 'Off' : 'On';
    try { kv.set({ key: 'lintara_set_vibe', value: this.vibe.toUpperCase() }); } catch (e) {}
  },
  onToggleUnit: function () {
    this.unit = (this.unit === 'Metric') ? 'Imperial' : 'Metric';
    try { kv.set({ key: 'lintara_set_unit', value: (this.unit === 'Metric') ? 'MET' : 'IMP' }); } catch (e) {}
  },
  onToggleRecenter: function () {
    this.recenter = (this.recenter === 'On') ? 'Off' : 'On';
    try { kv.set({ key: 'lintara_set_recenter', value: this.recenter.toUpperCase() }); } catch (e) {}
  },
  onOpenAbout: function () { this.showMain = false; this.showAbout = true; },
  onCloseAbout: function () { this.showAbout = false; this.showMain = true; },
  onBack: function () { try { router.replace({ uri: 'pages/index/index' }); } catch (e) {} }
};
