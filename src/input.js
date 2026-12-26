/**
 * Unified mouse & keyboard controller for wave-splitter selection and shifting.
 * Maps pointer coordinates accurately across responsive DPR-scaled canvas.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var VIEW = Chronicle.VIEW;
  var PHASES = Chronicle.PHASES;
  var math = Chronicle.math;

  function toLogicalCoords(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return { x: -999, y: -999 };
    }
    var scaleX = VIEW.WIDTH / rect.width;
    var scaleY = VIEW.HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function findHitTarget(state, lx, ly) {
    // First check exact marked notch dots for direct position jump
    var i, j, sp, nc;
    for (i = 0; i < state.splitters.length; i++) {
      sp = state.splitters[i];
      for (j = 0; j < sp.positions.length; j++) {
        nc = Chronicle.renderDevices.getNotchCoords(sp, j);
        if (math.dist(lx, ly, nc.x, nc.y) <= 15) {
          return { splitter: sp, notchIndex: j };
        }
      }
    }
    // Then check splitter body radius
    for (i = 0; i < state.splitters.length; i++) {
      sp = state.splitters[i];
      if (math.dist(lx, ly, sp.x, sp.y) <= Chronicle.CONFIG.SPLITTER_HIT_RADIUS) {
        return { splitter: sp, notchIndex: -1 };
      }
    }
    return null;
  }

  function attach(canvas, state, callbacks) {
    function onPointerMove(evt) {
      var pt = toLogicalCoords(canvas, evt.clientX, evt.clientY);
      var hit = findHitTarget(state, pt.x, pt.y);
      state.hoveredSplitterId = hit ? hit.splitter.id : null;
      if (hit && state.phase === PHASES.PLAYING) {
        canvas.style.cursor = hit.splitter.locked ? 'not-allowed' : 'pointer';
      } else {
        canvas.style.cursor = 'default';
      }
    }

    function onPointerLeave() {
      state.hoveredSplitterId = null;
      canvas.style.cursor = 'default';
    }

    function onPointerDown(evt) {
      Chronicle.audio.unlock();
      if (state.phase !== PHASES.PLAYING) return;
      var pt = toLogicalCoords(canvas, evt.clientX, evt.clientY);
      var hit = findHitTarget(state, pt.x, pt.y);
      if (!hit) return;

      if (hit.notchIndex >= 0) {
        Chronicle.state.setSplitterPosition(state, hit.splitter, hit.notchIndex);
      } else {
        var dir = (evt.button === 2 || evt.shiftKey) ? -1 : 1;
        Chronicle.state.shiftSplitter(state, hit.splitter, dir);
      }
      if (callbacks && callbacks.onAction) callbacks.onAction();
    }

    function onContextMenu(evt) {
      var pt = toLogicalCoords(canvas, evt.clientX, evt.clientY);
      if (findHitTarget(state, pt.x, pt.y)) {
        evt.preventDefault();
      }
    }

    function onKeyDown(evt) {
      Chronicle.audio.unlock();
      var key = evt.key;
      var lower = key.toLowerCase();

      // Mute toggle works in any phase
      if (lower === 'm') {
        Chronicle.audio.toggleMute();
        if (callbacks && callbacks.onAction) callbacks.onAction();
        return;
      }

      // Pause / Resume
      if (lower === 'p' || key === 'Escape') {
        if (state.phase === PHASES.PLAYING || state.phase === PHASES.PAUSED) {
          evt.preventDefault();
          Chronicle.state.togglePause(state);
          if (callbacks && callbacks.onAction) callbacks.onAction();
        }
        return;
      }

      // Instant restart from playing, paused, won, or lost
      if (lower === 'r') {
        if (state.phase !== PHASES.TITLE) {
          evt.preventDefault();
          Chronicle.state.restartLevel(state);
          if (callbacks && callbacks.onRestart) callbacks.onRestart();
        }
        return;
      }

      // Let native button/link Enter & Space clicks run once without double-firing
      var targetTag = evt.target && evt.target.tagName ? evt.target.tagName.toUpperCase() : '';
      var isInteractiveEl = targetTag === 'BUTTON' || targetTag === 'A';

      // Quick start or advance from Title / Win / Lose screens
      if (!isInteractiveEl && (key === 'Enter' || key === ' ')) {
        if (state.phase === PHASES.TITLE) {
          evt.preventDefault();
          Chronicle.state.startGame(state, state.levelIndex);
          if (callbacks && callbacks.onRestart) callbacks.onRestart();
          return;
        }
        if (state.phase === PHASES.WON && key === 'Enter') {
          evt.preventDefault();
          var nextIdx = (state.levelIndex + 1) % Chronicle.levels.COUNT;
          Chronicle.state.startGame(state, nextIdx);
          if (callbacks && callbacks.onRestart) callbacks.onRestart();
          return;
        }
        if (state.phase === PHASES.LOST && key === 'Enter') {
          evt.preventDefault();
          Chronicle.state.restartLevel(state);
          if (callbacks && callbacks.onRestart) callbacks.onRestart();
          return;
        }
      }

      if (state.phase !== PHASES.PLAYING) return;

      // Direct number key selection (1–4)
      if (/^[1-9]$/.test(key)) {
        var idx = parseInt(key, 10) - 1;
        if (idx < state.splitters.length) {
          evt.preventDefault();
          Chronicle.state.selectSplitter(state, idx);
          if (callbacks && callbacks.onAction) callbacks.onAction();
        }
        return;
      }

      // Cycle selected splitter
      if (key === 'Tab' || key === 'ArrowDown' || lower === 's') {
        evt.preventDefault();
        Chronicle.state.selectNextSplitter(state, evt.shiftKey ? -1 : 1);
        if (callbacks && callbacks.onAction) callbacks.onAction();
        return;
      }
      if (key === 'ArrowUp' || lower === 'w') {
        evt.preventDefault();
        Chronicle.state.selectNextSplitter(state, -1);
        if (callbacks && callbacks.onAction) callbacks.onAction();
        return;
      }

      // Shift active splitter between marked positions
      if (key === 'ArrowRight' || lower === 'd' || key === ' ' || key === 'Enter') {
        evt.preventDefault();
        Chronicle.state.shiftSplitter(state, null, 1);
        if (callbacks && callbacks.onAction) callbacks.onAction();
        return;
      }
      if (key === 'ArrowLeft' || lower === 'a') {
        evt.preventDefault();
        Chronicle.state.shiftSplitter(state, null, -1);
        if (callbacks && callbacks.onAction) callbacks.onAction();
      }
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);

    return function detach() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
    };
  }

  Chronicle.input = {
    attach: attach,
    toLogicalCoords: toLogicalCoords,
    findHitTarget: findHitTarget
  };
})(typeof window !== 'undefined' ? window : globalThis);
