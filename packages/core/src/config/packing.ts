import type { Packing2DConfig } from './types/index.js';

type Packing = Packing2DConfig['packing'];

export function normalizePacking(value: Packing, defaults: Packing): Packing {
  const bounded = (key: Exclude<keyof Packing, 'motif'>, min: number, max: number) =>
    Number.isFinite(value[key]) ? Math.max(min, Math.min(max, value[key])) : defaults[key];
  const low = bounded('minRadius', 4, 200);
  const high = bounded('maxRadius', 4, 200);
  return {
    density: bounded('density', 0, 1),
    minRadius: Math.min(low, high),
    maxRadius: Math.max(low, high),
    gap: bounded('gap', 0, 80),
    motif: ['solid', 'split', 'orbit'].includes(value.motif) ? value.motif : defaults.motif,
    rings: Math.round(bounded('rings', 2, 8)),
    eccentricity: bounded('eccentricity', 0, 1),
    angleDeg: bounded('angleDeg', -180, 180),
    variation: bounded('variation', 0, 1)
  };
}
