import type { Liquid3DConfig } from './types/index.js';

type Liquid = Liquid3DConfig['liquid'];

export const liquidRanges: Record<keyof Liquid, [number, number]> = {
  count: [1, 28], radius: [0.6, 2.6], attraction: [0, 1], blendRadius: [0.1, 2.5],
  viscosity: [0, 1], turbulence: [0, 1], rotation: [-180, 180]
};

export function normalizeLiquid(input: Liquid, defaults: Liquid) {
  const result = { ...defaults };
  for (const key of Object.keys(liquidRanges) as (keyof Liquid)[]) {
    const [min, max] = liquidRanges[key];
    const value = Number(input[key]);
    if (Number.isFinite(value)) result[key] = Math.min(max, Math.max(min, value));
  }
  result.count = Math.round(result.count);
  return result;
}
