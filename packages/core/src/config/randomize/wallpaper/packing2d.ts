import type { Packing2DConfig } from '../../types.js';
import type { RandomConfigContext } from './helpers.js';

export function createPacking2dConfig({ base, tri, rng }: RandomConfigContext): Packing2DConfig {
  const motifs = ['solid', 'split', 'orbit'] as const;
  return {
    ...base,
    type: 'packing2d',
    emission: { ...base.emission, enabled: false },
    bloom: { ...base.bloom, enabled: false },
    collisions: { ...base.collisions, mode: 'none' },
    packing: {
      density: tri(0.4, 0.88, 1),
      minRadius: Math.round(tri(5, 12, 38)),
      maxRadius: Math.round(tri(52, 114, 192)),
      gap: Math.round(tri(0, 5, 26)),
      motif: motifs[Math.floor(rng() * motifs.length)],
      rings: Math.round(tri(2, 3, 7)),
      eccentricity: tri(0, 0.55, 1),
      angleDeg: Math.round(rng() * 360 - 180),
      variation: rng()
    }
  };
}
