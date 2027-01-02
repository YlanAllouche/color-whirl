import { DEFAULT_CONFIG_BY_TYPE, normalizeWallpaperConfig, type WallpaperConfig } from '@wallpaper-maker/core';

export function readRecipe(raw: unknown): WallpaperConfig {
  if (!raw || typeof raw !== 'object') throw Error('Choose a ColorWhirl JSON recipe.');
  const candidate = 'v' in raw && raw.v === 1 && 'c' in raw ? raw.c : raw;
  if (!candidate || typeof candidate !== 'object' || !('type' in candidate) ||
      typeof candidate.type !== 'string' || !Object.hasOwn(DEFAULT_CONFIG_BY_TYPE, candidate.type)) {
    throw Error('Unknown wallpaper type. Choose a ColorWhirl JSON recipe.');
  }
  const result = normalizeWallpaperConfig(candidate);
  if (![result.width, result.height].every(n => Number.isInteger(n) && n > 0 && n <= 16384) ||
      result.width * result.height > 67108864 || !result.colors.length ||
      result.colors.some(color => typeof color !== 'string')) {
    throw Error('Check the recipe dimensions and color palette.');
  }
  return result;
}
