import { materialPreset } from '../../materials.js';
import type { Filaments3DConfig } from '../../types/index.js';
import { DEFAULT_FILAMENTS3D_CONFIG } from '../../defaults.js';
import type { RandomConfigContext } from './helpers.js';

export function createFilaments3dConfig({ base, tri, rng }: RandomConfigContext): Filaments3DConfig {
  const defaults = DEFAULT_FILAMENTS3D_CONFIG;
  const density = Math.round(tri(8, 48, 105));
  const bend = rng() < 0.6 ? 0 : tri(0.35, 0.94, 1);
  return {
    ...base, type: 'filaments3d', ...materialPreset(rng() < 0.5 ? 'satin' : base.texture, base.textureParams),
    camera: { ...defaults.camera, zoom: bend > 0.65 ? 0.94 : 1.2, elevation: tri(-30, 0, 30) },
    lighting: { ...defaults.lighting, position: { x: tri(-8, -4, 8), y: tri(2, 6, 9), z: tri(3, 5, 8) } },
    filaments: {
      density, bundles: Math.round(tri(1, 3, 6)), curl: tri(0, 0.42, 1), taper: rng(),
      stiffness: rng(), spread: tri(0.5, 1, 1.8), thickness: Math.min(0.24, tri(0.3, 0.55, 0.9) / Math.sqrt(density)),
      bend, rotation: tri(-36, 8, 36)
    }
  };
}
