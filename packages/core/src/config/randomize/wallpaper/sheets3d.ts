import type { WallpaperConfig } from '../../types.js';
import { DEFAULT_SHEETS3D_CONFIG } from '../../defaults.js';

import type { RandomConfigContext } from './helpers.js';

export function createSheets3dConfig(context: RandomConfigContext): WallpaperConfig {
  const { base, rng, tri } = context;
  const layers = Math.round(tri(3, 8, 16));
  return {
    ...base,
    type: 'sheets3d',
    texture: rng() < 0.8 ? 'matte' : 'glossy',
    sheets: {
      ...DEFAULT_SHEETS3D_CONFIG.sheets,
      layers,
      spacing: tri(1.6, 2.6, 3.8) / layers,
      folds: Math.round(tri(2, 3, 7)),
      amplitude: tri(0.2, 0.75, 1),
      pinch: tri(0, 0.6, 1),
      curlStrength: tri(0, 0.65, 1),
      twistDeg: tri(-125, 45, 150),
      tiltDeg: tri(-45, 10, 45),
      asymmetry: tri(0.2, 0.6, 1),
      wrap: rng() < 0.75 ? 1 : tri(0.25, 0.6, 1),
      paletteMode: rng() < 0.62 ? 'weighted' : 'cycle',
      colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
      opacity: 1
    }
  };
}
