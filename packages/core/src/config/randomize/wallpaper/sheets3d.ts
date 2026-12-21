import type { WallpaperConfig } from '../../types.js';
import { DEFAULT_SHEETS3D_CONFIG } from '../../defaults.js';

import type { RandomConfigContext } from './helpers.js';

export function createSheets3dConfig(context: RandomConfigContext): WallpaperConfig {
  const { base, rng, tri, profile } = context;
  const exploratory = profile === 'exploratory';
  const layers = Math.round(tri(3, 8, 16));
  const span = tri(1.4, 1.9, 2.8);
  const wrap = rng() < 0.75 ? 1 : tri(0.25, 0.6, 1);
  // Aim the camera into the open end. Scale the crop with the stack width.
  const camera = exploratory ? base.camera : {
    ...DEFAULT_SHEETS3D_CONFIG.camera,
    azimuth: rng() * 360,
    elevation: tri(42, 58, 76),
    panY: tri(1.4, 2.1, 2.5),
    zoom: tri(1.1, 1.48, 1.72) * 2.8 / (0.9 + span)
  };
  return {
    ...base,
    type: 'sheets3d',
    camera,
    shadows: { ...base.shadows, enabled: exploratory && base.shadows.enabled },
    texture: rng() < 0.8 ? 'matte' : 'glossy',
    sheets: {
      ...DEFAULT_SHEETS3D_CONFIG.sheets,
      layers,
      spacing: Math.min(1, span / (layers - 1)),
      folds: Math.round(tri(2, 3, 7)),
      amplitude: tri(0.2, 0.75, 1),
      pinch: tri(0, 0.6, 1),
      curlStrength: tri(0, 0.65, 1),
      twistDeg: tri(-125, -45, 120),
      tiltDeg: tri(-28, 0, 28),
      asymmetry: tri(0.2, 0.6, 1),
      wrap,
      occlusion: tri(0.2, 0.74, 1),
      rimLight: tri(0.12, 0.65, 1),
      halo: tri(0, 0.3, 0.8),
      paletteMode: rng() < 0.62 ? 'weighted' : 'cycle',
      colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
      opacity: 1
    }
  };
}
