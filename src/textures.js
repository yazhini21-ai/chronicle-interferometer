/**
 * Procedural offscreen parchment grain and illuminated manuscript border cache.
 * Generated once on demand with deterministic pseudo-random seeding so visuals
 * stay crisp, rich, and fast without any external image assets.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var VIEW = Chronicle.VIEW;
  var PAL = Chronicle.PALETTE;

  var cache = {
    parchmentCanvas: null
  };

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function drawCornerFlourish(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);

    ctx.strokeStyle = PAL.goldDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(44, 0);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 44);
    ctx.stroke();

    // Gilded leaf corner medallion
    ctx.fillStyle = PAL.goldMid;
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(24, 4);
    ctx.quadraticCurveTo(14, 14, 4, 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PAL.rubric;
    ctx.beginPath();
    ctx.arc(10, 10, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Delicate ink scroll tendrils
    ctx.strokeStyle = 'rgba(82, 57, 34, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(28, 8);
    ctx.bezierCurveTo(46, 8, 48, 22, 34, 22);
    ctx.bezierCurveTo(26, 22, 26, 15, 32, 15);
    ctx.moveTo(8, 28);
    ctx.bezierCurveTo(8, 46, 22, 48, 22, 34);
    ctx.bezierCurveTo(22, 26, 15, 26, 15, 32);
    ctx.stroke();

    ctx.restore();
  }

  function drawVineBorder(ctx, x, yTop, yBottom, sideSign) {
    ctx.save();
    ctx.strokeStyle = 'rgba(82, 57, 34, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var y = yTop; y <= yBottom; y += 6) {
      var wave = Math.sin((y - yTop) * 0.045) * 4.5 * sideSign;
      if (y === yTop) ctx.moveTo(x + wave, y);
      else ctx.lineTo(x + wave, y);
    }
    ctx.stroke();

    // Little illuminated buds along vine
    for (var by = yTop + 26; by < yBottom - 20; by += 54) {
      var bw = Math.sin((by - yTop) * 0.045) * 4.5 * sideSign;
      ctx.fillStyle = ((by / 54) | 0) % 2 === 0 ? 'rgba(143, 41, 32, 0.42)' : 'rgba(200, 155, 50, 0.55)';
      ctx.beginPath();
      ctx.arc(x + bw + sideSign * 6, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function buildParchmentBackdrop() {
    var c = document.createElement('canvas');
    c.width = VIEW.WIDTH;
    c.height = VIEW.HEIGHT;
    var ctx = c.getContext('2d');
    var rng = makeRng(152509);

    // Rich oak desk frame
    var deskGrad = ctx.createRadialGradient(VIEW.WIDTH * 0.5, VIEW.HEIGHT * 0.5, 280, VIEW.WIDTH * 0.5, VIEW.HEIGHT * 0.5, 780);
    deskGrad.addColorStop(0, '#362519');
    deskGrad.addColorStop(1, '#160f0a');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, 0, VIEW.WIDTH, VIEW.HEIGHT);

    // Parchment leaf outer shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = PAL.parchmentBase;
    ctx.fillRect(14, 14, VIEW.WIDTH - 28, VIEW.HEIGHT - 28);
    ctx.restore();

    // Warm vellum radial tone
    var vellum = ctx.createRadialGradient(VIEW.WIDTH * 0.5, VIEW.HEIGHT * 0.46, 120, VIEW.WIDTH * 0.5, VIEW.HEIGHT * 0.5, 720);
    vellum.addColorStop(0, PAL.parchmentLight);
    vellum.addColorStop(0.58, PAL.parchmentBase);
    vellum.addColorStop(1, '#d3bc91');
    ctx.fillStyle = vellum;
    ctx.fillRect(14, 14, VIEW.WIDTH - 28, VIEW.HEIGHT - 28);

    // Organic tea-stain foxing patches
    for (var p = 0; p < 26; p++) {
      var px = 30 + rng() * (VIEW.WIDTH - 60);
      var py = 30 + rng() * (VIEW.HEIGHT - 60);
      var pr = 40 + rng() * 130;
      var stain = ctx.createRadialGradient(px, py, 2, px, py, pr);
      stain.addColorStop(0, 'rgba(138, 102, 54, ' + (0.02 + rng() * 0.045) + ')');
      stain.addColorStop(1, 'rgba(138, 102, 54, 0)');
      ctx.fillStyle = stain;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine vellum fiber speckles
    for (var i = 0; i < 2400; i++) {
      var fx = 16 + rng() * (VIEW.WIDTH - 32);
      var fy = 16 + rng() * (VIEW.HEIGHT - 32);
      var alpha = 0.025 + rng() * 0.045;
      ctx.fillStyle = rng() > 0.4 ? 'rgba(92, 65, 36, ' + alpha + ')' : 'rgba(255, 250, 232, ' + (alpha * 1.4) + ')';
      ctx.fillRect(fx, fy, 1 + rng() * 2.2, 1 + rng() * 1.4);
    }

    // Soft aged edge burn
    var edgeGrad = ctx.createLinearGradient(0, 14, 0, VIEW.HEIGHT - 14);
    edgeGrad.addColorStop(0, 'rgba(94, 62, 28, 0.2)');
    edgeGrad.addColorStop(0.05, 'rgba(94, 62, 28, 0)');
    edgeGrad.addColorStop(0.95, 'rgba(94, 62, 28, 0)');
    edgeGrad.addColorStop(1, 'rgba(94, 62, 28, 0.26)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(14, 14, VIEW.WIDTH - 28, VIEW.HEIGHT - 28);

    // Subtle open-folio spine crease along margins
    ctx.strokeStyle = 'rgba(72, 48, 24, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, VIEW.WIDTH - 36, VIEW.HEIGHT - 36);

    // Inner playable folio gold & sepia double-rule frame
    ctx.fillStyle = 'rgba(248, 239, 216, 0.28)';
    ctx.fillRect(VIEW.MARGIN_LEFT, VIEW.FOLIO_TOP, VIEW.MARGIN_RIGHT - VIEW.MARGIN_LEFT, VIEW.FOLIO_BOTTOM - VIEW.FOLIO_TOP);

    ctx.strokeStyle = PAL.goldDark;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(VIEW.MARGIN_LEFT, VIEW.FOLIO_TOP, VIEW.MARGIN_RIGHT - VIEW.MARGIN_LEFT, VIEW.FOLIO_BOTTOM - VIEW.FOLIO_TOP);

    ctx.strokeStyle = 'rgba(143, 41, 32, 0.52)';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(VIEW.MARGIN_LEFT + 6, VIEW.FOLIO_TOP + 6, VIEW.MARGIN_RIGHT - VIEW.MARGIN_LEFT - 12, VIEW.FOLIO_BOTTOM - VIEW.FOLIO_TOP - 12);

    // Faint scribe ruling lines across the folio interior
    ctx.strokeStyle = 'rgba(116, 86, 52, 0.08)';
    ctx.lineWidth = 1;
    for (var ry = VIEW.HEADER_BOTTOM + 22; ry < VIEW.FOLIO_BOTTOM - 16; ry += 28) {
      ctx.beginPath();
      ctx.moveTo(VIEW.MARGIN_LEFT + 16, ry);
      ctx.lineTo(VIEW.MARGIN_RIGHT - 16, ry);
      ctx.stroke();
    }

    // Marginalia column frames
    ctx.strokeStyle = 'rgba(82, 57, 34, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(28, VIEW.FOLIO_TOP + 10, VIEW.MARGIN_LEFT - 42, VIEW.FOLIO_BOTTOM - VIEW.FOLIO_TOP - 20);
    ctx.strokeRect(VIEW.MARGIN_RIGHT + 14, VIEW.FOLIO_TOP + 10, VIEW.WIDTH - VIEW.MARGIN_RIGHT - 42, VIEW.FOLIO_BOTTOM - VIEW.FOLIO_TOP - 20);

    // Subtle botanical vines flanking outer margins
    drawVineBorder(ctx, 174, VIEW.FOLIO_TOP + 48, VIEW.FOLIO_BOTTOM - 48, -1);
    drawVineBorder(ctx, VIEW.WIDTH - 174, VIEW.FOLIO_TOP + 48, VIEW.FOLIO_BOTTOM - 48, 1);

    // Gilded corner flourishes on playable folio
    drawCornerFlourish(ctx, VIEW.MARGIN_LEFT, VIEW.FOLIO_TOP, 1, 1);
    drawCornerFlourish(ctx, VIEW.MARGIN_RIGHT, VIEW.FOLIO_TOP, -1, 1);
    drawCornerFlourish(ctx, VIEW.MARGIN_LEFT, VIEW.FOLIO_BOTTOM, 1, -1);
    drawCornerFlourish(ctx, VIEW.MARGIN_RIGHT, VIEW.FOLIO_BOTTOM, -1, -1);

    return c;
  }

  function getParchmentBackdrop() {
    if (!cache.parchmentCanvas) {
      cache.parchmentCanvas = buildParchmentBackdrop();
    }
    return cache.parchmentCanvas;
  }

  Chronicle.textures = {
    getParchmentBackdrop: getParchmentBackdrop
  };
})(typeof window !== 'undefined' ? window : globalThis);
