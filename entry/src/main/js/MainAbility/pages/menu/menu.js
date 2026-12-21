import router from '@system.router';
import kv from '@system.storage';

export default {
  onSync: function () {
    try { router.replace({ uri: 'pages/sync/sync' }); } catch (e) {}
  },
  onSim: function () {
    try { kv.set({ key: 'lintara_nav_mode', value: 'SIM' }); } catch (e) {}
    try { router.replace({ uri: 'pages/nav/nav' }); } catch (e2) {}
  },
  onSettings: function () {
    try { router.replace({ uri: 'pages/settings/settings' }); } catch (e) {}
  },
  onBack: function () {
    try { router.replace({ uri: 'pages/index/index' }); } catch (e) {}
  }
};

