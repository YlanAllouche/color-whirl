import type { Packing2DConfig } from '@wallpaper-maker/core';

type Packing = Packing2DConfig['packing'];
function slider(key: Exclude<keyof Packing, 'motif'>, label: string, min: number, max: number, step = 1) {
  return { key, label, min, max, step };
}

export function packingControls(p: Packing) {
  return [
    slider('density', 'Density', 0, 1, 0.01),
    slider('minRadius', 'Smallest radius', 4, p.maxRadius),
    slider('maxRadius', 'Largest radius', p.minRadius, 200),
    slider('gap', 'Gap', 0, 80),
    ...(p.motif === 'orbit' ? [
      slider('rings', 'Rings', 2, 8),
      slider('eccentricity', 'Ring offset', 0, 1, 0.01)
    ] : []),
    ...(p.motif === 'solid' ? [] : [
      slider('angleDeg', 'Angle', -180, 180),
      slider('variation', 'Angle variation', 0, 1, 0.01)
    ])
  ];
}
