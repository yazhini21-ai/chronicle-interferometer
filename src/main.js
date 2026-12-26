/**
 * Game bootstrap, DPR-aware canvas setup, fixed-safe RAF loop,
 * and event bridge to particles & procedural Web Audio.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var VIEW = Chronicle.VIEW;

  function boot() {
    var canvas = document.getElementById('gameCanvas');
    if (!canvas) return null;

    var ctx = canvas.getContext('2d');
    var particles = Chronicle.particles.createParticles();
    var state = Chronicle.state.createState(0, Chronicle.PHASES.TITLE);

    // Support crisp high-DPI rendering in logical 1200x680 coordinate space
    function configureCanvasScale() {
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      canvas.width = VIEW.WIDTH * dpr;
      canvas.height = VIEW.HEIGHT * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function processEvents() {
      var evts = Chronicle.state.flushEvents(state);
      for (var i = 0; i < evts.length; i++) {
        var evt = evts[i];
        Chronicle.audio.dispatchEvent(evt);
        if (evt.type === 'lever_shift') {
          Chronicle.particles.spawnBrassSpark(particles, evt.payload.x, evt.payload.y);
        } else if (evt.type === 'lever_blocked') {
          Chronicle.particles.spawnSplash(particles, evt.payload.x, evt.payload.y, 16);
        } else if (evt.type === 'seal_complete') {
          Chronicle.particles.spawnGoldSealBurst(particles, evt.payload.x, evt.payload.y);
        } else if (evt.type === 'tide_rise') {
          Chronicle.particles.spawnSplash(particles, VIEW.WIDTH * 0.35, VIEW.TIDE_HIGH_Y + 20, 12);
          Chronicle.particles.spawnSplash(particles, VIEW.WIDTH * 0.65, VIEW.TIDE_HIGH_Y + 20, 12);
        }
      }
    }

    var ui;

    function startLevel(idx) {
      Chronicle.particles.clear(particles);
      Chronicle.state.startGame(state, idx);
      processEvents();
      if (ui) ui.sync();
    }

    function restart() {
      Chronicle.particles.clear(particles);
      Chronicle.state.restartLevel(state);
      processEvents();
      if (ui) ui.sync();
    }

    function toTitle() {
      Chronicle.particles.clear(particles);
      Chronicle.state.returnToTitle(state);
      if (ui) ui.sync();
    }

    ui = Chronicle.ui.createUI(state, {
      startLevel: startLevel,
      restart: restart,
      toTitle: toTitle
    });

    Chronicle.input.attach(canvas, state, {
      onAction: function () {
        processEvents();
        ui.sync();
      },
      onRestart: function () {
        Chronicle.particles.clear(particles);
        processEvents();
        ui.sync();
      }
    });

    configureCanvasScale();
    root.addEventListener('resize', configureCanvasScale);

    var lastTs = 0;
    var rafId = 0;

    function frame(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min((ts - lastTs) / 1000, Chronicle.CONFIG.MAX_DT);
      lastTs = ts;

      Chronicle.state.stepState(state, dt);
      processEvents();
      if (state.phase !== Chronicle.PHASES.PAUSED) {
        Chronicle.particles.update(particles, dt);
      }

      Chronicle.renderer.renderFrame(ctx, state, particles);
      ui.sync();

      rafId = root.requestAnimationFrame(frame);
    }

    rafId = root.requestAnimationFrame(frame);

    var app = {
      state: state,
      particles: particles,
      canvas: canvas,
      ctx: ctx,
      ui: ui,
      startLevel: startLevel,
      restart: restart,
      toTitle: toTitle,
      renderNow: function () {
        Chronicle.renderer.renderFrame(ctx, state, particles);
        ui.sync();
      },
      stop: function () {
        root.cancelAnimationFrame(rafId);
      }
    };

    Chronicle.app = app;
    return app;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
