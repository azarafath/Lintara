import router from '@system.router';
import kv from '@system.storage';

export default {
  data: {
    detail: 'STANDARD',
    detailLabel: 'STANDARD',
    vibe: 'ON',
    vibeLabel: 'ON'
  },
  onInit: function () {
    var self = this;
    kv.get({
      key: 'lintara_set_detail',
      success: function (v) {
        if (v === 'LOW' || v === 'STANDARD') {
          self.detail = v;
          self.detailLabel = v;
        }
      },
      fail: function () {}
    });
    kv.get({
      key: 'lintara_set_vibe',
      success: function (v) {
        if (v === 'ON' || v === 'OFF') {
          self.vibe = v;
          self.vibeLabel = v;
        }
      },
      fail: function () {}
    });
  },
  onToggleDetail: function () {
    this.detail = (this.detail === 'STANDARD') ? 'LOW' : 'STANDARD';
    this.detailLabel = this.detail;
    try { kv.set({ key: 'lintara_set_detail', value: this.detail }); } catch (e) {}
  },
  onToggleVibe: function () {
    this.vibe = (this.vibe === 'ON') ? 'OFF' : 'ON';
    this.vibeLabel = this.vibe;
    try { kv.set({ key: 'lintara_set_vibe', value: this.vibe }); } catch (e) {}
  },
  onBack: function () {
    try { router.replace({ uri: 'pages/index/index' }); } catch (e) {}
  }
};

