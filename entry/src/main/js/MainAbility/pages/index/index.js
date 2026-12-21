import router from '@system.router';
import kv from '@system.storage';
import { DEMO_META } from '../../data/trunojoyo_data.js';

function fmtDist(m, unit) {
  if (unit === 'IMP') {
    var mi = m / 1609.34;
    return mi.toFixed(2) + ' mi';
  }
  return (m / 1000).toFixed(2) + ' km';
}

export default {
  data: {
    routeName: DEMO_META.name,
    routeMeta: '1.24 km · Offline',
    hasHint: false,
    hintText: ''
  },
  onShow: function () {
    var self = this;
    this.navigating = false;
    this.hasHint = false;
    this.hintText = '';
    this.unit = 'MET';
    kv.get({
      key: 'lintara_set_unit',
      success: function (u) {
        if (u === 'IMP' || u === 'MET') { self.unit = u; }
        self.loadActive();
      },
      fail: function () { self.loadActive(); }
    });
  },
  loadActive: function () {
    var self = this;
    kv.get({
      key: 'lintara_active_route',
      success: function (val) {
        if (!val) {
          self.routeName = DEMO_META.name;
          self.routeMeta = fmtDist(DEMO_META.distM, self.unit) + ' · Offline';
          return;
        }
        try {
          var r = JSON.parse(val);
          if (r && r.name && r.distM) {
            self.routeName = r.name;
            self.routeMeta = fmtDist(r.distM, self.unit) + ' · Offline';
          }
        } catch (e) {}
      },
      fail: function () {}
    });
  },
  go: function (uri, msg) {
    if (this.navigating) { return; }
    this.navigating = true;
    this.hasHint = true;
    this.hintText = msg;
    var self = this;
    try {
      router.replace({ uri: uri });
    } catch (e) {
      self.navigating = false;
      self.hintText = 'Unable to open page';
    }
  },
  onOpenPreview: function () {
    this.go('pages/routes/routes', 'Opening route...');
  },
  onStartNav: function () {
    try { kv.set({ key: 'lintara_nav_mode', value: 'GPS' }); } catch (e) {}
    this.go('pages/nav/nav', 'Opening navigation...');
  },
  onOpenRoutes: function () {
    this.go('pages/routes/routes', 'Opening routes...');
  },
  onOpenMenu: function () {
    this.go('pages/menu/menu', 'Opening menu...');
  }
};
