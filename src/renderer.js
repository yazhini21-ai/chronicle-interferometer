/**
 * Master manuscript canvas renderer coordinating backdrop, marginalia,
 * aqueduct channels, splitters, target seals, rising water tide, and particles.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;

  function renderFrame(ctx, state, particleSys) {
    var backdrop = Chronicle.textures.getParchmentBackdrop();

    ctx.save();
    // Draw cached procedural parchment leaf & oak desk frame
    ctx.drawImage(backdrop, 0, 0);

    // Draw rubric header, etched tide line, and fading marginalia ink
    Chronicle.renderMarginalia.render(ctx, state, particleSys);

    // Draw engraved water channels, ripples, directional chevrons, and emitters
    Chronicle.renderChannels.render(ctx, state);

    // Draw rising water wash OVER lower channels (so submerged levers visually sit in water!)
    Chronicle.renderTide.renderWater(ctx, state);

    // Draw target basins, wax seals, and wave-splitters
    Chronicle.renderDevices.render(ctx, state);

    // Draw transient particles (gold seal bursts, water splashes, ink dust)
    if (particleSys) {
      Chronicle.particles.render(ctx, particleSys);
    }

    // Draw floating parchment feedback toasts on top
    Chronicle.renderTide.renderToasts(ctx, state);

    ctx.restore();
  }

  Chronicle.renderer = {
    renderFrame: renderFrame
  };
})(typeof window !== 'undefined' ? window : globalThis);
