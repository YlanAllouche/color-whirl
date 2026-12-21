import { normalizeSoftbox } from './softbox.js';
import type { LightingConfig } from './types/index.js';

export const STUDIO_CHANNELS = ['keyColor', 'fillColor', 'rimColor'] as const;
type StudioColors = Record<typeof STUDIO_CHANNELS[number], string>;
export type StudioPreset = StudioColors & { name: string; rimStrength: number };

// Only the gels and rim level travel between scenes. Neutral restores the
// original rig, including the extra white light in the Popsicle web preview.
export const STUDIO_PRESETS: readonly StudioPreset[] = [
  { name: 'Neutral', keyColor: '#ffffff', fillColor: '#ffffff', rimColor: '#ffffff', rimStrength: 0 },
  { name: 'Afterglow', keyColor: '#ff9161', fillColor: '#a787ff', rimColor: '#52dcff', rimStrength: 1.3 },
  { name: 'Moonrise', keyColor: '#83baff', fillColor: '#ff8aaf', rimColor: '#ffca72', rimStrength: 1 },
  { name: 'Lagoon', keyColor: '#73ffe2', fillColor: '#7194ff', rimColor: '#fa68df', rimStrength: 1.2 }
];

export function normalizeStudio(light: LightingConfig) {
  const softbox = normalizeSoftbox(light.softbox);
  if (softbox) light.softbox = softbox;
  else delete light.softbox;
  for (const channel of STUDIO_CHANNELS) {
    const value = light[channel];
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) light[channel] = value.toLowerCase();
    else delete light[channel];
  }
  if (typeof light.rimStrength === 'number' && Number.isFinite(light.rimStrength)) {
    light.rimStrength = Math.max(0, Math.min(2, light.rimStrength));
  } else delete light.rimStrength;
}

export function studioSettings(light: LightingConfig) {
  return {
    keyColor: light.keyColor ?? '#ffffff',
    fillColor: light.fillColor ?? '#ffffff',
    rimColor: light.rimColor ?? '#ffffff',
    rimStrength: light.rimStrength ?? (light.rimColor ? 1 : 0)
  };
}

export function applyStudioPreset(light: LightingConfig, preset: StudioPreset): LightingConfig {
  const next = { ...light };
  for (const channel of STUDIO_CHANNELS) next[channel] = preset[channel];
  next.rimStrength = preset.rimStrength;
  return next;
}
