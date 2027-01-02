import type { Filaments3DConfig } from './types/index.js';

type Filaments = Filaments3DConfig['filaments'];
export const filamentsRanges = {
  density: [4, 112], bundles: [1, 6], curl: [0, 1], taper: [0, 1], stiffness: [0, 1],
  spread: [0.1, 2], thickness: [0.01, 0.24], bend: [0, 1], rotation: [-180, 180]
} as const;

export function normalizeFilaments(input: Filaments, defaults: Filaments) {
  const result = { ...defaults };
  for (const key of Object.keys(filamentsRanges) as (keyof typeof filamentsRanges)[]) {
    const [min, max] = filamentsRanges[key];
    if (Number.isFinite(input[key])) result[key] = Math.min(max, Math.max(min, input[key]));
  }
  result.density = Math.round(result.density);
  result.bundles = Math.round(result.bundles);
  return result;
}
