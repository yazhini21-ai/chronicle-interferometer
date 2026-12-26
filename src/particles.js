/**
 * Lightweight particle system for wax seal gold leaf bursts,
 * water splashes on submerged levers, and fading marginalia ink dust.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;

  function createParticles() {
    return {
      items: []
    };
  }

  function clear(sys) {
    sys.items.length = 0;
  }

  function spawnGoldSealBurst(sys, x, y) {
    var count = 34;
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      var speed = 65 + Math.random() * 145;
      sys.items.push({
        kind: 'gold',
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        size: 2.5 + Math.random() * 4.5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        age: 0,
        life: 0.9 + Math.random() * 0.75,
        color: i % 3 === 0 ? Chronicle.PALETTE.goldBright : (i % 3 === 1 ? Chronicle.PALETTE.goldMid : '#fff1bf')
      });
    }
  }

  function spawnSplash(sys, x, y, count) {
    var n = count || 14;
    for (var i = 0; i < n; i++) {
      var angle = -Math.PI + Math.random() * Math.PI;
      var speed = 45 + Math.random() * 105;
      sys.items.push({
        kind: 'drop',
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        size: 2.5 + Math.random() * 3.5,
        age: 0,
        life: 0.45 + Math.random() * 0.35,
        color: i % 2 === 0 ? Chronicle.PALETTE.waterFoam : Chronicle.PALETTE.waterBright
      });
    }
  }

  function spawnBrassSpark(sys, x, y) {
    for (var i = 0; i < 8; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 30 + Math.random() * 55;
      sys.items.push({
        kind: 'spark',
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 2,
        age: 0,
        life: 0.25 + Math.random() * 0.2,
        color: Chronicle.PALETTE.goldBright
      });
    }
  }

  function spawnInkDust(sys, x, y) {
    if (sys.items.length > 220) return;
    sys.items.push({
      kind: 'ink',
      x: x + (Math.random() - 0.5) * 110,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 14,
      vy: -14 - Math.random() * 22,
      size: 1.4 + Math.random() * 2.2,
      age: 0,
      life: 0.9 + Math.random() * 0.9,
      color: Chronicle.PALETTE.inkMid
    });
  }

  function update(sys, dt) {
    for (var i = sys.items.length - 1; i >= 0; i--) {
      var p = sys.items[i];
      p.age += dt;
      if (p.age >= p.life) {
        sys.items.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.kind === 'drop') {
        p.vy += 260 * dt;
      } else if (p.kind === 'gold') {
        p.vx *= Math.pow(0.28, dt);
        p.vy += 58 * dt;
        p.rotation += p.vRot * dt;
      } else if (p.kind === 'spark') {
        p.vx *= Math.pow(0.15, dt);
        p.vy *= Math.pow(0.15, dt);
      } else if (p.kind === 'ink') {
        p.vx += Math.sin(p.age * 5) * 12 * dt;
      }
    }
  }

  function render(ctx, sys) {
    if (sys.items.length === 0) return;
    ctx.save();
    for (var i = 0; i < sys.items.length; i++) {
      var p = sys.items[i];
      var alpha = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;

      if (p.kind === 'gold') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.size * 0.65, -p.size * 0.4, p.size * 1.3, p.size * 0.8);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  Chronicle.particles = {
    createParticles: createParticles,
    clear: clear,
    spawnGoldSealBurst: spawnGoldSealBurst,
    spawnSplash: spawnSplash,
    spawnBrassSpark: spawnBrassSpark,
    spawnInkDust: spawnInkDust,
    update: update,
    render: render
  };
})(typeof window !== 'undefined' ? window : globalThis);
