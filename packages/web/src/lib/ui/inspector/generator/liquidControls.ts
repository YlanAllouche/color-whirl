import { liquidRanges } from '@wallpaper-maker/core';

function control(key: keyof typeof liquidRanges, label: string, step = 0.01) {
  const [min, max] = liquidRanges[key];
  return { key, label, min, max, step };
}

export const liquidControls = [
  control('count', 'Droplets', 1), control('radius', 'Droplet size'),
  control('attraction', 'Attraction'), control('blendRadius', 'Blend radius'),
  control('viscosity', 'Viscosity'), control('turbulence', 'Turbulence'),
  control('rotation', 'Rotation', 1)
];
