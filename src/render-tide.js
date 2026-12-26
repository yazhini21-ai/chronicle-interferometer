/**
 * Renders the animated rising water level overlay across the lower manuscript
 * terrace, shimmering shoreline meniscus, and floating parchment feedback toasts.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var VIEW = Chronicle.VIEW;
  var PAL = Chronicle.PALETTE;
  var math = Chronicle.math;

  function renderTideWater(ctx, state) {
    var tide = state.tide;
    var waterY = Chronicle.tide.getWaterlineY(tide);
    var left = VIEW.MARGIN_LEFT + 8;
    var right = VIEW.MARGIN_RIGHT - 8;
    var bottom = VIEW.FOLIO_BOTTOM - 8;

    if (waterY >= bottom - 2 && !tide.isWarning) {
      return;
    }

    ctx.save();
    // Clip strictly inside the inner playable folio
    ctx.beginPath();
    ctx.rect(left, VIEW.HEADER_BOTTOM + 2, right - left, bottom - VIEW.HEADER_BOTTOM - 2);
    ctx.clip();

    // Subtle rising shimmer lines while warning
    if (tide.isWarning && tide.level < 0.05) {
      var warnPulse = 0.25 + 0.35 * Math.sin(state.visualTime * 10);
      ctx.fillStyle = 'rgba(45, 108, 120, ' + (warnPulse * 0.22) + ')';
      ctx.fillRect(left, VIEW.TIDE_HIGH_Y, right - left, bottom - VIEW.TIDE_HIGH_Y);
    }

    if (waterY < bottom - 1) {
      // Translucent rising water wash with animated meniscus wave edge
      ctx.beginPath();
      ctx.moveTo(left, bottom);
      ctx.lineTo(left, waterY);
      for (var wx = left; wx <= right; wx += 14) {
        var wy = waterY + Math.sin(wx * 0.032 + state.visualTime * 3.8) * (3.5 + tide.level * 2.5);
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(right, bottom);
      ctx.closePath();

      var wash = ctx.createLinearGradient(0, waterY, 0, bottom);
      wash.addColorStop(0, 'rgba(65, 148, 160, 0.38)');
      wash.addColorStop(0.28, 'rgba(30, 96, 110, 0.48)');
      wash.addColorStop(1, 'rgba(16, 54, 66, 0.62)');
      ctx.fillStyle = wash;
      ctx.fill();

      // Luminous foam meniscus line
      ctx.beginPath();
      for (var mx = left; mx <= right; mx += 12) {
        var my = waterY + Math.sin(mx * 0.032 + state.visualTime * 3.8) * (3.5 + tide.level * 2.5);
        if (mx === left) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.strokeStyle = 'rgba(218, 244, 247, 0.88)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Soft horizontal submerged caustic lines
      ctx.strokeStyle = 'rgba(214, 242, 245, 0.16)';
      ctx.lineWidth = 1.3;
      for (var row = 0; row < 4; row++) {
        var ry = waterY + 26 + row * 48;
        if (ry > bottom - 10) break;
        var shift = Math.sin(state.visualTime * 1.4 + row) * 28;
        ctx.beginPath();
        ctx.moveTo(left + 40 + shift, ry);
        ctx.lineTo(left + 190 + shift, ry);
        ctx.moveTo(right - 250 - shift, ry + 12);
        ctx.lineTo(right - 60 - shift, ry + 12);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function renderToasts(ctx, state) {
    if (state.toasts.length === 0) return;

    ctx.save();
    for (var i = 0; i < state.toasts.length; i++) {
      var toast = state.toasts[i];
      var progress = toast.age / toast.duration;
      var alpha = progress < 0.15
        ? progress / 0.15
        : (progress > 0.72 ? (1 - progress) / 0.28 : 1);
      alpha = math.clamp(alpha, 0, 1);

      ctx.globalAlpha = alpha;
      ctx.font = 'bold 12px Georgia, "Times New Roman", serif';
      var tw = ctx.measureText(toast.text).width + 22;
      var tx = math.clamp(toast.x, VIEW.MARGIN_LEFT + tw * 0.5 + 8, VIEW.MARGIN_RIGHT - tw * 0.5 - 8);
      var ty = toast.y;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = 'rgba(28, 18, 10, 0.94)';
      ctx.fillRect(tx - tw * 0.5, ty - 13, tw, 26);
      ctx.restore();
      ctx.strokeStyle = toast.color || PAL.goldBright;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(tx - tw * 0.5, ty - 13, tw, 26);

      ctx.fillStyle = toast.color || PAL.goldBright;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(toast.text, tx, ty + 0.5);
    }
    ctx.restore();
  }

  Chronicle.renderTide = {
    renderWater: renderTideWater,
    renderToasts: renderToasts
  };
})(typeof window !== 'undefined' ? window : globalThis);
