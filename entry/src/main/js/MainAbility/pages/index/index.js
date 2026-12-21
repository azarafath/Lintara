import device from '@system.device';
import {
  DEMO_ACTIVE_ROUTE,
  DEMO_COMPLETED_ROUTE,
  DEMO_MAJOR_ROADS,
  DEMO_MINOR_ROADS,
  DEMO_NORTH,
  DEMO_POSITION,
  DEMO_REF_HEIGHT,
  DEMO_REF_WIDTH,
  DEMO_TURN_ICON
} from '../../data/demo_map.js';
import { renderStaticMap } from '../../core/MapRenderer.js';
import { ENABLE_STORAGE_DIAGNOSTICS } from '../../diagnostics/DiagnosticConfig.js';
import { createStorageProbe } from '../../diagnostics/StorageProbe.js';

var STATIC_MAP_DATA = {
  refWidth: DEMO_REF_WIDTH,
  refHeight: DEMO_REF_HEIGHT,
  minorRoads: DEMO_MINOR_ROADS,
  majorRoads: DEMO_MAJOR_ROADS,
  completedRoute: DEMO_COMPLETED_ROUTE,
  activeRoute: DEMO_ACTIVE_ROUTE,
  position: DEMO_POSITION,
  north: DEMO_NORTH,
  turnIcon: DEMO_TURN_ICON
};

