/**
 * Shared namespace, logical viewport constants, and pure math helpers
 * for G1525: Chronicle Interferometer.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle || {};

  Chronicle.VERSION = '1.0.0';

  // Logical manuscript coordinate space (16:9-ish single-screen folio)
  Chronicle.VIEW = {
    WIDTH: 1200,
    HEIGHT: 680,
    MARGIN_LEFT: 184,
    MARGIN_RIGHT: 1016,
    FOLIO_TOP: 26,
    FOLIO_BOTTOM: 654,
    HEADER_BOTTOM: 92,
    TIDE_MARK_Y: 374,
    TIDE_LOW_Y: 632,
    TIDE_HIGH_Y: 374
  };

  // Core simulation constants
  Chronicle.CONFIG = {
    WATER_CYCLE_SECONDS: 10.0,
    TIDE_WARNING_SECONDS: 1.5,
    CANCEL_AMPLITUDE_THRESHOLD: 0.14,
    SEAL_DECAY_RATIO: 0.32,
    MAX_DT: 0.05,
    WAVE_ANGULAR_SPEED: 3.1,
    WAVE_SPATIAL_FREQ: 0.072,
    CHANNEL_WIDTH: 34,
    SPLITTER_RADIUS: 30,
    SPLITTER_HIT_RADIUS: 44,
    TARGET_RADIUS: 50,
    TOAST_DURATION: 2.2
  };

  Chronicle.PHASES = {
    TITLE: 'title',
    PLAYING: 'playing',
    PAUSED: 'paused',
    WON: 'won',
    LOST: 'lost'
  };

  Chronicle.ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  Chronicle.PALETTE = {
    deskDark: '#1b130e',
    deskMid: '#2a1d14',
    parchmentBase: '#efe2c2',
    parchmentLight: '#f8efd8',
    parchmentShade: '#dfd0a8',
    parchmentEdge: '#bfa476',
    inkDark: '#26180f',
    inkMid: '#523922',
    inkFaded: '#b59d78',
    rubric: '#8f2920',
    rubricBright: '#bf3b2e',
    goldDark: '#8c661b',
    goldMid: '#c89b32',
    goldBright: '#f1cf70',
    waterDeep: '#1b4752',
    waterMid: '#2d6c78',
    waterBright: '#61a4ab',
    waterFoam: '#d6eef0',
    tideWash: 'rgba(29, 86, 98, 0.36)',
    tideDeep: 'rgba(18, 56, 66, 0.56)',
    brassDark: '#5b4319',
    brassLight: '#dfbe6a',
    waxRed: '#7e1e1a',
    waxHighlight: '#b83c32',
    lockSteel: '#3b4a52'
  };

  Chronicle.math = {
    clamp: function (val, min, max) {
      return val < min ? min : (val > max ? max : val);
    },

    lerp: function (a, b, t) {
      return a + (b - a) * t;
    },

    easeInOutCubic: function (t) {
      t = Chronicle.math.clamp(t, 0, 1);
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    },

    easeOutBack: function (t) {
      t = Chronicle.math.clamp(t, 0, 1);
      var c1 = 1.70158;
      var c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },

    normalizeDeg: function (deg) {
      var d = deg % 360;
      return d < 0 ? d + 360 : d;
    },

    degToRad: function (deg) {
      return (deg * Math.PI) / 180;
    },

    dist: function (x1, y1, x2, y2) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      return Math.sqrt(dx * dx + dy * dy);
    },

    formatClock: function (seconds) {
      var s = Math.max(0, Math.ceil(seconds));
      var mins = Math.floor(s / 60);
      var rem = s % 60;
      return (mins < 10 ? '0' : '') + mins + ':' + (rem < 10 ? '0' : '') + rem;
    }
  };

  root.Chronicle = Chronicle;
})(typeof window !== 'undefined' ? window : globalThis);
