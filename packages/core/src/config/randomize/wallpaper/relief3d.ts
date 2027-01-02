import type { Relief3DConfig } from '../../types/index.js';
import { DEFAULT_RELIEF3D_CONFIG } from '../../defaults.js';
import type { RandomConfigContext } from './helpers.js';

export function createRelief3dConfig({ base, tri, rng }: RandomConfigContext): Relief3DConfig {
  const defaults = DEFAULT_RELIEF3D_CONFIG;
  return {
    ...base, type: 'relief3d',
    texture: rng() < 0.55 ? 'matte' : base.texture,
    camera: { ...defaults.camera, azimuth: tri(-24, 0, 24), elevation: tri(-52, -25, 10) },
    lighting: { ...defaults.lighting, position: { x: tri(-9, -6, 6), y: tri(3, 6, 9), z: tri(2, 4, 7) } },
    relief: {
      shape: rng() < 0.7 ? 'panel' : 'disc',
      height: tri(0.5, 1.5, 2.7), bevel: tri(0.1, 0.55, 1), repeats: rng() < 0.7 ? 1 : 2,
      levels: Math.round(tri(2, 5, 9)), scale: tri(0.75, 1.3, 2.3), roughness: tri(0, 0.15, 0.65),
      warp: rng(), island: rng(), elevation: tri(-0.16, 0, 0.16), rotation: tri(-28, 0, 28)
    }
  };
}
