import type { PearlescentSettings, SatinSettings, TextureParams, TextureType, TitaniumSettings, VellumSettings } from './types/index.js';

export const MATERIAL_PRESETS = [
  { value: 'matte', label: 'Matte' },
  { value: 'satin', label: 'Satin' },
  { value: 'pearlescent', label: 'Pearlescent' },
  { value: 'vellum', label: 'Vellum' },
  { value: 'glossy', label: 'Glossy' },
  { value: 'titanium', label: 'Brushed titanium' },
  { value: 'metallic', label: 'Metallic' },
  { value: 'glass', label: 'Glass' },
  { value: 'mirror', label: 'Mirror' },
  { value: 'cel', label: 'Cel' },
  { value: 'drywall', label: 'Drywall' }
] satisfies { value: TextureType; label: string }[];

export const DEFAULT_SATIN: Readonly<SatinSettings> = { strength: 0.8, direction: 0 };

export function normalizeSatin(input?: Partial<SatinSettings>): SatinSettings {
  const { strength, direction } = input ?? {};
  return {
    strength: typeof strength === 'number' && Number.isFinite(strength)
      ? Math.max(0, Math.min(1, strength)) : DEFAULT_SATIN.strength,
    direction: typeof direction === 'number' && Number.isFinite(direction)
      ? Math.max(0, Math.min(180, direction)) : DEFAULT_SATIN.direction
  };
}

export const DEFAULT_PEARLESCENT: Readonly<PearlescentSettings> = { shift: 180, strength: 0.75, softness: 0.5 };

export function normalizePearlescent(input?: Partial<PearlescentSettings>): PearlescentSettings {
  function bounded(key: keyof PearlescentSettings, min = 0, max = 1) {
    const n = input?.[key];
    return typeof n === 'number' && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : DEFAULT_PEARLESCENT[key];
  }
  return { shift: bounded('shift', -300, 300), strength: bounded('strength'), softness: bounded('softness') };
}

export const DEFAULT_VELLUM: Readonly<VellumSettings> = { diffusion: 0.7, fibers: 0.5 };

export function normalizeVellum(input?: Partial<VellumSettings>): VellumSettings {
  function unit(key: keyof VellumSettings) {
    const value = input?.[key];
    return typeof value === 'number' && Number.isFinite(value)
      ? Math.max(0, Math.min(1, value)) : DEFAULT_VELLUM[key];
  }
  return { diffusion: unit('diffusion'), fibers: unit('fibers') };
}

export const DEFAULT_TITANIUM: Readonly<TitaniumSettings> = { angle: 0, grain: 0.75, detail: 0.55 };

export function normalizeTitanium(input?: Partial<TitaniumSettings>): TitaniumSettings {
  function bounded(key: keyof TitaniumSettings, max = 1) {
    const n = input?.[key];
    return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : DEFAULT_TITANIUM[key];
  }
  return { angle: bounded('angle', 180), grain: bounded('grain'), detail: bounded('detail') };
}

// Only return material fields. Switching back restores the last adjustments.
export function materialPreset(texture: TextureType, params: TextureParams) {
  let textureParams = params;
  if (texture === 'satin') textureParams = { ...params, satin: normalizeSatin(params.satin) };
  if (texture === 'pearlescent') textureParams = { ...params, pearlescent: normalizePearlescent(params.pearlescent) };
  if (texture === 'vellum') textureParams = { ...params, vellum: normalizeVellum(params.vellum) };
  if (texture === 'titanium') textureParams = { ...params, titanium: normalizeTitanium(params.titanium) };
  return { texture, textureParams };
}
