import type { Sculpture3DConfig } from './types/index.js';

type Sculpture = Sculpture3DConfig['sculpture'];
export const sculpturePaths = { loop: 'Loop', trefoil: 'Trefoil', cinquefoil: 'Cinquefoil' } as const;
export const sculptureProfiles = { oval: 'Oval', rounded: 'Rounded rectangle', fluted: 'Fluted' } as const;
export const sculptureRanges = {
  width: [0.15, 1], thickness: [0.12, 1], twist: [-5, 5], taper: [0, 0.85],
  bend: [0, 1], repeats: [1, 6], bands: [1, 12], rotation: [-180, 180]
} as const;

export function normalizeSculpture(input: Sculpture, defaults: Sculpture) {
  const result = { ...defaults };
  if (typeof input.path === 'string' && Object.hasOwn(sculpturePaths, input.path)) result.path = input.path;
  if (typeof input.profile === 'string' && Object.hasOwn(sculptureProfiles, input.profile)) result.profile = input.profile;
  for (const key of Object.keys(sculptureRanges) as (keyof typeof sculptureRanges)[]) {
    const [min, max] = sculptureRanges[key];
    const value = input[key];
    if (Number.isFinite(value)) result[key] = Math.min(max, Math.max(min, value));
  }
  result.twist = Math.round(result.twist);
  result.repeats = Math.round(result.repeats);
  result.bands = Math.round(result.bands);
  return result;
}
