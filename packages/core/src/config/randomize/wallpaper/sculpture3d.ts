import type { Sculpture3DConfig } from '../../types/index.js';
import { DEFAULT_SCULPTURE3D_CONFIG } from '../../defaults.js';
import type { RandomConfigContext } from './helpers.js';

export function createSculpture3dConfig({ base, tri, rng }: RandomConfigContext): Sculpture3DConfig {
  const defaults = DEFAULT_SCULPTURE3D_CONFIG;
  return {
    ...base, type: 'sculpture3d',
    texture: rng() < 0.55 ? 'glossy' : base.texture,
    camera: { ...defaults.camera, azimuth: tri(-38, 0, 38), elevation: tri(-36, 0, 36) },
    lighting: { ...defaults.lighting, position: { x: tri(-8, -4, 6), y: tri(3, 6, 10), z: tri(3, 5, 9) } },
    sculpture: {
      path: rng() < 0.45 ? 'loop' : rng() < 0.65 ? 'trefoil' : 'cinquefoil',
      profile: rng() < 0.4 ? 'rounded' : rng() < 0.5 ? 'oval' : 'fluted',
      width: tri(0.45, 0.9, 1), thickness: tri(0.16, 0.53, 1),
      twist: Math.round(tri(-4, 1, 4)), taper: tri(0, 0.22, 0.72), bend: tri(0.1, 0.6, 1),
      repeats: Math.round(tri(1, 3, 6)), bands: rng() < 0.35 ? 1 : base.colors.length, rotation: tri(-90, 0, 90)
    }
  };
}
