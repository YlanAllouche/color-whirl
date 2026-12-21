import type { FluidInk2DConfig } from '../../types.js';
import type { RandomConfigContext } from './helpers.js';

export function createFluidInk2dConfig({ base, tri, chance }: RandomConfigContext): FluidInk2DConfig {
  const wash = chance(0.3);
  return {
    ...base,
    type: 'fluidink2d',
    emission: { ...base.emission, enabled: false },
    bloom: { ...base.bloom, enabled: false },
    collisions: { ...base.collisions, mode: 'none' },
    fluidInk: {
      swirl: tri(0.25, 0.72, 1),
      mixing: wash ? tri(0.52, 0.8, 1) : tri(0, 0.15, 0.55),
      flowSteps: Math.round(tri(5, 16, 30)),
      scale: tri(0.55, 1, 2.3)
    }
  };
}
