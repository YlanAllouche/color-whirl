import type { Liquid3DConfig } from '../../types/index.js';
import { DEFAULT_LIQUID3D_CONFIG } from '../../defaults.js';
import type { RandomConfigContext } from './helpers.js';

export function createLiquid3dConfig({ base, tri, rng }: RandomConfigContext): Liquid3DConfig {
  const defaults = DEFAULT_LIQUID3D_CONFIG;
  return {
    ...base, type: 'liquid3d',
    texture: rng() < 0.55 ? 'glossy' : base.texture,
    camera: { ...defaults.camera, azimuth: tri(-24, 0, 24), elevation: tri(-18, 0, 18), zoom: tri(1, 1.28, 1.8) },
    lighting: { ...defaults.lighting, position: { x: tri(-8, -4, 6), y: tri(3, 6, 10), z: tri(3, 5, 9) } },
    liquid: {
      count: Math.round(tri(4, 14, 28)), radius: tri(0.95, 1.55, 2.2),
      attraction: tri(0, 0.45, 0.92), blendRadius: tri(0.2, 1.25, 2.4),
      viscosity: rng(), turbulence: rng(), rotation: tri(-70, 15, 70)
    }
  };
}
