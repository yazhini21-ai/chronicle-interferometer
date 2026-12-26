/**
 * Renders folio rubric header, etched tide-mark line, and fading marginalia ink
 * columns that visibly serve as the player's time limit.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var VIEW = Chronicle.VIEW;
  var PAL = Chronicle.PALETTE;
  var math = Chronicle.math;

  function drawHeader(ctx, state) {
    var cx = (VIEW.MARGIN_LEFT + VIEW.MARGIN_RIGHT) * 0.5;
    var level = state.level;

    ctx.save();
    // Illuminated rubric drop-cap square on the left side of the header
    var boxX = VIEW.MARGIN_LEFT + 22;
    var boxY = 38;
    ctx.fillStyle = PAL.rubric;
    ctx.fillRect(boxX, boxY, 42, 42);
    ctx.strokeStyle = PAL.goldBright;
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX + 2, boxY + 2, 38, 38);

    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 24px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(level.roman, boxX + 21, boxY + 22);

    // Folio title
    ctx.textAlign = 'left';
    ctx.fillStyle = PAL.inkDark;
    ctx.font = 'bold 22px Georgia, "Times New Roman", serif';
    ctx.fillText('Folio ' + level.roman + ': ' + level.title, boxX + 56, 53);

    ctx.fillStyle = PAL.inkMid;
    ctx.font = 'italic 13px Georgia, "Times New Roman", serif';
    ctx.fillText(level.subtitle + '  ·  Cancel opposing ripples to Δφ = 180°', boxX + 56, 73);

    // Right-side compact phase key inside header
    var kx = VIEW.MARGIN_RIGHT - 216;
    ctx.fillStyle = 'rgba(248, 239, 216, 0.72)';
    ctx.fillRect(kx, 42, 194, 36);
    ctx.strokeStyle = 'rgba(140, 102, 27, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(kx, 42, 194, 36);

    // Crest swatch
    ctx.fillStyle = PAL.goldBright;
    ctx.beginPath();
    ctx.arc(kx + 18, 60, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.inkDark;
    ctx.font = 'bold 11px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText('Crest (+)', kx + 29, 60);

    // Trough swatch
    ctx.strokeStyle = PAL.waterDeep;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(kx + 106, 60, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PAL.inkDark;
    ctx.fillText('Trough (−)', kx + 117, 60);

    // Bottom gilded header divider rule
    ctx.strokeStyle = 'rgba(140, 102, 27, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(VIEW.MARGIN_LEFT + 18, VIEW.HEADER_BOTTOM);
    ctx.lineTo(VIEW.MARGIN_RIGHT - 18, VIEW.HEADER_BOTTOM);
    ctx.stroke();

    // Small diamond centerpiece ornament on divider
    ctx.fillStyle = PAL.goldMid;
    ctx.beginPath();
    ctx.moveTo(cx, VIEW.HEADER_BOTTOM - 5);
    ctx.lineTo(cx + 6, VIEW.HEADER_BOTTOM);
    ctx.lineTo(cx, VIEW.HEADER_BOTTOM + 5);
    ctx.lineTo(cx - 6, VIEW.HEADER_BOTTOM);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawTideMarkRule(ctx, state) {
    var y = VIEW.TIDE_MARK_Y;
    var warning = state.tide.isWarning;
    var high = state.tide.isHigh;
    var pulse = warning ? (0.55 + 0.45 * Math.sin(state.visualTime * 11)) : 0;

    ctx.save();
    // Subtle lower-terrace tint to telegraph the floodable region
    ctx.fillStyle = high
      ? 'rgba(45, 108, 120, 0.08)'
      : 'rgba(110, 130, 122, 0.055)';
    ctx.fillRect(
      VIEW.MARGIN_LEFT + 8,
      y,
      VIEW.MARGIN_RIGHT - VIEW.MARGIN_LEFT - 16,
      VIEW.FOLIO_BOTTOM - y - 8
    );

    // Dashed tide-line rule
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = warning
      ? 'rgba(191, 59, 46, ' + (0.55 + pulse * 0.4) + ')'
      : (high ? 'rgba(97, 164, 171, 0.85)' : 'rgba(45, 108, 120, 0.46)');
    ctx.lineWidth = warning ? 2.1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(VIEW.MARGIN_LEFT + 14, y);
    ctx.lineTo(VIEW.MARGIN_RIGHT - 14, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small engraved plaque label positioned cleanly ABOVE the tide line
    var label = warning ? 'TIDE RISING!' : (high ? 'AQVA ALTA — LOCKED' : 'AQVA ALTA MARK');
    var pw = warning ? 108 : (high ? 148 : 122);
    ctx.fillStyle = warning ? '#f6ded9' : (high ? '#dceef0' : PAL.parchmentLight);
    ctx.fillRect(VIEW.MARGIN_LEFT + 18, y - 26, pw, 19);
    ctx.strokeStyle = warning ? PAL.rubricBright : (high ? PAL.waterDeep : 'rgba(45, 108, 120, 0.55)');
    ctx.lineWidth = 1.1;
    ctx.strokeRect(VIEW.MARGIN_LEFT + 18, y - 26, pw, 19);

    ctx.fillStyle = warning ? PAL.rubric : PAL.waterDeep;
    ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, VIEW.MARGIN_LEFT + 18 + pw * 0.5, y - 16);

    ctx.restore();
  }

  function drawMarginaliaColumn(ctx, lines, x, yStart, width, inkFraction, alignRight, heading, isUrgent, time, particleSys, isPlaying) {
    var lineHeight = 28;
    var totalHeight = lines.length * lineHeight;
    // Fade from bottom to top as ink depletes
    var activeFrontierY = yStart + totalHeight * inkFraction;

    ctx.save();
    // Column mini rubric header
    ctx.fillStyle = isUrgent ? PAL.rubricBright : PAL.rubric;
    ctx.globalAlpha = math.clamp(0.28 + inkFraction * 0.72, 0.25, 1);
    ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(heading, x + width * 0.5, yStart - 22);

    ctx.strokeStyle = isUrgent ? PAL.rubricBright : PAL.goldDark;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 12, yStart - 12);
    ctx.lineTo(x + width - 12, yStart - 12);
    ctx.stroke();

    // Marginalia ink level bar (vertical thin capillary quill stroke)
    var barX = alignRight ? x + width - 6 : x + 6;
    ctx.fillStyle = 'rgba(82, 57, 34, 0.14)';
    ctx.fillRect(barX - 1.5, yStart, 3, totalHeight);
    ctx.fillStyle = isUrgent ? PAL.rubricBright : PAL.inkDark;
    ctx.fillRect(barX - 1.5, yStart, 3, totalHeight * inkFraction);

    // Draw each manuscript line with smooth fade relative to the frontier
    ctx.font = 'italic 11.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    for (var i = 0; i < lines.length; i++) {
      var ly = yStart + i * lineHeight + 10;
      var distFromFrontier = activeFrontierY - ly;
      var lineAlpha = math.clamp((distFromFrontier + 24) / 48, 0.08, 0.94);

      if (i === 0) {
        ctx.font = 'bold 11.5px Georgia, "Times New Roman", serif';
        ctx.fillStyle = isUrgent && lineAlpha > 0.2 ? PAL.rubric : PAL.inkDark;
      } else {
        ctx.font = 'italic 11px Georgia, "Times New Roman", serif';
        ctx.fillStyle = lineAlpha > 0.35 ? PAL.inkDark : PAL.inkMid;
      }

      ctx.globalAlpha = lineAlpha;
      var textX = alignRight ? x + 10 : x + 14;
      ctx.fillText(lines[i], textX, ly);

      // Tiny ruled dot guide beneath inked text
      ctx.globalAlpha = lineAlpha * 0.28;
      ctx.fillRect(textX, ly + 9, width - 26, 0.7);
    }

    // Active ink-fade ember / dissolve line
    if (inkFraction > 0.02 && inkFraction < 0.99) {
      var shimmer = 0.45 + 0.3 * Math.sin(time * 5.2);
      ctx.globalAlpha = isUrgent ? 0.85 : shimmer;
      ctx.strokeStyle = isUrgent ? PAL.rubricBright : 'rgba(130, 88, 42, 0.65)';
      ctx.lineWidth = isUrgent ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(x + 12, activeFrontierY);
      ctx.lineTo(x + width - 12, activeFrontierY);
      ctx.stroke();

      // Subtle rising ink dust specks along the frontier
      if (isPlaying && particleSys && Math.random() < (isUrgent ? 0.36 : 0.14)) {
        Chronicle.particles.spawnInkDust(particleSys, x + width * 0.5, activeFrontierY);
      }
    }

    // Small illuminated astronomical compass rose doodle below text
    var doodleY = VIEW.FOLIO_BOTTOM - 76;
    var doodleCx = x + width * 0.5;
    ctx.globalAlpha = math.clamp(0.16 + inkFraction * 0.65, 0.14, 0.82);
    ctx.strokeStyle = isUrgent ? PAL.rubric : PAL.goldDark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(doodleCx, doodleY, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(doodleCx, doodleY, 15, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating subtle needle synced to clock
    var needleAngle = (1 - inkFraction) * Math.PI * 2 - Math.PI * 0.5;
    ctx.strokeStyle = PAL.rubric;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(doodleCx, doodleY);
    ctx.lineTo(doodleCx + Math.cos(needleAngle) * 20, doodleY + Math.sin(needleAngle) * 20);
    ctx.stroke();
    ctx.fillStyle = PAL.goldMid;
    ctx.beginPath();
    ctx.arc(doodleCx, doodleY, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Ink percentage caption under compass
    ctx.fillStyle = isUrgent ? PAL.rubric : PAL.inkMid;
    ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('INK ' + Math.round(inkFraction * 100) + '%', doodleCx, doodleY + 38);

    ctx.restore();
  }

  function renderMarginalia(ctx, state, particleSys) {
    var inkFrac = Chronicle.state.getInkFraction(state);
    var isUrgent = inkFrac < 0.25 && state.phase === Chronicle.PHASES.PLAYING;
    var isPlaying = state.phase === Chronicle.PHASES.PLAYING;

    // Left column
    drawMarginaliaColumn(
      ctx,
      state.level.marginaliaLeft,
      30,
      94,
      VIEW.MARGIN_LEFT - 48,
      inkFrac,
      false,
      'MARGINALIA · I',
      isUrgent,
      state.visualTime,
      particleSys,
      isPlaying
    );

    // Right column
    drawMarginaliaColumn(
      ctx,
      state.level.marginaliaRight,
      VIEW.MARGIN_RIGHT + 16,
      94,
      VIEW.WIDTH - VIEW.MARGIN_RIGHT - 48,
      inkFrac,
      true,
      'SCHOLIA · II',
      isUrgent,
      state.visualTime,
      particleSys,
      isPlaying
    );

    drawHeader(ctx, state);
    drawTideMarkRule(ctx, state);

    // Subtle crimson parchment pulse border when ink is critically low (< 25%)
    if (isUrgent) {
      var pulse = 0.2 + 0.22 * Math.sin(state.visualTime * 7);
      ctx.save();
      ctx.strokeStyle = 'rgba(191, 59, 46, ' + pulse + ')';
      ctx.lineWidth = 7;
      ctx.strokeRect(
        VIEW.MARGIN_LEFT + 3,
        VIEW.FOLIO_TOP + 3,
        VIEW.MARGIN_RIGHT - VIEW.MARGIN_LEFT - 6,
        VIEW.FOLIO_BOTTOM - VIEW.FOLIO_TOP - 6
      );
      ctx.restore();
    }
  }

  Chronicle.renderMarginalia = {
    render: renderMarginalia
  };
})(typeof window !== 'undefined' ? window : globalThis);
