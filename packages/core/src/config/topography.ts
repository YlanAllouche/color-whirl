import type { Topography2DConfig } from './types/index.js';

type Settings = Topography2DConfig['topography'];

export function normalizeTopography(value: Settings, defaults: Settings): Settings {
  const bounded = (key: Exclude<keyof Settings, 'lineColor' | 'paletteLines'>, min: number, max: number) =>
    Number.isFinite(value[key]) ? Math.max(min, Math.min(max, value[key])) : defaults[key];
  return {
    scale: bounded('scale', 0.4, 3),
    roughness: bounded('roughness', 0, 1),
    warp: bounded('warp', 0, 1),
    island: bounded('island', 0, 1),
    elevation: bounded('elevation', -0.5, 0.5),
    levels: Math.round(bounded('levels', 2, 48)),
    spacing: bounded('spacing', 0.25, 1.5),
    lineWidth: bounded('lineWidth', 0, 6),
    lineOpacity: bounded('lineOpacity', 0, 1),
    majorEvery: Math.round(bounded('majorEvery', 0, 12)),
    lineColor: typeof value.lineColor === 'string' && /^#[0-9a-f]{6}$/i.test(value.lineColor)
      ? value.lineColor : defaults.lineColor,
    paletteLines: typeof value.paletteLines === 'boolean' ? value.paletteLines : defaults.paletteLines,
    fill: bounded('fill', 0, 1)
  };
}
