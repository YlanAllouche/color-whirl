import type { SatinSettings, TextureParams, TextureType } from './types/index.js';

export const MATERIAL_PRESETS = [
  { value: 'matte', label: 'Matte' },
  { value: 'satin', label: 'Satin' },
  { value: 'glossy', label: 'Glossy' },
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

// Only return material fields. Switching back restores the last adjustments.
export function materialPreset(texture: TextureType, params: TextureParams) {
  const textureParams = texture === 'satin' ? { ...params, satin: normalizeSatin(params.satin) } : params;
  return { texture, textureParams };
}
