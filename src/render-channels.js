/**
 * Renders recessed manuscript water channels, animated wave crests/troughs,
 * directional flow chevrons, and brass fountain emitters.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;
  var PAL = Chronicle.PALETTE;
  var CONFIG = Chronicle.CONFIG;

  function tracePolyline(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (var i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
  }

  function drawChannelTrough(ctx, channel) {
    var cw = CONFIG.CHANNEL_WIDTH;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer gilt-edged stone curb
    tracePolyline(ctx, channel.points);
    ctx.strokeStyle = '#6f552b';
    ctx.lineWidth = cw + 10;
    ctx.stroke();

    // Recessed sepia inner shadow
    tracePolyline(ctx, channel.points);
    ctx.strokeStyle = '#2d1f13';
    ctx.lineWidth = cw + 4;
    ctx.stroke();

    // Deep water fill
    tracePolyline(ctx, channel.points);
    ctx.strokeStyle = channel.side === 'left' ? '#1c4f58' : '#1b4156';
    ctx.lineWidth = cw - 2;
    ctx.stroke();

    // Subtle specular channel core
    tracePolyline(ctx, channel.points);
    ctx.strokeStyle = channel.side === 'left' ? 'rgba(97, 174, 176, 0.24)' : 'rgba(116, 166, 206, 0.24)';
    ctx.lineWidth = cw - 12;
    ctx.stroke();

    ctx.restore();
  }

  function drawChannelWaves(ctx, channel, time) {
    var measured = channel.measured;
    var total = measured.totalLength;
    var k = CONFIG.WAVE_SPATIAL_FREQ;
    var w = CONFIG.WAVE_ANGULAR_SPEED;
    var phaseRad = Chronicle.math.degToRad(channel.currentPhase);
    var waveAmp = 9.5;
    var isLeft = channel.side === 'left';

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Continuous traveling sinusoidal ripple ribbon
    ctx.beginPath();
    var step = 5;
    for (var d = 0; d <= total; d += step) {
      var pt = Chronicle.wave.samplePolyline(measured, d);
      var val = Math.sin(k * d - w * time + phaseRad);
      var wx = pt.x + pt.nx * val * waveAmp;
      var wy = pt.y + pt.ny * val * waveAmp;
      if (d === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = isLeft ? 'rgba(241, 207, 112, 0.92)' : 'rgba(148, 224, 232, 0.92)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Faint secondary harmonic ghost line for depth
    ctx.beginPath();
    for (var d2 = 0; d2 <= total; d2 += step) {
      var pt2 = Chronicle.wave.samplePolyline(measured, d2);
      var val2 = Math.sin(k * d2 - w * time + phaseRad);
      var wx2 = pt2.x + pt2.nx * val2 * (waveAmp * 0.55);
      var wy2 = pt2.y + pt2.ny * val2 * (waveAmp * 0.55);
      if (d2 === 0) ctx.moveTo(wx2, wy2);
      else ctx.lineTo(wx2, wy2);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Draw clear moving directional chevrons & crest (+)/trough (−) markers
    // Wavelength in pixels: lambda = 2*PI / k (~87px)
    var wavelength = (Math.PI * 2) / k;
    var speedPx = w / k;
    var travelOffset = (time * speedPx) % wavelength;

    // Crest positions where (k*d - w*t + phaseRad) == PI/2 + 2*PI*m
    var firstCrest = ((Math.PI * 0.5 - phaseRad) / k + travelOffset) % wavelength;
    if (firstCrest < 0) firstCrest += wavelength;

    var crestD;
    for (crestD = firstCrest; crestD < total - 18; crestD += wavelength) {
      if (crestD < 18) continue;
      var cpt = Chronicle.wave.samplePolyline(measured, crestD);

      // Luminous crest bead (+)
      ctx.fillStyle = isLeft ? PAL.goldBright : '#baf0f5';
      ctx.beginPath();
      ctx.arc(cpt.x + cpt.nx * 8.5, cpt.y + cpt.ny * 8.5, 4.1, 0, Math.PI * 2);
      ctx.fill();

      // Tiny direction chevron sitting at centerline
      ctx.save();
      ctx.translate(cpt.x, cpt.y);
      ctx.rotate(Math.atan2(cpt.uy, cpt.ux));
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(3, 0);
      ctx.lineTo(-4, 5);
      ctx.stroke();
      ctx.restore();
    }

    // Trough positions shifted by half wavelength
    var troughD = (firstCrest + wavelength * 0.5) % wavelength;
    for (; troughD < total - 18; troughD += wavelength) {
      if (troughD < 18) continue;
      var tpt = Chronicle.wave.samplePolyline(measured, troughD);

      ctx.strokeStyle = isLeft ? 'rgba(241, 207, 112, 0.72)' : 'rgba(148, 224, 232, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tpt.x - tpt.nx * 8.5, tpt.y - tpt.ny * 8.5, 3.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEmitter(ctx, emitter, time) {
    var x = emitter.x;
    var y = emitter.y;
    var isLeft = emitter.side === 'left';
    var pulse = 0.5 + 0.5 * Math.sin(CONFIG.WAVE_ANGULAR_SPEED * time - Chronicle.math.degToRad(emitter.basePhase));

    ctx.save();
    // Outer brass fountain collar
    ctx.fillStyle = PAL.brassDark;
    ctx.beginPath();
    ctx.arc(x, y, 27, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PAL.goldMid;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Inner water source well
    ctx.fillStyle = isLeft ? '#184b53' : '#173e55';
    ctx.beginPath();
    ctx.arc(x, y, 19, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing spring ring matching emitted phase
    ctx.strokeStyle = isLeft ? PAL.goldBright : '#96e4ed';
    ctx.globalAlpha = 0.35 + pulse * 0.6;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, 6 + pulse * 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Brass center spigot
    ctx.fillStyle = isLeft ? PAL.goldBright : '#b8eef2';
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Label banner below emitter
    ctx.fillStyle = PAL.inkDark;
    ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(emitter.label, x, y + 32);

    ctx.fillStyle = PAL.inkMid;
    ctx.font = 'italic 10px Georgia, "Times New Roman", serif';
    ctx.fillText('φ ' + emitter.basePhase + '°', x, y + 44);

    ctx.restore();
  }

  function renderChannels(ctx, state) {
    var i;
    // Pass 1: troughs
    for (i = 0; i < state.channels.length; i++) {
      drawChannelTrough(ctx, state.channels[i]);
    }
    // Pass 2: live ripples & flow chevrons
    for (i = 0; i < state.channels.length; i++) {
      drawChannelWaves(ctx, state.channels[i], state.visualTime);
    }
    // Pass 3: brass fountain emitters
    for (i = 0; i < state.emitters.length; i++) {
      drawEmitter(ctx, state.emitters[i], state.visualTime);
    }
  }

  Chronicle.renderChannels = {
    render: renderChannels
  };
})(typeof window !== 'undefined' ? window : globalThis);
