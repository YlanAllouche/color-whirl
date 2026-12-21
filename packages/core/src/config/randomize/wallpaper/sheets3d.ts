import type { Sheets3DConfig } from '../../types.js';
import { DEFAULT_SHEETS3D_CONFIG, SHEET_SWEEP_CAMERAS } from '../../defaults.js';
import type { RandomConfigContext } from './helpers.js';

const paletteModes = ['weighted', 'cycle', 'layers', 'along', 'depth'] as const;

export function createSheets3dConfig(
  context: RandomConfigContext,
  fixedForm?: Sheets3DConfig['sheets']['form']
): Sheets3DConfig {
  const { base, rng, tri, profile } = context;
  const exploratory = profile === 'exploratory';
  const roll = rng();
  const form = fixedForm ?? (roll < 0.45 ? 'radial' : roll < 0.77 ? 'cascade' : 'wave');
  const radial = form === 'radial';
  const layers = Math.round(tri(3, 9, 16));
  const span = tri(1.4, 1.9, 2.8);
  const camera = { ...DEFAULT_SHEETS3D_CONFIG.camera };
  if (exploratory) {
    Object.assign(camera, base.camera);
  } else if (radial) {
    // Look into the open end and scale the crop with the stack width.
    camera.azimuth = rng() * 360;
    camera.elevation = tri(42, 58, 76);
    camera.panY = tri(1.4, 2.1, 2.5);
    camera.zoom = tri(1.1, 1.48, 1.72) * 2.8 / (0.9 + span);
  } else {
    Object.assign(camera, SHEET_SWEEP_CAMERAS[form]);
    camera.zoom *= tri(0.94, 1.1, 1.4);
    camera.panY += tri(-0.65, -0.18, 0.1);
    camera.azimuth = tri(-5, 0, 5);
  }
  return {
    ...base,
    type: 'sheets3d',
    camera,
    shadows: { ...base.shadows, enabled: exploratory && base.shadows.enabled },
    texture: rng() < 0.8 ? 'matte' : 'glossy',
    sheets: {
      ...DEFAULT_SHEETS3D_CONFIG.sheets,
      form,
      layers,
      spacing: radial ? Math.min(1, span / (layers - 1)) : tri(0.18, 0.29, 0.45),
      folds: Math.round(tri(2, 3, 7)),
      amplitude: radial ? tri(0.2, 0.75, 1) : tri(0.46, 0.67, 0.9),
      pinch: tri(0, 0.6, 1),
      curlStrength: tri(0, 0.65, 1),
      twistDeg: radial ? tri(-125, -45, 120) : tri(-32, 0, 32),
      tiltDeg: radial ? tri(-28, 0, 28) : tri(-14, 0, 14),
      asymmetry: radial ? tri(0.2, 0.6, 1) : tri(0, 0.06, 0.4),
      wrap: radial && rng() < 0.25 ? tri(0.25, 0.6, 1) : 1,
      occlusion: tri(0.2, 0.74, 1),
      rimLight: tri(0.12, 0.65, 1),
      halo: tri(0, 0.3, 0.8),
      sheen: tri(0, 0.18, 0.75),
      sheenColor: base.colors[0],
      paletteMode: paletteModes[Math.floor(rng() * paletteModes.length)],
      colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
      fluting: rng() < 0.25 ? tri(0.1, 0.35, 0.8) : 0,
      fluteCount: Math.round(tri(4, 12, 24)),
      layerRise: radial ? tri(-1.2, 0, 1.2) : 0
    }
  };
}
