import type { WallpaperType } from './types/index.js';

export interface StudioFloor {
  enabled: boolean;
  /** Offset below the lowest point, in fractions of the longest mesh dimension. */
  height: number;
  softness: number;
  strength: number;
}

export const DEFAULT_STUDIO_FLOOR: Readonly<StudioFloor> = {
  enabled: false, height: 0, softness: 0.4, strength: 0.7
};

export function supportsStudioFloor(type: WallpaperType) {
  return type === 'liquid3d' || type === 'sculpture3d' || type === 'relief3d' || type === 'filaments3d';
}

export function normalizeStudioFloor(value: unknown): StudioFloor | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const input = value as Partial<StudioFloor>;
  const number = (key: 'height' | 'softness' | 'strength', min = 0, max = 1) => {
    const x = input[key];
    return typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : DEFAULT_STUDIO_FLOOR[key];
  };
  return {
    enabled: input.enabled === true,
    height: number('height', -0.3, 0),
    softness: number('softness'),
    strength: number('strength')
  };
}
