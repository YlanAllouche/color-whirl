import type { WallpaperConfig } from '../../types.js';
import { DEFAULT_SHEETS3D_CONFIG } from '../../defaults.js';

import type { RandomConfigContext } from './helpers.js';
import { clamp } from '../utils.js';

export function createSheets3dConfig(context: RandomConfigContext): WallpaperConfig {
  const { base, rng, tri, skewCountLow, randomWeighted, randomStickOpacity } = context;

  return {
    ...base,
    type: 'sheets3d',
    texture: rng() < 0.62 ? 'glass' : rng() < 0.82 ? 'glossy' : 'matte',
    sheets: {
      count: skewCountLow(24, DEFAULT_SHEETS3D_CONFIG.sheets.count, 220, 700, 0.03),
      spread: randomWeighted(0.8, 7.5, DEFAULT_SHEETS3D_CONFIG.sheets.spread),
      depth: randomWeighted(0.2, 8.0, DEFAULT_SHEETS3D_CONFIG.sheets.depth),
      layers: Math.max(1, Math.min(10, Math.round(randomWeighted(1, 10, DEFAULT_SHEETS3D_CONFIG.sheets.layers)))),
      centerBias: clamp(tri(0, DEFAULT_SHEETS3D_CONFIG.sheets.centerBias, 1), 0, 1),
      radialFlow: clamp(tri(0, DEFAULT_SHEETS3D_CONFIG.sheets.radialFlow, 1), 0, 1),
      stagger: clamp(tri(0, DEFAULT_SHEETS3D_CONFIG.sheets.stagger, 1), 0, 1),
      tiltDeg: tri(-12, DEFAULT_SHEETS3D_CONFIG.sheets.tiltDeg, 42),
      widthMin: randomWeighted(0.1, 1.1, DEFAULT_SHEETS3D_CONFIG.sheets.widthMin),
      widthMax: randomWeighted(0.3, 2.2, DEFAULT_SHEETS3D_CONFIG.sheets.widthMax),
      lengthMin: randomWeighted(0.25, 2.0, DEFAULT_SHEETS3D_CONFIG.sheets.lengthMin),
      lengthMax: randomWeighted(0.8, 4.0, DEFAULT_SHEETS3D_CONFIG.sheets.lengthMax),
      bendStrength: clamp(tri(0, DEFAULT_SHEETS3D_CONFIG.sheets.bendStrength, 1), 0, 1),
      curlStrength: clamp(tri(0, DEFAULT_SHEETS3D_CONFIG.sheets.curlStrength, 1), 0, 1),
      twistDeg: tri(-120, DEFAULT_SHEETS3D_CONFIG.sheets.twistDeg, 140),
      jitter: clamp(tri(0, DEFAULT_SHEETS3D_CONFIG.sheets.jitter, 1), 0, 1),
      paletteMode: rng() < 0.62 ? 'weighted' : 'cycle',
      colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
      opacity: randomStickOpacity()
    }
  };
}
