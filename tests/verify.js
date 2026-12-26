/**
 * Browser-based verification suite for G1525: Chronicle Interferometer.
 * Exercises both levels, wave cancellation math, 10s water cycles, lever lockouts,
 * marginalia ink fade, pause/resume, win/lose states, instant restart, hit-testing,
 * and live canvas rendering.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var PHASES = Chronicle.PHASES;
  var results = [];

  function assert(cond, msg) {
    if (!cond) {
      throw new Error(msg);
    }
  }

  function assertApprox(actual, expected, eps, msg) {
    if (Math.abs(actual - expected) > eps) {
      throw new Error(msg + ' (expected ' + expected + ', got ' + actual + ')');
    }
  }

  function test(name, group, fn) {
    var started = performance.now();
    try {
      fn();
      results.push({
        name: name,
        group: group,
        pass: true,
        durationMs: (performance.now() - started).toFixed(2),
        error: null
      });
    } catch (err) {
      results.push({
        name: name,
        group: group,
        pass: false,
        durationMs: (performance.now() - started).toFixed(2),
        error: err && err.message ? err.message : String(err)
      });
    }
  }

  function runAll() {
    results.length = 0;

    // ---------- Wave & Interference Math ----------
    test('Phase difference normalizes across 360° wrap-around', 'Wave Math', function () {
      assertApprox(Chronicle.wave.phaseDiffDeg(0, 180), 180, 0.001, '0 vs 180');
      assertApprox(Chronicle.wave.phaseDiffDeg(350, 10), 20, 0.001, '350 vs 10');
      assertApprox(Chronicle.wave.phaseDiffDeg(270, 90), 180, 0.001, '270 vs 90');
    });

    test('Resultant amplitude distinguishes constructive, partial, and canceled', 'Wave Math', function () {
      assertApprox(Chronicle.wave.resultantAmplitude(0, 0), 1.0, 0.001, 'In-phase amplitude');
      assertApprox(Chronicle.wave.resultantAmplitude(0, 90), Math.SQRT1_2, 0.001, 'Quarter-phase amplitude');
      assertApprox(Chronicle.wave.resultantAmplitude(0, 180), 0.0, 0.001, 'Anti-phase amplitude');
      assert(Chronicle.wave.classifyAlignment(0) === 'canceled', '0 amp should classify canceled');
      assert(Chronicle.wave.classifyAlignment(0.707) === 'partial', '0.707 amp should classify partial');
      assert(Chronicle.wave.classifyAlignment(1.0) === 'constructive', '1.0 amp should classify constructive');
    });

    // ---------- Level 1: Tutorial & Win State ----------
    test('Level 1 loads with one target, two splitters, and forgiving timing', 'Level 1', function () {
      var st = Chronicle.state.createState(0, PHASES.PLAYING);
      assert(st.level.id === 1, 'Expected Level 1');
      assert(st.targets.length === 1, 'Expected 1 target');
      assert(st.splitters.length === 2, 'Expected 2 splitters');
      assert(st.timeLimit >= 60, 'Level 1 should have forgiving time limit');
      assert(st.targets[0].interference.diffDeg === 0, 'Initial Level 1 diff should be 0°');
      assert(st.targets[0].interference.status === 'constructive', 'Initial Level 1 should be constructive');
    });

    test('Level 1 tutorial hint guides step 1, step 2, and calm state', 'Level 1', function () {
      var st = Chronicle.state.createState(0, PHASES.PLAYING);
      var h0 = st.level.getTutorialHint(st);
      assert(h0.indexOf('Step 1') !== -1, 'Should prompt Step 1 initially');

      Chronicle.state.setSplitterPosition(st, st.splitterMap.S1, 1);
      var h1 = st.level.getTutorialHint(st);
      assert(h1.indexOf('Step 2') !== -1, 'Should prompt Step 2 after shifting S1');

      Chronicle.state.setSplitterPosition(st, st.splitterMap.S2, 1);
      var h2 = st.level.getTutorialHint(st);
      assert(h2.indexOf('canceled') !== -1, 'Should confirm cancellation when Δφ = 180°');
    });

    test('Level 1 cancels opposing ripples and wins upon sealing Target I', 'Level 1', function () {
      var st = Chronicle.state.createState(0, PHASES.PLAYING);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S1, 1); // +90°
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S2, 1); // +90°
      assert(st.targets[0].interference.isCanceled === true, 'Target I must be canceled at 180°');

      Chronicle.state.advanceBy(st, st.level.sealDuration + 0.5);
      assert(st.targets[0].sealed === true, 'Target I should be sealed');
      assert(st.phase === PHASES.WON, 'Level 1 should enter WON state');
      assert(st.timeRemaining > 50, 'Player should finish with generous ink left');
    });

    // ---------- Level 2: Twin Lanes & Win State ----------
    test('Level 2 loads two split lanes, separate targets, and tighter timing', 'Level 2', function () {
      var st = Chronicle.state.createState(1, PHASES.PLAYING);
      assert(st.level.id === 2, 'Expected Level 2');
      assert(st.targets.length === 2, 'Expected 2 targets');
      assert(st.splitters.length === 4, 'Expected 4 splitters');
      assert(st.timeLimit < 55, 'Level 2 time limit must be tighter than Level 1');
      assert(st.splitters[0].submergesOnTide === false, 'Lane I upper splitter S1 stays dry');
      assert(st.splitters[1].submergesOnTide === true, 'Lane I siphon S2 submerges');
      assert(st.splitters[2].submergesOnTide === true, 'Lane II west S3 submerges');
      assert(st.splitters[3].submergesOnTide === true, 'Lane II east S4 submerges');
    });

    test('Level 2 cancels both lanes independently and wins when both seal', 'Level 2', function () {
      var st = Chronicle.state.createState(1, PHASES.PLAYING);
      // Solve Lane I: R1(270) + S1(180) + S2(90) = 540 ≡ 180 vs L1(0)
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S1, 2);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S2, 1);
      assert(st.targets[0].interference.isCanceled === true, 'Lane I must cancel');
      assert(st.targets[1].interference.isCanceled === false, 'Lane II must remain unaligned');

      // Let Seal I complete while Lane II is still unaligned
      Chronicle.state.advanceBy(st, st.level.sealDuration + 0.3);
      assert(st.targets[0].sealed === true, 'Seal I should lock first');
      assert(st.targets[1].sealed === false, 'Seal II should not be sealed yet');
      assert(st.phase === PHASES.PLAYING, 'Game must keep playing until both lanes seal');

      // Solve Lane II: R2(0) + S4(180) + S3(90) = 270 vs L2(90) => Δφ = 180°
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S4, 2);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S3, 1);
      assert(st.targets[1].interference.isCanceled === true, 'Lane II must cancel');

      Chronicle.state.advanceBy(st, st.level.sealDuration + 0.3);
      assert(st.targets[1].sealed === true, 'Seal II should lock');
      assert(st.phase === PHASES.WON, 'Level 2 must enter WON state when both targets seal');
    });

    // ---------- 10-Second Water Cycle & Lever Lockouts ----------
    test('Water rises every 10 seconds with warning phase and recedes on schedule', 'Water Cycle', function () {
      var st = Chronicle.state.createState(1, PHASES.PLAYING);
      assert(st.tide.isHigh === false, 'Starts at low tide');

      // Advance to 8.8s (within 1.5s warning window before 10s)
      Chronicle.state.advanceBy(st, 8.8);
      assert(st.tide.isHigh === false, 'Still low tide at 8.8s');
      assert(st.tide.isWarning === true, 'Warning must trigger before 10s');

      // Cross 10.0s mark into first high tide
      Chronicle.state.advanceBy(st, 1.5); // t = 10.3s
      assert(st.tide.isHigh === true, 'High tide must be active at 10.3s');
      assert(st.tide.cycleCount === 1, 'Cycle count should be 1');

      // Advance past high tide duration (4.0s -> 14.3s)
      Chronicle.state.advanceBy(st, 4.2); // t = 14.5s
      assert(st.tide.isHigh === false, 'Tide must recede after high duration');

      // Cross 20.0s mark into second high tide
      Chronicle.state.advanceBy(st, 6.0); // t = 20.5s
      assert(st.tide.isHigh === true, 'Second high tide must occur at 20s');
      assert(st.tide.cycleCount === 2, 'Cycle count should be 2');
    });

    test('Submerged lower levers lock out during high tide while upper lever stays free', 'Lever Lockout', function () {
      var st = Chronicle.state.createState(1, PHASES.PLAYING);
      Chronicle.state.advanceBy(st, 10.6); // Inside high tide
      assert(st.tide.isHigh === true, 'Must be high tide');

      var dryResult = Chronicle.state.setSplitterPosition(st, st.splitterMap.S1, 1);
      assert(dryResult.ok === true && dryResult.changed === true, 'Upper dry splitter S1 must still shift');

      var beforeIdx = st.splitterMap.S2.index;
      var lockedS2 = Chronicle.state.setSplitterPosition(st, st.splitterMap.S2, 1);
      var lockedS3 = Chronicle.state.setSplitterPosition(st, st.splitterMap.S3, 2);
      var lockedS4 = Chronicle.state.setSplitterPosition(st, st.splitterMap.S4, 1);
      assert(lockedS2.ok === false && lockedS2.reason === 'submerged', 'S2 must be locked underwater');
      assert(lockedS3.ok === false && lockedS3.reason === 'submerged', 'S3 must be locked underwater');
      assert(lockedS4.ok === false && lockedS4.reason === 'submerged', 'S4 must be locked underwater');
      assert(st.splitterMap.S2.index === beforeIdx, 'Locked lever index must not change');
      assert(st.stats.blockedTaps === 3, 'Blocked tap count should record 3 attempts');

      // Wait until tide recedes and confirm S2 unlocks
      Chronicle.state.advanceBy(st, 4.4); // t = 15.0s
      assert(st.tide.isHigh === false, 'Tide should have receded');
      var unlocked = Chronicle.state.setSplitterPosition(st, st.splitterMap.S2, 1);
      assert(unlocked.ok === true && st.splitterMap.S2.index === 1, 'S2 must unlock after ebb');
    });

    test('Level 1 lower lever locks underwater on tide and pins aligned waves', 'Lever Lockout', function () {
      var st = Chronicle.state.createState(0, PHASES.PLAYING);
      // Keep unsealed until right before tide hits so the game does not win early
      Chronicle.state.advanceBy(st, 9.6);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S1, 1);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S2, 1);
      assert(st.targets[0].interference.isCanceled === true, 'Level 1 aligned before tide');

      // Cross 10.0s into high tide while Target I is still sealing
      Chronicle.state.advanceBy(st, 0.6); // t = 10.2s
      assert(st.tide.isHigh === true, 'Level 1 tide active at 10.2s');
      assert(Chronicle.tide.isLeverLocked(st.splitterMap.S2, st.tide) === true, 'Level 1 S2 locked');
      var attempt = Chronicle.state.shiftSplitter(st, st.splitterMap.S2, 1);
      assert(attempt.ok === false && attempt.reason === 'submerged', 'Level 1 S2 rejects shift underwater');
      assert(st.targets[0].interference.isCanceled === true, 'Aligned underwater lever keeps wave canceled');
      assert(st.targets[0].sealProgress > 0.25, 'Sealing progresses smoothly underwater');
    });

    // ---------- Marginalia Ink Lose State, Pause, Restart ----------
    test('Marginalia ink fade triggers LOST state when time reaches zero', 'Win / Lose / Flow', function () {
      var st = Chronicle.state.createState(1, PHASES.PLAYING);
      Chronicle.state.advanceBy(st, st.timeLimit + 1.0);
      assert(st.timeRemaining === 0, 'Remaining ink time must reach 0');
      assert(Chronicle.state.getInkFraction(st) === 0, 'Ink fraction must be 0');
      assert(st.phase === PHASES.LOST, 'State must transition to LOST');
    });

    test('Pause freezes simulation time, tide, and ink fade until resumed', 'Win / Lose / Flow', function () {
      var st = Chronicle.state.createState(0, PHASES.PLAYING);
      Chronicle.state.advanceBy(st, 5.0);
      var tBefore = st.elapsed;
      var inkBefore = st.timeRemaining;

      assert(Chronicle.state.pauseGame(st) === true, 'Should pause from PLAYING');
      assert(st.phase === PHASES.PAUSED, 'Phase must be PAUSED');
      Chronicle.state.stepState(st, 0.05);
      Chronicle.state.stepState(st, 0.05);
      assertApprox(st.elapsed, tBefore, 0.0001, 'Elapsed must stay frozen while paused');
      assertApprox(st.timeRemaining, inkBefore, 0.0001, 'Ink must stay frozen while paused');

      assert(Chronicle.state.resumeGame(st) === true, 'Should resume from PAUSED');
      Chronicle.state.advanceBy(st, 1.0);
      assertApprox(st.elapsed, tBefore + 1.0, 0.05, 'Elapsed must advance after resume');
    });

    test('Instant restart resets timers, tide, splitters, seals, and stats', 'Win / Lose / Flow', function () {
      var st = Chronicle.state.createState(1, PHASES.PLAYING);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S1, 2);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S2, 1);
      Chronicle.state.advanceBy(st, 11.0);
      Chronicle.state.setSplitterPosition(st, st.splitterMap.S3, 2); // blocked
      assert(st.stats.blockedTaps === 1, 'Expected 1 blocked tap prior to restart');
      assert(st.targets[0].sealed === true, 'Seal I should be sealed prior to restart');

      Chronicle.state.restartLevel(st);
      assert(st.phase === PHASES.PLAYING, 'Restart returns directly to PLAYING');
      assert(st.elapsed === 0, 'Elapsed resets to 0');
      assert(st.timeRemaining === st.timeLimit, 'Ink resets to full limit');
      assert(st.tide.elapsed === 0 && st.tide.isHigh === false, 'Tide resets to dry low tide');
      assert(st.splitterMap.S1.index === 0, 'S1 resets to initial index 0');
      assert(st.splitterMap.S2.index === 0, 'S2 resets to initial index 0');
      assert(st.splitterMap.S3.index === 0, 'S3 resets to initial index 0');
      assert(st.splitterMap.S4.index === 1, 'S4 resets to initial index 1');
      assert(st.targets[0].sealed === false && st.targets[0].sealProgress === 0, 'Seal I resets');
      assert(st.stats.shifts === 0 && st.stats.blockedTaps === 0, 'Stats reset');
    });

    // ---------- Canvas Render & Input Hit-Testing ----------
    test('Hit-testing locates splitter bodies and direct marked notches', 'Canvas & Input', function () {
      var st = Chronicle.state.createState(0, PHASES.PLAYING);
      var s1 = st.splitterMap.S1;
      var bodyHit = Chronicle.input.findHitTarget(st, s1.x, s1.y);
      assert(bodyHit && bodyHit.splitter.id === 'S1' && bodyHit.notchIndex === -1, 'Body hit S1');

      var notch = Chronicle.renderDevices.getNotchCoords(s1, 1);
      var notchHit = Chronicle.input.findHitTarget(st, notch.x, notch.y);
      assert(notchHit && notchHit.splitter.id === 'S1' && notchHit.notchIndex === 1, 'Notch hit S1[1]');

      var miss = Chronicle.input.findHitTarget(st, 50, 50);
      assert(miss === null, 'Outer margin should not hit a splitter');
    });

    test('Renderer draws both Level 1 and Level 2 frames onto offscreen canvas without errors', 'Canvas & Input', function () {
      var c = document.createElement('canvas');
      c.width = Chronicle.VIEW.WIDTH;
      c.height = Chronicle.VIEW.HEIGHT;
      var ctx = c.getContext('2d');
      var ps = Chronicle.particles.createParticles();

      var st1 = Chronicle.state.createState(0, PHASES.PLAYING);
      Chronicle.renderer.renderFrame(ctx, st1, ps);
      var px1 = ctx.getImageData(562, 294, 1, 1).data;
      assert(px1[3] === 255, 'Level 1 target pixel must be opaque');

      var st2 = Chronicle.state.createState(1, PHASES.PLAYING);
      Chronicle.state.advanceBy(st2, 10.5); // Render high-tide state!
      Chronicle.renderer.renderFrame(ctx, st2, ps);
      var px2 = ctx.getImageData(718, 422, 1, 1).data;
      assert(px2[3] === 255, 'Level 2 submerged lever pixel must be opaque');
    });

    test('No external CDN dependencies exist in script or link references', 'Architecture', function () {
      var links = document.querySelectorAll('link[href], script[src]');
      for (var i = 0; i < links.length; i++) {
        var ref = links[i].getAttribute('href') || links[i].getAttribute('src') || '';
        assert(!/^https?:\/\//i.test(ref), 'Found external dependency: ' + ref);
      }
    });

    return results;
  }

  function renderReport() {
    var list = runAll();
    var passed = 0;
    var failed = 0;
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].pass) passed++;
      else failed++;
    }

    var summaryEl = document.getElementById('verifySummary');
    var statusBadge = document.getElementById('verifyStatus');
    var tableBody = document.getElementById('verifyResults');

    if (summaryEl) {
      summaryEl.textContent = passed + ' / ' + list.length + ' checks passed' +
        (failed > 0 ? ' (' + failed + ' failed)' : ' — all systems nominal!');
    }
    if (statusBadge) {
      statusBadge.textContent = failed === 0 ? 'ALL PASSED' : failed + ' FAILED';
      statusBadge.className = failed === 0 ? 'badge pass' : 'badge fail';
    }
    if (tableBody) {
      tableBody.innerHTML = '';
      for (i = 0; i < list.length; i++) {
        var r = list[i];
        var tr = document.createElement('tr');
        tr.className = r.pass ? 'row-pass' : 'row-fail';
        tr.innerHTML =
          '<td><span class="pill ' + (r.pass ? 'pass' : 'fail') + '">' + (r.pass ? 'PASS' : 'FAIL') + '</span></td>' +
          '<td class="col-group">' + r.group + '</td>' +
          '<td class="col-name">' + r.name + (r.error ? '<div class="err-msg">' + r.error + '</div>' : '') + '</td>' +
          '<td class="col-ms">' + r.durationMs + ' ms</td>';
        tableBody.appendChild(tr);
      }
    }

    // Expose structured report for automated inspection
    root.__CHRONICLE_VERIFY_REPORT__ = {
      total: list.length,
      passed: passed,
      failed: failed,
      results: list
    };

    return root.__CHRONICLE_VERIFY_REPORT__;
  }

  Chronicle.verify = {
    runAll: runAll,
    renderReport: renderReport
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderReport);
  } else {
    renderReport();
  }
})(typeof window !== 'undefined' ? window : globalThis);
