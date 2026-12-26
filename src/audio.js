/**
 * Procedural Web Audio synthesizer for illuminated manuscript SFX.
 * Zero external audio assets; safely degrades when audio is unavailable or muted.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;

  var audio = {
    ctx: null,
    muted: false,
    unlocked: false
  };

  function ensureContext() {
    if (audio.muted) return null;
    if (!audio.ctx) {
      var AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        audio.ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (audio.ctx.state === 'suspended' && typeof audio.ctx.resume === 'function') {
      try {
        audio.ctx.resume();
      } catch (e) {
        // Ignore autoplay rejection until next gesture
      }
    }
    audio.unlocked = true;
    return audio.ctx;
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(muted) {
    audio.muted = Boolean(muted);
    return audio.muted;
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    if (!audio.muted) {
      ensureContext();
    }
    return audio.muted;
  }

  function playTone(freq, duration, type, volume, endFreq, delay) {
    var ctx = ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseBurst(duration, cutoffFreq, volume) {
    var ctx = ensureContext();
    if (!ctx) return;
    var sampleCount = Math.floor(ctx.sampleRate * duration);
    var buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;

    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoffFreq || 500, ctx.currentTime);
    filter.Q.value = 0.8;

    var gain = ctx.createGain();
    var now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.06, now + duration * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  function playLeverShift() {
    // Crisp brass pin detent + soft vellum thump
    playTone(540, 0.09, 'triangle', 0.085, 310, 0);
    playTone(185, 0.06, 'sine', 0.06, 95, 0.01);
  }

  function playLeverBlocked() {
    // Muffled underwater clunk
    playTone(150, 0.14, 'sine', 0.08, 72, 0);
    playTone(290, 0.07, 'triangle', 0.04, 190, 0.03);
  }

  function playTideWarning() {
    playTone(440, 0.35, 'sine', 0.055, 435, 0);
  }

  function playTideRise() {
    playNoiseBurst(0.75, 380, 0.085);
    playTone(196, 0.55, 'sine', 0.05, 130, 0.05);
  }

  function playTideRecede() {
    playNoiseBurst(0.55, 620, 0.045);
  }

  function playSealBegin() {
    playTone(392, 0.28, 'sine', 0.045, 587, 0);
  }

  function playSealComplete() {
    // Resonant stamped wax thud + golden medieval fifth chord
    playTone(115, 0.24, 'sine', 0.12, 56, 0);
    playTone(392, 0.85, 'triangle', 0.07, 392, 0.02);
    playTone(587.33, 0.95, 'sine', 0.065, 587.33, 0.06);
    playTone(784, 1.05, 'sine', 0.045, 784, 0.1);
  }

  function playVictory() {
    var notes = [392, 493.88, 587.33, 739.99, 784];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], 0.72, 'triangle', 0.065, notes[i], i * 0.11);
    }
  }

  function playDefeat() {
    playTone(261.63, 0.65, 'sine', 0.07, 233.08, 0);
    playTone(196, 0.95, 'triangle', 0.065, 146.83, 0.25);
  }

  function dispatchEvent(evt) {
    switch (evt.type) {
      case 'lever_shift': playLeverShift(); break;
      case 'lever_blocked': playLeverBlocked(); break;
      case 'tide_warning': playTideWarning(); break;
      case 'tide_rise': playTideRise(); break;
      case 'tide_recede': playTideRecede(); break;
      case 'seal_begin': playSealBegin(); break;
      case 'seal_complete': playSealComplete(); break;
      case 'game_won': playVictory(); break;
      case 'game_lost': playDefeat(); break;
      default: break;
    }
  }

  Chronicle.audio = {
    unlock: unlock,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: function () { return audio.muted; },
    dispatchEvent: dispatchEvent,
    playLeverShift: playLeverShift,
    playLeverBlocked: playLeverBlocked,
    playSealComplete: playSealComplete,
    playVictory: playVictory,
    playDefeat: playDefeat
  };
})(typeof window !== 'undefined' ? window : globalThis);
