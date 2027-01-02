import type { Relief3DConfig } from './types/index.js';

type Relief = Relief3DConfig['relief'];
export const reliefRanges = {
  height: [0, 3], bevel: [0, 1], repeats: [1, 4], levels: [1, 9],
  scale: [0.4, 3], roughness: [0, 1], warp: [0, 1], island: [0, 1],
  elevation: [-0.5, 0.5], rotation: [-180, 180]
} as const;

export function normalizeRelief(input: Relief, defaults: Relief) {
  const result = { ...defaults };
  if (input.shape === 'panel' || input.shape === 'disc') result.shape = input.shape;
  for (const key of Object.keys(reliefRanges) as (keyof typeof reliefRanges)[]) {
    const [min, max] = reliefRanges[key];
    if (Number.isFinite(input[key])) result[key] = Math.min(max, Math.max(min, input[key]));
  }
  result.repeats = Math.round(result.repeats);
  result.levels = Math.round(result.levels);
  return result;
}
