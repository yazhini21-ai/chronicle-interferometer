/**
 * Renders interactive wave-splitters (with marked detent slots, key hints,
 * selection rings, and underwater lockout shackles) and target seal basins
 * (colliding ripples, phase astrolabe needles, molten gold ring, wax seal).
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var PAL = Chronicle.PALETTE;
  var CONFIG = Chronicle.CONFIG;
  var math = Chronicle.math;

  function getNotchAngle(posIndex, count) {
    if (count === 2) {
      return posIndex === 0 ? -Math.PI * 0.67 : -Math.PI * 0.33;
    }
    if (count === 3) {
      return -Math.PI * 0.72 + (posIndex / 2) * (Math.PI * 0.44);
    }
    return -Math.PI * 0.76 + (posIndex / Math.max(1, count - 1)) * (Math.PI * 0.52);
  }

  function getNotchCoords(splitter, posIndex) {
    var ang = getNotchAngle(posIndex, splitter.positions.length);
    var dist = 42;
    return {
      x: splitter.x + Math.cos(ang) * dist,
      y: splitter.y + Math.sin(ang) * dist,
      angle: ang
    };
  }

  function drawSplitter(ctx, splitter, state) {
    var isSelected = state.selectedSplitterIndex === splitter.order && state.phase === Chronicle.PHASES.PLAYING;
    var isHovered = state.hoveredSplitterId === splitter.id;
    var shake = splitter.lockShake > 0 ? Math.sin(splitter.lockShake * 55) * 4.5 : 0;
    var x = splitter.x + shake;
    var y = splitter.y;
    var r = CONFIG.SPLITTER_RADIUS;
    var count = splitter.positions.length;
    var currentPos = splitter.positions[splitter.index];

    ctx.save();

    // Selection / hover luminous halo
    if (isSelected || isHovered) {
      ctx.save();
      ctx.strokeStyle = splitter.locked ? 'rgba(130, 210, 220, 0.8)' : PAL.goldBright;
      ctx.lineWidth = isSelected ? 3.2 : 2.2;
      ctx.setLineDash(isSelected ? [6, 4] : []);
      ctx.beginPath();
      ctx.arc(x, y, r + 9 + Math.sin(state.visualTime * 5) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pulse burst when just shifted
    if (splitter.pulse > 0) {
      ctx.strokeStyle = 'rgba(241, 207, 112, ' + (splitter.pulse * 0.7) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + (1 - splitter.pulse) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Marked detent track arc above splitter
    var startAng = getNotchAngle(0, count);
    var endAng = getNotchAngle(count - 1, count);
    ctx.strokeStyle = 'rgba(91, 67, 25, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 42, startAng, endAng);
    ctx.stroke();

    // Draw each marked detent position notch
    for (var i = 0; i < count; i++) {
      var nc = getNotchCoords({ x: x, y: y, positions: splitter.positions }, i);
      var active = i === splitter.index;

      ctx.fillStyle = active
        ? (splitter.locked ? '#679ca4' : PAL.goldBright)
        : '#f2e6ca';
      ctx.strokeStyle = active ? PAL.inkDark : PAL.brassDark;
      ctx.lineWidth = active ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.arc(nc.x, nc.y, active ? 9.5 : 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = active ? PAL.inkDark : PAL.inkMid;
      ctx.font = 'bold 9px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(splitter.positions[i].roman, nc.x, nc.y + 0.5);

      // High-contrast parchment pill behind notch shift annotation
      var lx = x + Math.cos(nc.angle) * 60;
      var ly = y + Math.sin(nc.angle) * 60;
      var noteText = splitter.positions[i].note;
      ctx.font = active ? 'bold 9.5px Georgia, "Times New Roman", serif' : '9.5px Georgia, "Times New Roman", serif';
      var nw = ctx.measureText(noteText).width + 8;
      ctx.fillStyle = active ? 'rgba(255, 245, 214, 0.96)' : 'rgba(244, 232, 202, 0.92)';
      ctx.fillRect(lx - nw * 0.5, ly - 7, nw, 14);
      ctx.strokeStyle = active ? PAL.rubric : 'rgba(91, 67, 25, 0.35)';
      ctx.lineWidth = active ? 1 : 0.8;
      ctx.strokeRect(lx - nw * 0.5, ly - 7, nw, 14);
      ctx.fillStyle = active ? PAL.rubric : PAL.inkDark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(noteText, lx, ly + 0.5);
    }

    // Splitter body shadow
    ctx.fillStyle = 'rgba(26, 16, 8, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y + 3, r, 0, Math.PI * 2);
    ctx.fill();

    // Outer brass dial housing
    var grad = ctx.createRadialGradient(x - 8, y - 8, 4, x, y, r);
    if (splitter.locked) {
      grad.addColorStop(0, '#628188');
      grad.addColorStop(1, '#263a40');
    } else {
      grad.addColorStop(0, PAL.brassLight);
      grad.addColorStop(0.7, PAL.goldMid);
      grad.addColorStop(1, PAL.brassDark);
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner recessed vellum ring
    ctx.fillStyle = splitter.locked ? '#1e3940' : '#f6ebd0';
    ctx.beginPath();
    ctx.arc(x, y, r - 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(91, 67, 25, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Rotating pointer lever arm smoothly interpolating to displayIndex
    var armAng = math.lerp(
      getNotchAngle(Math.floor(splitter.displayIndex), count),
      getNotchAngle(Math.min(count - 1, Math.ceil(splitter.displayIndex)), count),
      splitter.displayIndex - Math.floor(splitter.displayIndex)
    );
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(armAng);
    ctx.fillStyle = splitter.locked ? '#4d6f76' : PAL.rubric;
    ctx.beginPath();
    ctx.moveTo(-6, -3.5);
    ctx.lineTo(r - 2, -2);
    ctx.lineTo(r + 6, 0);
    ctx.lineTo(r - 2, 2);
    ctx.lineTo(-6, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Center pivot pin
    ctx.fillStyle = splitter.locked ? '#8ebcc2' : PAL.inkDark;
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Active shift badge inside bottom of body
    ctx.fillStyle = splitter.locked ? '#c4e7eb' : PAL.inkDark;
    ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(currentPos.note, x, y + 12);

    // Key hint pill on bottom-left corner of housing
    ctx.fillStyle = isSelected ? PAL.rubric : PAL.inkDark;
    ctx.beginPath();
    ctx.arc(x - r + 4, y + r - 6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.goldBright;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
    ctx.fillText(splitter.keyHint, x - r + 4, y + r - 5.5);

    // Underwater lockout shackle badge when submerged
    if (splitter.locked) {
      ctx.fillStyle = 'rgba(20, 48, 56, 0.9)';
      ctx.fillRect(x - 28, y + r + 10, 56, 18);
      ctx.strokeStyle = '#92dbe2';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - 28, y + r + 10, 56, 18);

      ctx.fillStyle = '#d6f3f5';
      ctx.font = 'bold 9px Georgia, "Times New Roman", serif';
      ctx.fillText('LOCKED', x, y + r + 19.5);

      // Tiny padlock icon above pin
      ctx.strokeStyle = '#d6f3f5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 5, 5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#d6f3f5';
      ctx.fillRect(x - 6, y - 5, 12, 9);
    } else {
      ctx.fillStyle = PAL.inkDark;
      ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(splitter.label, x, y + r + 9);
      if (splitter.submergesOnTide) {
        ctx.fillStyle = PAL.waterDeep;
        ctx.font = 'italic 9px Georgia, "Times New Roman", serif';
        ctx.fillText('(submerges)', x, y + r + 21);
      }
    }

    ctx.restore();
  }

  function drawPhaseDial(ctx, x, y, info, sealed) {
    var r = 21;
    ctx.save();
    ctx.fillStyle = sealed ? '#f5df9c' : 'rgba(248, 239, 216, 0.94)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = sealed ? PAL.goldDark : (info.isCanceled ? PAL.goldMid : PAL.inkMid);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Left phase needle (burnished gold)
    var la = math.degToRad(info.leftPhase - 90);
    ctx.strokeStyle = PAL.goldMid;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(la) * (r - 4), y + Math.sin(la) * (r - 4));
    ctx.stroke();

    // Right phase needle (Prussian water blue)
    var ra = math.degToRad(info.rightPhase - 90);
    ctx.strokeStyle = '#25758a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ra) * (r - 4), y + Math.sin(ra) * (r - 4));
    ctx.stroke();

    // Center jewel lights gold when opposing (180°)
    ctx.fillStyle = (info.isCanceled || sealed) ? PAL.goldBright : PAL.rubric;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Delta-phi readout pill
    ctx.fillStyle = (info.isCanceled || sealed) ? '#7a5810' : (info.status === 'constructive' ? PAL.rubric : PAL.inkDark);
    ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Δφ ' + Math.round(info.diffDeg) + '°', x, y + r + 4);

    ctx.restore();
  }

  function drawTarget(ctx, target, state) {
    var x = target.x;
    var y = target.y;
    var r = CONFIG.TARGET_RADIUS;
    var info = target.interference;
    var t = state.visualTime;

    ctx.save();

    // Basin outer gilded stone lip
    ctx.fillStyle = 'rgba(28, 18, 9, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y + 3, r + 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = info.isCanceled || target.sealed ? PAL.goldMid : '#6a4d24';
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Basin inner water surface
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r - 2, 0, Math.PI * 2);
    ctx.clip();

    var waterGrad = ctx.createRadialGradient(x, y, 4, x, y, r);
    if (info.isCanceled || target.sealed) {
      waterGrad.addColorStop(0, '#f3d986');
      waterGrad.addColorStop(0.55, '#3b7f82');
      waterGrad.addColorStop(1, '#1d4f57');
    } else if (info.status === 'constructive') {
      waterGrad.addColorStop(0, '#6c2420');
      waterGrad.addColorStop(0.6, '#2e4e5c');
      waterGrad.addColorStop(1, '#183742');
    } else {
      waterGrad.addColorStop(0, '#3a7a84');
      waterGrad.addColorStop(1, '#183f49');
    }
    ctx.fillStyle = waterGrad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);

    // Live opposing colliding waveform right across the basin diameter!
    var ampPx = 22 * info.amplitude;
    // Left wave ghost
    ctx.strokeStyle = 'rgba(241, 207, 112, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var lx = -r; lx <= r; lx += 4) {
      var ly = Math.sin(0.095 * lx - CONFIG.WAVE_ANGULAR_SPEED * t + math.degToRad(info.leftPhase)) * 12;
      if (lx === -r) ctx.moveTo(x + lx, y + ly);
      else ctx.lineTo(x + lx, y + ly);
    }
    ctx.stroke();

    // Right wave ghost
    ctx.strokeStyle = 'rgba(150, 228, 237, 0.35)';
    ctx.beginPath();
    for (var rx = -r; rx <= r; rx += 4) {
      var ry = Math.sin(-0.095 * rx - CONFIG.WAVE_ANGULAR_SPEED * t + math.degToRad(info.rightPhase)) * 12;
      if (rx === -r) ctx.moveTo(x + rx, y + ry);
      else ctx.lineTo(x + rx, y + ry);
    }
    ctx.stroke();

    // Bold resultant interference wave across center
    ctx.strokeStyle = info.isCanceled
      ? PAL.goldBright
      : (info.status === 'constructive' ? '#ff9d8f' : '#e6f7f8');
    ctx.lineWidth = info.isCanceled ? 3 : 2.6;
    ctx.beginPath();
    for (var sx = -r; sx <= r; sx += 3) {
      var sy = Math.sin(0.09 * sx - CONFIG.WAVE_ANGULAR_SPEED * t) * ampPx;
      if (sx === -r) ctx.moveTo(x + sx, y + sy);
      else ctx.lineTo(x + sx, y + sy);
    }
    ctx.stroke();

    // Agitation ripple rings when NOT canceled
    if (!info.isCanceled && !target.sealed) {
      var ringPhase = (t * (1.2 + info.amplitude)) % 1;
      ctx.strokeStyle = info.status === 'constructive'
        ? 'rgba(255, 132, 112, ' + ((1 - ringPhase) * 0.72) + ')'
        : 'rgba(195, 238, 240, ' + ((1 - ringPhase) * 0.5) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 8 + ringPhase * (r - 12), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Molten gold sealing progress arc
    if (target.sealProgress > 0 && !target.sealed) {
      ctx.strokeStyle = PAL.goldBright;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(
        x,
        y,
        r + 2.5,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + target.sealProgress * Math.PI * 2
      );
      ctx.stroke();
    }

    // Stamped royal crimson & gold wax seal when completed!
    if (target.sealed) {
      var stampScale = math.easeOutBack(target.sealStampAnim);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(stampScale, stampScale);

      // Scalloped crimson wax rim
      ctx.fillStyle = PAL.waxRed;
      ctx.beginPath();
      var lobes = 14;
      for (var lb = 0; lb <= lobes * 2; lb++) {
        var ang = (lb / (lobes * 2)) * Math.PI * 2;
        var rad = lb % 2 === 0 ? r - 6 : r - 12;
        var wx = Math.cos(ang) * rad;
        var wy = Math.sin(ang) * rad;
        if (lb === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = PAL.goldBright;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner gilded stamp disk
      var gGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, r - 19);
      gGrad.addColorStop(0, PAL.goldBright);
      gGrad.addColorStop(0.75, PAL.goldMid);
      gGrad.addColorStop(1, PAL.goldDark);
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r - 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PAL.inkDark;
      ctx.font = 'bold 28px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(target.roman, 0, 1);

      ctx.restore();
    } else {
      // Status caption above target basin
      ctx.fillStyle = info.isCanceled ? '#7c590f' : (info.status === 'constructive' ? PAL.rubric : PAL.inkDark);
      ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      var statusText = info.isCanceled
        ? 'SEALING ' + Math.round(target.sealProgress * 100) + '%'
        : (info.status === 'constructive' ? 'TURBULENT' : 'PARTIAL');
      ctx.fillText(target.label + ' · ' + statusText, x, y - r - 13);
    }

    // Companion dual-needle phase astrolabe dial to the left-bottom of each target
    drawPhaseDial(ctx, x - r - 36, y + 36, info, target.sealed);

    ctx.restore();
  }

  function renderDevices(ctx, state) {
    var i;
    for (i = 0; i < state.targets.length; i++) {
      drawTarget(ctx, state.targets[i], state);
    }
    for (i = 0; i < state.splitters.length; i++) {
      drawSplitter(ctx, state.splitters[i], state);
    }
  }

  Chronicle.renderDevices = {
    render: renderDevices,
    getNotchCoords: getNotchCoords
  };
})(typeof window !== 'undefined' ? window : globalThis);
