/**
 * Wave propagation, phase alignment, and destructive interference math.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var math = Chronicle.math;

  /**
   * Computes shortest angular difference between two phases in degrees [0, 180].
   */
  function phaseDiffDeg(aDeg, bDeg) {
    var diff = Math.abs(math.normalizeDeg(aDeg) - math.normalizeDeg(bDeg));
    return diff > 180 ? 360 - diff : diff;
  }

  /**
   * Computes the normalized resultant envelope amplitude when two equal-amplitude
   * sinusoidal waves meet with phase difference deltaDeg.
   *
   * 0°   -> 1.0  (constructive interference: double crest / splash)
   * 90°  -> 0.707 (partial interference: choppy ripples)
   * 180° -> 0.0  (destructive interference: canceled calm mirror)
   */
  function resultantAmplitude(phaseADeg, phaseBDeg) {
    var deltaRad = math.degToRad(phaseDiffDeg(phaseADeg, phaseBDeg));
    return Math.abs(Math.cos(deltaRad * 0.5));
  }

  /**
   * Returns a human-readable state for a target's interference alignment.
   */
  function classifyAlignment(amplitude) {
    if (amplitude <= Chronicle.CONFIG.CANCEL_AMPLITUDE_THRESHOLD) {
      return 'canceled';
    }
    if (amplitude <= 0.76) {
      return 'partial';
    }
    return 'constructive';
  }

  /**
   * Evaluates a traveling sinusoidal wave sample along a channel.
   * dir = +1 moves forward along the polyline; dir = -1 moves backward.
   */
  function sampleWave(distance, time, phaseDeg, dir, spatialFreq, angularSpeed) {
    var k = spatialFreq || Chronicle.CONFIG.WAVE_SPATIAL_FREQ;
    var w = angularSpeed || Chronicle.CONFIG.WAVE_ANGULAR_SPEED;
    var phi = math.degToRad(phaseDeg || 0);
    return Math.sin(k * distance * dir - w * time + phi);
  }

  /**
   * Sums a target's left and right streams and returns complete interference telemetry.
   */
  function evaluateTarget(target, splitterMap, time) {
    var leftPhase = math.normalizeDeg(target.leftBasePhase);
    var rightPhase = math.normalizeDeg(target.rightBasePhase);

    var i;
    if (target.leftSplitters) {
      for (i = 0; i < target.leftSplitters.length; i++) {
        var ls = splitterMap[target.leftSplitters[i]];
        if (ls) {
          leftPhase = math.normalizeDeg(leftPhase + ls.positions[ls.index].shiftDeg);
        }
      }
    }

    if (target.rightSplitters) {
      for (i = 0; i < target.rightSplitters.length; i++) {
        var rs = splitterMap[target.rightSplitters[i]];
        if (rs) {
          rightPhase = math.normalizeDeg(rightPhase + rs.positions[rs.index].shiftDeg);
        }
      }
    }

    var diffDeg = phaseDiffDeg(leftPhase, rightPhase);
    var amplitude = resultantAmplitude(leftPhase, rightPhase);
    var status = classifyAlignment(amplitude);
    var w = Chronicle.CONFIG.WAVE_ANGULAR_SPEED;
    var instantLeft = Math.sin(-w * (time || 0) + math.degToRad(leftPhase));
    var instantRight = Math.sin(-w * (time || 0) + math.degToRad(rightPhase));

    return {
      leftPhase: leftPhase,
      rightPhase: rightPhase,
      diffDeg: diffDeg,
      amplitude: amplitude,
      status: status,
      isCanceled: amplitude <= Chronicle.CONFIG.CANCEL_AMPLITUDE_THRESHOLD,
      instantSum: (instantLeft + instantRight) * 0.5
    };
  }

  /**
   * Precomputes cumulative polyline length and segment metrics for channel rendering.
   */
  function measurePolyline(points) {
    var segments = [];
    var total = 0;
    for (var i = 0; i < points.length - 1; i++) {
      var a = points[i];
      var b = points[i + 1];
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len < 0.0001) {
        continue;
      }
      segments.push({
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        dx: dx,
        dy: dy,
        ux: dx / len,
        uy: dy / len,
        nx: -dy / len,
        ny: dx / len,
        len: len,
        startDist: total
      });
      total += len;
    }
    return { segments: segments, totalLength: total };
  }

  /**
   * Samples a point and unit tangent/normal at arc length `d` along a measured polyline.
   */
  function samplePolyline(measured, d) {
    var clamped = math.clamp(d, 0, measured.totalLength);
    var segs = measured.segments;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (clamped <= s.startDist + s.len || i === segs.length - 1) {
        var local = clamped - s.startDist;
        return {
          x: s.x1 + s.ux * local,
          y: s.y1 + s.uy * local,
          ux: s.ux,
          uy: s.uy,
          nx: s.nx,
          ny: s.ny
        };
      }
    }
    return { x: 0, y: 0, ux: 1, uy: 0, nx: 0, ny: 1 };
  }

  Chronicle.wave = {
    phaseDiffDeg: phaseDiffDeg,
    resultantAmplitude: resultantAmplitude,
    classifyAlignment: classifyAlignment,
    sampleWave: sampleWave,
    evaluateTarget: evaluateTarget,
    measurePolyline: measurePolyline,
    samplePolyline: samplePolyline
  };
})(typeof window !== 'undefined' ? window : globalThis);
