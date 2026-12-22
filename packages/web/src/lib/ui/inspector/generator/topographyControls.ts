import type { Topography2DConfig } from '@wallpaper-maker/core';

type Key = Exclude<keyof Topography2DConfig['topography'], 'lineColor' | 'paletteLines'>;
function slider(key: Key, label: string, min: number, max: number, step = 0.01, quick = true) {
  return { key, label, min, max, step, quick };
}

export const topographyControls = [
  slider('scale', 'Terrain scale', 0.4, 3),
  slider('roughness', 'Ruggedness', 0, 1),
  slider('warp', 'Warp', 0, 1, 0.01, false),
  slider('island', 'Island falloff', 0, 1),
  slider('elevation', 'Elevation', -0.5, 0.5),
  slider('levels', 'Levels', 2, 48, 1),
  slider('spacing', 'Spacing', 0.25, 1.5),
  slider('lineWidth', 'Line width', 0, 6, 0.05),
  slider('lineOpacity', 'Line opacity', 0, 1, 0.01, false),
  slider('majorEvery', 'Major every', 0, 12, 1, false),
  slider('fill', 'Band color', 0, 1)
];
