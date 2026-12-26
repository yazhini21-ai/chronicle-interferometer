/**
 * DOM HUD updater, modal overlay manager, and button wiring.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var PHASES = Chronicle.PHASES;
  var math = Chronicle.math;

  function createUI(state, callbacks) {
    var els = {
      folioLabel: document.getElementById('hudFolioLabel'),
      sealDots: document.getElementById('hudSealDots'),
      sealCount: document.getElementById('hudSealCount'),
      tideLabel: document.getElementById('hudTideLabel'),
      tideBar: document.getElementById('hudTideBar'),
      tideValue: document.getElementById('hudTideValue'),
      inkBar: document.getElementById('hudInkBar'),
      inkValue: document.getElementById('hudInkValue'),
      tutorialHint: document.getElementById('tutorialHint'),

      btnLevel1: document.getElementById('btnLevel1'),
      btnLevel2: document.getElementById('btnLevel2'),
      btnMute: document.getElementById('btnMute'),
      btnPause: document.getElementById('btnPause'),
      btnRestart: document.getElementById('btnRestart'),

      overlayTitle: document.getElementById('overlayTitle'),
      overlayPause: document.getElementById('overlayPause'),
      overlayWin: document.getElementById('overlayWin'),
      overlayLose: document.getElementById('overlayLose'),

      btnPlayLevel1: document.getElementById('btnPlayLevel1'),
      btnPlayLevel2: document.getElementById('btnPlayLevel2'),
      btnResume: document.getElementById('btnResume'),
      btnPauseRestart: document.getElementById('btnPauseRestart'),
      btnPauseTitle: document.getElementById('btnPauseTitle'),

      winKicker: document.getElementById('winKicker'),
      winCopy: document.getElementById('winCopy'),
      winTimeLeft: document.getElementById('winTimeLeft'),
      winCycles: document.getElementById('winCycles'),
      winShifts: document.getElementById('winShifts'),
      btnNextLevel: document.getElementById('btnNextLevel'),
      btnWinReplay: document.getElementById('btnWinReplay'),
      btnWinTitle: document.getElementById('btnWinTitle'),

      loseKicker: document.getElementById('loseKicker'),
      loseCopy: document.getElementById('loseCopy'),
      loseSeals: document.getElementById('loseSeals'),
      loseCycles: document.getElementById('loseCycles'),
      loseBlocked: document.getElementById('loseBlocked'),
      btnRetry: document.getElementById('btnRetry'),
      btnLoseTitle: document.getElementById('btnLoseTitle')
    };

    var lastRenderedSealTotal = -1;
    var lastPhase = null;

    function toggleHidden(el, hide) {
      if (!el) return;
      if (hide) el.classList.add('hidden');
      else el.classList.remove('hidden');
    }

    function ensureSealDots(total) {
      if (lastRenderedSealTotal === total) return;
      els.sealDots.innerHTML = '';
      for (var i = 0; i < total; i++) {
        var dot = document.createElement('span');
        dot.className = 'seal-dot';
        els.sealDots.appendChild(dot);
      }
      lastRenderedSealTotal = total;
    }

    function sync() {
      var level = state.level;
      var total = state.targets.length;
      var sealed = 0;
      var i;

      els.folioLabel.textContent = 'Folio ' + level.roman + ' · ' + level.title;

      ensureSealDots(total);
      var dots = els.sealDots.children;
      for (i = 0; i < total; i++) {
        var isSealed = state.targets[i].sealed;
        if (isSealed) sealed += 1;
        if (dots[i]) {
          dots[i].className = isSealed ? 'seal-dot sealed' : 'seal-dot';
        }
      }
      els.sealCount.textContent = sealed + ' / ' + total;

      // Water tide HUD readout
      var tide = state.tide;
      els.tideBar.classList.remove('warning', 'high');
      els.tideValue.classList.remove('alert', 'water-high');
      if (tide.isHigh) {
        var fracHigh = math.clamp(tide.secondsLeftHigh / tide.highDuration, 0, 1);
        els.tideLabel.textContent = 'High Tide';
        els.tideBar.style.width = (fracHigh * 100).toFixed(1) + '%';
        els.tideBar.classList.add('high');
        els.tideValue.textContent = tide.secondsLeftHigh.toFixed(1) + 's';
        els.tideValue.classList.add('water-high');
      } else {
        var fracFill = math.clamp(1 - tide.secondsToNextRise / tide.period, 0, 1);
        els.tideLabel.textContent = tide.isWarning ? 'Rising!' : 'Tide';
        els.tideBar.style.width = (fracFill * 100).toFixed(1) + '%';
        if (tide.isWarning) {
          els.tideBar.classList.add('warning');
          els.tideValue.classList.add('alert');
        }
        els.tideValue.textContent = Math.ceil(tide.secondsToNextRise) + 's';
      }

      // Marginalia ink countdown HUD readout
      var inkFrac = Chronicle.state.getInkFraction(state);
      els.inkBar.style.width = (inkFrac * 100).toFixed(1) + '%';
      els.inkBar.classList.toggle('urgent', inkFrac < 0.25);
      els.inkValue.textContent = math.formatClock(state.timeRemaining);
      els.inkValue.classList.toggle('alert', inkFrac < 0.25);

      // Level selector & button states
      els.btnLevel1.classList.toggle('active', state.levelIndex === 0);
      els.btnLevel2.classList.toggle('active', state.levelIndex === 1);
      els.btnMute.textContent = Chronicle.audio.isMuted() ? 'Muted' : 'SFX';
      els.btnMute.classList.toggle('active', Chronicle.audio.isMuted());
      els.btnPause.textContent = state.phase === PHASES.PAUSED ? 'Resume' : 'Pause';

      // Bottom guided hint
      if (state.level.getTutorialHint) {
        els.tutorialHint.textContent = state.level.getTutorialHint(state);
      }

      // Overlays
      toggleHidden(els.overlayTitle, state.phase !== PHASES.TITLE);
      toggleHidden(els.overlayPause, state.phase !== PHASES.PAUSED);
      toggleHidden(els.overlayWin, state.phase !== PHASES.WON);
      toggleHidden(els.overlayLose, state.phase !== PHASES.LOST);

      // Refresh end-screen summary stats whenever transitioning into Win/Lose
      if (lastPhase !== state.phase) {
        if (state.phase === PHASES.WON) {
          els.winKicker.textContent = 'Folio ' + level.roman + ' Preserved';
          els.winCopy.textContent = state.levelIndex === 0
            ? 'The first confluence is stilled. Twin aqueducts await on Folio II!'
            : 'Both split lanes are sealed in mirror silence. The chronicle is complete!';
          els.winTimeLeft.textContent = math.formatClock(state.timeRemaining);
          els.winCycles.textContent = String(state.tide.cycleCount);
          els.winShifts.textContent = String(state.stats.shifts);
          els.btnNextLevel.textContent = state.levelIndex === 0 ? 'Proceed to Folio II' : 'Play Folio I Again';
        } else if (state.phase === PHASES.LOST) {
          els.loseKicker.textContent = 'Folio ' + level.roman + ' Unsealed';
          els.loseCopy.textContent = 'The marginalia ink faded away before all opposing ripples could be canceled.';
          els.loseSeals.textContent = sealed + ' / ' + total;
          els.loseCycles.textContent = String(state.tide.cycleCount);
          els.loseBlocked.textContent = String(state.stats.blockedTaps);
        }
        lastPhase = state.phase;
      }
    }

    function wire(el, fn) {
      if (!el) return;
      el.addEventListener('click', function () {
        Chronicle.audio.unlock();
        fn();
        sync();
      });
    }

    wire(els.btnLevel1, function () { callbacks.startLevel(0); });
    wire(els.btnLevel2, function () { callbacks.startLevel(1); });
    wire(els.btnMute, function () { Chronicle.audio.toggleMute(); });
    wire(els.btnPause, function () { Chronicle.state.togglePause(state); });
    wire(els.btnRestart, function () { callbacks.restart(); });

    wire(els.btnPlayLevel1, function () { callbacks.startLevel(0); });
    wire(els.btnPlayLevel2, function () { callbacks.startLevel(1); });
    wire(els.btnResume, function () { Chronicle.state.resumeGame(state); });
    wire(els.btnPauseRestart, function () { callbacks.restart(); });
    wire(els.btnPauseTitle, function () { callbacks.toTitle(); });

    wire(els.btnNextLevel, function () {
      var nextIdx = state.levelIndex === 0 ? 1 : 0;
      callbacks.startLevel(nextIdx);
    });
    wire(els.btnWinReplay, function () { callbacks.restart(); });
    wire(els.btnWinTitle, function () { callbacks.toTitle(); });

    wire(els.btnRetry, function () { callbacks.restart(); });
    wire(els.btnLoseTitle, function () { callbacks.toTitle(); });

    sync();

    return {
      sync: sync,
      els: els
    };
  }

  Chronicle.ui = {
    createUI: createUI
  };
})(typeof window !== 'undefined' ? window : globalThis);
