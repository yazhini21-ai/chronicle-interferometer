/**
 * Core simulation state, wave-splitter actions, seal progression,
 * win/lose evaluation, pause/resume, and instant restart.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var PHASES = Chronicle.PHASES;
  var math = Chronicle.math;

  function createState(levelIndex, startPhase) {
    var state = {
      levelIndex: 0,
      level: null,
      phase: startPhase || PHASES.TITLE,
      visualTime: 0,
      elapsed: 0,
      timeLimit: 60,
      timeRemaining: 60,
      selectedSplitterIndex: 0,
      hoveredSplitterId: null,
      splitters: [],
      splitterMap: {},
      targets: [],
      channels: [],
      emitters: [],
      tide: null,
      toasts: [],
      stats: {
        shifts: 0,
        blockedTaps: 0,
        sealsLocked: 0,
        tideCyclesWeathered: 0
      },
      // Transient event hooks emitted per step for audio & particles
      events: []
    };

    loadLevel(state, typeof levelIndex === 'number' ? levelIndex : 0, startPhase || PHASES.TITLE);
    return state;
  }

  function loadLevel(state, levelIndex, targetPhase) {
    var idx = math.clamp(levelIndex, 0, Chronicle.levels.COUNT - 1);
    var def = Chronicle.levels.getLevel(idx);

    state.levelIndex = idx;
    state.level = def;
    state.phase = targetPhase || PHASES.PLAYING;
    state.elapsed = 0;
    state.timeLimit = def.timeLimit;
    state.timeRemaining = def.timeLimit;
    state.selectedSplitterIndex = 0;
    state.hoveredSplitterId = null;
    state.toasts = [];
    state.events = [];
    state.stats = {
      shifts: 0,
      blockedTaps: 0,
      sealsLocked: 0,
      tideCyclesWeathered: 0
    };

    state.tide = Chronicle.tide.createTideState(def.highTideDuration);

    state.emitters = def.emitters.map(function (e) {
      return {
        id: e.id,
        x: e.x,
        y: e.y,
        label: e.label,
        basePhase: e.basePhase,
        side: e.side
      };
    });

    state.splitterMap = {};
    state.splitters = def.splitters.map(function (s, sIdx) {
      var obj = {
        id: s.id,
        order: sIdx,
        keyHint: s.keyHint,
        label: s.label,
        x: s.x,
        y: s.y,
        index: s.initialIndex || 0,
        displayIndex: s.initialIndex || 0,
        submergesOnTide: Boolean(s.submergesOnTide),
        positions: s.positions.map(function (p) {
          return { roman: p.roman, shiftDeg: p.shiftDeg, note: p.note };
        }),
        locked: false,
        lockShake: 0,
        pulse: 0
      };
      state.splitterMap[obj.id] = obj;
      return obj;
    });

    state.targets = def.targets.map(function (t) {
      return {
        id: t.id,
        roman: t.roman,
        label: t.label,
        x: t.x,
        y: t.y,
        leftBasePhase: t.leftBasePhase,
        rightBasePhase: t.rightBasePhase,
        leftSplitters: t.leftSplitters.slice(),
        rightSplitters: t.rightSplitters.slice(),
        sealProgress: 0,
        sealed: false,
        sealStampAnim: 0,
        interference: null
      };
    });

    state.channels = def.channels.map(function (c) {
      return {
        id: c.id,
        targetId: c.targetId,
        side: c.side,
        basePhase: c.basePhase,
        phaseSplitters: c.phaseSplitters.slice(),
        points: c.points.map(function (pt) {
          return { x: pt.x, y: pt.y };
        }),
        measured: Chronicle.wave.measurePolyline(c.points),
        currentPhase: c.basePhase
      };
    });

    refreshTelemetry(state);
    return state;
  }

  function computeChannelPhase(channel, splitterMap) {
    var phase = math.normalizeDeg(channel.basePhase);
    for (var i = 0; i < channel.phaseSplitters.length; i++) {
      var sp = splitterMap[channel.phaseSplitters[i]];
      if (sp) {
        phase = math.normalizeDeg(phase + sp.positions[sp.index].shiftDeg);
      }
    }
    return phase;
  }

  function refreshTelemetry(state) {
    var i;
    for (i = 0; i < state.splitters.length; i++) {
      var sp = state.splitters[i];
      sp.locked = Chronicle.tide.isLeverLocked(sp, state.tide);
    }

    for (i = 0; i < state.channels.length; i++) {
      state.channels[i].currentPhase = computeChannelPhase(state.channels[i], state.splitterMap);
    }

    for (i = 0; i < state.targets.length; i++) {
      var target = state.targets[i];
      target.interference = Chronicle.wave.evaluateTarget(target, state.splitterMap, state.visualTime);
    }
  }

  function pushToast(state, text, x, y, color) {
    state.toasts.push({
      text: text,
      x: x,
      y: y,
      age: 0,
      duration: Chronicle.CONFIG.TOAST_DURATION,
      color: color || Chronicle.PALETTE.waterFoam
    });
  }

  function emit(state, type, payload) {
    state.events.push({ type: type, payload: payload || {} });
  }

  function flushEvents(state) {
    if (state.events.length === 0) return [];
    var out = state.events.slice();
    state.events.length = 0;
    return out;
  }

  /**
   * Selects a splitter by array index or string id.
   */
  function selectSplitter(state, indexOrId) {
    if (typeof indexOrId === 'string') {
      for (var i = 0; i < state.splitters.length; i++) {
        if (state.splitters[i].id === indexOrId) {
          state.selectedSplitterIndex = i;
          return state.splitters[i];
        }
      }
      return null;
    }
    var count = state.splitters.length;
    if (count === 0) return null;
    state.selectedSplitterIndex = ((indexOrId % count) + count) % count;
    return state.splitters[state.selectedSplitterIndex];
  }

  function selectNextSplitter(state, delta) {
    return selectSplitter(state, state.selectedSplitterIndex + (delta || 1));
  }

  /**
   * Attempts to move a splitter to a specific position index.
   * Rejects when paused/ended or temporarily locked by rising water.
   */
  function setSplitterPosition(state, splitter, newIndex) {
    if (!splitter || state.phase !== PHASES.PLAYING) {
      return { ok: false, reason: 'inactive' };
    }

    state.selectedSplitterIndex = splitter.order;

    if (Chronicle.tide.isLeverLocked(splitter, state.tide)) {
      splitter.locked = true;
      splitter.lockShake = 0.42;
      state.stats.blockedTaps += 1;
      pushToast(state, 'Submerged — wait for ebb', splitter.x, splitter.y - 44, Chronicle.PALETTE.waterFoam);
      emit(state, 'lever_blocked', { x: splitter.x, y: splitter.y, splitterId: splitter.id });
      return { ok: false, reason: 'submerged' };
    }

    var count = splitter.positions.length;
    var wrapped = ((newIndex % count) + count) % count;
    if (wrapped === splitter.index) {
      return { ok: true, changed: false, index: splitter.index };
    }

    splitter.index = wrapped;
    splitter.pulse = 1.0;
    state.stats.shifts += 1;
    refreshTelemetry(state);

    var pos = splitter.positions[wrapped];
    emit(state, 'lever_shift', {
      x: splitter.x,
      y: splitter.y,
      splitterId: splitter.id,
      index: wrapped,
      note: pos.note
    });

    return { ok: true, changed: true, index: wrapped };
  }

  function shiftSplitter(state, splitterOrId, delta) {
    var splitter = typeof splitterOrId === 'string'
      ? state.splitterMap[splitterOrId]
      : (splitterOrId || state.splitters[state.selectedSplitterIndex]);
    if (!splitter) return { ok: false, reason: 'missing' };
    return setSplitterPosition(state, splitter, splitter.index + (delta || 1));
  }

  function startGame(state, levelIndex) {
    loadLevel(state, typeof levelIndex === 'number' ? levelIndex : state.levelIndex, PHASES.PLAYING);
    emit(state, 'game_start', { levelIndex: state.levelIndex });
  }

  function restartLevel(state) {
    loadLevel(state, state.levelIndex, PHASES.PLAYING);
    emit(state, 'game_restart', { levelIndex: state.levelIndex });
  }

  function pauseGame(state) {
    if (state.phase === PHASES.PLAYING) {
      state.phase = PHASES.PAUSED;
      emit(state, 'game_pause');
      return true;
    }
    return false;
  }

  function resumeGame(state) {
    if (state.phase === PHASES.PAUSED) {
      state.phase = PHASES.PLAYING;
      emit(state, 'game_resume');
      return true;
    }
    return false;
  }

  function togglePause(state) {
    if (state.phase === PHASES.PLAYING) return pauseGame(state);
    if (state.phase === PHASES.PAUSED) return resumeGame(state);
    return false;
  }

  function returnToTitle(state) {
    loadLevel(state, state.levelIndex, PHASES.TITLE);
  }

  function updateVisualAnimations(state, dt) {
    var i;
    state.visualTime += dt;

    for (i = 0; i < state.splitters.length; i++) {
      var sp = state.splitters[i];
      sp.displayIndex = math.lerp(sp.displayIndex, sp.index, Math.min(1, dt * 14));
      if (sp.lockShake > 0) sp.lockShake = Math.max(0, sp.lockShake - dt);
      if (sp.pulse > 0) sp.pulse = Math.max(0, sp.pulse - dt * 3.0);
    }

    for (i = 0; i < state.targets.length; i++) {
      var t = state.targets[i];
      if (t.sealed && t.sealStampAnim < 1) {
        t.sealStampAnim = Math.min(1, t.sealStampAnim + dt * 3.2);
      }
    }

    for (i = state.toasts.length - 1; i >= 0; i--) {
      state.toasts[i].age += dt;
      state.toasts[i].y -= dt * 18;
      if (state.toasts[i].age >= state.toasts[i].duration) {
        state.toasts.splice(i, 1);
      }
    }
  }

  function stepState(state, rawDt) {
    var dt = math.clamp(rawDt, 0, Chronicle.CONFIG.MAX_DT);

    // Keep live ambient ripples animating on Title, Win, and Lose screens
    if (state.phase === PHASES.PAUSED) {
      return state;
    }

    updateVisualAnimations(state, dt);

    if (state.phase !== PHASES.PLAYING) {
      refreshTelemetry(state);
      return state;
    }

    // Advance core play clock and marginalia ink countdown
    state.elapsed += dt;
    state.timeRemaining = Math.max(0, state.timeLimit - state.elapsed);

    // Advance 10-second water cycle
    Chronicle.tide.updateTide(state.tide, dt);
    if (state.tide.justWarned) {
      emit(state, 'tide_warning', { cycle: state.tide.cycleCount + 1 });
    }
    if (state.tide.justRose) {
      state.stats.tideCyclesWeathered = state.tide.cycleCount;
      pushToast(state, 'High tide — lower levers locked!', Chronicle.VIEW.WIDTH * 0.5, Chronicle.VIEW.TIDE_HIGH_Y - 22, '#9ce2e8');
      emit(state, 'tide_rise', { cycle: state.tide.cycleCount });
    }
    if (state.tide.justReceded) {
      pushToast(state, 'Tide recedes — lower levers free', Chronicle.VIEW.WIDTH * 0.5, Chronicle.VIEW.TIDE_HIGH_Y + 34, Chronicle.PALETTE.goldBright);
      emit(state, 'tide_recede', { cycle: state.tide.cycleCount });
    }

    refreshTelemetry(state);

    // Advance sealing on each target basin
    var sealedCount = 0;
    var sealRate = 1 / state.level.sealDuration;
    var decayRate = sealRate * Chronicle.CONFIG.SEAL_DECAY_RATIO;

    for (var i = 0; i < state.targets.length; i++) {
      var target = state.targets[i];
      if (target.sealed) {
        sealedCount += 1;
        continue;
      }

      if (target.interference.isCanceled) {
        var prevProg = target.sealProgress;
        target.sealProgress = Math.min(1, target.sealProgress + sealRate * dt);
        if (prevProg === 0 && target.sealProgress > 0) {
          emit(state, 'seal_begin', { x: target.x, y: target.y, targetId: target.id });
        }
        if (target.sealProgress >= 1) {
          target.sealed = true;
          target.sealStampAnim = 0;
          sealedCount += 1;
          state.stats.sealsLocked = sealedCount;
          pushToast(state, target.label + ' SEALED', target.x, target.y - 68, Chronicle.PALETTE.goldBright);
          emit(state, 'seal_complete', { x: target.x, y: target.y, targetId: target.id });
        }
      } else if (target.sealProgress > 0) {
        target.sealProgress = Math.max(0, target.sealProgress - decayRate * dt);
      }
    }

    state.stats.sealsLocked = sealedCount;

    // Evaluate win / lose
    if (sealedCount === state.targets.length) {
      state.phase = PHASES.WON;
      emit(state, 'game_won', {
        levelIndex: state.levelIndex,
        timeRemaining: state.timeRemaining,
        cycles: state.tide.cycleCount
      });
    } else if (state.timeRemaining <= 0) {
      state.timeRemaining = 0;
      state.phase = PHASES.LOST;
      emit(state, 'game_lost', {
        levelIndex: state.levelIndex,
        sealsLocked: sealedCount,
        totalSeals: state.targets.length
      });
    }

    return state;
  }

  /**
   * Advances simulation by an arbitrary duration in small deterministic slices.
   * Useful for headless testing and automated browser verification.
   */
  function advanceBy(state, seconds, stepSize) {
    var chunk = stepSize || 0.04;
    var remaining = seconds;
    while (remaining > 0 && state.phase === PHASES.PLAYING) {
      var dt = Math.min(chunk, remaining);
      stepState(state, dt);
      remaining -= dt;
    }
    return state;
  }

  function getInkFraction(state) {
    return math.clamp(state.timeRemaining / state.timeLimit, 0, 1);
  }

  Chronicle.state = {
    createState: createState,
    loadLevel: loadLevel,
    refreshTelemetry: refreshTelemetry,
    selectSplitter: selectSplitter,
    selectNextSplitter: selectNextSplitter,
    setSplitterPosition: setSplitterPosition,
    shiftSplitter: shiftSplitter,
    startGame: startGame,
    restartLevel: restartLevel,
    pauseGame: pauseGame,
    resumeGame: resumeGame,
    togglePause: togglePause,
    returnToTitle: returnToTitle,
    stepState: stepState,
    advanceBy: advanceBy,
    flushEvents: flushEvents,
    getInkFraction: getInkFraction,
    pushToast: pushToast
  };
})(typeof window !== 'undefined' ? window : globalThis);
