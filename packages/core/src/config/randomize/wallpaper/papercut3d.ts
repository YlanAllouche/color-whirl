import type { PaperCut3DConfig } from '../../types/index.js';
import { DEFAULT_PAPERCUT3D_CONFIG } from '../../defaults.js';
import type { RandomConfigContext } from './helpers.js';

export function createPaperCut3dConfig({ base, tri, rng }: RandomConfigContext): PaperCut3DConfig {
  return {
    ...base,
    type: 'papercut3d',
    texture: rng() < 0.8 ? 'matte' : base.texture,
    camera: { ...DEFAULT_PAPERCUT3D_CONFIG.camera, azimuth: tri(-18, 0, 18), elevation: tri(-20, -6, 16) },
    lighting: { ...DEFAULT_PAPERCUT3D_CONFIG.lighting, position: { x: tri(-10, -5, 10), y: tri(3, 8, 12), z: tri(5, 8, 12) } },
    shadows: { ...DEFAULT_PAPERCUT3D_CONFIG.shadows },
    paper: {
      layers: Math.round(tri(3, 8, 14)), spacing: tri(0.08, 0.23, 0.48),
      aperture: tri(0.3, 1, 2.4), radius: tri(4, 6, 8), lobes: Math.round(tri(2, 4, 8)),
      variation: tri(0.15, 0.75, 1), evolution: rng(), curl: rng(),
      stretch: tri(0.8, 1.25, 1.65), rotation: 360 * rng() - 180
    }
  };
}