export default {
  data: {
    canvasW: 408,
    canvasH: 480,
    turnLeft: 162,
    turnTop: 30,
    turnWidth: 164,
    northLeft: 352,
    northTop: 124,
    bottomLeft: 44,
    bottomTop: 416,
    bottomWidth: 320,

    // Gated by ENABLE_STORAGE_DIAGNOSTICS (false in baseline/production)
    showNormalNav: true,
    showDiagnostics: false,
    diagPanelW: 348,
    diagPanelInnerW: 322,
    diagBtnW: 108,
    diagApi: 'KV',
    diagTarget: '23 B',
    diagActual: '-',
    diagChunkSize: '4 KB',
    diagWrite: '-',
    diagRead: '-',
    diagChunk: '-',
    diagMatch: '-',
    diagPersist: '-',
    diagError: '-'
  },

  // Non-reactive lifecycle & diagnostic state
  hasRenderedInitial: false,
  canvasReady: false,
  layoutReady: false,
  renderCount: 0,
  lastRenderMs: 0,
  lastSegmentCount: 0,
  lastRoutePointCount: 0,
  lastError: '',
  storageProbe: null,

  onInit: function () {
    var self = this;
    if (ENABLE_STORAGE_DIAGNOSTICS) {
      this.storageProbe = createStorageProbe();
      this.showNormalNav = false;
      this.showDiagnostics = true;
      this.syncDiagLabels();
    }
    try {
      device.getInfo({
        success: function (info) {
          var w = (info && info.windowWidth) ? info.windowWidth : DEMO_REF_WIDTH;
          var h = (info && info.windowHeight) ? info.windowHeight : DEMO_REF_HEIGHT;
          self.applyLayout(w, h);
          self.layoutReady = true;
          self.tryInitialRender();
        },
        fail: function () {
          self.applyLayout(DEMO_REF_WIDTH, DEMO_REF_HEIGHT);
          self.layoutReady = true;
          self.tryInitialRender();
        }
      });
    } catch (err) {
      self.applyLayout(DEMO_REF_WIDTH, DEMO_REF_HEIGHT);
      self.layoutReady = true;
      self.tryInitialRender();
    }
  },

  onReady: function () {
    this.canvasReady = true;
    if (!this.layoutReady) {
      this.applyLayout(this.canvasW, this.canvasH);
      this.layoutReady = true;
    }
    this.tryInitialRender();
  },

  onShow: function () {
    if (this.showNormalNav && this.canvasReady && !this.hasRenderedInitial) {
      this.tryInitialRender();
    }
  },

  onDestroy: function () {
    this.canvasReady = false;
    if (this.storageProbe) {
      this.storageProbe.destroy();
      this.storageProbe = null;
    }
  },

  applyLayout: function (w, h) {
    var scaleX = w / DEMO_REF_WIDTH;
    var scaleY = h / DEMO_REF_HEIGHT;
    var safeInset = Math.round(24 * scaleX);
    var usableW = w - (safeInset * 2);

    this.canvasW = w;
    this.canvasH = h;
    this.turnLeft = Math.round(162 * scaleX);
    this.turnTop = Math.round(30 * scaleY);
    this.turnWidth = Math.round(164 * scaleX);
    this.northLeft = Math.round((DEMO_NORTH.x * scaleX) - 12);
    this.northTop = Math.round((DEMO_NORTH.y * scaleY) + 4);
    this.bottomLeft = safeInset;
    this.bottomTop = Math.round(418 * scaleY);
    this.bottomWidth = usableW;
    this.diagPanelW = Math.max(260, w - 60);
    this.diagPanelInnerW = this.diagPanelW - 26;
    this.diagBtnW = Math.floor((this.diagPanelW - 16) / 3);
  },

  tryInitialRender: function () {
    if (!this.showNormalNav || this.hasRenderedInitial || !this.canvasReady || !this.layoutReady) {
      return;
    }
    this.drawOnce();
  },

  drawOnce: function () {
    var el = this.$refs.mapCanvas;
    if (!el || !el.getContext) {
      this.lastError = 'canvas-unavailable';
      return;
    }
    var ctx = el.getContext('2d');
    var stats = renderStaticMap(ctx, this.canvasW, this.canvasH, STATIC_MAP_DATA);

    this.lastRenderMs = stats.renderMs;
    this.lastSegmentCount = stats.segmentCount;
    this.lastRoutePointCount = stats.routePointCount;
    this.lastError = stats.error;

    if (stats.ok) {
      this.hasRenderedInitial = true;
      this.renderCount += 1;
      console.info(
        'Lintara P1 render #' + this.renderCount +
        ' seg=' + stats.segmentCount +
        ' routePts=' + stats.routePointCount +
        ' ms=' + stats.renderMs
      );
    } else {
      console.error('Lintara P1 render error: ' + stats.error);
    }
  },

  // --- Development-only storage diagnostic handlers ---
  syncDiagLabels: function () {
    if (!this.storageProbe) {
      return;
    }
    this.diagApi = this.storageProbe.getModeName();
    this.diagTarget = this.storageProbe.getTargetLabel();
    this.diagChunkSize = this.storageProbe.getChunkLabel();
  },

  resetDiagStatus: function () {
    this.diagActual = '-';
    this.diagWrite = '-';
    this.diagRead = '-';
    this.diagChunk = '-';
    this.diagMatch = '-';
    this.diagPersist = '-';
    this.diagError = '-';
  },

  onDiagWrite: function () {
    var self = this;
    if (!this.storageProbe) {
      return;
    }
    this.diagWrite = 'WRITING...';
    this.diagRead = '-';
    this.diagMatch = '-';
    this.diagPersist = '-';
    this.diagError = '-';
    this.storageProbe.write(function (res) {
      self.diagWrite = res.writeMsg;
      self.diagActual = res.actual || '-';
      if (res.chunkText) {
        self.diagChunk = res.chunkText;
      }
      self.diagError = res.code || '-';
    }, function (prog) {
      self.diagChunk = prog;
    });
  },

  onDiagRead: function () {
    var self = this;
    if (!this.storageProbe) {
      return;
    }
    this.diagRead = 'READING...';
    this.diagMatch = '-';
    this.diagError = '-';
    this.storageProbe.readAndVerify(function (res) {
      self.diagRead = res.readMsg;
      self.diagMatch = res.matchMsg;
      self.diagActual = res.actual || '-';
      self.diagChunk = res.chunkText || '-';
      self.diagError = res.code || '-';
      if (res.ok && res.persisted) {
        self.diagPersist = 'RESTART OK';
      } else if (res.ok) {
        self.diagPersist = 'SAME RUN';
      } else if (res.persisted) {
        self.diagPersist = 'RESTART FAIL';
      }
    }, function (prog) {
      self.diagChunk = prog;
    });
  },

  onDiagDelete: function () {
    var self = this;
    if (!this.storageProbe) {
      return;
    }
    this.diagWrite = 'DEL...';
    this.storageProbe.remove(function (res) {
      self.resetDiagStatus();
      self.diagWrite = res.writeMsg;
      self.diagError = res.code || '-';
    });
  },

  onDiagNextSize: function () {
    if (!this.storageProbe) {
      return;
    }
    this.storageProbe.nextSize();
    this.syncDiagLabels();
    this.resetDiagStatus();
  },

  onDiagNextChunk: function () {
    if (!this.storageProbe) {
      return;
    }
    this.storageProbe.nextChunkSize();
    this.syncDiagLabels();
  },

  onDiagNextMode: function () {
    if (!this.storageProbe) {
      return;
    }
    this.storageProbe.nextMode();
    this.syncDiagLabels();
    this.resetDiagStatus();
  },

  onDiagExit: function () {
    if (this.storageProbe) {
      this.storageProbe.destroy();
      this.storageProbe = null;
    }
    this.showDiagnostics = false;
    this.showNormalNav = true;
    this.hasRenderedInitial = false;
    this.tryInitialRender();
  }
};
