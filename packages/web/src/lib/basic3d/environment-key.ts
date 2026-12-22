import type { EnvironmentConfig } from '@wallpaper-maker/core';

// Both light workers approximate the environment as a scalar ambient term.
// Its colors and orientation are applied to the full-resolution scene.
export function tracedEnvironment({ enabled, intensity }: EnvironmentConfig) {
  return { enabled, intensity: enabled ? intensity : 0 };
}

export function sceneEnvironment(env: EnvironmentConfig, traced: boolean) {
  if (!env.enabled) return { enabled: false };
  if (env.style !== 'gradient') return { ...env, gradient: undefined };
  // Rotation, tilt, colors and raster intensity update on the existing scene.
  return { enabled: true, style: env.style, intensity: traced ? env.intensity : undefined };
}
