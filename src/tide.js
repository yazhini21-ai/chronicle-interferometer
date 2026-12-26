/**
 * 10-second water level cycle and lower-lever lockout simulation.
 *
 * Every 10 seconds of elapsed play time, the tide surges upward across the
 * lower aqueduct terrace for `highTideDuration` seconds, temporarily disabling
 * submerged lower levers until the water recedes.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var math = Chronicle.math;

  function createTideState(highTideDuration) {
    var period = Chronicle.CONFIG.WATER_CYCLE_SECONDS;
    return {
      period: period,
      highDuration: typeof highTideDuration === 'number' ? highTideDuration : 3.2,
      warningLead: Chronicle.CONFIG.TIDE_WARNING_SECONDS,
      elapsed: 0,
      cycleCount: 0,
      level: 0, // 0 = low (dry), 1 = high (submerged)
      targetLevel: 0,
      phase: 'low', // 'low' | 'warning' | 'rising' | 'high' | 'falling'
      isHigh: false,
      isWarning: false,
      secondsToNextRise: period,
      secondsLeftHigh: 0,
      justRose: false,
      justWarned: false,
      justReceded: false
    };
  }

  function evaluatePhase(tide) {
    var p = tide.period;
    var h = tide.highDuration;
    var w = tide.warningLead;

    // First high tide occurs right at t = 10s, then 20s, 30s, ...
    if (tide.elapsed < p) {
      var remainingFirst = p - tide.elapsed;
      return {
        isHigh: false,
        isWarning: remainingFirst <= w,
        targetLevel: 0,
        cycleCount: 0,
        secondsToNextRise: remainingFirst,
        secondsLeftHigh: 0
      };
    }

    var sinceFirst = tide.elapsed - p;
    var cycleIdx = Math.floor(sinceFirst / p) + 1;
    var inCycle = sinceFirst - (cycleIdx - 1) * p;
    var isHigh = inCycle < h;
    var nextRiseIn = p - inCycle;
    var isWarning = !isHigh && nextRiseIn <= w;

    return {
      isHigh: isHigh,
      isWarning: isWarning,
      targetLevel: isHigh ? 1 : 0,
      cycleCount: cycleIdx,
      secondsToNextRise: isHigh ? p - inCycle : nextRiseIn,
      secondsLeftHigh: isHigh ? h - inCycle : 0
    };
  }

  function updateTide(tide, dt) {
    var prevHigh = tide.isHigh;
    var prevWarning = tide.isWarning;

    tide.elapsed += dt;
    var info = evaluatePhase(tide);

    tide.isHigh = info.isHigh;
    tide.isWarning = info.isWarning;
    tide.targetLevel = info.targetLevel;
    tide.cycleCount = info.cycleCount;
    tide.secondsToNextRise = info.secondsToNextRise;
    tide.secondsLeftHigh = info.secondsLeftHigh;

    tide.justRose = !prevHigh && tide.isHigh;
    tide.justWarned = !prevWarning && tide.isWarning;
    tide.justReceded = prevHigh && !tide.isHigh;

    // Smooth visual surge speed (faster rise than gentle drain)
    var speed = tide.targetLevel > tide.level ? 2.4 : 1.7;
    if (tide.level < tide.targetLevel) {
      tide.level = Math.min(tide.targetLevel, tide.level + speed * dt);
    } else if (tide.level > tide.targetLevel) {
      tide.level = Math.max(tide.targetLevel, tide.level - speed * dt);
    }

    if (tide.isHigh) {
      tide.phase = tide.level < 0.95 ? 'rising' : 'high';
    } else if (tide.level > 0.05) {
      tide.phase = 'falling';
    } else if (tide.isWarning) {
      tide.phase = 'warning';
    } else {
      tide.phase = 'low';
    }

    return tide;
  }

  /**
   * Returns current waterline Y coordinate in logical manuscript space.
   */
  function getWaterlineY(tide) {
    var eased = math.easeInOutCubic(tide.level);
    return math.lerp(Chronicle.VIEW.TIDE_LOW_Y, Chronicle.VIEW.TIDE_HIGH_Y, eased);
  }

  /**
   * A lower lever is locked while high tide is active and the lever is marked tidal
   * (or physically submerged beneath the rising waterline).
   */
  function isLeverLocked(splitter, tide) {
    if (!splitter || !splitter.submergesOnTide) {
      return false;
    }
    return tide.isHigh || getWaterlineY(tide) <= splitter.y + 8;
  }

  Chronicle.tide = {
    createTideState: createTideState,
    updateTide: updateTide,
    evaluatePhase: evaluatePhase,
    getWaterlineY: getWaterlineY,
    isLeverLocked: isLeverLocked
  };
})(typeof window !== 'undefined' ? window : globalThis);
