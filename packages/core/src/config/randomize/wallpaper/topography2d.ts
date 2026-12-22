import type { Topography2DConfig } from '../../types.js';
import type { RandomConfigContext } from './helpers.js';

export function createTopography2dConfig({ base, tri, chance }: RandomConfigContext): Topography2DConfig {
  const paletteLines = chance(0.32);
  return {
    ...base,
    type: 'topography2d',
    emission: { ...base.emission, enabled: false },
    bloom: { ...base.bloom, enabled: false },
    collisions: { ...base.collisions, mode: 'none' },
    topography: {
      scale: tri(0.55, 1, 2.2),
      roughness: tri(0.08, 0.42, 0.85),
      warp: tri(0, 0.38, 0.95),
      island: chance(0.4) ? 0 : tri(0.15, 0.7, 1),
      elevation: tri(-0.12, 0, 0.14),
      levels: Math.round(tri(6, 18, 40)),
      spacing: tri(0.55, 0.85, 1.18),
      lineWidth: paletteLines ? tri(1, 2, 4) : tri(0.3, 0.9, 2),
      lineOpacity: paletteLines ? 1 : tri(0.1, 0.45, 0.9),
      majorEvery: chance(0.7) ? Math.round(tri(3, 5, 9)) : 0,
      lineColor: chance(0.5) ? '#fffae8' : '#152432',
      paletteLines,
      fill: paletteLines ? tri(0, 0, 0.22) : tri(0.7, 1, 1)
    }
  };
}
