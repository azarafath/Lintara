import router from '@system.router';
import kv from '@system.storage';
import { DEMO_META } from '../../data/trunojoyo_data.js';

export default {
  data: {
    routeName: DEMO_META.name,
    routeMeta: '1.25 km • Offline Ready'
  },
  onShow: function () {
    var self = this;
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
  onStartNav: function () {
    router.push({ uri: 'pages/nav/nav' });
  },
  onOpenRoutes: function () {
    router.push({ uri: 'pages/routes/routes' });
  },
  onOpenSync: function () {
    router.push({ uri: 'pages/sync/sync' });
  },
  onOpenSettings: function () {
    router.push({ uri: 'pages/settings/settings' });
  }
};
