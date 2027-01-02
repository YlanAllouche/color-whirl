import { reliefRanges } from '@wallpaper-maker/core';

export const reliefShapes = [
  { value: 'panel', label: 'Panel' },
  { value: 'disc', label: 'Disc' }
];

function control(key: keyof typeof reliefRanges, label: string, step = 0.01, quick = true) {
  const [min, max] = reliefRanges[key];
  return { key, label, min, max, step, quick };
}

export const reliefControls = [
  control('height', 'Relief height'), control('bevel', 'Bevel'),
  control('repeats', 'Repeats', 1), control('levels', 'Terraces', 1),
  control('scale', 'Terrain scale'), control('island', 'Island'),
  control('roughness', 'Roughness', 0.01, false), control('warp', 'Warp', 0.01, false),
  control('elevation', 'Elevation', 0.01, false), control('rotation', 'Rotation', 1, false)
];
