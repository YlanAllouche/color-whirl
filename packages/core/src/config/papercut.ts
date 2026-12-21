import type { PaperCut3DConfig } from './types/index.js';

type Paper = PaperCut3DConfig['paper'];

export const paperRanges: Record<keyof Paper, [number, number]> = {
  layers: [2, 18], spacing: [0.01, 0.65], aperture: [0.15, 3], radius: [3.1, 9],
  lobes: [2, 9], variation: [0, 1], evolution: [0, 1], curl: [0, 1],
  stretch: [0.6, 1.8], rotation: [-180, 180]
};

export function normalizePaper(paper: Paper, defaults: Paper) {
  const result = { ...defaults };
  for (const key of Object.keys(paperRanges) as (keyof Paper)[]) {
    const [min, max] = paperRanges[key];
    const value = Number(paper[key]);
    if (Number.isFinite(value)) result[key] = Math.min(max, Math.max(min, value));
  }
  result.layers = Math.round(result.layers);
  result.lobes = Math.round(result.lobes);
  return result;
}
