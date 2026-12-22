import type { EnvironmentConfig } from './types/base.js';

// Replace the block on edit so history snapshots can share previous values.
export type GradientEnvironment = Readonly<{
  sky: string;
  horizon: string;
  ground: string;
  /** Pitch in degrees before the environment's Y rotation. */
  tilt: number;
}>;

export const GRADIENT_PRESETS = {
  Aurora: { sky: '#767aff', horizon: '#aefff2', ground: '#261945', tilt: 18 },
  Ember: { sky: '#ff845e', horizon: '#ffe4ad', ground: '#631942', tilt: -12 },
  Linen: { sky: '#eff6ff', horizon: '#fff4e4', ground: '#455066', tilt: 35 }
} as const satisfies Record<string, GradientEnvironment>;

export function normalizeGradientEnvironment(env: EnvironmentConfig) {
  if (env.style !== 'gradient' && env.gradient === undefined) return;
  const defaults = GRADIENT_PRESETS.Aurora;
  const color = (field: 'sky' | 'horizon' | 'ground') => {
    const value = env.gradient?.[field];
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : defaults[field];
  };
  const tilt = env.gradient?.tilt;
  env.gradient = {
    sky: color('sky'), horizon: color('horizon'), ground: color('ground'),
    tilt: typeof tilt === 'number' && Number.isFinite(tilt) ? Math.min(90, Math.max(-90, tilt)) : defaults.tilt
  };
  if (env.style === 'gradient') {
    env.intensity = Number.isFinite(env.intensity) ? Math.min(5, Math.max(0, env.intensity)) : 1;
    if (!Number.isFinite(env.rotation)) env.rotation = 0;
  }
}
