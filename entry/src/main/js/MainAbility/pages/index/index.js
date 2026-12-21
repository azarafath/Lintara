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
import { DIAG_MODE } from '../../diagnostics/DiagnosticConfig.js';
import { createBinaryProbe } from '../../diagnostics/BinaryProbe.js';
import { createGpsProbe } from '../../diagnostics/GpsProbe.js';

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

    // Screen selector gated by DIAG_MODE ('NONE' | 'BINARY' | 'GPS')
    showNormalNav: true,
    showBinaryDiag: false,
    showGpsMain: false,
    showGpsDetail: false,
    diagPanelW: 356,
    diagPanelInnerW: 334,
    diagBtnW: 110,
    diagBtnHalfW: 170,

    // Binary diagnostic fields
    binOp: '-',
    binElapsed: '0ms',
    binMeta: 'META S0 OK0 F0 C0',
    binData: 'DATA S0 OK0 F0 C0',
    binVer: 'VER 0 (0B)',
    binDetail: '-',
    binRandLabel: 'o=0 l=256',
    binResult: '-',
    binErr: '-',

    // GPS diagnostic fields
    gpsStatus: 'WAITING GPS',
    gpsStatusColor: '#FFB547',
    gpsFixes: '0',
    gpsInvalid: '0',
    gpsAcc: '--',
    gpsMinAcc: '--',
    gpsMaxAcc: '--',
    gpsLastFix: '--',
    gpsInterval: '--',
    gpsMaxGap: '--',
    gpsDist: '--',
    gpsSpeed: '0.0 km/h',
    gpsElapsed: '0 s',
    gpsError: '-',
    gpsLat: '--',
    gpsLon: '--',
    gpsRawTs: '--',
    gpsRxTs: '--'
  },

  hasRenderedInitial: false,
  canvasReady: false,
  layoutReady: false,
  renderCount: 0,
  lastRenderMs: 0,
  lastSegmentCount: 0,
  lastRoutePointCount: 0,
  lastError: '',
  binProbe: null,
  gpsProbe: null,

  onInit: function () {
    var self = this;
    if (DIAG_MODE === 'BINARY') {
      this.binProbe = createBinaryProbe(function (patch) {
        self.applyBinTelemetry(patch);
      });
      this.showNormalNav = false;
      this.showBinaryDiag = true;
      this.binRandLabel = this.binProbe.getRandLabel();
    } else if (DIAG_MODE === 'GPS') {
      this.gpsProbe = createGpsProbe(function (snap) {
        self.applyGpsSnapshot(snap);
      });
      this.showNormalNav = false;
      this.showGpsMain = true;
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
    if (this.binProbe) {
      this.binProbe.destroy();
      this.binProbe = null;
    }
    if (this.gpsProbe) {
      this.gpsProbe.destroy();
      this.gpsProbe = null;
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
    this.diagPanelW = Math.max(260, w - 52);
    this.diagPanelInnerW = this.diagPanelW - 22;
    this.diagBtnW = Math.floor((this.diagPanelW - 16) / 3);
    this.diagBtnHalfW = Math.floor((this.diagPanelW - 10) / 2);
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

  // --- Binary diagnostic handlers ---
  applyBinTelemetry: function (patch) {
    if (patch.op !== undefined) { this.binOp = patch.op; }
    if (patch.elapsed !== undefined) { this.binElapsed = patch.elapsed; }
    if (patch.metaLine !== undefined) { this.binMeta = patch.metaLine; }
    if (patch.dataLine !== undefined) { this.binData = patch.dataLine; }
    if (patch.verLine !== undefined) { this.binVer = patch.verLine; }
    if (patch.detail !== undefined) { this.binDetail = patch.detail; }
    if (patch.result !== undefined) { this.binResult = patch.result; }
    if (patch.err !== undefined) { this.binErr = patch.err; }
  },
  onBinWrite: function () { if (this.binProbe) { this.binProbe.write32K(); } },
  onBinRead: function () { if (this.binProbe) { this.binProbe.read32K(); } },
  onBinRand: function () { if (this.binProbe) { this.binProbe.randomRead(); } },
  onBinNextOff: function () {
    if (!this.binProbe) { return; }
    this.binProbe.nextRandOff();
    this.binRandLabel = this.binProbe.getRandLabel();
  },
  onBinNextLen: function () {
    if (!this.binProbe) { return; }
    this.binProbe.nextRandLen();
    this.binRandLabel = this.binProbe.getRandLabel();
  },
  onBinNeg: function () { if (this.binProbe) { this.binProbe.runNegative(); } },

  // --- GPS diagnostic handlers ---
  applyGpsSnapshot: function (s) {
    this.gpsStatus = s.status;
    this.gpsStatusColor = s.statusColor;
    this.gpsFixes = s.fixes;
    this.gpsInvalid = s.invalidFixes;
    this.gpsAcc = s.acc;
    this.gpsMinAcc = s.minAcc;
    this.gpsMaxAcc = s.maxAcc;
    this.gpsLastFix = s.lastFix;
    this.gpsInterval = s.interval;
    this.gpsMaxGap = s.maxGap;
    this.gpsDist = s.distance;
    this.gpsSpeed = s.speed;
    this.gpsElapsed = s.elapsed;
    this.gpsError = s.error;
    this.gpsLat = s.lat;
    this.gpsLon = s.lon;
    this.gpsRawTs = s.rawTs;
    this.gpsRxTs = s.rxTs;
  },
  onGpsStart: function () { if (this.gpsProbe) { this.gpsProbe.start(); } },
  onGpsStop: function () { if (this.gpsProbe) { this.gpsProbe.stop(); } },
  onGpsReset: function () { if (this.gpsProbe) { this.gpsProbe.reset(); } },
  onGpsToggleDetail: function () {
    if (this.showGpsDetail) {
      this.showGpsDetail = false;
      this.showGpsMain = true;
    } else {
      this.showGpsMain = false;
      this.showGpsDetail = true;
      if (this.gpsProbe) { this.gpsProbe.refresh(); }
    }
  },

  onDiagExit: function () {
    if (this.binProbe) {
      this.binProbe.destroy();
      this.binProbe = null;
    }
    if (this.gpsProbe) {
      this.gpsProbe.destroy();
      this.gpsProbe = null;
    }
    this.showBinaryDiag = false;
    this.showGpsMain = false;
    this.showGpsDetail = false;
    this.showNormalNav = true;
    this.hasRenderedInitial = false;
    this.tryInitialRender();
  }
};
