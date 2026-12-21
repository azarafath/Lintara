import router from '@system.router';
import kv from '@system.storage';
import { DEMO_META } from '../../data/trunojoyo_data.js';

export default {
  data: {
    routeName: DEMO_META.name,
    routeMeta: '1.25 km • Offline Ready',
    hasHint: false,
    tapHint: ''
  },
  onShow: function () {
    var self = this;
    this.navigating = false;
    this.hasHint = false;
    this.tapHint = '';
    kv.get({
      key: 'lintara_active_route',
      success: function (val) {
        if (!val) {
          self.routeName = DEMO_META.name;
          self.routeMeta = (DEMO_META.distM / 1000).toFixed(2) + ' km • Offline Ready';
          return;
        }
        try {
          var r = JSON.parse(val);
          if (r && r.name && r.distM) {
            self.routeName = r.name;
            self.routeMeta = (r.distM / 1000).toFixed(2) + ' km • Offline Ready';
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
    this.tapHint = msg;
    var self = this;
    try {
      // Lite Wearable (@syscap ArkUI.Lite) supports router.replace(), NOT router.push()!
      router.replace({ uri: uri });
    } catch (e) {
      self.navigating = false;
      self.tapHint = 'Halaman gagal dibuka';
    }
  },
  onStartNav: function () {
    this.go('pages/nav/nav', 'Membuka navigasi...');
  },
  onOpenRoutes: function () {
    this.go('pages/routes/routes', 'Membuka rute...');
  },
  onOpenSync: function () {
    this.go('pages/sync/sync', 'Membuka sinkronisasi...');
  },
  onOpenSettings: function () {
    this.go('pages/settings/settings', 'Membuka pengaturan...');
  }
};
