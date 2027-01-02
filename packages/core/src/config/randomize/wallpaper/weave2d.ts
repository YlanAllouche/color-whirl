import type { Weave2DConfig } from '../../types.js';
import type { RandomConfigContext } from './helpers.js';

export function createWeave2dConfig({ base, tri, rng }: RandomConfigContext): Weave2DConfig {
  const patterns = ['plain', 'basket', 'twill', 'chevron'] as const;
  return {
    ...base,
    type: 'weave2d',
    emission: { ...base.emission, enabled: false },
    bloom: { ...base.bloom, enabled: false },
    collisions: { ...base.collisions, mode: 'none' },
    weave: {
      pattern: patterns[Math.floor(rng() * patterns.length)],
      width: tri(0.35, 0.77, 0.95),
      spacing: Math.round(tri(50, 135, 265)),
      angleDeg: Math.round(tri(-70, 0, 70)),
      depth: tri(0.4, 0.86, 1),
      trim: rng(),
      scatter: rng()
    }
  };
}
